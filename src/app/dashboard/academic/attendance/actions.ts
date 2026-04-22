'use server'

import { prisma } from "@/lib/prisma"
import { startOfDay, endOfDay, format } from "date-fns"

export async function getAttendanceData(date: Date = new Date(), rombelId?: string, userId?: string, userName?: string, dayOfWeek: string = "all", selectedTeacherId?: string) {
    const start = startOfDay(date)
    const end = endOfDay(date)

    const isRestricted = !!(userId || userName || (selectedTeacherId && selectedTeacherId !== "all"));

    let rombelIds: string[] = []
    let teacherOpt = null;

    if (selectedTeacherId && selectedTeacherId !== "all") {
        teacherOpt = await prisma.teacher.findUnique({ where: { id: selectedTeacherId } })
    } else if (userId || userName) {
        teacherOpt = userId ? await prisma.teacher.findUnique({
            where: { userId }
        }) : null

        if (!teacherOpt && userName) {
            let nameQuery = userName.trim()
            teacherOpt = await prisma.teacher.findFirst({
                where: { name: { contains: nameQuery } }
            })
            if (!teacherOpt) {
                const nameParts = nameQuery.split(' ').slice(0, 2).join(' ')
                teacherOpt = await prisma.teacher.findFirst({
                    where: { name: { contains: nameParts } }
                })
            }
        }
    }

    if (teacherOpt) {
        const teacherSchedules = await prisma.schedule.findMany({
            where: { 
                teacherId: teacherOpt.id,
                ...(dayOfWeek !== "all" ? { dayOfWeek: parseInt(dayOfWeek) } : {})
            },
            select: { rombelId: true }
        })
        rombelIds = [...new Set(teacherSchedules.map(s => s.rombelId))]
    }

    // Determine the final rombel filter
    const finalRombelFilter = rombelId && rombelId !== 'all' 
        ? { id: rombelId } 
        : (rombelIds.length > 0 ? { id: { in: rombelIds } } : (isRestricted ? { id: 'none' } : {}))

    // 1. Get Summary
    const totalStudents = await prisma.student.count({
        where: { rombel: finalRombelFilter }
    })

    const attendanceRecords = await prisma.attendance.findMany({
        where: {
            date: { gte: start, lte: end },
            student: { rombel: finalRombelFilter }
        },
        include: {
            student: {
                include: {
                    rombel: true
                }
            }
        },
        orderBy: { checkIn: 'desc' }
    })

    const students = await prisma.student.findMany({
        where: { rombel: finalRombelFilter },
        include: { rombel: true },
        orderBy: { name: 'asc' }
    })

    const completeDailyRecords = students.map(student => {
        const record = attendanceRecords.find(a => a.studentId === student.id);
        if (record) return record;
        
        // Mock record for students who haven't checked in
        return {
            id: `missing-${student.id}`,
            studentId: student.id,
            date: date,
            checkIn: null,
            checkOut: null,
            status: 'ALPA', // Default status
            proofUrl: null,
            locationLat: null,
            locationLng: null,
            student: student
        }
    })

    const presentCount = completeDailyRecords.filter(a => a.status === 'PRESENT').length
    const lateCount = completeDailyRecords.filter(a => a.status === 'LATE').length
    const absentCount = completeDailyRecords.filter(a => a.status === 'ALPA' || a.status === 'ABSENT').length

    // 2. Get Lesson Attendance (KBM)
    const lessonAttendance = await prisma.lessonattendance.findMany({
        where: {
            date: { gte: start, lte: end },
            student: { rombel: finalRombelFilter }
        },
        include: {
            student: {
                include: {
                    rombel: true
                }
            },
            schedule: {
                include: {
                    subject: true,
                    teacher: true,
                    rombel: true
                }
            }
        },
        orderBy: { createdAt: 'desc' }
    })



    const schedulesToTrack = await prisma.schedule.findMany({
        where: {
            rombel: finalRombelFilter,
            dayOfWeek: dayOfWeek !== "all" ? parseInt(dayOfWeek) : (date.getDay() === 0 ? 7 : date.getDay()),
            ...(isRestricted ? { teacherId: teacherOpt ? teacherOpt.id : 'none' } : {})
        },
        include: { subject: true, teacher: true, rombel: true }
    })

    const completeLessonRecords: any[] = [];
    students.forEach(student => {
        const studentSchedules = schedulesToTrack.filter(s => s.rombelId === student.rombelId);
        
        studentSchedules.forEach((schedule: any) => {
            const existing = lessonAttendance.find(a => a.studentId === student.id && a.scheduleId === schedule.id);
            if (existing) {
                completeLessonRecords.push(existing);
            } else {
                completeLessonRecords.push({
                    id: `missing-${student.id}-${schedule.id}`,
                    studentId: student.id,
                    scheduleId: schedule.id,
                    date: date,
                    status: 'ALPA', 
                    createdAt: date,
                    updatedAt: date,
                    student: student,
                    schedule: schedule
                });
            }
        });
    });

    return {
        summary: {
            total: totalStudents,
            present: presentCount,
            late: lateCount,
            absent: absentCount
        },
        dailyRecords: completeDailyRecords,
        lessonRecords: completeLessonRecords
    }
}

export async function getRombels(userId?: string, userName?: string, dayOfWeek: string = "all", selectedTeacherId?: string) {
    let where: any = {}
    let teacherOpt = null;
    const isRestricted = !!(userId || userName || (selectedTeacherId && selectedTeacherId !== "all"));

    if (selectedTeacherId && selectedTeacherId !== "all") {
        teacherOpt = await prisma.teacher.findUnique({ where: { id: selectedTeacherId } })
    } else if (userId || userName) {
        teacherOpt = userId ? await prisma.teacher.findUnique({
            where: { userId }
        }) : null

        if (!teacherOpt && userName) {
            let nameQuery = userName.trim()
            teacherOpt = await prisma.teacher.findFirst({
                where: { name: { contains: nameQuery } }
            })
            if (!teacherOpt) {
                const nameParts = nameQuery.split(' ').slice(0, 2).join(' ')
                teacherOpt = await prisma.teacher.findFirst({
                    where: { name: { contains: nameParts } }
                })
            }
        }
    }

    if (teacherOpt) {
        const teacherSchedules = await prisma.schedule.findMany({
            where: { 
                teacherId: teacherOpt.id,
                ...(dayOfWeek !== "all" ? { dayOfWeek: parseInt(dayOfWeek) } : {})
            },
            select: { rombelId: true }
        })
        const rombelIds = [...new Set(teacherSchedules.map(s => s.rombelId))]
        where = { id: { in: rombelIds } }
    } else if (isRestricted) {
        where = { id: 'none' }
    }

    return await prisma.rombel.findMany({
        where,
        include: { Renamedclass: true },
        orderBy: { name: 'asc' }
    })
}

export async function getTeachers() {
    return await prisma.teacher.findMany({
        orderBy: { name: 'asc' }
    })
}

export async function markDailyAttendance(studentId: string, date: Date, status: string, notes?: string) {
    const targetDate = startOfDay(date);
    
    // Convert to UTC keeping same local date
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
    const activeYear = await prisma.academicyear.findFirst({ where: { isActive: true } })
    const activeSemester = await prisma.semester.findFirst({ where: { isActive: true } })

    if (!activeYear || !activeSemester) {
        return []
    }

    const isRestricted = !!(userId || userName || (selectedTeacherId && selectedTeacherId !== "all"));
    let rombelIds: string[] = []
    let teacherOpt = null;

    if (selectedTeacherId && selectedTeacherId !== "all") {
        teacherOpt = await prisma.teacher.findUnique({ where: { id: selectedTeacherId } })
    } else if (userId || userName) {
        teacherOpt = userId ? await prisma.teacher.findUnique({
            where: { userId }
        }) : null

        if (!teacherOpt && userName) {
            let nameQuery = userName.trim()
            teacherOpt = await prisma.teacher.findFirst({
                where: { name: { contains: nameQuery } }
            })
            if (!teacherOpt) {
                const nameParts = nameQuery.split(' ').slice(0, 2).join(' ')
                teacherOpt = await prisma.teacher.findFirst({
                    where: { name: { contains: nameParts } }
                })
            }
        }
    }

    if (teacherOpt) {
        const teacherSchedules = await prisma.schedule.findMany({
            where: { 
                teacherId: teacherOpt.id,
                ...(dayOfWeek !== "all" ? { dayOfWeek: parseInt(dayOfWeek) } : {})
            },
            select: { rombelId: true }
        })
        rombelIds = [...new Set(teacherSchedules.map(s => s.rombelId))]
    }

    const finalRombelFilter = rombelId && rombelId !== 'all' 
        ? { id: rombelId } 
        : (rombelIds.length > 0 ? { id: { in: rombelIds } } : (isRestricted ? { id: 'none' } : {}))

    const students = await prisma.student.findMany({
        where: { rombel: finalRombelFilter },
        include: { 
            rombel: {
                include: {
                    schedule: {
                        where: {
                            ...(isRestricted ? { teacherId: teacherOpt ? teacherOpt.id : 'none' } : {}),
                            ...(dayOfWeek !== "all" ? { dayOfWeek: parseInt(dayOfWeek) } : {})
                        }
                    }
                }
            } 
        },
        orderBy: { name: 'asc' }
    })

    // Tanggal mulai semester
    const semesterStart = activeSemester.createdAt

    // Hitung jumlah minggu yang sudah berlalu sejak semester dimulai
    const now = new Date()
    const diffTime = Math.abs(now.getTime() - semesterStart.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
    let passedWeeks = Math.floor(diffDays / 7)
    if (passedWeeks < 1) passedWeeks = 1

    const studentIds = students.map(s => s.id)
    const attendances = await prisma.lessonattendance.findMany({
        where: {
            studentId: { in: studentIds },
            date: { gte: semesterStart },
            ...(isRestricted ? { schedule: { teacherId: teacherOpt ? teacherOpt.id : 'none' } } : {}),
            ...(dayOfWeek !== "all" ? { schedule: { ...((isRestricted ? { teacherId: teacherOpt ? teacherOpt.id : 'none' } : {}) as any), dayOfWeek: parseInt(dayOfWeek) } } : {})
        }
    })

    return students.map(student => {
        const studAtt = attendances.filter(a => a.studentId === student.id)
        
        let presentCount = 0
        let lateCount = 0
        let sakitCount = 0
        let izinCount = 0
        let alpaRecorded = 0

        studAtt.forEach(a => {
            if (a.status === 'PRESENT') presentCount++
            else if (a.status === 'LATE') lateCount++
            else if (a.status === 'SAKIT') sakitCount++
            else if (a.status === 'IZIN') izinCount++
            else if (a.status === 'ALPA') alpaRecorded++
        })

        // Menghitung jadwal pelajaran per minggu
        const schedulesPerWeek = student.rombel?.schedule?.length || 0
        
        // Estimasikan total KBM yang sudah berjalan (Schedules per mingggu * jumlah minggu berjalan)
        const estimatedTotalKBM = schedulesPerWeek * passedWeeks

        // Estimasikan Alpa tak tercatat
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
