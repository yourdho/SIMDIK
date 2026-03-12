'use server'

import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { syncSessionStatuses } from "../../dashboard/academic/assessment/actions"

const UJIAN_SESSION_COOKIE = 'ujian_student_id'

export async function getUjianStudent() {
    const session = await auth()
    if (!session?.user || session.user.role !== 'SISWA') return null;

    const user = await prisma.user.findUnique({
        where: { id: session.user.id },
        include: {
            student: {
                include: {
                    rombel: { include: { Renamedclass: true } }
                }
            }
        }
    })
    return user?.student || null
}



// 2. Ambil sesi ujian yang tersedia (UPCOMING / RUNNING) sesuai rombel siswa
export async function getAvailableSessions() {
    const student = await getUjianStudent()
    if (!student) return []

    const now = new Date()
    await syncSessionStatuses()

    const sessions = await prisma.exam_session.findMany({
        where: {
            status: { in: ['UPCOMING', 'RUNNING', 'READY', 'SIAP', 'CREATED'] },
            rombels: {
                some: { rombelId: student.rombelId }
            }
        },
        include: {
            package: {
                include: { subject: true }
            },
            rombels: true,
            participations: {
                where: { studentId: student.id }
            }
        },
        orderBy: { startTime: 'asc' }
    })

    return sessions.map(s => {
        const participation = s.participations[0] || null
        const isSubmitted = participation?.status === 'SUBMITTED'
        
        const startTime = new Date(s.startTime)
        const endTime = new Date(s.endTime)
        const lateThreshold = new Date(startTime.getTime() + 15 * 60 * 1000) // 15 mins grace
        
        const isTooEarly = now < startTime
        const isTooLate = now > lateThreshold
        const isWindowOpen = now >= startTime && now <= endTime

        // Can enter for the first time only if within grace period
        const canStartNew = !isTooLate && (s.status === 'RUNNING' || now >= startTime)
        
        return {
            ...s,
            participation,
            isSubmitted,
            isLate: now > startTime,
            isTooLate,
            isTooEarly,
            canEnter: !isSubmitted &&
                (participation || canStartNew) &&
                (now < endTime)
        }
    })
}

// 2b. Ambil riwayat hasil ujian (SUBMITTED) pada semester aktif
export async function getHistorySessions() {
    const student = await getUjianStudent()
    if (!student) return []

    return prisma.exam_participation.findMany({
        where: {
            studentId: student.id,
            status: 'SUBMITTED',
            session: {
                semester: { isActive: true }
            }
        },
        include: {
            session: {
                include: {
                    package: {
                        include: { subject: true }
                    }
                }
            }
        },
        orderBy: { finishedAt: 'desc' }
    })
}

// 3. Masuk ke sesi ujian – buat or get participation
export async function enterSession(sessionId: string, selfieUrl?: string) {
    const student = await getUjianStudent()
    if (!student) return { error: 'Tidak terautentikasi' }

    const session = await prisma.exam_session.findUnique({
        where: { id: sessionId },
        include: {
            rombels: true
        }
    })

    if (!session) return { error: 'Sesi tidak ditemukan' }
    if (!['RUNNING', 'UPCOMING'].includes(session.status)) return { error: 'Sesi tidak aktif' }

    // Cek rombel
    const allowed = session.rombels.some(r => r.rombelId === student.rombelId)
    if (!allowed) return { error: 'Kamu tidak terdaftar di sesi ini' }

    const existingParticipation = await prisma.exam_participation.findUnique({
        where: { sessionId_studentId: { sessionId, studentId: student.id } }
    })

    const startTime = new Date(session.startTime)
    const lateThreshold = new Date(startTime.getTime() + 15 * 60 * 1000)
    const now = new Date()

    // 1. Check Too Early
    if (!existingParticipation && now < startTime && session.status !== 'RUNNING') {
        return { error: 'Ujian belum dimulai. Harap tunggu sesuai jadwal.' }
    }

    // 2. Check Too Late
    if (!existingParticipation && now > lateThreshold) {
        return { error: 'Waktu masuk ujian telah berakhir. Kamu terlambat lebih dari 15 menit dan tidak diizinkan memulai ujian ini.' }
    }

    // Upsert participation
    const participation = await prisma.exam_participation.upsert({
        where: { sessionId_studentId: { sessionId, studentId: student.id } },
        update: { lastActive: new Date(), ...(selfieUrl ? { selfieUrl } : {}) },
        create: {
            sessionId,
            studentId: student.id,
            status: 'STARTED',
            selfieUrl: selfieUrl || null
        }
    })

    return { success: true, participationId: participation.id }
}

// 4. Ambil soal ujian untuk sesi tertentu
export async function getSessionQuestions(sessionId: string, authenticatedStudentId?: string) {
    const studentId = authenticatedStudentId || (await getUjianStudent())?.id
    if (!studentId) return null

    // Run fetching session and participation in parallel to save time
    const [session, participation] = await Promise.all([
        prisma.exam_session.findUnique({
            where: { id: sessionId },
            select: {
                id: true,
                name: true,
                duration: true,
                endTime: true,
                status: true,
                isRandom: true,
                package: {
                    select: {
                        title: true,
                        questions: {
                            select: {
                                id: true,
                                text: true,
                                type: true,
                                options: true,
                                mediaUrl: true,
                                mediaType: true,
                                weight: true,
                                order: true
                            },
                            orderBy: { order: 'asc' }
                        }
                    }
                }
            }
        }),
        prisma.exam_participation.findUnique({
            where: { sessionId_studentId: { sessionId, studentId } },
            include: { answers: true }
        })
    ])

    if (!session || !participation) return null

    let questions = session.package.questions

    // Acak jika isRandom
    if (session.isRandom) {
        questions = [...questions].sort(() => Math.random() - 0.5)
    }

    return {
        session: {
            id: session.id,
            name: session.name,
            duration: session.duration,
            endTime: session.endTime,
            status: session.status,
            packageTitle: session.package.title
        },
        participation,
        questions,
        existingAnswers: participation.answers
    }
}

// 5. Simpan jawaban
export async function saveAnswer(sessionId: string, questionId: string, answerText: string) {
    const student = await getUjianStudent()
    if (!student) return { error: 'Tidak terautentikasi' }

    const participation = await prisma.exam_participation.findUnique({
        where: { sessionId_studentId: { sessionId, studentId: student.id } }
    })
    if (!participation || participation.status === 'SUBMITTED' || participation.isBlocked) return { error: 'Tidak dapat menyimpan jawaban' }

    // Dapatkan info soal (Hanya jika PG untuk grading live)
    const question = await prisma.question.findUnique({
        where: { id: questionId },
        select: { type: true, correctAnswer: true, weight: true }
    })

    let isCorrect = false
    let score = 0

    if (question?.type === 'PG') {
        let correctText = (question.correctAnswer || '').trim().toUpperCase()
        const parsedIdx = parseInt(correctText, 10)
        // If correctAnswer is stored as numeric index (0, 1, 2...) convert to A, B, C...
        if (!isNaN(parsedIdx)) {
            correctText = String.fromCharCode(65 + parsedIdx)
        }

        const ansText = (answerText || '').trim().toUpperCase()
        isCorrect = correctText === ansText
        if (isCorrect) score = question.weight || 1
    }

    await prisma.student_answer.upsert({
        where: {
            participationId_questionId: { participationId: participation.id, questionId }
        },
        update: { answerText, isCorrect, score },
        create: { participationId: participation.id, questionId, answerText, isCorrect, score }
    })

    // Update lastActive in both participation and user table
    await Promise.all([
        prisma.exam_participation.update({
            where: { id: participation.id },
            data: { lastActive: new Date() }
        }),
        prisma.user.update({
            where: { id: student.userId },
            data: { lastActive: new Date() }
        })
    ])

    return { success: true }
}

// 6. Submit ujian
export async function submitExam(sessionId: string) {
    const student = await getUjianStudent()
    if (!student) return { error: 'Tidak terautentikasi' }

    const participation = await prisma.exam_participation.findUnique({
        where: { sessionId_studentId: { sessionId, studentId: student.id } },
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

    if (!participation) return { error: 'Partisipasi tidak ditemukan' }
    if (participation.status === 'SUBMITTED') return { success: true, alreadySubmitted: true }
    if (participation.isBlocked) return { error: 'Ujian kamu sedang diblokir' }

    const allQuestions = participation.session.package.questions
    const pgQuestions = allQuestions.filter(q => q.type === 'PG')

    // Hitung skor PG otomatis
    let pgEarned = 0
    let pgMax = 0

    // Calculate total weight from ALL PG questions in package
    for (const q of pgQuestions) {
        pgMax += q.weight || 1
    }

    // Mark each answer as correct/incorrect and sum up matching weights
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

            if (isCorrect) {
                pgEarned += q.weight || 1
            }

            await prisma.student_answer.update({
                where: { id: studentAns.id },
                data: {
                    isCorrect: isCorrect,
                    score: isCorrect ? (q.weight || 1) : 0
                }
            })
        }
    }

    // Calculate initial Essay earned points (usually 0 at submission unless AI graded)
    const essayQuestions = allQuestions.filter(q => q.type !== 'PG')
    let essayEarned = 0
    let essayMax = 0
    for (const q of essayQuestions) {
        essayMax += q.weight || 1
        const studentAns = participation.answers.find(a => a.questionId === q.id)
        if (studentAns) {
            essayEarned += studentAns.score || 0
        }
    }

    const rawPg = pgMax > 0 ? (pgEarned / pgMax) * 100 : 0
    const rawEssay = essayMax > 0 ? (essayEarned / essayMax) * 100 : 0

    // Use weights from the package
    const pkg = participation.session.package
    const pgWeightVal = pkg.pgWeight ?? 100
    const essayWeightVal = pkg.essayWeight ?? 0

    // Strict additive formula as requested: (PG_Raw * Weight/100) + (Essay_Raw * Weight/100)
    const finalScore = (rawPg * (pgWeightVal / 100)) + (rawEssay * (essayWeightVal / 100));

    await prisma.exam_participation.update({
        where: { id: participation.id },
        data: {
            status: 'SUBMITTED',
            finishedAt: new Date(),
            score: finalScore
        }
    })

    return { success: true, score: finalScore }
}

export async function updateTabFocus(sessionId: string) {
    const student = await getUjianStudent()
    if (!student) return { error: 'Tidak terautentikasi' }

    const participation = await prisma.exam_participation.findUnique({
        where: { sessionId_studentId: { sessionId, studentId: student.id } }
    })
    if (!participation) return { error: 'Partisipasi tidak ditemukan' }

    const newCount = (participation.tabFocusCount || 0) + 1

    await Promise.all([
        prisma.exam_participation.update({
            where: { id: participation.id },
            data: {
                tabFocusCount: newCount,
                isBlocked: newCount > 3,
                lastActive: new Date()
            }
        }),
        prisma.user.update({
            where: { id: student.userId },
            data: { lastActive: new Date() }
        })
    ])

    return { success: true, blocked: newCount > 3 }
}
