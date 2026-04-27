'use server'

import { prisma } from "@/lib/prisma"

// Function to get Jakarta Date Midnight
function getJakartaDateIso() {
    const todayStr = new Intl.DateTimeFormat('en-CA', { timeZone: (process.env.NEXT_PUBLIC_TIMEZONE || (process.env.NEXT_PUBLIC_TIMEZONE || 'Asia/Jakarta')) }).format(new Date())
    return new Date(todayStr + 'T00:00:00.000Z')
}

export async function getRealtimeNotifications() {
    try {
        const today = getJakartaDateIso()
        const now = new Date()
        
        // Get Jakarta current time components
        const jakartaNow = new Intl.DateTimeFormat('en-GB', { 
            timeZone: (process.env.NEXT_PUBLIC_TIMEZONE || (process.env.NEXT_PUBLIC_TIMEZONE || 'Asia/Jakarta')), 
            hour: '2-digit', 
            minute: '2-digit',
            hour12: false 
        }).format(now)
        
        // Current day of week (1=Mon, 7=Sun)
        const dayMap: Record<string, number> = {
            'Monday': 1, 'Tuesday': 2, 'Wednesday': 3, 'Thursday': 4, 'Friday': 5, 'Saturday': 6, 'Sunday': 7
        }
        const dayName = new Intl.DateTimeFormat('en-US', { timeZone: (process.env.NEXT_PUBLIC_TIMEZONE || (process.env.NEXT_PUBLIC_TIMEZONE || 'Asia/Jakarta')), weekday: 'long' }).format(now)
        const dayOfWeek = dayMap[dayName] || 1

        // 1. Fetch Active Schedules (Current Class)
        const activeSchedules = await prisma.schedule.findMany({
            where: {
                dayOfWeek: dayOfWeek,
                startTime: { lte: jakartaNow },
                endTime: { gte: jakartaNow }
            },
            include: {
                teacher: { select: { name: true } },
                rombel: { select: { name: true } },
                subject: { select: { name: true } }
            },
            take: 5
        })

        // 2. Fetch Recent Staff Attendance (Check-in/Out) - Use updatedAt for "recent activity"
        const startOfToday = new Date(today.getTime())
        const endOfToday = new Date(today.getTime() + 24 * 60 * 60 * 1000)

        const recentAttendance = await (prisma as any).teacher_attendance.findMany({
            include: { teacher: { select: { name: true } } },
            orderBy: { updatedAt: 'desc' },
            take: 10
        })

        // 3. Fetch Recent Lesson Attendance (Guru masuk kelas) - Use createdAt for "recent activity"
        const recentLessonAttendance = await (prisma as any).teacher_lesson_attendance.findMany({
            include: { 
                teacher: { select: { name: true } },
                schedule: {
                    include: {
                        rombel: { select: { name: true } },
                        subject: { select: { name: true } }
                    }
                }
            },
            orderBy: { createdAt: 'desc' },
            take: 10
        })

        return {
            success: true,
            data: {
                activeSchedules,
                recentAttendance,
                recentLessonAttendance
            }
        }
    } catch (error: any) {
        console.error("Notification Fetch Error:", error?.message || error)
        return { success: false, data: null }
    }
}
