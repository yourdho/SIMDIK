'use server'

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { ScheduleSchema } from "@/lib/schemas"

export type ScheduleInput = z.infer<typeof ScheduleSchema>

export async function getSchedules(rombelId?: string) {
    return await prisma.schedule.findMany({
        where: rombelId ? { rombelId } : {},
        include: {
            rombel: true,
            subject: true,
            teacher: true
        },
        orderBy: [
            { dayOfWeek: 'asc' },
            { startTime: 'asc' }
        ]
    })
}

export async function createSchedule(data: ScheduleInput) {
    try {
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
