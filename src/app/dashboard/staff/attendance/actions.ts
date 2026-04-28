'use server'

import { prisma } from "@/lib/prisma"
import { startOfDay, endOfDay } from "date-fns"
import { revalidatePath } from "next/cache"
import { auth } from "@/auth"

// Function to get date string in Jakarta timezone and return as UTC Midnight Date
function getJakartaDateIso(dateInput?: string) {
    if (dateInput) {
        return new Date(dateInput + 'T00:00:00.000Z')
    }
    const todayStr = new Intl.DateTimeFormat('en-CA', { timeZone: (process.env.NEXT_PUBLIC_TIMEZONE || (process.env.NEXT_PUBLIC_TIMEZONE || 'Asia/Jakarta')) }).format(new Date())
    return new Date(todayStr + 'T00:00:00.000Z')
}

export async function getTeacherAttendance(date: string, filters: { search?: string, page?: number, pageSize?: number, scheduledOnly?: boolean } = {}) {
    const { search, page = 1, pageSize = 10, scheduledOnly = false } = filters;
    const skip = (page - 1) * pageSize;
    const selectedDate = getJakartaDateIso(date)
    const dayOfWeek = selectedDate.getDay() === 0 ? 7 : selectedDate.getDay() // 1=Mon...7=Sun
    const session = await auth()
    const userRole = session?.user?.role?.toUpperCase() || ''
    const isSuperAdmin = userRole === 'SUPER_ADMIN' || userRole === 'ADMIN'
    const isStaff = userRole === 'STAFF'
    const readonlyRoles = ['WALI_KELAS', 'WALI KELAS', 'WALIKELAS', 'KEPALA_SEKOLAH', 'KEPALA SEKOLAH', 'WAKASEK', 'YAYASAN', 'KETUA YAYASAN']
    const isReadonly = readonlyRoles.includes(userRole)
    const isGuruOnly = userRole !== '' && !isSuperAdmin && !isStaff && !isReadonly && userRole !== 'SISWA'

    const where: any = {};
    if (search) {
        where.OR = [
            { name: { contains: search } },
            { nip: { contains: search } }
        ];
    }

    if (isGuruOnly) {
        const teacher = await prisma.teacher.findUnique({
            where: { userId: session?.user?.id }
        })
        if (teacher) {
            where.id = teacher.id
        } else {
            return {
                list: [],
                teacherLateTime: null,
                pagination: { page, pageSize, total: 0, totalPages: 0 },
                stats: { total: 0, totalScheduled: 0, presentScheduled: 0, attendancePercentage: 0 }
            }
        }
    }

    // If scheduledOnly, restrict to teachers who have a schedule on this day
    if (scheduledOnly) {
        const scheduledTeachers = await prisma.schedule.findMany({
            where: { dayOfWeek },
            select: { teacherId: true },
            distinct: ['teacherId']
        })
        const scheduledIds = scheduledTeachers.map(s => s.teacherId).filter(Boolean) as string[]
        if (where.id) {
            // If already filtered to a single teacher, check if they're scheduled
            if (!scheduledIds.includes(where.id)) {
                return {
                    list: [],
                    teacherLateTime: null,
                    pagination: { page, pageSize, total: 0, totalPages: 0 },
                    stats: { total: 0, totalScheduled: 0, presentScheduled: 0, attendancePercentage: 0 }
                }
            }
        } else {
            where.id = { in: scheduledIds }
        }
    }

    // Get paginated teachers
    const [teachers, total] = await Promise.all([
        prisma.teacher.findMany({
            where,
            orderBy: { name: 'asc' },
            select: {
                id: true,
                name: true,
                nip: true,
                phone: true
            },
            skip,
            take: pageSize
        }),
        prisma.teacher.count({ where })
    ]);

    const teacherIds = teachers.map(t => t.id);

    // Parallel: attendance + leaves + page schedules + global stats + school profile + global present
    const [attendanceRecords, leaves, pageScheduledTeachers, globalScheduledTeachers, totalTeachersCount, schoolProfile, globalPresentAttendance] = await Promise.all([
        (prisma as any).teacher_attendance.findMany({
            where: {
                date: selectedDate,
                teacherId: { in: teacherIds }
            }
        }),
        (prisma as any).teacher_leave_request.findMany({
            where: {
                status: 'APPROVED',
                startDate: { lte: selectedDate },
                endDate: { gte: selectedDate },
                teacherId: { in: teacherIds }
            }
        }),
        prisma.schedule.findMany({
            where: { dayOfWeek, teacherId: { in: teacherIds } },
            select: { teacherId: true },
            distinct: ['teacherId']
        }),
        prisma.schedule.findMany({
            where: { dayOfWeek },
            select: { teacherId: true },
            distinct: ['teacherId']
        }),
        prisma.teacher.count(),
        (prisma as any).schoolprofile.findFirst({ select: { teacherLateTime: true } }),
        // Fetch all present/late attendance for today (for stats calculation, no sequential await)
        (prisma as any).teacher_attendance.findMany({
            where: {
                date: selectedDate,
                status: { in: ['PRESENT', 'LATE'] }
            },
            select: { teacherId: true }
        })
    ]);

    // Build Maps for O(1) lookups
    const attendanceMap = new Map<string, any>()
    for (const a of attendanceRecords) attendanceMap.set(a.teacherId, a)
    const leaveMap = new Map<string, any>()
    for (const l of leaves) leaveMap.set(l.teacherId, l)
    const scheduledSet = new Set(pageScheduledTeachers.map((r: any) => r.teacherId).filter(Boolean))

    const list = teachers.map(teacher => {
        const attendance = attendanceMap.get(teacher.id) || null
        const leave = leaveMap.get(teacher.id)
        const isScheduled = scheduledSet.has(teacher.id)

        let finalAttendance = attendance
        if (!finalAttendance && leave) {
            finalAttendance = {
                status: leave.type,
                notes: leave.reason,
                checkIn: null,
                checkOut: null
            }
        }

        return { ...teacher, isScheduled, attendance: finalAttendance }
    })

    // Stats: compute from already-fetched data (no extra DB query)
    const globalScheduledIds = new Set(globalScheduledTeachers.map((r: any) => r.teacherId).filter(Boolean))
    const totalScheduledCount = globalScheduledIds.size

    // Count present among scheduled teachers using the already-fetched global attendance
    let presentScheduledCount = 0
    for (const a of globalPresentAttendance) {
        if (globalScheduledIds.has(a.teacherId)) presentScheduledCount++
    }

    const attendancePercentage = totalScheduledCount > 0 ? (presentScheduledCount / totalScheduledCount) * 100 : 0

    return {
        list,
        teacherLateTime: schoolProfile?.teacherLateTime || null,
        pagination: {
            page,
            pageSize,
            total,
            totalPages: Math.ceil(total / pageSize)
        },
        stats: {
            total: totalTeachersCount,
            totalScheduled: totalScheduledCount,
            presentScheduled: presentScheduledCount,
            attendancePercentage: Math.round(attendancePercentage)
        }
    }
}


export async function getAttendanceRekap(startDate: string, endDate: string, filters: { search?: string, page?: number, pageSize?: number } = {}) {
    const { search, page = 1, pageSize = 10 } = filters;
    const skip = (page - 1) * pageSize;
    const start = getJakartaDateIso(startDate)
    const end = getJakartaDateIso(endDate)

    const session = await auth()
    const userRole = session?.user?.role?.toUpperCase() || ''
    const isSuperAdmin = userRole === 'SUPER_ADMIN' || userRole === 'ADMIN'
    const isStaff = userRole === 'STAFF'
    const readonlyRoles = ['WALI_KELAS', 'WALI KELAS', 'KEPALA_SEKOLAH', 'KEPALA SEKOLAH', 'WAKASEK', 'YAYASAN', 'KETUA YAYASAN']
    const isReadonly = readonlyRoles.includes(userRole)
    const isGuruOnly = userRole !== '' && !isSuperAdmin && !isStaff && !isReadonly && userRole !== 'SISWA'

    const where: any = {};
    if (search) {
        where.OR = [
            { name: { contains: search } },
            { nip: { contains: search } }
        ];
    }

    if (isGuruOnly) {
        const teacher = await prisma.teacher.findUnique({
            where: { userId: session?.user?.id }
        })
        if (teacher) {
            where.id = teacher.id
        } else {
            return {
                list: [],
                pagination: { page, pageSize, total: 0, totalPages: 0 }
            }
        }
    }

    const [teachers, total] = await Promise.all([
        prisma.teacher.findMany({
            where,
            orderBy: { name: 'asc' },
            select: { id: true, name: true, nip: true },
            skip,
            take: pageSize
        }),
        prisma.teacher.count({ where })
    ]);

    const teacherIds = teachers.map(t => t.id);

    const [attendanceRecords, leaveRecords] = await Promise.all([
        (prisma as any).teacher_attendance.findMany({
            where: {
                date: { gte: start, lte: end },
                teacherId: { in: teacherIds }
            },
            select: { teacherId: true, status: true, date: true, checkIn: true }
        }),
        (prisma as any).teacher_leave_request.findMany({
            where: {
                status: 'APPROVED',
                startDate: { lte: end },
                endDate: { gte: start },
                teacherId: { in: teacherIds }
            },
            select: { teacherId: true, type: true, startDate: true, endDate: true }
        })
    ]);

    // Build Maps for O(1) lookups instead of O(n) .filter()
    const attByTeacher = new Map<string, any[]>()
    for (const a of attendanceRecords) {
        const list = attByTeacher.get(a.teacherId) || []
        list.push(a)
        attByTeacher.set(a.teacherId, list)
    }
    const leaveByTeacher = new Map<string, any[]>()
    for (const l of leaveRecords) {
        const list = leaveByTeacher.get(l.teacherId) || []
        list.push(l)
        leaveByTeacher.set(l.teacherId, list)
    }

    const list = teachers.map(teacher => {
        const records = attByTeacher.get(teacher.id) || []
        const leaves = leaveByTeacher.get(teacher.id) || []

        let hadir = 0, terlambat = 0, sakit = 0, izin = 0
        for (const r of records) {
            if (r.status === 'PRESENT') hadir++
            else if (r.status === 'LATE') terlambat++
            else if (r.status === 'SAKIT') sakit++
            else if (r.status === 'IJIN') izin++
        }

        const cuti = leaves.length > 0
            ? leaves.reduce((acc: number, l: any) => {
                const s = Math.max(l.startDate.getTime(), start.getTime())
                const e = Math.min(l.endDate.getTime(), end.getTime())
                return acc + Math.round((e - s) / (1000 * 60 * 60 * 24)) + 1
              }, 0)
            : 0
        const totalHadir = hadir + terlambat

        return {
            id: teacher.id,
            name: teacher.name,
            nip: teacher.nip,
            hadir,
            terlambat,
            sakit,
            izin,
            cuti,
            totalHadir,
        }
    });

    return {
        list,
        pagination: {
            page,
            pageSize,
            total,
            totalPages: Math.ceil(total / pageSize)
        }
    };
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
