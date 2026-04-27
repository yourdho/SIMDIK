"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { auth } from "@/auth"
import { GoogleGenerativeAI } from "@google/generative-ai"
import Groq from "groq-sdk"
import fs from "fs"
import path from "path"

// --- Question Package (Bank Soal) Actions ---

export async function getExamPackages() {
    const session = await auth()
    if (!session) return []

    const where: any = {}
    const userRoleUpper = session.user.role?.toUpperCase() || ''
    const isSuperAdmin = userRoleUpper === 'SUPER_ADMIN' || userRoleUpper === 'ADMIN'
    const isStaff = userRoleUpper === 'STAFF'
    const readonlyRoles = ['WALI_KELAS', 'WALI KELAS', 'WALIKELAS', 'KEPALA_SEKOLAH', 'KEPALA SEKOLAH', 'WAKASEK', 'YAYASAN', 'KETUA YAYASAN']
    const isReadonly = readonlyRoles.includes(userRoleUpper)
    const isGuruOnly = userRoleUpper !== '' && !isSuperAdmin && !isStaff && !isReadonly && userRoleUpper !== 'SISWA'

    if (isGuruOnly) {
        let teacher = await prisma.teacher.findUnique({
            where: { userId: session.user.id }
        })
        if (teacher) where.teacherId = teacher.id
        else where.teacherId = 'none'
    }

    return await (prisma as any).exam_package.findMany({
        where,
        include: {
            subject: true,
            teacher: true,
            schoolLevel: true,
            academicyear: true,
            semester: true,
            _count: { select: { questions: true, sessions: true } }
        },
        orderBy: { createdAt: 'desc' }
    })
}

export async function createPackage(data: {
    id?: string;
    title: string;
    description?: string;
    subjectId: string;
    teacherId: string;
    schoolLevelId?: string;
    academicYearId?: string;
    semesterId?: string;
    grade?: string;
    passingGrade?: number;
    pgCount?: number;
    essayCount?: number;
    pgWeight?: number;
    essayWeight?: number;
}) {
    try {
        let pkg;
        if (data.id) {
            const { id, ...updateData } = data;
            pkg = await (prisma as any).exam_package.update({
                where: { id },
                data: updateData
            });
        } else {
            pkg = await (prisma as any).exam_package.create({ data });
        }
        revalidatePath("/dashboard/academic/assessment")
        return { success: true, id: pkg.id }
    } catch (e: any) {
        return { success: false, error: e.message }
    }
}

export async function deletePackage(id: string) {
    try {
        const p = prisma as any

        // Check if any associated session is running
        const runningSessions = await p.exam_session.findMany({
            where: { packageId: id, status: 'RUNNING' },
            select: { id: true }
        })

        if (runningSessions.length > 0) {
            return { success: false, error: "Terdapat sesi ujian yang sedang berjalan menggunakan paket ini. Hentikan sesi tersebut terlebih dahulu." }
        }

        // Manually delete related data to ensure clean cascading
        const sessions = await p.exam_session.findMany({ where: { packageId: id }, select: { id: true } })
        const sessionIds = sessions.map((s: any) => s.id)

        if (sessionIds.length > 0) {
            // Collect and delete media files before removing records
            const participations = await p.exam_participation.findMany({
                where: { sessionId: { in: sessionIds } },
                select: { id: true, selfieUrl: true }
            })
            const partIds = participations.map((p: any) => p.id)

            if (partIds.length > 0) {
                const answers = await p.student_answer.findMany({
                    where: { participationId: { in: partIds } },
                    select: { mediaUrl: true }
                })

                // Delete answer media
                answers.forEach((ans: any) => {
                    if (ans.mediaUrl) {
                        const filePath = path.join(process.cwd(), 'public', ans.mediaUrl)
                        if (fs.existsSync(filePath)) fs.unlinkSync(filePath)
                    }
                })

                await p.student_answer.deleteMany({
                    where: { participationId: { in: partIds } }
                })
            }

            // Delete selfie media
            participations.forEach((part: any) => {
                if (part.selfieUrl) {
                    const filePath = path.join(process.cwd(), 'public', part.selfieUrl)
                    if (fs.existsSync(filePath)) fs.unlinkSync(filePath)
                }
            })

            await p.exam_participation.deleteMany({
                where: { sessionId: { in: sessionIds } }
            })

            await p.exam_session_rombel.deleteMany({
                where: { sessionId: { in: sessionIds } }
            })
        }

        const questions = await p.question.findMany({
            where: { packageId: id },
            select: { id: true, mediaUrl: true }
        })
        const questionIds = questions.map((q: any) => q.id)

        if (questionIds.length > 0) {
            // Delete question media
            questions.forEach((q: any) => {
                if (q.mediaUrl) {
                    const filePath = path.join(process.cwd(), 'public', q.mediaUrl)
                    if (fs.existsSync(filePath)) fs.unlinkSync(filePath)
                }
            })

            await p.student_answer.deleteMany({
                where: { questionId: { in: questionIds } }
            })
        }

        await p.question.deleteMany({ where: { packageId: id } })
        await p.exam_session.deleteMany({ where: { packageId: id } })
        await p.exam_package.delete({ where: { id } })

        revalidatePath("/dashboard/academic/assessment")
        return { success: true }
    } catch (e: any) {
        console.error("Delete Package Error:", e)
        return { success: false, error: e.message }
    }
}

export async function bulkDeletePackages(ids: string[]) {
    try {
        for (const id of ids) {
            const res = await deletePackage(id)
            if (!res.success) throw new Error(res.error)
        }
        revalidatePath("/dashboard/academic/assessment")
        return { success: true }
    } catch (error: any) {
        return { success: false, error: error.message }
    }
}

export async function getPackageWithQuestions(id: string) {
    return await prisma.exam_package.findUnique({
        where: { id },
        include: {
            questions: { orderBy: { order: 'asc' } },
            subject: true,
            schoolLevel: true,
            academicyear: true,
            semester: true
        }
    })
}

export async function saveQuestion(data: {
    id?: string;
    packageId: string;
    text: string;
    type: string;
    mediaUrl?: string;
    mediaType?: string;
    options?: string;
    correctAnswer?: string;
    weight?: number;
    order?: number;
}) {
    try {
        if (data.id) {
            const { id, ...updateData } = data
            await prisma.question.update({
                where: { id },
                data: updateData as any
            })
        } else {
            await prisma.question.create({
                data: data as any
            })
        }
        revalidatePath(`/dashboard/academic/assessment/packages/edit/${data.packageId}`)
        return { success: true }
    } catch (e: any) {
        return { success: false, error: e.message }
    }
}

export async function bulkUpdateQuestionPoints(packageId: string, type: string, points: number) {
    try {
        const where: any = { packageId }
        if (type !== 'ALL') where.type = type

        await prisma.question.updateMany({
            where,
            data: { weight: points }
        })
        revalidatePath(`/dashboard/academic/assessment/packages/edit/${packageId}`)
        return { success: true }
    } catch (e: any) {
        return { success: false, error: e.message }
    }
}

// --- Exam Session Actions ---

export async function syncSessionStatuses() {
    const now = new Date()

    // 1. Update status to RUNNING if start time passed (and not passed end time)
    await prisma.exam_session.updateMany({
        where: {
            status: { in: ['CREATED', 'UPCOMING', 'READY', 'SIAP'] },
            startTime: { lte: now },
            endTime: { gt: now }
        },
        data: { status: 'RUNNING' }
    })

    // 2. Update status to RUNNING if there's any participation (student logged in)
    const participatedSessions = await prisma.exam_session.findMany({
        where: {
            status: { in: ['CREATED', 'UPCOMING', 'READY', 'SIAP'] },
            participations: { some: {} }
        },
        select: { id: true }
    })
    
    if (participatedSessions.length > 0) {
        await prisma.exam_session.updateMany({
            where: { id: { in: participatedSessions.map(s => s.id) } },
            data: { status: 'RUNNING' }
        })
    }

    // 3. Update status to CLOSED if end time passed
    // We only auto-close if it was actually RUNNING to prevent premature closure of CREATED sessions due to clock sync issues
    await prisma.exam_session.updateMany({
        where: {
            status: { in: ['RUNNING'] },
            endTime: { lte: now }
        },
        data: { status: 'CLOSED' }
    })
}

export async function getSessions() {
    await syncSessionStatuses();
    const session = await auth()
    if (!session) return []

    const where: any = {}
    const userRoleUpper = session.user.role?.toUpperCase() || ''
    const isSuperAdmin = userRoleUpper === 'SUPER_ADMIN' || userRoleUpper === 'ADMIN'
    const isStaff = userRoleUpper === 'STAFF'
    const readonlyRoles = ['WALI_KELAS', 'WALI KELAS', 'KEPALA_SEKOLAH', 'KEPALA SEKOLAH', 'WAKASEK', 'YAYASAN', 'KETUA YAYASAN']
    const isReadonly = readonlyRoles.includes(userRoleUpper)
    const isGuruOnly = !isSuperAdmin && !isStaff && !isReadonly && userRoleUpper !== 'SISWA'

    if (isGuruOnly) {
        let teacher = await prisma.teacher.findUnique({
            where: { userId: session.user.id }
        })
        if (teacher) {
            where.package = { teacherId: teacher.id }
        } else {
            where.package = { teacherId: 'none' }
        }
    }

    return await prisma.exam_session.findMany({
        where,
        include: {
            package: { include: { subject: true } },
            semester: { include: { academicyear: true } },
            proctor1: true,
            proctor2: true,
            rombels: { include: { rombel: true } },
            _count: { select: { participations: true } }
        },
        orderBy: { startTime: 'desc' }
    })
}

export async function createSession(data: {
    name: string;
    packageId: string;
    academicYearId: string;
    semesterId: string;
    startTime: string;
    endTime: string;
    duration: number;
    isRandom: boolean;
    proctorIds?: string[];
    rombelIds: string[];
}) {
    try {
        const { rombelIds, proctorIds, ...sessionData } = data
        const sess = await prisma.exam_session.create({
            data: {
                ...sessionData,
                proctor1Id: proctorIds && proctorIds.length > 0 ? proctorIds[0] : null,
                proctor2Id: proctorIds && proctorIds.length > 1 ? proctorIds[1] : null,
                academicYearId: data.academicYearId,
                startTime: new Date(data.startTime),
                endTime: new Date(data.endTime),
                rombels: {
                    create: rombelIds.map(rid => ({ rombelId: rid }))
                }
            }
        })
        revalidatePath("/dashboard/academic/assessment")
        return { success: true, id: sess.id }
    } catch (e: any) {
        return { success: false, error: e.message }
    }
}

export async function editSession(id: string, data: {
    name: string;
    packageId: string;
    academicYearId: string;
    semesterId: string;
    startTime: string;
    endTime: string;
    duration: number;
    isRandom: boolean;
    proctorIds?: string[];
    rombelIds: string[];
}) {
    try {
        const { rombelIds, proctorIds, ...sessionData } = data

        // delete existing rombels
        await prisma.exam_session_rombel.deleteMany({
            where: { sessionId: id }
        })

        const sess = await prisma.exam_session.update({
            where: { id },
            data: {
                ...sessionData,
                proctor1Id: proctorIds && proctorIds.length > 0 ? proctorIds[0] : null,
                proctor2Id: proctorIds && proctorIds.length > 1 ? proctorIds[1] : null,
                academicYearId: data.academicYearId,
                startTime: new Date(data.startTime),
                endTime: new Date(data.endTime),
                rombels: {
                    create: rombelIds.map(rid => ({ rombelId: rid }))
                }
            }
        })
        revalidatePath("/dashboard/academic/assessment")
        return { success: true, id: sess.id }
    } catch (e: any) {
        return { success: false, error: e.message }
    }
}

export async function duplicateSession(id: string) {
    try {
        const source = await prisma.exam_session.findUnique({
            where: { id },
            include: { rombels: true }
        })

        if (!source) return { success: false, error: "Sesi sumber tidak ditemukan" }

        const { id: _, status, ...data } = source as any

        const newSess = await prisma.exam_session.create({
            data: {
                ...data,
                name: `${data.name} (Copy)`,
                status: 'CREATED',
                startTime: new Date(source.startTime),
                endTime: new Date(source.endTime),
                rombels: {
                    create: source.rombels.map((r: any) => ({ rombelId: r.rombelId }))
                }
            }
        })

        revalidatePath("/dashboard/academic/assessment")
        return { success: true, id: newSess.id }
    } catch (e: any) {
        return { success: false, error: e.message }
    }
}

export async function deleteSession(id: string) {
    try {
        const p = prisma as any

        // Check if session is running
        const session = await p.exam_session.findUnique({
            where: { id },
            select: { status: true }
        })

        if (session?.status === 'RUNNING') {
            return { success: false, error: "Sesi yang sedang berjalan tidak dapat dihapus. Silakan selesaikan atau hentikan sesi terlebih dahulu." }
        }

        // Manually delete related data to ensure clean cascading
        const participations = await p.exam_participation.findMany({
            where: { sessionId: id },
            select: { id: true, selfieUrl: true }
        })
        const partIds = participations.map((p: any) => p.id)

        if (partIds.length > 0) {
            const answers = await p.student_answer.findMany({
                where: { participationId: { in: partIds } },
                select: { mediaUrl: true }
            })

            // Delete answer media
            answers.forEach((ans: any) => {
                if (ans.mediaUrl) {
                    const filePath = path.join(process.cwd(), 'public', ans.mediaUrl)
                    if (fs.existsSync(filePath)) fs.unlinkSync(filePath)
                }
            })

            await p.student_answer.deleteMany({
                where: { participationId: { in: partIds } }
            })
        }

        // Delete selfie media
        participations.forEach((part: any) => {
            if (part.selfieUrl) {
                const filePath = path.join(process.cwd(), 'public', part.selfieUrl)
                if (fs.existsSync(filePath)) fs.unlinkSync(filePath)
            }
        })

        await p.exam_participation.deleteMany({
            where: { sessionId: id }
        })

        await p.exam_session_rombel.deleteMany({
            where: { sessionId: id }
        })

        await p.exam_session.delete({ where: { id } })
        revalidatePath("/dashboard/academic/assessment")
        return { success: true }
    } catch (e: any) {
        console.error("Delete Session Error:", e)
        return { success: false, error: e.message }
    }
}

export async function bulkDeleteSessions(ids: string[]) {
    try {
        const p = prisma as any

        // Check if any session is running
        const running = await p.exam_session.findMany({
            where: { id: { in: ids }, status: 'RUNNING' },
            select: { name: true }
        })

        if (running.length > 0) {
            return {
                success: false,
                error: `Gagal menghapus. Sesi "${running[0].name}" (dan mungkin lainnya) sedang berjalan.`
            }
        }

        // 1. Collect and delete media files
        const participations = await p.exam_participation.findMany({
            where: { sessionId: { in: ids } },
            select: { id: true, selfieUrl: true }
        })
        const partIds = participations.map((p: any) => p.id)

        if (partIds.length > 0) {
            const answers = await p.student_answer.findMany({
                where: { participationId: { in: partIds } },
                select: { mediaUrl: true }
            })

            // Delete answer media
            answers.forEach((ans: any) => {
                if (ans.mediaUrl) {
                    const filePath = path.join(process.cwd(), 'public', ans.mediaUrl)
                    if (fs.existsSync(filePath)) fs.unlinkSync(filePath)
                }
            })

            // Delete selfie media
            participations.forEach((part: any) => {
                if (part.selfieUrl) {
                    const filePath = path.join(process.cwd(), 'public', part.selfieUrl)
                    if (fs.existsSync(filePath)) fs.unlinkSync(filePath)
                }
            })

            // 2. Student Answers
            await p.student_answer.deleteMany({
                where: { participationId: { in: partIds } }
            })
        }

        // 3. Participations
        await p.exam_participation.deleteMany({
            where: { sessionId: { in: ids } }
        })

        // 4. Session Rombels
        await p.exam_session_rombel.deleteMany({
            where: { sessionId: { in: ids } }
        })

        // 5. Sessions
        await p.exam_session.deleteMany({
            where: { id: { in: ids } }
        })

        revalidatePath("/dashboard/academic/assessment")
        return { success: true }
    } catch (e: any) {
        console.error("Bulk Delete Sessions Error:", e)
        return { success: false, error: e.message }
    }
}

// --- Monitoring & Manual Session Control ---

export async function startSession(id: string) {
    try {
        await prisma.exam_session.update({
            where: { id },
            data: { status: 'RUNNING' }
        })
        revalidatePath("/dashboard/academic/assessment")
        return { success: true }
    } catch (e: any) {
        return { success: false, error: e.message }
    }
}

export async function reopenSession(id: string) {
    try {
        await prisma.exam_session.update({
            where: { id },
            data: { status: 'CREATED' }
        })
        revalidatePath("/dashboard/academic/assessment")
        return { success: true }
    } catch (e: any) {
        return { success: false, error: e.message }
    }
}

export async function stopSession(id: string) {
    try {
        const session = await prisma.exam_session.findUnique({
            where: { id },
            include: { participations: true }
        })

        if (!session) return { success: false, error: 'Sesi tidak ditemukan' }
        
        // Update to CLOSED instead of COMPLETED for consistency with the UI filter logic if needed, 
        // but but CLOSED/COMPLETED are usually treated same.
        await prisma.exam_session.update({
            where: { id },
            data: { status: 'CLOSED' }
        })

        revalidatePath("/dashboard/academic/assessment")
        return { success: true }
    } catch (e: any) {
        return { success: false, error: e.message }
    }
}

export async function getMonitoringData(sessionId: string) {
    const session = await prisma.exam_session.findUnique({
        where: { id: sessionId },
        include: {
            semester: true,
            rombels: {
                include: {
                    rombel: {
                        include: {
                            major: true,
                            student: {
                                select: { id: true, name: true, nis: true, photo: true }
                            }
                        }
                    }
                }
            },
            package: {
                include: {
                    subject: true,
                    questions: true
                }
            },
            participations: {
                select: {
                    id: true,
                    studentId: true,
                    status: true,
                    startedAt: true,
                    finishedAt: true,
                    lastActive: true,
                    score: true,
                    tabFocusCount: true,
                    resetCount: true,
                    isBlocked: true,
                    selfieUrl: true,
                    answers: {
                        select: {
                            questionId: true,
                            answerText: true,
                            isCorrect: true,
                            score: true,
                            question: {
                                select: { type: true, weight: true }
                            }
                        }
                    }
                }
            }
        }
    })

    if (!session) return null;

    // Recalculate scores for live view consistency
    const pkg = session.package;
    const pgQuestions = pkg.questions.filter((q: any) => q.type === 'PG');
    const essayQuestions = pkg.questions.filter((q: any) => q.type !== 'PG');
    const pgMax = pgQuestions.reduce((sum: number, q: any) => sum + (q.weight || 1), 0);
    const essayMax = essayQuestions.reduce((sum: number, q: any) => sum + (q.weight || 1), 0);

    const pgWeightVal = pkg.pgWeight ?? 100;
    const essayWeightVal = pkg.essayWeight ?? 0;

    session.participations = session.participations.map((p: any) => {
        const pgEarned = p.answers.filter((a: any) => a.question.type === 'PG').reduce((sum: number, a: any) => {
            // Robust on-the-fly correctness check
            let correctText = (a.question.correctAnswer || '').trim().toUpperCase();
            const parsedIdx = parseInt(correctText, 10);
            if (!isNaN(parsedIdx)) {
                correctText = String.fromCharCode(65 + parsedIdx);
            }
            const studentAnsText = (a.answerText || '').trim().toUpperCase();
            const isCorrect = correctText === studentAnsText;

            return sum + (isCorrect ? (a.question.weight || 1) : 0);
        }, 0);

        const essayEarned = p.answers.filter((a: any) => a.question.type !== 'PG').reduce((sum: number, a: any) => sum + (a.score || 0), 0);

        const rawPg = pgMax > 0 ? (pgEarned / pgMax) * 100 : 0;
        const rawEssay = essayMax > 0 ? (essayEarned / essayMax) * 100 : 0;

        const recalculatedScore = (rawPg * (pgWeightVal / 100)) + (rawEssay * (essayWeightVal / 100));

        return {
            ...p,
            score: recalculatedScore
        };
    }) as any;

    return session;
}


export async function resetStudentExam(participationId: string) {
    try {
        const participation = await prisma.exam_participation.findUnique({
            where: { id: participationId },
            select: { sessionId: true }
        })

        await prisma.exam_participation.update({
            where: { id: participationId },
            data: {
                status: 'STARTED',
                startedAt: new Date(),
                resetCount: { increment: 1 },
                score: null,
                finishedAt: null
            }
        })

        const answers = await prisma.student_answer.findMany({
            where: { participationId },
            select: { mediaUrl: true }
        })

        answers.forEach((ans: any) => {
            if (ans.mediaUrl) {
                const filePath = path.join(process.cwd(), 'public', ans.mediaUrl)
                if (fs.existsSync(filePath)) fs.unlinkSync(filePath)
            }
        })

        await prisma.student_answer.deleteMany({
            where: { participationId }
        })

        revalidatePath("/dashboard/academic/assessment/monitoring")
        revalidatePath("/mobile-siswa/ujian/dashboard")
        if (participation) {
            revalidatePath(`/mobile-siswa/ujian/sesi/${participation.sessionId}`)
        }

        return { success: true }
    } catch (e: any) {
        return { success: false, error: e.message }
    }
}

export async function permitLateStudent(sessionId: string, studentId: string) {
    try {
        await prisma.exam_participation.create({
            data: {
                sessionId,
                studentId,
                status: 'STARTED',
                startedAt: new Date(),
                lastActive: new Date()
            }
        })
        revalidatePath("/dashboard/academic/assessment/monitoring")
        return { success: true }
    } catch (e: any) {
        return { success: false, error: e.message }
    }
}

export async function permitAllLateStudents(sessionId: string) {
    try {
        const session = await prisma.exam_session.findUnique({
            where: { id: sessionId },
            include: {
                rombels: {
                    include: {
                        rombel: {
                            include: {
                                student: {
                                    select: { id: true }
                                }
                            }
                        }
                    }
                },
                participations: {
                    select: { studentId: true }
                }
            }
        });

        if (!session) return { success: false, error: "Sesi tidak ditemukan" };

        const participatingStudentIds = new Set(session.participations.map(p => p.studentId));
        const allStudentsInRombels = session.rombels.flatMap(r => r.rombel.student);
        const studentsToCreate = allStudentsInRombels.filter(s => !participatingStudentIds.has(s.id));

        if (studentsToCreate.length === 0) {
            return { success: true, message: "Semua siswa sudah mulai atau sudah memiliki akses." };
        }

        await prisma.exam_participation.createMany({
            data: studentsToCreate.map(s => ({
                sessionId,
                studentId: s.id,
                status: 'STARTED',
                startedAt: new Date(),
                lastActive: new Date()
            }))
        });

        revalidatePath("/dashboard/academic/assessment/monitoring")
        return { success: true, count: studentsToCreate.length }
    } catch (e: any) {
        return { success: false, error: e.message }
    }
}



export async function toggleBlockStudent(participationId: string, block: boolean) {
    try {
        await prisma.exam_participation.update({
            where: { id: participationId },
            data: { isBlocked: block }
        })
        revalidatePath("/dashboard/academic/assessment/monitoring")
        return { success: true }
    } catch (e: any) {
        return { success: false, error: e.message }
    }
}

export async function calculateParticipationScore(participationId: string) {
    const p = prisma as any;
    const participation = await p.exam_participation.findUnique({
        where: { id: participationId },
        include: {
            answers: { include: { question: true } },
            session: { include: { package: { include: { questions: true } } } }
        }
    });

    if (!participation) return 0;

    const pkg = participation.session.package;
    const allQuestions = pkg.questions;

    // Separate PG and Essay questions
    const pgQuestions = allQuestions.filter((q: any) => q.type === 'PG');
    const essayQuestions = allQuestions.filter((q: any) => q.type !== 'PG');

    // Calculate Max Points for each category
    let pgMax = 0;
    for (const q of pgQuestions) pgMax += q.weight || 1;

    let essayMax = 0;
    for (const q of essayQuestions) essayMax += q.weight || 1;

    // Calculate Earned Points for each category
    let pgEarned = 0;
    let essayEarned = 0;

    for (const ans of participation.answers) {
        if (ans.question.type === 'PG') {
            // Robust on-the-fly correctness check
            let correctText = (ans.question.correctAnswer || '').trim().toUpperCase();
            const parsedIdx = parseInt(correctText, 10);
            if (!isNaN(parsedIdx)) {
                correctText = String.fromCharCode(65 + parsedIdx);
            }
            const studentAnsText = (ans.answerText || '').trim().toUpperCase();
            const isCorrect = correctText === studentAnsText;
            
            pgEarned += (isCorrect ? (ans.question.weight || 1) : 0);
        } else {
            essayEarned += ans.score || 0;
        }
    }

    // Formulas: (earned / max) * 100
    const rawPg = pgMax > 0 ? (pgEarned / pgMax) * 100 : 0;
    const rawEssay = essayMax > 0 ? (essayEarned / essayMax) * 100 : 0;

    // Use weights strictly from the package
    const pgWeightVal = pkg.pgWeight ?? 100;
    const essayWeightVal = pkg.essayWeight ?? 0;

    // Strict additive formula as requested: (Raw % * weight / 100) + (Raw % * weight / 100)
    // This allows PG=70 and Essay=30 to sum to 100 correctly.
    const finalScore = (rawPg * (pgWeightVal / 100)) + (rawEssay * (essayWeightVal / 100));

    await p.exam_participation.update({
        where: { id: participationId },
        data: { score: finalScore }
    });

    return finalScore;
}

export async function publishExamResult(participationId: string) {
    try {
        await calculateParticipationScore(participationId);
        const { triggerExamResultNotification } = await import("@/lib/whatsapp");
        await triggerExamResultNotification(participationId);
        return { success: true };
    } catch (e: any) {
        return { success: false, error: e.message };
    }
}

export async function forceFinishExam(participationId: string) {
    try {
        const participation = await prisma.exam_participation.findUnique({
            where: { id: participationId },
            include: {
                answers: true,
                session: {
                    include: {
                        package: {
                            include: {
                                questions: true
                            }
                        }
                    }
                }
            }
        })

        if (!participation) return { success: false, error: 'Data tidak ditemukan' }
        if (participation.status === 'SUBMITTED') return { success: true }

        const allQuestions = participation.session.package.questions
        const pgQuestions = allQuestions.filter(q => q.type === 'PG')

        // Auto-grade existing PG answers
        for (const q of pgQuestions) {
            const studentAns = participation.answers.find(a => a.questionId === q.id)
            if (studentAns) {
                let correctText = (q.correctAnswer || '').trim().toUpperCase()
                const parsedIdx = parseInt(correctText, 10)
                if (!isNaN(parsedIdx)) {
                    correctText = String.fromCharCode(65 + parsedIdx)
                }

                const answerText = (studentAns.answerText || '').trim().toUpperCase()

                const isCorrect = correctText === answerText

                await prisma.student_answer.update({
                    where: { id: studentAns.id },
                    data: {
                        isCorrect,
                        score: isCorrect ? (q.weight || 1) : 0
                    }
                })
            }
        }

        // Recalculate everything (including 0 for uncorrected essays)
        await calculateParticipationScore(participationId);

        await prisma.exam_participation.update({
            where: { id: participationId },
            data: {
                status: 'SUBMITTED',
                finishedAt: new Date()
            }
        })

        revalidatePath("/dashboard/academic/assessment/monitoring")
        return { success: true }
    } catch (e: any) {
        return { success: false, error: e.message }
    }
}

export async function deleteQuestion(id: string, packageId: string) {
    try {
        const p = prisma as any

        // 1. Delete Student Answer Media
        const answers = await p.student_answer.findMany({
            where: { questionId: id },
            select: { mediaUrl: true }
        })

        answers.forEach((ans: any) => {
            if (ans.mediaUrl) {
                const filePath = path.join(process.cwd(), 'public', ans.mediaUrl)
                if (fs.existsSync(filePath)) fs.unlinkSync(filePath)
            }
        })

        await p.student_answer.deleteMany({
            where: { questionId: id }
        })

        // 2. Delete Question Media
        const question = await p.question.findUnique({
            where: { id },
            select: { mediaUrl: true }
        })

        if (question?.mediaUrl) {
            const filePath = path.join(process.cwd(), 'public', question.mediaUrl)
            if (fs.existsSync(filePath)) fs.unlinkSync(filePath)
        }

        await p.question.delete({ where: { id } })
        revalidatePath(`/dashboard/academic/assessment/packages/edit/${packageId}`)
        return { success: true }
    } catch (e: any) {
        console.error("Delete Question Error:", e)
        return { success: false, error: e.message }
    }
}

export async function getSessionForTaking(sessionId: string) {
    return await prisma.exam_session.findUnique({
        where: { id: sessionId },
        include: {
            rombels: true,
            package: {
                include: {
                    questions: {
                        orderBy: { order: 'asc' }
                    }
                }
            }
        }
    })
}

export async function saveParticipation(sessionId: string, studentId: string) {
    try {
        const p = await prisma.exam_participation.upsert({
            where: {
                sessionId_studentId: { sessionId, studentId }
            },
            create: { sessionId, studentId, status: 'STARTED' },
            update: { lastActive: new Date() }
        })
        return { success: true, id: p.id }
    } catch (e: any) {
        return { success: false, error: e.message }
    }
}

export async function submitExam(participationId: string, answers: any[]) {
    try {
        await prisma.$transaction([
            prisma.student_answer.deleteMany({ where: { participationId } }),
            ...answers.map(ans => prisma.student_answer.create({
                data: {
                    participationId,
                    questionId: ans.questionId,
                    answerText: ans.answerText,
                    mediaUrl: ans.mediaUrl,
                    score: 0 // In real app, AI grade here
                }
            })),
            prisma.exam_participation.update({
                where: { id: participationId },
                data: { status: 'SUBMITTED', finishedAt: new Date() }
            })
        ])
        return { success: true }
    } catch (e: any) {
        return { success: false, error: e.message }
    }
}

export async function updateHeartbeat(participationId: string, isFocusLost: boolean = false) {
    try {
        let participation = await prisma.exam_participation.update({
            where: { id: participationId },
            include: { student: true },
            data: {
                lastActive: new Date(),
                tabFocusCount: isFocusLost ? { increment: 1 } : undefined
            }
        })

        // Auto block if focus lost > 3
        if (participation.tabFocusCount > 3 && !participation.isBlocked) {
            participation = await prisma.exam_participation.update({
                where: { id: participationId },
                data: { isBlocked: true },
                include: { student: true }
            })
        }

        // Update user activity for login lock
        await (prisma as any).user.update({
            where: { id: participation.student.userId },
            data: { lastActive: new Date() }
        })

        return {
            success: true,
            isBlocked: participation.isBlocked,
            tabFocusCount: participation.tabFocusCount
        }
    } catch (e: any) {
        return { success: false, error: e.message }
    }
}

export async function simulateExamSession() {
    try {
        // 1. Get prerequisites
        const academicYear = await prisma.academicyear.findFirst({ where: { isActive: true } })
        const semester = await prisma.semester.findFirst({ where: { isActive: true } })
        if (!academicYear || !semester) return { success: false, error: 'Tahun ajaran atau semester aktif tidak ditemukan.' }

        // 2. Get or create an exam package for simulation
        let pkg = await (prisma as any).exam_package.findFirst({
            where: { title: { contains: 'Simulasi' } }
        })

        if (!pkg) {
            // Use any available package with questions
            pkg = await (prisma as any).exam_package.findFirst({
                where: { status: 'READY' },
                include: { _count: { select: { questions: true } } }
            })
        }

        if (!pkg) {
            // Find first teacher
            const teacher = await prisma.teacher.findFirst()
            const subject = await prisma.subject.findFirst()
            if (!teacher || !subject) return { success: false, error: 'Guru atau mata pelajaran tidak ditemukan.' }

            const smk = await prisma.schoollevel.findFirst({ where: { name: 'SMK' } })
            pkg = await (prisma as any).exam_package.create({
                data: {
                    title: 'Simulasi Ujian Online - Test',
                    description: 'Paket simulasi untuk testing monitoring.',
                    subjectId: subject.id,
                    teacherId: teacher.id,
                    schoolLevelId: smk?.id,
                    grade: 'X',
                    academicYearId: academicYear.id,
                    semesterId: semester.id,
                    passingGrade: 75,
                    status: 'READY',
                }
            })
        }

        // 3. Get ALL SMK rombels that have students (regardless of semester)
        const allRombels = await prisma.rombel.findMany({
            include: {
                student: { select: { id: true, name: true } },
                Renamedclass: { include: { schoolLevel: true } }
            }
        })

        // Filter only SMK rombels with at least 1 student
        const smkRombels = allRombels.filter(r =>
            r.Renamedclass?.schoolLevel?.name === 'SMK' && r.student.length > 0
        )

        if (smkRombels.length === 0) return { success: false, error: 'Tidak ada rombel SMK dengan siswa.' }

        // 4. Delete any existing simulation session to avoid duplicates
        await prisma.exam_session.deleteMany({
            where: { name: { contains: '[SIMULASI]' } }
        })

        // 5. Create exam session (RUNNING, starts now, ends in 2 hours)
        const now = new Date()
        const endTime = new Date(now.getTime() + 2 * 60 * 60 * 1000)

        const session = await prisma.exam_session.create({
            data: {
                name: '[SIMULASI] Ujian Online Seluruh Kelas',
                packageId: pkg.id,
                academicYearId: academicYear.id,
                semesterId: semester.id,
                startTime: now,
                endTime: endTime,
                duration: 120,
                isRandom: true,
                status: 'RUNNING',
                rombels: {
                    create: smkRombels.map(r => ({ rombelId: r.id }))
                }
            }
        })

        // 6. Create exam_participation (STARTED) for every student in those rombels
        let participationCount = 0
        for (const rombel of smkRombels) {
            for (const student of rombel.student) {
                // Upsert so re-run is idempotent
                await prisma.exam_participation.upsert({
                    where: { sessionId_studentId: { sessionId: session.id, studentId: student.id } },
                    create: {
                        sessionId: session.id,
                        studentId: student.id,
                        status: 'STARTED',
                        startedAt: new Date(now.getTime() - Math.floor(Math.random() * 15 * 60 * 1000)),
                        lastActive: new Date(),
                        tabFocusCount: Math.floor(Math.random() * 5),
                        resetCount: 0,
                    },
                    update: { lastActive: new Date(), status: 'STARTED' }
                })
                participationCount++
            }
        }

        revalidatePath('/dashboard/academic/assessment')
        return {
            success: true,
            sessionId: session.id,
            message: `Simulasi dibuat: ${participationCount} siswa dari ${smkRombels.length} rombel sedang mengerjakan ujian.`
        }
    } catch (e: any) {
        return { success: false, error: e.message }
    }
}

export async function getStudentsForMonitoring() {
    const session = await auth()
    if (!session) return []

    // Safety check for role - optional but good
    return await prisma.student.findMany({
        include: {
            user: true,
            rombel: {
                include: {
                    major: true,
                    Renamedclass: true
                }
            }
        },
        orderBy: { name: 'asc' }
    })
}
export async function getExamResults() {
    const session = await auth()
    if (!session) return []

    const where: any = {}
    if (session.user.role === 'GURU' || session.user.role === 'WALIKELAS') {
        let teacher = await prisma.teacher.findUnique({
            where: { userId: session.user.id }
        })
        // Fallback constraint removed for strict teacher-userId mapping
        if (teacher) {
            where.session = { package: { teacherId: teacher.id } }
        } else {
            where.session = { package: { teacherId: 'none' } }
        }
    }

    const results = await prisma.exam_participation.findMany({
        where,
        include: {
            student: {
                include: {
                    rombel: {
                        include: {
                            Renamedclass: { include: { schoolLevel: true } },
                            major: true
                        }
                    }
                }
            },
            session: {
                include: {
                    package: {
                        include: {
                            subject: true,
                            questions: true,
                            semester: { include: { academicyear: true } }
                        }
                    }
                }
            },
            answers: {
                include: {
                    question: true
                }
            }
        },
        orderBy: { finishedAt: 'desc' }
    })

    // Pre-calculate Scaled PG and Essay scores
    return results.map((r: any) => {
        const allQuestions = r.session?.package?.questions || [];
        const pgQuestions = allQuestions.filter((q: any) => q.type === 'PG');
        const essayQuestions = allQuestions.filter((q: any) => q.type !== 'PG');

        const pgMax = pgQuestions.reduce((sum: number, q: any) => sum + (q.weight || 1), 0);
        const essayMax = essayQuestions.reduce((sum: number, q: any) => sum + (q.weight || 1), 0);

        // Re-calculate PG Earned using current weights + robust correctness check
        const pgEarned = (r.answers || []).filter((a: any) => a.question?.type === 'PG').reduce((sum: number, a: any) => {
            let correctText = (a.question?.correctAnswer || '').trim().toUpperCase();
            const parsedIdx = parseInt(correctText, 10);
            if (!isNaN(parsedIdx)) {
                correctText = String.fromCharCode(65 + parsedIdx);
            }
            const studentAnsText = (a.answerText || '').trim().toUpperCase();
            const isCorrect = correctText === studentAnsText;
            
            return sum + (isCorrect ? (a.question?.weight || 1) : 0);
        }, 0);

        const essayEarned = (r.answers || []).filter((a: any) => a.question?.type !== 'PG').reduce((sum: number, a: any) => sum + (a.score || 0), 0);

        const pgScore = pgMax > 0 ? (pgEarned / pgMax) * 100 : 0;
        const essayScore = essayMax > 0 ? (essayEarned / essayMax) * 100 : 0;

        // Calculate weighted score based on current package weights
        const pkg = r.session.package;
        const pgWeightVal = pkg.pgWeight ?? 100;
        const essayWeightVal = pkg.essayWeight ?? 0;

        // Strict additive formula: (PG_Raw * Weight/100) + (Essay_Raw * Weight/100)
        const recalculatedScore = (pgScore * (pgWeightVal / 100)) + (essayScore * (essayWeightVal / 100));

        return {
            ...r,
            pgScore,
            essayScore,
            score: recalculatedScore // Override the DB score with recalculated one for the view
        };
    });
}

export async function upsertStudentAnswerScore(participationId: string, questionId: string, score: number, feedback?: string) {
    try {
        const p = prisma as any;

        // Find if answer already exists
        const existing = await p.student_answer.findFirst({
            where: { participationId, questionId }
        });

        if (existing) {
            await p.student_answer.update({
                where: { id: existing.id },
                data: {
                    score,
                    aiFeedback: feedback || undefined
                }
            });
        } else {
            await p.student_answer.create({
                data: {
                    participationId,
                    questionId,
                    score,
                    answerText: "(Koreksi manual - Tidak dijawab siswa)",
                    aiFeedback: feedback
                }
            });
        }

        // Recalculate participation total score
        const updatedScore = await calculateParticipationScore(participationId);

        return { success: true, score: updatedScore };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

export async function updateStudentAnswerScore(answerId: string, score: number) {
    try {
        const answer = await prisma.student_answer.update({
            where: { id: answerId },
            data: { score },
            include: { participation: true }
        });

        // Whenever an answer score is updated (e.g., Essay graded), recalculate the final score
        await calculateParticipationScore(answer.participationId);

        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}
export async function getGradingData(participationId: string) {
    if (!participationId) return null;
    const p = prisma as any;

    try {
        // Single optimized query with nested includes (Inner Join pattern in Prisma)
        const current = await p.exam_participation.findUnique({
            where: { id: participationId },
            include: {
                student: true,
                answers: {
                    include: {
                        question: true
                    }
                },
                session: {
                    include: {
                        package: {
                            include: {
                                questions: { orderBy: { order: 'asc' } },
                                subject: true,
                            }
                        },
                        // Fetch all students in the same session in one go
                        participations: {
                            select: {
                                id: true,
                                status: true,
                                score: true,
                                answers: {
                                    select: {
                                        score: true,
                                        aiFeedback: true,
                                        question: {
                                            select: {
                                                type: true
                                            }
                                        }
                                    }
                                },
                                student: {
                                    select: {
                                        id: true,
                                        name: true,
                                        nis: true
                                    }
                                }
                            },
                            orderBy: { student: { name: 'asc' } }
                        }
                    }
                }
            }
        });

        if (!current) return null;

        // Sibling data is now part of the nested session object
        const siblings = current.session?.participations || [];

        return { current, siblings };
    } catch (error) {
        console.error("Optimized Grading Data Fetch Error:", error);
        return null;
    }
}

export async function gradeWithAI(questionText: string, studentAnswer: string, maxScore: number) {
    try {
        if (!process.env.GEMINI_API_KEY) {
            return { success: false, error: "Gemini API Key belum disetel di .env" }
        }

        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        const model = genAI.getGenerativeModel({
            model: "gemini-flash-latest",
            generationConfig: {
                responseMimeType: "application/json",
            }
        });

        const prompt = `
            Andal adalah asisten guru profesional. Nilailah jawaban essay ini.
            PERTANYAAN: ${questionText}
            JAWABAN SISWA: ${studentAnswer}
            SKOR MAKSIMAL: ${maxScore}
            
            Format JSON:
            {
              "score": number,
              "feedback": "string"
            }
        `;

        const result = await model.generateContent(prompt);
        const responseText = result.response.text();
        const data = JSON.parse(responseText);

        return {
            success: true,
            score: typeof data.score === 'number' ? data.score : 0,
            feedback: data.feedback || "Tidak ada feedback."
        };

    } catch (error: any) {
        console.error("Gemini Grading Error:", error);
        if (error.message?.includes("429")) {
            return {
                success: false,
                error: "Quota Habis (429). Google membatasi akun gratis hanya 20x per hari. Silakan coba lagi besok atau gunakan API Key lain."
            };
        }
        return { success: false, error: error.message };
    }
}

export async function gradeBulkWithAI(items: { questionId: string, questionText: string, studentAnswer: string, maxScore: number }[]) {
    try {
        if (!process.env.GEMINI_API_KEY) {
            return { success: false, error: "Gemini API Key belum disetel di .env" }
        }

        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        const model = genAI.getGenerativeModel({
            model: "gemini-flash-latest",
            generationConfig: {
                responseMimeType: "application/json",
            }
        });

        const prompt = `
            Tugas: Nilai daftar jawaban essay ini.
            FORMAT DATA: ${JSON.stringify(items.map(i => ({ id: i.questionId, q: i.questionText, a: i.studentAnswer, max: i.maxScore })))}
            FORMAT OUTPUT (JSON Array): [{"id": "...", "score": 0, "feedback": "..."}]
        `;

        const result = await model.generateContent(prompt);
        const responseText = result.response.text();
        const data = JSON.parse(responseText);

        return {
            success: true,
            results: Array.isArray(data) ? data : []
        };

    } catch (error: any) {
        console.error("Gemini Bulk Grading Error:", error);
        if (error.message?.includes("429")) {
            return {
                success: false,
                error: "Quota Habis (429). Limit harian Google tercapai. Silakan coba lagi besok atau ganti API Key."
            };
        }
        return { success: false, error: error.message };
    }
}

export async function gradeWithGroq(questionText: string, studentAnswer: string, maxScore: number) {
    try {
        if (!process.env.GROQ_API_KEY) {
            return { success: false, error: "Groq API Key belum disetel di .env" }
        }

        const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

        const prompt = `
            Anda adalah asisten guru profesional. Nilailah jawaban essay ini secara objektif. 
            PERTANYAAN: ${questionText}
            JAWABAN SISWA: ${studentAnswer}
            SKOR MAKSIMAL: ${maxScore}
            
            Berikan penilaian dalam format JSON sebagai berikut:
            {
              "score": number (antara 0 sampai ${maxScore}),
              "feedback": "penjelasan singkat bahasa indonesia"
            }
        `;

        const completion = await groq.chat.completions.create({
            messages: [{ role: "user", content: prompt }],
            model: "llama-3.3-70b-versatile",
            response_format: { type: "json_object" }
        });

        const data = JSON.parse(completion.choices[0]?.message?.content || "{}");

        return {
            success: true,
            score: typeof data.score === 'number' ? data.score : 0,
            feedback: data.feedback || "Tidak ada feedback."
        };

    } catch (error: any) {
        console.error("Groq Grading Error:", error);
        return { success: false, error: error.message };
    }
}

export async function gradeBulkWithGroq(items: { questionId: string, questionText: string, studentAnswer: string, maxScore: number }[]) {
    try {
        if (!process.env.GROQ_API_KEY) {
            return { success: false, error: "Groq API Key belum disetel di .env" }
        }

        const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

        const prompt = `
            Tugas: Nilai daftar jawaban essay ini secara objektif.
            DATA: ${JSON.stringify(items.map(i => ({ id: i.questionId, q: i.questionText, a: i.studentAnswer, max: i.maxScore })))}
            
            Format Output (JSON): 
            {
              "results": [
                {
                  "id": "string",
                  "score": number,
                  "feedback": "string"
                }
              ]
            }
        `;

        const completion = await groq.chat.completions.create({
            messages: [{ role: "user", content: prompt }],
            model: "llama-3.3-70b-versatile",
            response_format: { type: "json_object" }
        });

        const data = JSON.parse(completion.choices[0]?.message?.content || "{}");
        const results = Array.isArray(data.results) ? data.results : [];

        return {
            success: true,
            results: results
        };

    } catch (error: any) {
        console.error("Groq Bulk Grading Error:", error);
        return { success: false, error: error.message };
    }
}

export async function deleteParticipation(id: string) {
    try {
        const p = prisma as any;

        // 1. Collect and delete media files
        const participation = await p.exam_participation.findUnique({
            where: { id },
            select: { selfieUrl: true }
        });

        if (participation) {
            // Delete student answer media
            const answers = await p.student_answer.findMany({
                where: { participationId: id },
                select: { mediaUrl: true }
            });

            answers.forEach((ans: any) => {
                if (ans.mediaUrl) {
                    const filePath = path.join(process.cwd(), 'public', ans.mediaUrl);
                    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
                }
            });

            // Delete selfie
            if (participation.selfieUrl) {
                const selfiePath = path.join(process.cwd(), 'public', participation.selfieUrl);
                if (fs.existsSync(selfiePath)) fs.unlinkSync(selfiePath);
            }
        }

        await p.student_answer.deleteMany({ where: { participationId: id } });
        await p.exam_participation.delete({ where: { id } });

        revalidatePath("/dashboard/academic/assessment");
        return { success: true };
    } catch (e: any) {
        console.error("Delete Participation Error:", e);
        return { success: false, error: e.message };
    }
}

export async function bulkDeleteParticipations(ids: string[]) {
    try {
        const p = prisma as any;

        // 1. Collect and delete media files for all participations
        const participations = await p.exam_participation.findMany({
            where: { id: { in: ids } },
            select: { id: true, selfieUrl: true }
        });

        if (participations.length > 0) {
            const answers = await p.student_answer.findMany({
                where: { participationId: { in: ids } },
                select: { mediaUrl: true }
            });

            // Delete answer media
            answers.forEach((ans: any) => {
                if (ans.mediaUrl) {
                    const filePath = path.join(process.cwd(), 'public', ans.mediaUrl);
                    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
                }
            });

            // Delete selfies
            participations.forEach((part: any) => {
                if (part.selfieUrl) {
                    const selfiePath = path.join(process.cwd(), 'public', part.selfieUrl);
                    if (fs.existsSync(selfiePath)) fs.unlinkSync(selfiePath);
                }
            });

            // 2. Delete database records
            await p.student_answer.deleteMany({
                where: { participationId: { in: ids } }
            });
        }

        await p.exam_participation.deleteMany({
            where: { id: { in: ids } }
        });

        revalidatePath("/dashboard/academic/assessment");
        return { success: true };
    } catch (error: any) {
        console.error("Bulk Delete Participations Error:", error);
        return { success: false, error: error.message };
    }
}

export async function bulkGradeParticipations(participationIds: string[], agent: 'gemini' | 'groq' = 'gemini') {
    try {
        const p = prisma as any;
        let count = 0;

        for (const pid of participationIds) {
            const participation = await p.exam_participation.findUnique({
                where: { id: pid },
                include: {
                    answers: { 
                        include: { question: true },
                        where: { question: { type: 'ESSAY' } }
                    },
                }
            });

            if (!participation || participation.answers.length === 0) continue;

            // Only grade those not yet graded or with score 0
            const itemsToGrade = participation.answers
                .filter((a: any) => a.answerText && a.answerText.trim() !== "")
                .map((a: any) => ({
                    questionId: a.questionId,
                    questionText: a.question.text,
                    studentAnswer: a.answerText,
                    maxScore: a.question.weight || 10
                }));

            if (itemsToGrade.length === 0) continue;

            const result = agent === 'gemini'
                ? await gradeBulkWithAI(itemsToGrade)
                : await gradeBulkWithGroq(itemsToGrade);

            if (result.success && result.results) {
                for (const res of result.results) {
                    await p.student_answer.update({
                        where: { 
                            participationId_questionId: { 
                                participationId: pid, 
                                questionId: res.id 
                            } 
                        },
                        data: { score: res.score, aiFeedback: res.feedback }
                    });
                }
                await calculateParticipationScore(pid);
                count++;
            }
        }

        revalidatePath("/dashboard/academic/assessment");
        return { success: true, count };
    } catch (error: any) {
        console.error("Bulk AI Grading Error:", error);
        return { success: false, error: error.message };
    }
}

