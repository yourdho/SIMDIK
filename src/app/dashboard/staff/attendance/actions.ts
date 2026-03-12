'use server'

import { prisma } from "@/lib/prisma"
import { startOfDay, endOfDay } from "date-fns"
import { revalidatePath } from "next/cache"

export async function getTeacherAttendance(date: string) {
    const selectedDate = startOfDay(new Date(date))
    const dayOfWeek = selectedDate.getDay() === 0 ? 7 : selectedDate.getDay() // 1=Mon...7=Sun
    
    // Get all teachers
    const teachers = await prisma.teacher.findMany({
        orderBy: { name: 'asc' },
        select: {
            id: true,
            name: true,
            nip: true,
            phone: true
        }
    })

    // Get attendance records for the selected date
    const attendanceRecords = await (prisma as any).teacher_attendance.findMany({
        where: {
            date: selectedDate
        }
    })

    // Get schedules for this day to see who *should* be teaching
    const scheduledTeacherIds = await prisma.schedule.findMany({
        where: { dayOfWeek },
        select: { teacherId: true },
        distinct: ['teacherId']
    }).then(results => results.map(r => r.teacherId).filter(Boolean) as string[])

    // Combine data
    const list = teachers.map(teacher => {
        const attendance = attendanceRecords.find((a: any) => a.teacherId === teacher.id)
        const isScheduled = scheduledTeacherIds.includes(teacher.id)
        return {
            ...teacher,
            isScheduled,
            attendance: attendance || null
        }
    })

    // Calculate stats based on schedule
    const totalScheduled = scheduledTeacherIds.length
    const presentScheduled = list.filter(t => t.isScheduled && (t.attendance?.status === 'PRESENT' || t.attendance?.status === 'LATE')).length
    const attendancePercentage = totalScheduled > 0 ? (presentScheduled / totalScheduled) * 100 : 0

    return {
        list,
        stats: {
            total: teachers.length,
            totalScheduled,
            presentScheduled,
            attendancePercentage: Math.round(attendancePercentage)
        }
    }
}

export async function updateAttendanceStatus(teacherId: string, date: string, status: string) {
    const selectedDate = startOfDay(new Date(date))
    
    try {
        const existing = await (prisma as any).teacher_attendance.findFirst({
            where: { teacherId, date: selectedDate }
        })

        if (existing) {
            await (prisma as any).teacher_attendance.update({
                where: { id: existing.id },
                data: { status }
            })
        } else {
            await (prisma as any).teacher_attendance.create({
                data: {
                    teacherId,
                    date: selectedDate,
                    status,
                    checkIn: status === 'PRESENT' ? new Date() : null
                }
            })
        }

        revalidatePath('/dashboard/staff/attendance')
        return { success: true }
    } catch (error: any) {
        return { success: false, error: error.message }
    }
}
