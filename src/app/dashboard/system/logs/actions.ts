'use server'

import { prisma } from "@/lib/prisma"

// Function to get Jakarta Date Midnight
function getJakartaDateIso(dateInput?: string) {
    if (dateInput) {
        return new Date(dateInput + 'T00:00:00.000Z')
    }
    const todayStr = new Intl.DateTimeFormat('en-CA', { timeZone: (process.env.NEXT_PUBLIC_TIMEZONE || (process.env.NEXT_PUBLIC_TIMEZONE || 'Asia/Jakarta')) }).format(new Date())
    return new Date(todayStr + 'T00:00:00.000Z')
}

export async function getSystemLogs(dateSearch?: string) {
    try {
        const selectedDate = getJakartaDateIso(dateSearch)
        
        const endOfToday = new Date(selectedDate.getTime() + 24 * 60 * 60 * 1000)
        
        // 1. Staff Attendance Logs
        const staffAttendance = await (prisma as any).teacher_attendance.findMany({
            where: { 
                updatedAt: {
                    gte: selectedDate,
                    lt: endOfToday
                }
            },
            include: { 
                teacher: { 
                    select: { name: true, photo: true, nip: true, jabatan: { select: { name: true } } } 
                } 
            },
            orderBy: { updatedAt: 'desc' }
        })

        // 2. Lesson Attendance Logs (KBM)
        const lessonAttendance = await (prisma as any).teacher_lesson_attendance.findMany({
            where: { 
                createdAt: {
                    gte: selectedDate,
                    lt: endOfToday
                }
            },
            include: { 
                teacher: { select: { name: true, photo: true } },
                schedule: {
                    include: {
                        rombel: { select: { name: true } },
                        subject: { select: { name: true } }
                    }
                }
            },
            orderBy: { createdAt: 'desc' }
        })

        // 3. System Changes / General Activities (if tracked in user_activity)
        // Check if userActivity exists in schema
        let userActivities = []
        try {
            userActivities = await (prisma as any).userActivity.findMany({
                where: {
                    timestamp: {
                        gte: selectedDate,
                        lt: new Date(selectedDate.getTime() + 24 * 60 * 60 * 1000)
                    }
                },
                include: { user: { select: { name: true, role: true } } },
                orderBy: { timestamp: 'desc' },
                take: 100
            })
        } catch (e) {
            console.log("userActivity table not accessible or empty")
        }

        return {
            success: true,
            data: {
                staffAttendance,
                lessonAttendance,
                userActivities
            }
        }
    } catch (error: any) {
        console.error("System Logs Fetch Error:", error?.message || error)
        return { success: false, data: null }
    }
}
