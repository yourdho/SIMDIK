'use server'

import { prisma } from "@/lib/prisma"
import { startOfDay, endOfDay } from "date-fns"
import { revalidatePath } from "next/cache"

// Function to get date string in Jakarta timezone and return as UTC Midnight Date
function getJakartaDateIso(dateInput?: string) {
    if (dateInput) {
        return new Date(dateInput + 'T00:00:00.000Z')
    }
    const todayStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date())
    return new Date(todayStr + 'T00:00:00.000Z')
}

export async function getTeacherAttendance(date: string) {
    const selectedDate = getJakartaDateIso(date)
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

    // Get leaves for the selected date
    const leaves = await (prisma as any).teacher_leave_request.findMany({
        where: {
            status: 'APPROVED',
            startDate: { lte: selectedDate },
            endDate: { gte: selectedDate }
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
        const leave = leaves.find((l: any) => l.teacherId === teacher.id)
        const isScheduled = scheduledTeacherIds.includes(teacher.id)
        
        let finalAttendance = attendance || null
        if (!finalAttendance && leave) {
            finalAttendance = {
                status: leave.type,
                notes: leave.reason,
                checkIn: null,
                checkOut: null
            }
        }

        return {
            ...teacher,
            isScheduled,
            attendance: finalAttendance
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
    const selectedDate = getJakartaDateIso(date)
    
    try {
        const existing = await (prisma as any).teacher_attendance.findFirst({
            where: { teacherId, date: selectedDate }
        })

        if (existing) {
            await (prisma as any).teacher_attendance.update({
                where: { id: existing.id },
                data: { 
                    status,
                    checkIn: (status === 'PRESENT' || status === 'SAKIT' || status === 'IJIN') ? (existing.checkIn || new Date()) : existing.checkIn
                }
            })
        } else {
            await (prisma as any).teacher_attendance.create({
                data: {
                    teacherId,
                    date: selectedDate,
                    status,
                    checkIn: (status === 'PRESENT' || status === 'SAKIT' || status === 'IJIN') ? new Date() : null
                }
            })
        }
        revalidatePath('/dashboard/staff/attendance')
        return { success: true }
    } catch (error: any) {
        return { success: false, error: error.message }
    }
}

export async function createQuickLeave(data: { teacherId: string, startDate: string, endDate: string, reason: string, type: string }) {
    try {
        await (prisma as any).teacher_leave_request.create({
            data: {
                teacherId: data.teacherId,
                startDate: new Date(data.startDate + 'T00:00:00.000Z'),
                endDate: new Date(data.endDate + 'T00:00:00.000Z'),
                reason: data.reason,
                type: data.type,
                status: 'APPROVED'
            }
        })
        revalidatePath('/dashboard/staff/attendance')
        revalidatePath('/dashboard/staff/leaves')
        return { success: true }
    } catch (error: any) {
        return { success: false, error: error.message }
    }
}

export async function deleteAttendance(teacherId: string, date: string) {
    const selectedDate = getJakartaDateIso(date)
    
    try {
        await (prisma as any).teacher_attendance.deleteMany({
            where: {
                teacherId,
                date: selectedDate
            }
        })
        revalidatePath('/dashboard/staff/attendance')
        return { success: true }
    } catch (error: any) {
        return { success: false, error: error.message }
    }
}
