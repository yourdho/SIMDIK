'use server'

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { ScheduleSchema } from "@/lib/schemas"

export type ScheduleInput = z.infer<typeof ScheduleSchema>

export async function getSchedules(rombelId?: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return await prisma.schedule.findMany({
        where: rombelId ? { rombelId } : {},
        include: {
            rombel: true,
            subject: true,
            teacher: true,
            teacher_lesson_attendance: {
                where: {
                    date: today
                },
                take: 1
            }
        },
        orderBy: [
            { dayOfWeek: 'asc' },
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

export async function deleteSchedule(id: string) {
    try {
        await prisma.schedule.delete({ where: { id } })
        revalidatePath("/dashboard/academic/schedule")
        return { success: true }
    } catch (error: any) {
        return { success: false, error: "Gagal menghapus jadwal" }
    }
}
