'use server'

import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { ScheduleSchema } from "@/lib/schemas"
import { format } from "date-fns"
import { id as idLocale } from "date-fns/locale"
import { sendWhatsAppMessage } from "@/lib/whatsapp"

function getJakartaDate() {
    const tz = process.env.NEXT_PUBLIC_TIMEZONE || (process.env.NEXT_PUBLIC_TIMEZONE || (process.env.NEXT_PUBLIC_TIMEZONE || 'Asia/Jakarta'))
    const todayStr = new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(new Date())
    return new Date(`${todayStr}T00:00:00.000Z`)
}

export type ScheduleInput = z.infer<typeof ScheduleSchema>

export async function getRombelsMinimal() {
    return await prisma.rombel.findMany({
        select: {
            id: true,
            name: true
        },
        orderBy: { name: 'asc' }
    })
}

export async function getSubjectsMinimal() {
    return await prisma.subject.findMany({
        select: {
            id: true,
            name: true,
            code: true
        },
        orderBy: { name: 'asc' }
    })
}

export async function getTeachersMinimal() {
    return await prisma.teacher.findMany({
        select: {
            id: true,
            name: true
        },
        orderBy: { name: 'asc' }
    })
}

export async function getSchedules(filters: { rombelId?: string, dayOfWeek?: number, teacherId?: string } = {}) {
    const session = await auth()
    const userRole = session?.user?.role?.toUpperCase() || ''
    const isSuperAdmin = userRole === 'SUPER_ADMIN' || userRole === 'ADMIN'
    const isStaff = userRole === 'STAFF'
    const readonlyRoles = ['WALI_KELAS', 'WALI KELAS', 'WALIKELAS', 'KEPALA_SEKOLAH', 'KEPALA SEKOLAH', 'WAKASEK', 'YAYASAN', 'KETUA YAYASAN']
    const isReadonly = readonlyRoles.includes(userRole)
    const isGuruOnly = userRole !== '' && !isSuperAdmin && !isStaff && !isReadonly && userRole !== 'SISWA'

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const where: any = {}
    if (filters.rombelId && filters.rombelId !== 'all') where.rombelId = filters.rombelId
    if (filters.dayOfWeek && filters.dayOfWeek !== 0) where.dayOfWeek = filters.dayOfWeek
    if (filters.teacherId && filters.teacherId !== 'all') where.teacherId = filters.teacherId

    if (isGuruOnly) {
        const teacher = await prisma.teacher.findUnique({
            where: { userId: session?.user?.id }
        })
        if (teacher) {
            where.teacherId = teacher.id
        } else {
            return [] // If Guru but no teacher profile, show empty
        }
    }

    return await prisma.schedule.findMany({
        where,
        include: {
            rombel: {
                select: {
                    id: true,
                    name: true,
                    Renamedclass: {
                        select: {
                            schoolLevel: {
                                select: {
                                    name: true
                                }
                            }
                        }
                    }
                }
            },

            subject: {
                select: {
                    id: true,
                    name: true,
                    code: true
                }
            },
            teacher: {
                select: {
                    id: true,
                    name: true
                }
            },
            teacher_lesson_attendance: {
                where: {
                    date: today
                },
                select: {
                    id: true,
                    checkIn: true,
                    teacherId: true,
                    teacher: {
                        select: {
                            name: true
                        }
                    }
                },
                take: 1
            }
        },
        orderBy: [
            { dayOfWeek: 'asc' },
            { rombel: { name: 'asc' } },
            { startTime: 'asc' }
        ]

    })
}


async function checkScheduleOverlap(data: ScheduleInput, excludeId?: string) {
    // 1. Check Rombel Overlap
    const rombelConflict = await prisma.schedule.findFirst({
        where: {
            id: excludeId ? { not: excludeId } : undefined,
            rombelId: data.rombelId,
            dayOfWeek: data.dayOfWeek,
            startTime: { lt: data.endTime },
            endTime: { gt: data.startTime }
        },
        include: { subject: true }
    });

    if (rombelConflict) {
        return `Kelas sudah memiliki jadwal ${rombelConflict.subject.name} pada waktu tersebut (${rombelConflict.startTime} - ${rombelConflict.endTime})`;
    }

    // 2. Check Teacher Overlap - REMOVED (Allowed for Primary School flexibility)
    /*
    if (data.teacherId) {
        const teacherConflict = await prisma.schedule.findFirst({
            where: {
                id: excludeId ? { not: excludeId } : undefined,
                teacherId: data.teacherId,
                dayOfWeek: data.dayOfWeek,
                startTime: { lt: data.endTime },
                endTime: { gt: data.startTime }
            },
            include: { rombel: true }
        });

        if (teacherConflict) {
            return `Pengajar sudah ada jadwal di kelas ${teacherConflict.rombel.name} pada waktu tersebut (${teacherConflict.startTime} - ${teacherConflict.endTime})`;
        }
    }
    */

    return null;
}

export async function createSchedule(data: ScheduleInput) {
    try {
        const conflictError = await checkScheduleOverlap(data);
        if (conflictError) {
            return { success: false, error: conflictError };
        }

        await prisma.schedule.create({
            data: {
                rombelId: data.rombelId,
                subjectId: data.subjectId,
                dayOfWeek: data.dayOfWeek,
                startTime: data.startTime,
                endTime: data.endTime,
                teacherId: data.teacherId || null
            }
        })
        revalidatePath("/dashboard/academic/schedule")
        return { success: true }
    } catch (error: any) {
        return { success: false, error: error.message || "Gagal membuat jadwal" }
    }
}

export async function updateSchedule(id: string, data: ScheduleInput) {
    try {
        const conflictError = await checkScheduleOverlap(data, id);
        if (conflictError) {
            return { success: false, error: conflictError };
        }

        await prisma.schedule.update({
            where: { id },
            data: {
                rombelId: data.rombelId,
                subjectId: data.subjectId,
                dayOfWeek: data.dayOfWeek,
                startTime: data.startTime,
                endTime: data.endTime,
                teacherId: data.teacherId || null
            }
        })
        revalidatePath("/dashboard/academic/schedule")
        return { success: true }
    } catch (error: any) {
        return { success: false, error: error.message || "Gagal mengupdate jadwal" }
    }
}

import { startOfDay, endOfDay } from "date-fns"

export async function getScheduleDetails(scheduleId: string, date: Date = new Date()) {
    const start = startOfDay(date);
    const end = endOfDay(date);
    
    const schedule = await prisma.schedule.findUnique({
        where: { id: scheduleId },
        include: {
            subject: true,
            teacher: true,
            rombel: {
                include: {
                    student: true
                }
            },
            teacher_lesson_attendance: {
                where: { 
                    date: {
                        gte: start,
                        lte: end
                    }
                 },
                include: {
                    teacher: {
                        select: {
                            name: true
                        }
                    }
                },
                take: 1
            }
        }
    });

    if (!schedule) return null;

    const studentAttendance = await prisma.lessonattendance.findMany({
        where: {
            scheduleId,
            date: { gte: start, lte: end }
        }
    });

    const totalStudents = schedule.rombel.student.length;
    const presentCount = studentAttendance.filter(a => a.status === 'PRESENT').length;
    const lateCount = studentAttendance.filter(a => a.status === 'LATE').length;
    const illnessCount = studentAttendance.filter(a => a.status === 'SAKIT').length;
    const permissionCount = studentAttendance.filter(a => a.status === 'IZIN').length;
    
    // Calculate absent (ALPA)
    const absentCount = totalStudents - presentCount - lateCount - illnessCount - permissionCount;

    return {
        schedule,
        attendanceSummary: {
            total: totalStudents,
            present: presentCount,
            late: lateCount,
            illness: illnessCount,
            permission: permissionCount,
            absent: Math.max(0, absentCount)
        }
    }
}

export async function deleteSchedule(id: string) {
    try {
        await prisma.$transaction([
            prisma.lessonattendance.deleteMany({
                where: { scheduleId: id }
            }),
            prisma.teacher_lesson_attendance.deleteMany({
                where: { scheduleId: id }
            }),
            prisma.schedule.delete({ where: { id } })
        ])
        revalidatePath("/dashboard/academic/schedule")
        return { success: true }
    } catch (error: any) {
        console.error("Delete error:", error)
        return { success: false, error: "Gagal menghapus jadwal" }
    }
}

export async function bulkDeleteSchedules(ids: string[]) {
    try {
        // Delete related records first because schema doesn't have cascade for lessonattendance
        await prisma.$transaction([
            prisma.lessonattendance.deleteMany({
                where: { scheduleId: { in: ids } }
            }),
            prisma.teacher_lesson_attendance.deleteMany({
                where: { scheduleId: { in: ids } }
            }),
            prisma.schedule.deleteMany({
                where: { id: { in: ids } }
            })
        ])
        
        revalidatePath("/dashboard/academic/schedule")
        return { success: true }
    } catch (error: any) {
        console.error("Bulk delete error:", error)
        return { success: false, error: "Gagal menghapus jadwal terpilih (terdapat data absensi)" }
    }
}
export async function bulkCopySchedules({
    ids,
    targetRombelIds,
    targetDays,
    includeTeacher = true
}: {
    ids: string[],
    targetRombelIds: string[],
    targetDays: number[],
    includeTeacher?: boolean
}) {
    try {
        const sourceSchedules = await prisma.schedule.findMany({
            where: { id: { in: ids } }
        });

        if (sourceSchedules.length === 0) return { success: false, error: "Tidak ada jadwal yang dipilih" };

        let createdCount = 0;
        let skippedCount = 0;

        await prisma.$transaction(async (tx) => {
            for (const rombelId of targetRombelIds) {
                for (const day of targetDays) {
                    for (const source of sourceSchedules) {
                        // Check overlap in target
                        const conflict = await tx.schedule.findFirst({
                            where: {
                                rombelId: rombelId,
                                dayOfWeek: day,
                                startTime: { lt: source.endTime },
                                endTime: { gt: source.startTime }
                            }
                        });

                        if (conflict) {
                            skippedCount++;
                            continue;
                        }

                        await tx.schedule.create({
                            data: {
                                rombelId: rombelId,
                                subjectId: source.subjectId,
                                dayOfWeek: day,
                                startTime: source.startTime,
                                endTime: source.endTime,
                                teacherId: includeTeacher ? source.teacherId : null
                            }
                        });
                        createdCount++;
                    }
                }
            }
        });


        revalidatePath("/dashboard/academic/schedule");
        return { 
            success: true, 
            message: `Berhasil menyalin ${createdCount} jadwal. ${skippedCount > 0 ? `(${skippedCount} dilewati karena bentrok)` : ""}` 
        };
    } catch (error: any) {
        console.error("Bulk copy error:", error);
        return { success: false, error: "Gagal menyalin jadwal: " + (error.message || "Unknown error") };
    }
}

export async function getAllSubstituteRequests() {
    const p = prisma as any;
    return await p.teacher_substitute_request.findMany({
        include: {
            originalTeacher: true,
            substituteTeacher: true,
            schedule: { include: { subject: true, rombel: true } }
        },
        orderBy: { createdAt: 'desc' },
        take: 50
    })
}

export async function updateSubstituteRequestStatusAdmin(requestId: string, status: 'ACCEPTED' | 'REJECTED', newSubstituteTeacherId?: string) {
    const p = prisma as any;
    const request = await p.teacher_substitute_request.findUnique({
        where: { id: requestId },
        include: {
            originalTeacher: true,
            substituteTeacher: true,
            schedule: { include: { subject: true, rombel: true } }
        }
    });

    if (!request) return { error: "Permintaan tidak ditemukan" };

    try {
        let finalSubstituteTeacher = request.substituteTeacher;

        if (newSubstituteTeacherId && newSubstituteTeacherId !== request.substituteTeacherId) {
            const newTeacher = await prisma.teacher.findUnique({ where: { id: newSubstituteTeacherId } });
            if (newTeacher) {
                finalSubstituteTeacher = newTeacher;
            }
        }

        await p.teacher_substitute_request.update({
            where: { id: requestId },
            data: { 
                status,
                substituteTeacherId: finalSubstituteTeacher.id
            }
        });

        const dateStr = format(new Date(request.date), "EEEE, dd MMMM yyyy", { locale: idLocale })
        
        // Notify Original Teacher
        if (request.originalTeacher.phone) {
            const statusLabel = status === 'ACCEPTED' ? "✅ *DISETUJUI (OLEH ADMIN)*" : "❌ *DIBATALKAN (OLEH ADMIN)*"
            const message = `*INFO PERMINTAAN GURU PENGGANTI*\n\nHalo *${request.originalTeacher.name}*,\n\nPermintaan guru pengganti Anda untuk:\n\n📅 *Hari/Tgl:* ${dateStr}\n📖 *Mapel:* ${request.schedule.subject.name}\n👥 *Kelas:* ${request.schedule.rombel.name}\n\nTelah ${statusLabel}. Pengganti: *${finalSubstituteTeacher.name}*.\n\nTerima kasih.`
            await sendWhatsAppMessage(request.originalTeacher.phone, message)
        }

        // Notify Substitute Teacher
        if (status === 'ACCEPTED' && finalSubstituteTeacher.phone) {
            const message = `*INFO GURU PENGGANTI*\n\nHalo *${finalSubstituteTeacher.name}*,\n\nAdmin telah *MENYETUJUI* Anda sebagai guru pengganti untuk kelas *${request.originalTeacher.name}* pada:\n\n📅 *Hari/Tgl:* ${dateStr}\n📖 *Mapel:* ${request.schedule.subject.name}\n👥 *Kelas:* ${request.schedule.rombel.name}\n\nJadwal ini sekarang dapat Anda akses di halaman Mobile Guru Anda.\n\nTerima kasih.`
            await sendWhatsAppMessage(finalSubstituteTeacher.phone, message)
        }

        revalidatePath("/dashboard/academic/schedule");
        return { success: true, message: `Status berhasil diubah menjadi ${status}` };
    } catch (error: any) {
        return { error: "Gagal memproses verifikasi" }
    }
}

export async function assignSubstituteAdmin(data: {
    scheduleId: string,
    substituteTeacherId: string,
    reason?: string
}) {
    const session = await auth()
    if (!session?.user) return { error: "Unauthorized" }

    const schedule = await prisma.schedule.findUnique({
        where: { id: data.scheduleId },
        include: { subject: true, rombel: true, teacher: true }
    })
    if (!schedule) return { error: "Jadwal tidak ditemukan" }
    if (!schedule.teacher) return { error: "Jadwal ini belum memiliki guru utama" }

    const substituteTeacher = await prisma.teacher.findUnique({
        where: { id: data.substituteTeacherId }
    })
    if (!substituteTeacher) return { error: "Guru pengganti tidak ditemukan" }

    const today = getJakartaDate()
    const token = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15)

    try {
        const p = prisma as any;
        const request = await p.teacher_substitute_request.create({
            data: {
                scheduleId: data.scheduleId,
                originalTeacherId: schedule.teacher.id,
                substituteTeacherId: substituteTeacher.id,
                date: today,
                reason: data.reason || "Ditugaskan oleh Admin",
                token: token,
                status: 'ACCEPTED' // Auto accept since admin assigns it
            }
        })

        const dateStr = format(today, "EEEE, dd MMMM yyyy", { locale: idLocale })

        // Notify Original Teacher
        if (schedule.teacher.phone) {
            const message = `*INFO PENGGANTIAN JADWAL*\n\nHalo *${schedule.teacher.name}*,\n\nAdmin telah menugaskan *${substituteTeacher.name}* untuk menggantikan kelas Anda pada:\n\n📅 *Hari/Tgl:* ${dateStr}\n📖 *Mapel:* ${schedule.subject.name}\n👥 *Kelas:* ${schedule.rombel.name}\n\nTerima kasih.`
            await sendWhatsAppMessage(schedule.teacher.phone, message)
        }

        // Notify Substitute Teacher
        if (substituteTeacher.phone) {
            const message = `*PENUGASAN GURU PENGGANTI*\n\nHalo *${substituteTeacher.name}*,\n\nAdmin telah menugaskan Anda sebagai guru pengganti untuk kelas *${schedule.teacher.name}* pada:\n\n📅 *Hari/Tgl:* ${dateStr}\n📖 *Mapel:* ${schedule.subject.name}\n👥 *Kelas:* ${schedule.rombel.name}\n\nJadwal ini sekarang dapat Anda akses di halaman Mobile Guru Anda.\n\nTerima kasih.`
            await sendWhatsAppMessage(substituteTeacher.phone, message)
        }

        revalidatePath("/dashboard/academic/schedule");
        return { success: true, message: `Berhasil menugaskan ${substituteTeacher.name} sebagai guru pengganti` };
    } catch (error: any) {
        console.error("Assign substitute error:", error)
        return { error: "Gagal menugaskan guru pengganti" }
    }
}
