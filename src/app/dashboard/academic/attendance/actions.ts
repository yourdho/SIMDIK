'use server'

import { prisma } from "@/lib/prisma"
import { startOfDay, endOfDay, format } from "date-fns"

// ─── Helper: Resolve teacher from various identifiers (cached per request) ───
async function resolveTeacher(userId?: string, userName?: string, selectedTeacherId?: string) {
    if (selectedTeacherId && selectedTeacherId !== "all") {
        return await prisma.teacher.findUnique({ where: { id: selectedTeacherId }, select: { id: true } })
    }
    if (userId) {
        const t = await prisma.teacher.findUnique({ where: { userId }, select: { id: true } })
        if (t) return t
    }
    if (userName) {
        const nameQuery = userName.trim()
        let t = await prisma.teacher.findFirst({ where: { name: { contains: nameQuery } }, select: { id: true } })
        if (!t) {
            const nameParts = nameQuery.split(' ').slice(0, 2).join(' ')
            t = await prisma.teacher.findFirst({ where: { name: { contains: nameParts } }, select: { id: true } })
        }
        return t
    }
    return null
}

// ─── Helper: Build rombelId filter ───
async function buildRombelFilter(
    rombelId?: string,
    teacherIdResolved?: string | null,
    isRestricted?: boolean,
    dayOfWeek?: string
) {
    if (rombelId && rombelId !== 'all') {
        return { id: rombelId }
    }
    if (teacherIdResolved) {
        const teacherSchedules = await prisma.schedule.findMany({
            where: {
                teacherId: teacherIdResolved,
                ...(dayOfWeek && dayOfWeek !== "all" ? { dayOfWeek: parseInt(dayOfWeek) } : {})
            },
            select: { rombelId: true },
            distinct: ['rombelId']
        })
        const rombelIds = teacherSchedules.map(s => s.rombelId)
        if (rombelIds.length > 0) return { id: { in: rombelIds } }
        return { id: 'none' }
    }
    if (isRestricted) return { id: 'none' }
    return {}
}

// ─── OPTIMIZED: Daily attendance data (Tab: "Absensi Harian") ───
export async function getDailyAttendanceData(
    date: Date = new Date(),
    rombelId?: string,
    userId?: string,
    userName?: string,
    dayOfWeek: string = "all",
    selectedTeacherId?: string
) {
    const start = startOfDay(date)
    const end = endOfDay(date)
    const isRestricted = !!(userId || userName || (selectedTeacherId && selectedTeacherId !== "all"))

    const teacher = await resolveTeacher(userId, userName, selectedTeacherId)
    const finalRombelFilter = await buildRombelFilter(rombelId, teacher?.id, isRestricted, dayOfWeek)

    // Run both queries in parallel - only select needed fields
    const [students, attendanceRecords] = await Promise.all([
        prisma.student.findMany({
            where: { rombel: finalRombelFilter },
            select: {
                id: true,
                name: true,
                rombelId: true,
                rombel: { select: { id: true, name: true } }
            },
            orderBy: { name: 'asc' }
        }),
        prisma.attendance.findMany({
            where: {
                date: { gte: start, lte: end },
                student: { rombel: finalRombelFilter }
            },
            select: {
                id: true,
                studentId: true,
                date: true,
                checkIn: true,
                checkOut: true,
                status: true,
                photoUrl: true,
                locationLat: true,
                locationLng: true,
            }
        })
    ])

    // Build a Map for O(1) lookups instead of O(n) .find()
    const attendanceMap = new Map<string, typeof attendanceRecords[0]>()
    for (const record of attendanceRecords) {
        attendanceMap.set(record.studentId, record)
    }

    let present = 0, late = 0, absent = 0

    const dailyRecords = students.map(student => {
        const record = attendanceMap.get(student.id)
        if (record) {
            if (record.status === 'PRESENT') present++
            else if (record.status === 'LATE') late++
            else absent++

            return {
                id: record.id,
                studentId: record.studentId,
                date: record.date,
                checkIn: record.checkIn,
                checkOut: record.checkOut,
                status: record.status,
                photoUrl: record.photoUrl,
                locationLat: record.locationLat,
                locationLng: record.locationLng,
                student
            }
        }

        absent++
        return {
            id: `missing-${student.id}`,
            studentId: student.id,
            date: date,
            checkIn: null,
            checkOut: null,
            status: 'ALPA',
            photoUrl: null,
            locationLat: null,
            locationLng: null,
            student
        }
    })

    return {
        summary: {
            total: students.length,
            present,
            late,
            absent
        },
        dailyRecords
    }
}

// ─── OPTIMIZED: Lesson attendance (Tab: "Absensi KBM Per Jam") ───
export async function getLessonAttendanceData(
    date: Date = new Date(),
    rombelId?: string,
    userId?: string,
    userName?: string,
    dayOfWeek: string = "all",
    selectedTeacherId?: string
) {
    const start = startOfDay(date)
    const end = endOfDay(date)
    const isRestricted = !!(userId || userName || (selectedTeacherId && selectedTeacherId !== "all"))

    const teacher = await resolveTeacher(userId, userName, selectedTeacherId)
    const finalRombelFilter = await buildRombelFilter(rombelId, teacher?.id, isRestricted, dayOfWeek)
    const resolvedDay = dayOfWeek !== "all" ? parseInt(dayOfWeek) : (date.getDay() === 0 ? 7 : date.getDay())

    // Parallel: fetch students, lesson attendance records, and schedules
    const [students, lessonAttendance, schedulesToTrack] = await Promise.all([
        prisma.student.findMany({
            where: { rombel: finalRombelFilter },
            select: {
                id: true,
                name: true,
                rombelId: true,
                rombel: { select: { id: true, name: true } }
            },
            orderBy: { name: 'asc' }
        }),
        prisma.lessonattendance.findMany({
            where: {
                date: { gte: start, lte: end },
                student: { rombel: finalRombelFilter }
            },
            select: {
                id: true,
                studentId: true,
                scheduleId: true,
                date: true,
                status: true,
                notes: true,
                createdAt: true,
            }
        }),
        prisma.schedule.findMany({
            where: {
                rombel: finalRombelFilter,
                dayOfWeek: resolvedDay,
                ...(isRestricted ? { teacherId: teacher ? teacher.id : 'none' } : {})
            },
            select: {
                id: true,
                rombelId: true,
                subject: { select: { id: true, name: true } },
                teacher: { select: { id: true, name: true } },
                rombel: { select: { id: true, name: true } },
                startTime: true,
                endTime: true,
            }
        })
    ])

    // Build composite key Map for O(1) lookups: "studentId:scheduleId" -> record
    const lessonMap = new Map<string, typeof lessonAttendance[0]>()
    for (const record of lessonAttendance) {
        lessonMap.set(`${record.studentId}:${record.scheduleId}`, record)
    }

    // Build schedule lookup by rombelId for fast access
    const schedulesByRombel = new Map<string, typeof schedulesToTrack>()
    for (const schedule of schedulesToTrack) {
        const list = schedulesByRombel.get(schedule.rombelId) || []
        list.push(schedule)
        schedulesByRombel.set(schedule.rombelId, list)
    }

    const completeLessonRecords: any[] = []
    for (const student of students) {
        const studentSchedules = schedulesByRombel.get(student.rombelId) || []
        for (const schedule of studentSchedules) {
            const existing = lessonMap.get(`${student.id}:${schedule.id}`)
            if (existing) {
                completeLessonRecords.push({
                    ...existing,
                    student,
                    schedule
                })
            } else {
                completeLessonRecords.push({
                    id: `missing-${student.id}-${schedule.id}`,
                    studentId: student.id,
                    scheduleId: schedule.id,
                    date: date,
                    status: 'ALPA',
                    createdAt: date,
                    updatedAt: date,
                    student,
                    schedule
                })
            }
        }
    }

    return { lessonRecords: completeLessonRecords }
}

// ─── OPTIMIZED: Summary stats (for header cards) ───
export async function getAttendanceSummary(
    date: Date = new Date(),
    rombelId?: string,
    userId?: string,
    userName?: string,
    dayOfWeek: string = "all",
    selectedTeacherId?: string
) {
    const start = startOfDay(date)
    const end = endOfDay(date)
    const isRestricted = !!(userId || userName || (selectedTeacherId && selectedTeacherId !== "all"))

    const teacher = await resolveTeacher(userId, userName, selectedTeacherId)
    const finalRombelFilter = await buildRombelFilter(rombelId, teacher?.id, isRestricted, dayOfWeek)

    // Use COUNT aggregation instead of fetching all records
    const [totalStudents, statusCounts] = await Promise.all([
        prisma.student.count({
            where: { rombel: finalRombelFilter }
        }),
        prisma.attendance.groupBy({
            by: ['status'],
            where: {
                date: { gte: start, lte: end },
                student: { rombel: finalRombelFilter }
            },
            _count: { status: true }
        })
    ])

    let present = 0, late = 0, recorded = 0
    for (const group of statusCounts) {
        const count = group._count.status
        recorded += count
        if (group.status === 'PRESENT') present = count
        else if (group.status === 'LATE') late = count
    }

    return {
        total: totalStudents,
        present,
        late,
        absent: totalStudents - present - late
    }
}

// ─── Keep original combined function for backward compatibility (page.tsx initial load) ───
export async function getAttendanceData(date: Date = new Date(), rombelId?: string, userId?: string, userName?: string, dayOfWeek: string = "all", selectedTeacherId?: string) {
    // Only fetch summary + daily for initial load (lesson tab is lazy-loaded)
    const result = await getDailyAttendanceData(date, rombelId, userId, userName, dayOfWeek, selectedTeacherId)
    return {
        summary: result.summary,
        dailyRecords: result.dailyRecords,
        lessonRecords: [] // Lazy-loaded by client
    }
}

export async function getRombels(userId?: string, userName?: string, dayOfWeek: string = "all", selectedTeacherId?: string) {
    const isRestricted = !!(userId || userName || (selectedTeacherId && selectedTeacherId !== "all"))

    const teacher = await resolveTeacher(userId, userName, selectedTeacherId)
    const finalRombelFilter = await buildRombelFilter(undefined, teacher?.id, isRestricted, dayOfWeek)

    return await prisma.rombel.findMany({
        where: finalRombelFilter,
        include: { Renamedclass: true },
        orderBy: { name: 'asc' }
    })
}

export async function getTeachers() {
    return await prisma.teacher.findMany({
        select: { id: true, name: true },
        orderBy: { name: 'asc' }
    })
}

export async function markDailyAttendance(studentId: string, date: Date, status: string, notes?: string) {
    const localDateStr = format(date, 'yyyy-MM-dd');
    const dbDate = new Date(`${localDateStr}T00:00:00.000Z`);

    await prisma.attendance.upsert({
        where: {
            studentId_date: {
                studentId,
                date: dbDate
            }
        },
        update: {
            status,
            notes,
            checkIn: status === 'PRESENT' || status === 'LATE' ? new Date() : null,
        },
        create: {
            studentId,
            date: dbDate,
            status,
            notes,
            checkIn: status === 'PRESENT' || status === 'LATE' ? new Date() : null,
        }
    });
}

export async function markLessonAttendance(studentId: string, scheduleId: string, date: Date, status: string, notes?: string) {
    const localDateStr = format(date, 'yyyy-MM-dd');
    const dbDate = new Date(`${localDateStr}T00:00:00.000Z`);

    await prisma.lessonattendance.upsert({
        where: {
            scheduleId_studentId_date: {
                scheduleId,
                studentId,
                date: dbDate
            }
        },
        update: {
            status,
            notes
        },
        create: {
            scheduleId,
            studentId,
            date: dbDate,
            status,
            notes
        }
    });
}

export async function getStudentAttendanceRecap(rombelId?: string, userId?: string, userName?: string, selectedTeacherId?: string, dayOfWeek: string = "all") {
    // Determine active academic year & semester
    const [activeYear, activeSemester] = await Promise.all([
        prisma.academicyear.findFirst({ where: { isActive: true }, select: { id: true } }),
        prisma.semester.findFirst({ where: { isActive: true }, select: { id: true, createdAt: true } })
    ])

    if (!activeYear || !activeSemester) {
        return []
    }

    const isRestricted = !!(userId || userName || (selectedTeacherId && selectedTeacherId !== "all"))
    const teacher = await resolveTeacher(userId, userName, selectedTeacherId)
    const finalRombelFilter = await buildRombelFilter(rombelId, teacher?.id, isRestricted, dayOfWeek)

    // Parallel: Fetch students with schedule counts AND attendance aggregation
    const students = await prisma.student.findMany({
        where: { rombel: finalRombelFilter },
        select: {
            id: true,
            name: true,
            rombelId: true,
            rombel: {
                select: {
                    id: true,
                    name: true,
                    schedule: {
                        where: {
                            ...(isRestricted ? { teacherId: teacher ? teacher.id : 'none' } : {}),
                            ...(dayOfWeek !== "all" ? { dayOfWeek: parseInt(dayOfWeek) } : {})
                        },
                        select: { id: true }
                    }
                }
            }
        },
        orderBy: { name: 'asc' }
    })

    if (students.length === 0) return []

    // Tanggal mulai semester
    const semesterStart = activeSemester.createdAt
    const now = new Date()
    const diffTime = Math.abs(now.getTime() - semesterStart.getTime())
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    let passedWeeks = Math.max(1, Math.floor(diffDays / 7))

    // Use groupBy for aggregated counts instead of fetching all records
    const studentIds = students.map(s => s.id)

    const attendanceCounts = await prisma.lessonattendance.groupBy({
        by: ['studentId', 'status'],
        where: {
            studentId: { in: studentIds },
            date: { gte: semesterStart },
            ...(isRestricted || dayOfWeek !== "all" ? {
                schedule: {
                    ...(isRestricted ? { teacherId: teacher ? teacher.id : 'none' } : {}),
                    ...(dayOfWeek !== "all" ? { dayOfWeek: parseInt(dayOfWeek) } : {})
                }
            } : {})
        },
        _count: { status: true }
    })

    // Build a map: studentId -> { PRESENT: n, LATE: n, ... }
    const countsMap = new Map<string, Record<string, number>>()
    for (const entry of attendanceCounts) {
        if (!countsMap.has(entry.studentId)) {
            countsMap.set(entry.studentId, {})
        }
        countsMap.get(entry.studentId)![entry.status] = entry._count.status
    }

    return students.map(student => {
        const counts = countsMap.get(student.id) || {}
        const presentCount = counts['PRESENT'] || 0
        const lateCount = counts['LATE'] || 0
        const sakitCount = counts['SAKIT'] || 0
        const izinCount = counts['IZIN'] || 0
        const alpaRecorded = counts['ALPA'] || 0

        const schedulesPerWeek = student.rombel?.schedule?.length || 0
        const estimatedTotalKBM = schedulesPerWeek * passedWeeks
        const totalRecorded = presentCount + lateCount + sakitCount + izinCount + alpaRecorded
        const unrecordedAlpa = Math.max(0, estimatedTotalKBM - totalRecorded)
        const totalAlpa = alpaRecorded + unrecordedAlpa
        const percentage = estimatedTotalKBM > 0 ? ((presentCount + lateCount) / estimatedTotalKBM) * 100 : 0

        return {
            student,
            present: presentCount,
            late: lateCount,
            sakit: sakitCount,
            izin: izinCount,
            alpa: totalAlpa,
            percentage,
            estimatedTotalKBM
        }
    })
}
