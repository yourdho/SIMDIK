'use server'

import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { GoogleGenerativeAI } from "@google/generative-ai"
import Groq from "groq-sdk"
import { sendWhatsAppMessage } from "@/lib/whatsapp"
import { format } from "date-fns"
import { id as idLocale } from "date-fns/locale"

function getJakartaDate() {
    const tz = process.env.NEXT_PUBLIC_TIMEZONE || (process.env.NEXT_PUBLIC_TIMEZONE || (process.env.NEXT_PUBLIC_TIMEZONE || 'Asia/Jakarta'))
    const todayStr = new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(new Date())
    return new Date(`${todayStr}T00:00:00.000Z`)
}

export async function checkHoliday() {
    const today = getJakartaDate()
    
    // 1. Check for manual holiday entries
    const manualHoliday = await (prisma as any).holiday.findFirst({
        where: {
            startDate: { lte: today },
            endDate: { gte: today }
        }
    })
    if (manualHoliday) return manualHoliday

    // 2. Check for recurring weekly holidays
    const dayIndex = today.getUTCDay().toString() // 0=Sunday, 6=Saturday
    const profile = await (prisma.schoolprofile as any).findFirst({
        select: { offDays: true }
    })
    
    if ((profile as any)?.offDays) {
        const offDaysArray = (profile as any).offDays.split(',')
        if (offDaysArray.includes(dayIndex)) {
            const days = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"]
            return {
                id: "recurring",
                name: `Libur Rutin ${days[parseInt(dayIndex)]}`,
                startDate: today,
                endDate: today,
                description: "Hari libur rutin sekolah"
            }
        }
    }

    return null
}


// Resilient model getter for Windows environment
function getModel(modelName: string) {
    const db = prisma as any;
    const capitalized = modelName.charAt(0).toUpperCase() + modelName.slice(1);
    return db[modelName] || db[capitalized];
}

// Haversine formula to calculate distance in meters
function getDistanceFromLatLonInM(lat1: number, lon1: number, lat2: number, lon2: number) {
    const R = 6371; // Radius of the earth in km
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2)
        ;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const d = R * c; // Distance in km
    return d * 1000; // Distance in meters
}

async function validateLocation(latitude: number, longitude: number) {
    const schoolProfile = await getModel('schoolprofile')?.findFirst()
    if (!schoolProfile?.latitude || !schoolProfile?.longitude) {
        return { error: "School location not configured" }
    }

    const distance = getDistanceFromLatLonInM(
        latitude, longitude,
        schoolProfile.latitude,
        schoolProfile.longitude
    )

    if (distance > (schoolProfile.radius || 100)) {
        return { error: `Terlalu jauh dari sekolah (${Math.round(distance)}m). Maksimal radius: ${schoolProfile.radius}m` }
    }
    return { success: true }
}

export async function checkInTeacher(latitude: number, longitude: number, photoUrl?: string, nipCode?: string) {
    const session = await auth()
    if (!session?.user || session.user.role === 'SISWA') {
        return { error: "Unauthorized" }
    }

    const db = prisma as any;
    const Teacher = db.teacher || db.Teacher;
    let teacher = await Teacher?.findUnique({
        where: { userId: session.user.id }
    })

    if (!teacher) {
        // Verify user still exists before creating
        const User = db.user || db.User;
        const dbUser = await User?.findUnique({ where: { id: session.user.id } });
        if (!dbUser) return { error: "Sesi tidak valid (User telah dihapus)" };

        teacher = await Teacher.create({
            data: {
                name: (session.user as any).name || (session.user as any).username || "Staff",
                userId: session.user.id,
            }
        })
    }

    const locVal = await validateLocation(latitude, longitude)
    if (locVal.error) return locVal

    const holiday = await checkHoliday()
    if (holiday) {
        return { error: `Hari ini libur: ${holiday.name}. Absensi dinonaktifkan.` }
    }

    const leave = await checkLeaveStatus()
    if (leave) {
        return { error: `Anda sedang ${leave.type} (Disetujui). Absensi dinonaktifkan.` }
    }


    const today = getJakartaDate()

    // @ts-ignore
    const existing = await getModel('teacher_attendance')?.findUnique({
        where: { teacherId_date: { teacherId: teacher.id, date: today } }
    })

    if (existing?.checkIn) {
        return { error: "Sudah absen masuk hari ini" }
    }

    if (!photoUrl && !nipCode) {
        return { error: "Foto selfie atau Kode NIP diperlukan untuk absen." }
    }

    if (nipCode) {
        if (!teacher.nip) {
            return { error: "Data NIP Anda belum terdaftar di sistem. Silakan hubungi admin." }
        }
        if (teacher.nip.trim() !== nipCode.trim()) {
            return { error: "NIP yang dimasukkan tidak sesuai dengan data profil Anda." }
        }
    }

    const now = new Date()
    const jakartaTime = new Intl.DateTimeFormat('en-GB', {
        timeZone: (process.env.NEXT_PUBLIC_TIMEZONE || (process.env.NEXT_PUBLIC_TIMEZONE || 'Asia/Jakarta')),
        hour: '2-digit', minute: '2-digit', hour12: false
    }).format(now)
    const [nowH, nowM] = jakartaTime.split(':').map(Number);
    const dayOfWeek = now.getDay() === 0 ? 7 : now.getDay()

    // Get Today's Schedules for the teacher
    const schedules = await (prisma as any).schedule.findMany({
        where: {
            teacherId: teacher.id,
            dayOfWeek: dayOfWeek
        },
        orderBy: { startTime: 'asc' }
    })

    const schoolProfile = await getModel('schoolprofile')?.findFirst()
    let lateThresholdStr = schoolProfile?.teacherLateTime || "07:30"

    if (schedules.length > 0) {
        const firstLessonStart = schedules[0].startTime
        const [h, m] = firstLessonStart.split(':').map(Number)
        let totalMinutes = h * 60 + m - 15
        if (totalMinutes < 0) totalMinutes = 0
        const lateH = Math.floor(totalMinutes / 60)
        const lateM = totalMinutes % 60
        lateThresholdStr = `${String(lateH).padStart(2, '0')}:${String(lateM).padStart(2, '0')}`
    }

    let status = "PRESENT"
    const [lateH, lateM] = lateThresholdStr.split(":").map(Number)

    if (nowH > lateH || (nowH === lateH && nowM >= lateM)) {
        status = "LATE"
    }

    let result: any;
    try {
        // Try to finding first to get ID
        const existingRecord = await getModel('teacher_attendance')?.findFirst({
            where: {
                teacherId: teacher.id,
                date: today
            }
        })

        if (existingRecord) {
            result = await getModel('teacher_attendance')?.update({
                where: { id: existingRecord.id },
                data: {
                    checkIn: now,
                    status: status,
                    locationLat: latitude,
                    locationLng: longitude,
                    photoUrl: photoUrl
                }
            })
        } else {
            // Try create
            try {
                result = await getModel('teacher_attendance')?.create({
                    data: {
                        teacherId: teacher.id,
                        date: today,
                        checkIn: now,
                        status: status,
                        locationLat: latitude,
                        locationLng: longitude,
                        photoUrl: photoUrl
                    }
                })
            } catch (createError: any) {
                if (createError.code === 'P2002') {
                    // One more try if someone created it in between
                    const lastTry = await getModel('teacher_attendance')?.findFirst({
                        where: { teacherId: teacher.id, date: today }
                    })
                    if (lastTry) {
                        result = await getModel('teacher_attendance')?.update({
                            where: { id: lastTry.id },
                            data: {
                                checkIn: now,
                                status: status,
                                locationLat: latitude,
                                locationLng: longitude,
                                photoUrl: photoUrl
                            }
                        })
                    }
                } else {
                    throw createError
                }
            }
        }
    } catch (error: any) {
        console.error("Attendance Error:", error)
        return { error: "Gagal memproses absen: " + error.message }
    }

    revalidatePath('/mobile-guru')
    revalidatePath('/dashboard/staff/attendance')
    return { success: true, message: `Berhasil absen masuk (${status})`, data: result }
}

export async function checkOutTeacher(latitude: number, longitude: number) {
    const session = await auth()
    if (!session?.user || session.user.role === 'SISWA') {
        return { error: "Unauthorized" }
    }

    const db = prisma as any;
    const Teacher = db.teacher || db.Teacher;
    let teacher = await Teacher?.findUnique({
        where: { userId: session.user.id }
    })

    if (!teacher) {
        // Verify user still exists before creating
        const User = db.user || db.User;
        const dbUser = await User?.findUnique({ where: { id: session.user.id } });
        if (!dbUser) return { error: "Sesi tidak valid (User telah dihapus)" };

        teacher = await Teacher.create({
            data: {
                name: (session.user as any).name || (session.user as any).username || "Staff",
                userId: session.user.id,
            }
        })
    }

    const locVal = await validateLocation(latitude, longitude)
    if (locVal.error) return locVal

    const holiday = await checkHoliday()
    if (holiday) {
        return { error: `Hari ini libur: ${holiday.name}. Absensi dinonaktifkan.` }
    }


    const today = getJakartaDate()
    const now = new Date()
    const jakartaTime = new Intl.DateTimeFormat('en-GB', {
        timeZone: (process.env.NEXT_PUBLIC_TIMEZONE || (process.env.NEXT_PUBLIC_TIMEZONE || 'Asia/Jakarta')),
        hour: '2-digit', minute: '2-digit', hour12: false
    }).format(now)
    const [nowH, nowM] = jakartaTime.split(':').map(Number);
    const nowMins = nowH * 60 + nowM;

    const dayOfWeek = now.getDay() === 0 ? 7 : now.getDay()
    const schedules = await (prisma as any).schedule.findMany({
        where: {
            teacherId: teacher.id,
            dayOfWeek: dayOfWeek
        },
        orderBy: { startTime: 'asc' }
    })

    const schoolProfile = await getModel('schoolprofile')?.findFirst()
    let checkoutThresholdStr = schoolProfile?.teacherCheckOutTime || "15:30"
    let hasSchedule = schedules.length > 0
    let lastLessonEnd = ""

    if (hasSchedule) {
        lastLessonEnd = schedules[schedules.length - 1].endTime
        checkoutThresholdStr = lastLessonEnd
    }

    const [coH, coM] = checkoutThresholdStr.split(":").map(Number)
    const checkOutMins = coH * 60 + coM

    if (nowMins < checkOutMins) {
        const errorMsg = hasSchedule 
            ? `Belum waktunya pulang. Jam terakhir Anda selesai pukul ${lastLessonEnd}.`
            : `Belum waktunya pulang (Jam keluar pegawai: ${checkoutThresholdStr}).`
        return { error: errorMsg }
    }

    let result: any;
    try {
        const existingRecord = await (prisma as any).teacher_attendance.findFirst({
            where: { teacherId: teacher.id, date: today }
        })

        if (existingRecord) {
            result = await getModel('teacher_attendance')?.update({
                where: { id: existingRecord.id },
                data: { checkOut: new Date() }
            })
        } else {
            try {
                result = await getModel('teacher_attendance')?.create({
                    data: {
                        teacherId: teacher.id,
                        date: today,
                        checkOut: new Date(),
                        status: 'PRESENT'
                    }
                })
            } catch (createError: any) {
                if (createError.code === 'P2002') {
                    const lastTry = await getModel('teacher_attendance')?.findFirst({
                        where: { teacherId: teacher.id, date: today }
                    })
                    if (lastTry) {
                        result = await getModel('teacher_attendance')?.update({
                            where: { id: lastTry.id },
                            data: { checkOut: new Date() }
                        })
                    }
                } else {
                    throw createError
                }
            }
        }
    } catch (error: any) {
        console.error("CheckOut Error:", error)
        return { error: "Gagal memproses absen keluar: " + error.message }
    }

    revalidatePath('/mobile-guru')
    revalidatePath('/dashboard/staff/attendance')
    return { success: true, message: "Berhasil absen keluar", data: result }
}

export async function getTeacherAttendanceToday() {
    const session = await auth()
    if (!session?.user) return null

    const db = prisma as any;
    const Teacher = db.teacher || db.Teacher;
    const teacher = await Teacher?.findUnique({
        where: { userId: session.user.id }
    })
    if (!teacher) return null

    const today = getJakartaDate()
    const Attendance = db.teacher_attendance || db.TeacherAttendance || db.teacher_attendance;
    if (!Attendance) return null;

    return await Attendance.findUnique({
        where: { teacherId_date: { teacherId: teacher.id, date: today } }
    })
}

// --- KBM Attendance Actions ---

export async function getTodaySchedules(targetDate?: string) {
    const session = await auth()
    if (!session?.user) return []

    const teacher = await prisma.teacher.findUnique({
        where: { userId: session.user.id }
    })
    if (!teacher) return []

    // Use custom date or current date
    const dateObj = targetDate ? new Date(targetDate) : new Date();
    
    // Convert to Jakarta timezone string "Monday", "Tuesday", etc.
    const jakartaDayStr = new Intl.DateTimeFormat('en-US', { timeZone: (process.env.NEXT_PUBLIC_TIMEZONE || (process.env.NEXT_PUBLIC_TIMEZONE || 'Asia/Jakarta')), weekday: 'long' }).format(dateObj)
    const dayMap: Record<string, number> = { Sunday: 7, Monday: 1, Tuesday: 2, Wednesday: 3, Thursday: 4, Friday: 5, Saturday: 6 }
    const dayOfWeek = dayMap[jakartaDayStr] ?? (dateObj.getDay() === 0 ? 7 : dateObj.getDay())

    const activeDate = targetDate 
        ? new Date(targetDate) 
        : getJakartaDate();
    activeDate.setUTCHours(0, 0, 0, 0);

    // Get requests where this teacher is a substitute for today and it's ACCEPTED
    const substituteRequests = await (prisma as any).teacher_substitute_request.findMany({
        where: {
            substituteTeacherId: teacher.id,
            date: activeDate,
            status: 'ACCEPTED'
        },
        select: { scheduleId: true }
    })
    const substituteScheduleIds = substituteRequests.map((r: any) => r.scheduleId)

    return await getModel('schedule')?.findMany({
        where: {
            OR: [
                { teacherId: teacher.id, dayOfWeek: dayOfWeek },
                { id: { in: substituteScheduleIds } }
            ]
        },
        include: {
            rombel: {
                include: { Renamedclass: true }
            },
            subject: true,
            teacher: { select: { name: true } },
            // @ts-ignore
            teacher_lesson_attendance: {
                where: { date: activeDate }
            }
        },
        orderBy: { startTime: 'asc' }
    })
}

export async function checkInKBM(scheduleId: string, latitude: number, longitude: number, photoUrl?: string, nipCode?: string) {
    const session = await auth()
    if (!session?.user) return { error: "Unauthorized" }

    if (!photoUrl && !nipCode) {
        return { error: "Foto selfie atau Kode NIP diperlukan untuk absen mapel." }
    }

    const db = prisma as any;
    const Teacher = db.teacher || db.Teacher;
    if (!Teacher) return { error: "Database model 'teacher' not found" };

    let teacher = await Teacher.findUnique({
        where: { userId: session.user.id }
    })
    if (!teacher) {
        // Verify user still exists before creating
        const User = db.user || db.User;
        const dbUser = await User?.findUnique({ where: { id: session.user.id } });
        if (!dbUser) return { error: "Sesi tidak valid (User telah dihapus)" };

        teacher = await Teacher.create({
            data: {
                name: (session.user as any).name || (session.user as any).username || "Staff",
                userId: session.user.id,
            }
        })
    }

    const locVal = await validateLocation(latitude, longitude)
    if (locVal.error) return locVal

    const holiday = await checkHoliday()
    if (holiday) {
        return { error: `Hari ini libur: ${holiday.name}. Absensi dinonaktifkan.` }
    }


    const today = getJakartaDate()

    const schoolProfile = await prisma.schoolprofile.findFirst()
    const radius = schoolProfile?.radius || 100

    if (nipCode) {
        if (!teacher.nip) {
            return { error: "Data NIP Anda belum terdaftar di sistem." }
        }
        if (teacher.nip !== nipCode) {
            return { error: "NIP yang dimasukkan tidak sesuai." }
        }
    }


    try {
        // Check if teacher is the original or an accepted substitute
        const schedule = await prisma.schedule.findUnique({ where: { id: scheduleId } })
        const isOriginal = schedule?.teacherId === teacher.id
        
        const substituteReq = await (prisma as any).teacher_substitute_request.findFirst({
            where: {
                scheduleId: scheduleId,
                substituteTeacherId: teacher.id,
                date: today,
                status: 'ACCEPTED'
            }
        })

        if (!isOriginal && !substituteReq) {
            return { error: "Anda tidak memiliki jadwal di kelas ini hari ini." }
        }

        const existingKBM = await getModel('teacher_lesson_attendance')?.findFirst({
            where: {
                scheduleId: scheduleId,
                date: today
            }
        })

        if (existingKBM && existingKBM.teacherId !== teacher.id) {
            return { error: "Kelas ini sudah diabsen oleh guru lain hari ini." }
        }

        if (existingKBM) {
            await getModel('teacher_lesson_attendance')?.update({
                where: { id: existingKBM.id },
                data: {
                    checkIn: new Date(),
                    locationLat: latitude,
                    locationLng: longitude,
                    photoUrl: photoUrl
                }
            })
            // Update radius with raw query to bypass stale client validation
            await prisma.$executeRawUnsafe(
                `UPDATE teacher_lesson_attendance SET radius = ? WHERE id = ?`,
                radius, existingKBM.id
            )
        } else {
            const created = await getModel('teacher_lesson_attendance')?.create({
                data: {
                    teacherId: teacher.id,
                    scheduleId: scheduleId,
                    date: today,
                    checkIn: new Date(),
                    locationLat: latitude,
                    locationLng: longitude,
                    photoUrl: photoUrl,
                    isSubstitute: !!substituteReq,
                    originalTeacherId: substituteReq?.originalTeacherId || schedule?.teacherId
                }
            })
            // Update radius with raw query to bypass stale client validation
            await prisma.$executeRawUnsafe(
                `UPDATE teacher_lesson_attendance SET radius = ? WHERE id = ?`,
                radius, created.id
            )
        }
    } catch (error: any) {
        if (error.code === 'P2002') {
            const updated = await getModel('teacher_lesson_attendance')?.update({
                where: {
                    teacherId_scheduleId_date: {
                        teacherId: teacher.id,
                        scheduleId: scheduleId,
                        date: today
                    }
                },
                data: {
                    checkIn: new Date(),
                    locationLat: latitude,
                    locationLng: longitude,
                    photoUrl: photoUrl
                }
            })
            // Update radius with raw query to bypass stale client validation
            await prisma.$executeRawUnsafe(
                `UPDATE teacher_lesson_attendance SET radius = ? WHERE id = ?`,
                radius, updated.id
            )
        } else {
            throw error;
        }
    }

    revalidatePath('/mobile-guru')
    revalidatePath('/dashboard/staff/attendance')

    // PWA Push Notification Trigger
    try {
        const sch = await prisma.schedule.findUnique({
            where: { id: scheduleId },
            include: { 
                subject: true, 
                rombel: true,
                teacher: true
            }
        });

        if (sch) {
            const students = await prisma.student.findMany({
                where: { rombelId: sch.rombelId },
                include: { user: { select: { pushSubscription: true } } }
            });

            const { sendPushNotification } = require("@/lib/push-notification");
            
            for (const s of students) {
                if (s.user?.pushSubscription) {
                    await sendPushNotification(
                        s.user.pushSubscription,
                        `Guru Masuk: ${sch.subject?.name}`,
                        `${sch.teacher?.name || 'Guru'} sudah masuk di kelas ${sch.rombel?.name}. Segera lakukan absensi mandiri!`,
                        sch.teacher?.photo || undefined,
                        '/mobile-siswa'
                    );
                }
            }
        }
    } catch (pushErr) {
        console.error("Failed to send push notifications:", pushErr);
    }

    return { success: true, message: "Berhasil absen KBM" }
}

export async function getTeacherClasses() {
    const session = await auth()
    if (!session?.user) return []

    const teacher = await prisma.teacher.findUnique({
        where: { userId: session.user.id }
    })
    if (!teacher) return []

    // Get substitute class IDs
    const subRequests = await (prisma as any).teacher_substitute_request.findMany({
        where: { substituteTeacherId: teacher.id, status: 'ACCEPTED' },
        select: { schedule: { select: { rombelId: true } } }
    })
    const subRombelIds = subRequests.map((r: any) => r.schedule.rombelId)

    // Get classes where teacher has schedules or is a substitute
    return await getModel('rombel')?.findMany({
        where: {
            OR: [
                { schedule: { some: { teacherId: teacher.id } } },
                { id: { in: subRombelIds } }
            ],
            semester: { isActive: true }
        },
        include: {
            Renamedclass: true,
            _count: { select: { student: true } }
        }
    })
}

export async function getStudentsByRombel(rombelId: string) {
    const db = prisma as any;
    
    // Get active academic year/semester start date
    const activeSemester = await db.semester.findFirst({
        where: { isActive: true },
        select: { createdAt: true }
    });
    const startDate = activeSemester?.createdAt || new Date(`${new Date().getFullYear()}-01-01`);

    return await db.student.findMany({
        where: { rombelId },
        select: {
            id: true,
            name: true,
            nis: true,
            photo: true,
            gender: true,
            attendance: {
                where: {
                    date: { gte: startDate }
                },
                select: {
                    status: true
                }
            }
        },
        orderBy: { name: 'asc' }
    });
}

export async function getLessonAttendanceDetail(scheduleId: string, rombelId: string, targetDate?: string) {
    const session = await auth()
    if (!session?.user || session.user.role === 'SISWA') return null
    const db = prisma as any

    const today = targetDate ? new Date(targetDate) : getJakartaDate()
    if (targetDate) today.setUTCHours(0,0,0,0)
    
    // Fetch all students in the class
    const studentsInClass = await db.student.findMany({
        where: { rombelId },
        select: { id: true, user: { select: { name: true } }, nis: true },
        orderBy: { user: { name: 'asc' } }
    })

    // Fetch lesson attendances for this schedule today
    const attendances = await db.lessonattendance.findMany({
        where: {
            scheduleId,
            date: today
        }
    })

    return studentsInClass.map((student: any) => {
        const att = attendances.find((a: any) => a.studentId === student.id)
        return {
            studentId: student.id,
            name: student.user?.name || "Unknown",
            nis: student.nis || "-",
            status: att ? att.status : null, // null means not yet checked in
            isMandiri: att ? att.notes === "MANDIRI" : false
        }
    })
}

export async function markStudentStatus(scheduleId: string, studentId: string, status: string, targetDate?: string) {
    const session = await auth()
    if (!session?.user || session.user.role === 'SISWA') {
        return { error: "Unauthorized" }
    }
    const db = prisma as any
    const today = targetDate ? new Date(targetDate) : getJakartaDate()
    if (targetDate) today.setUTCHours(0,0,0,0)

    try {
        await db.lessonattendance.upsert({
            where: {
                scheduleId_studentId_date: {
                    scheduleId,
                    studentId,
                    date: today
                }
            },
            update: { status },
            create: {
                scheduleId,
                studentId,
                date: today,
                status
            }
        })
        revalidatePath('/mobile-guru')
        return { success: true }
    } catch (error: any) {
        return { error: error.message }
    }
}

export async function seedSampleSchedule() {
    const session = await auth()
    if (!session?.user) return { error: "Unauthorized" }

    const db = prisma as any;
    const Teacher = db.teacher || db.Teacher;
    const teacher = await Teacher?.findUnique({
        where: { userId: session.user.id }
    })
    if (!teacher) return { error: "Teacher not found" }

    const rombel = await getModel('rombel')?.findFirst()
    const subject = await getModel('subject')?.findFirst()

    if (!rombel || !subject) return { error: "Need at least one rombel and subject in DB" }

    const dayOfWeek = new Date().getDay()
    
    await getModel('schedule')?.create({
        data: {
            teacherId: teacher.id,
            rombelId: rombel.id,
            subjectId: subject.id,
            dayOfWeek: dayOfWeek,
            startTime: "07:30",
            endTime: "09:00"
        }
    })

    revalidatePath('/mobile-guru')
    return { success: true }
}

export async function getDailyAttendanceReport(rombelId: string, date: string) {
    const targetDate = new Date(date)
    targetDate.setUTCHours(0, 0, 0, 0)
    const nextDay = new Date(targetDate)
    nextDay.setUTCDate(nextDay.getUTCDate() + 1)

    console.log(`[Report] Daily Report Rombel: ${rombelId}, Date: ${targetDate.toISOString()}`)

    const students = await getModel('student').findMany({
        where: { rombelId },
        select: {
            id: true,
            name: true,
            nis: true,
            attendance: {
                where: { 
                    date: {
                        gte: targetDate,
                        lt: nextDay
                    }
                },
                select: { status: true, checkIn: true, checkOut: true }
            }
        },
        orderBy: { name: 'asc' }
    })

    return students.map((s: any) => ({
        id: s.id,
        name: s.name,
        nis: s.nis,
        status: s.attendance[0]?.status || 'ABSENT',
        checkIn: s.attendance[0]?.checkIn,
        checkOut: s.attendance[0]?.checkOut
    }))
}

export async function getDailyRekapReport(rombelId: string) {
    const activeSemester = await getModel('semester').findFirst({ where: { isActive: true } })
    const startDate = activeSemester?.createdAt ? new Date(activeSemester.createdAt) : new Date(`${new Date().getFullYear()}-01-01`);
    startDate.setUTCHours(0, 0, 0, 0)

    console.log(`[Report] Fetching Daily Rekap for Rombel: ${rombelId}, StartDate: ${startDate.toISOString()}`)

    const students = await getModel('student').findMany({
        where: { rombelId },
        select: {
            id: true,
            name: true,
            nis: true,
            attendance: {
                where: { date: { gte: startDate } },
                select: { status: true }
            }
        },
        orderBy: { name: 'asc' }
    })

    return students.map((s: any) => {
        const counts = { PRESENT: 0, SICK: 0, EXCUSED: 0, ABSENT: 0 }
        s.attendance.forEach((a: any) => {
            const status = (a.status || '').toUpperCase() as keyof typeof counts;
            if (counts[status] !== undefined) {
                counts[status]++;
            }
        })
        return {
            ...s,
            rekap: counts
        }
    })
}

export async function getLessonRekapReport(rombelId: string, scheduleId?: string) {
    const session = await auth()
    if (!session?.user) return []
    
    const teacher = await getModel('teacher').findUnique({ where: { userId: session.user.id } })
    if (!teacher) return []

    const activeSemester = await getModel('semester').findFirst({ where: { isActive: true } })
    const startDate = activeSemester?.createdAt ? new Date(activeSemester.createdAt) : new Date(`${new Date().getFullYear()}-01-01`);
    startDate.setUTCHours(0, 0, 0, 0)

    console.log(`[Report] Fetching Lesson Rekap for Rombel: ${rombelId}, Teacher: ${teacher.id}, StartDate: ${startDate.toISOString()}, Schedule: ${scheduleId || 'ALL'}`)

    const attendanceWhere: any = {
        date: { gte: startDate },
        schedule: { teacherId: teacher.id }
    }
    if (scheduleId) {
        attendanceWhere.scheduleId = scheduleId
    }

    const students = await getModel('student').findMany({
        where: { rombelId },
        select: {
            id: true,
            name: true,
            nis: true,
            lessonattendance: {
                where: attendanceWhere,
                select: { status: true }
            }
        },
        orderBy: { name: 'asc' }
    })

    return students.map((s: any) => {
        const counts = { PRESENT: 0, SICK: 0, EXCUSED: 0, ABSENT: 0 }
        s.lessonattendance.forEach((a: any) => {
            const status = (a.status || 'PRESENT').toUpperCase() as keyof typeof counts;
            if (counts[status] !== undefined) {
                counts[status]++;
            }
        })
        return {
            ...s,
            rekap: counts
        }
    })
}

export async function getTeacherSchedulesByRombel(rombelId: string) {
    const session = await auth()
    if (!session?.user) return []

    const teacher = await prisma.teacher.findUnique({
        where: { userId: session.user.id }
    })
    if (!teacher) return []

    return await prisma.schedule.findMany({
        where: {
            teacherId: teacher.id,
            rombelId: rombelId
        },
        include: { subject: true },
        orderBy: { dayOfWeek: 'asc' }
    })
}

// --- Bank Soal & Hasil Ujian Actions ---

export async function getExamPackagesMobile() {
    const session = await auth()
    if (!session?.user) return []

    const teacher = await prisma.teacher.findUnique({
        where: { userId: session.user.id }
    })
    if (!teacher) return []

    return await (prisma as any).exam_package.findMany({
        where: { teacherId: teacher.id },
        include: {
            subject: true,
            _count: { select: { questions: true, sessions: true } }
        },
        orderBy: { createdAt: 'desc' }
    })
}

export async function getExamSessionsMobile() {
    const session = await auth()
    if (!session?.user) return []

    const teacher = await prisma.teacher.findUnique({
        where: { userId: session.user.id }
    })
    if (!teacher) return []

    // Get sessions where teacher is proctor OR owns the package
    return await (prisma as any).exam_session.findMany({
        where: {
            OR: [
                { package: { teacherId: teacher.id } },
                { proctor1Id: teacher.id },
                { proctor2Id: teacher.id }
            ]
        },
        include: {
            package: { include: { subject: true } },
            rombels: { include: { rombel: true } },
            _count: { select: { participations: true } }
        },
        orderBy: { startTime: 'desc' }
    })
}

export async function getExamResultsMobile(sessionId: string) {
    const session = await auth()
    if (!session?.user) return []

    const participations = await (prisma as any).exam_participation.findMany({
        where: { sessionId },
        include: {
            student: {
                select: { id: true, name: true, nis: true, photo: true }
            },
            answers: {
                where: {
                    question: { type: { not: 'PG' } },
                    score: 0,
                    OR: [
                        { aiFeedback: null },
                        { aiFeedback: "" }
                    ]
                },
                select: { id: true }
            }
        },
        orderBy: { student: { name: 'asc' } }
    })

    return participations.map((p: any) => ({
        ...p,
        pendingManualGrading: p.answers.length
    }))
}

// --- CURD Bank Soal Mobile ---

export async function getSubjects() {
    return await prisma.subject.findMany({
        orderBy: { name: 'asc' }
    })
}

export async function getAcademicStructure() {
    const year = await prisma.academicyear.findFirst({ where: { isActive: true } })
    const sem = await prisma.semester.findFirst({ where: { isActive: true } })
    const levels = await prisma.schoollevel.findMany()
    return { year, sem, levels }
}

export async function upsertExamPackage(data: {
    id?: string;
    title: string;
    subjectId: string;
    grade?: string;
    schoolLevelId?: string;
    academicYearId?: string;
    semesterId?: string;
    passingGrade?: number;
    pgWeight?: number;
    essayWeight?: number;
}) {
    const session = await auth()
    if (!session?.user) return { error: "Unauthorized" }

    const teacher = await prisma.teacher.findUnique({
        where: { userId: session.user.id }
    })
    if (!teacher) return { error: "Teacher not found" }

    try {
        if (data.id) {
            await (prisma as any).exam_package.update({
                where: { id: data.id },
                data: { ...data, id: undefined, teacherId: teacher.id }
            })
        } else {
            await (prisma as any).exam_package.create({
                data: { ...data, teacherId: teacher.id }
            })
        }
        revalidatePath('/mobile-guru')
        return { success: true }
    } catch (e: any) {
        return { error: e.message }
    }
}

export async function deleteExamPackage(id: string) {
    try {
        // Simple delete for now, actual desktop delete handles more complex cleanup
        // But question deletion is cascaded in schema
        await (prisma as any).exam_package.delete({ where: { id } })
        revalidatePath('/mobile-guru')
        return { success: true }
    } catch (e: any) {
        return { error: e.message }
    }
}

export async function getExamPackageWithQuestions(id: string) {
    return await (prisma as any).exam_package.findUnique({
        where: { id },
        include: {
            questions: { orderBy: { order: 'asc' } },
            subject: true
        }
    })
}

export async function upsertQuestion(data: {
    id?: string;
    packageId: string;
    text: string;
    type: string;
    options?: string;
    correctAnswer?: string;
    weight?: number;
    order?: number;
}) {
    try {
        if (data.id) {
            await (prisma as any).question.update({
                where: { id: data.id },
                data: { ...data, id: undefined }
            })
        } else {
            await (prisma as any).question.create({
                data: data
            })
        }
        revalidatePath('/mobile-guru')
        return { success: true }
    } catch (e: any) {
        return { error: e.message }
    }
}

export async function deleteQuestionMobile(id: string) {
    try {
        await (prisma as any).question.delete({ where: { id } })
        revalidatePath('/mobile-guru')
        return { success: true }
    } catch (e: any) {
        return { error: e.message }
    }
}


export async function updateTeacherProfile(data: any) {
    const session = await auth()
    if (!session?.user || session.user.role === 'SISWA') {
        return { error: "Unauthorized" }
    }

    try {
        const teacher = await prisma.teacher.findUnique({
            where: { userId: session.user.id }
        })

        if (!teacher) return { error: "Teacher profile not found" }

        const { name, photo, pob, dob, gender, religion, phone, address, maritalStatus } = data

        // Update User Name
        if (name) {
            await (prisma as any).user.update({
                where: { id: session.user.id },
                data: { name }
            })
        }

        // Update Teacher Profile
        await (prisma as any).teacher.update({
            where: { id: teacher.id },
            data: {
                name: name || teacher.name,
                photo,
                pob,
                dob: dob ? new Date(dob) : null,
                gender,
                religion,
                phone,
                address,
                maritalStatus
            }
        })

        revalidatePath('/mobile-guru')
        return { success: true }
    } catch (e: any) {
        console.error("Update Profile Error:", e)
        return { error: e.message }
    }
}

export async function getSchoolProfile() {
    try {
        return await (prisma as any).schoolprofile.findFirst()
    } catch (e) {
        console.error("Error fetching school profile:", e)
        return null
    }
}

export async function getGradingDataMobile(participationId: string) {
    if (!participationId) return null;
    const p = prisma as any;

    try {
        const current = await p.exam_participation.findUnique({
            where: { id: participationId },
            include: {
                student: true,
                answers: {
                    include: {
                        question: true
                    }
                },
                session: {
                    include: {
                        package: {
                            include: {
                                questions: { orderBy: { order: 'asc' } },
                                subject: true,
                            }
                        },
                        participations: {
                            select: {
                                id: true,
                                status: true,
                                score: true,
                                student: {
                                    select: {
                                        id: true,
                                        name: true,
                                        nis: true
                                    }
                                }
                            },
                            orderBy: { student: { name: 'asc' } }
                        }
                    }
                }
            }
        });

        if (!current) return null;
        const siblings = current.session?.participations || [];
        return { current, siblings };
    } catch (error) {
        console.error("Grading Data Fetch Error:", error);
        return null;
    }
}

export async function calculateParticipationScoreMobile(participationId: string) {
    const p = prisma as any;
    const participation = await p.exam_participation.findUnique({
        where: { id: participationId },
        include: {
            answers: { include: { question: true } },
            session: { include: { package: { include: { questions: true } } } }
        }
    });

    if (!participation) return 0;

    const pkg = participation.session.package;
    const allQuestions = pkg.questions;
    const pgQuestions = allQuestions.filter((q: any) => q.type === 'PG');
    const essayQuestions = allQuestions.filter((q: any) => q.type !== 'PG');

    let pgMax = 0;
    for (const q of pgQuestions) pgMax += q.weight || 1;
    let essayMax = 0;
    for (const q of essayQuestions) essayMax += q.weight || 1;

    let pgEarned = 0;
    let essayEarned = 0;

    for (const ans of participation.answers) {
        if (ans.question.type === 'PG') {
            let correctText = (ans.question.correctAnswer || '').trim().toUpperCase();
            const parsedIdx = parseInt(correctText, 10);
            if (!isNaN(parsedIdx)) {
                correctText = String.fromCharCode(65 + parsedIdx);
            }
            const studentAnsText = (ans.answerText || '').trim().toUpperCase();
            const isCorrect = correctText === studentAnsText;
            pgEarned += (isCorrect ? (ans.question.weight || 1) : 0);
        } else {
            essayEarned += ans.score || 0;
        }
    }

    const rawPg = pgMax > 0 ? (pgEarned / pgMax) * 100 : 0;
    const rawEssay = essayMax > 0 ? (essayEarned / essayMax) * 100 : 0;
    const pgWeightVal = pkg.pgWeight ?? 100;
    const essayWeightVal = pkg.essayWeight ?? 0;
    const finalScore = (rawPg * (pgWeightVal / 100)) + (rawEssay * (essayWeightVal / 100));

    await p.exam_participation.update({
        where: { id: participationId },
        data: { score: finalScore }
    });

    return finalScore;
}

export async function upsertStudentAnswerScoreMobile(participationId: string, questionId: string, score: number, feedback?: string) {
    try {
        const p = prisma as any;
        const existing = await p.student_answer.findFirst({
            where: { participationId, questionId }
        });

        if (existing) {
            await p.student_answer.update({
                where: { id: existing.id },
                data: {
                    score,
                    aiFeedback: feedback || undefined
                }
            });
        } else {
            await p.student_answer.create({
                data: {
                    participationId,
                    questionId,
                    score,
                    answerText: "(Koreksi manual - Tidak dijawab siswa)",
                    aiFeedback: feedback
                }
            });
        }

        const updatedScore = await calculateParticipationScoreMobile(participationId);
        revalidatePath('/mobile-guru')
        return { success: true, score: updatedScore };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

export async function gradeWithAIMobile(questionText: string, studentAnswer: string, maxScore: number) {
    try {
        if (!process.env.GEMINI_API_KEY) return { success: false, error: "Gemini API Key belum disetel" }
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        const model = genAI.getGenerativeModel({
            model: "gemini-flash-latest",
            generationConfig: { responseMimeType: "application/json" }
        });

        const prompt = `Anda asisten guru profesional. Nilailah jawaban essay ini.\nPERTANYAAN: ${questionText}\nJAWABAN SISWA: ${studentAnswer}\nSKOR MAKSIMAL: ${maxScore}\nFormat JSON: { "score": number, "feedback": "string" }`;
        const result = await model.generateContent(prompt);
        const data = JSON.parse(result.response.text());

        return {
            success: true,
            score: typeof data.score === 'number' ? data.score : 0,
            feedback: data.feedback || "Tidak ada feedback."
        };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

export async function gradeWithGroqMobile(questionText: string, studentAnswer: string, maxScore: number) {
    try {
        if (!process.env.GROQ_API_KEY) return { success: false, error: "Groq API Key belum disetel" }
        const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
        const prompt = `Anda asisten guru. Nilailah jawaban essay ini.\nPERTANYAAN: ${questionText}\nJAWABAN SISWA: ${studentAnswer}\nSKOR MAKSIMAL: ${maxScore}\nFormat JSON:\n{ "score": number, "feedback": "penjelasan singkat" }`;
        
        const completion = await groq.chat.completions.create({
            messages: [{ role: "user", content: prompt }],
            model: "llama-3.3-70b-versatile",
            response_format: { type: "json_object" }
        });

        const data = JSON.parse(completion.choices[0]?.message?.content || "{}");
        return {
            success: true,
            score: typeof data.score === 'number' ? data.score : 0,
            feedback: data.feedback || "Tidak ada feedback."
        };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}
export async function getPersonalAttendanceHistory() {
    const session = await auth()
    if (!session?.user) return []

    const teacher = await prisma.teacher.findUnique({
        where: { userId: session.user.id }
    })
    if (!teacher) return []

    return await (prisma as any).teacher_attendance.findMany({
        where: { teacherId: teacher.id },
        orderBy: { date: 'desc' },
        take: 30
    })
}
export async function checkLeaveStatus() {
    const session = await auth()
    if (!session?.user) return null
    const today = getJakartaDate()
    
    return await (prisma as any).teacher_leave_request.findFirst({
        where: {
            teacher: { userId: session.user.id },
            startDate: { lte: today },
            endDate: { gte: today },
            status: 'APPROVED'
        }
    })
}



export async function submitSpecialAttendance(data: { type: 'SAKIT' | 'IJIN', notes?: string, documentUrl: string }) {
    const session = await auth()
    if (!session?.user || session.user.role === 'SISWA') return { error: "Unauthorized" }

    const teacher = await prisma.teacher.findUnique({ where: { userId: session.user.id } })
    if (!teacher) return { error: "Teacher not found" }

    const today = getJakartaDate()
    
    // Check if already has attendance
    const existing = await (prisma as any).teacher_attendance.findUnique({
        where: { teacherId_date: { teacherId: teacher.id, date: today } }
    })

    if (existing?.checkIn) return { error: "Anda sudah melakukan absen masuk hari ini" }

    const now = new Date() // Use current time for checkIn as reporting time
    try {
        await (prisma as any).teacher_attendance.upsert({
            where: { teacherId_date: { teacherId: teacher.id, date: today } },
            update: {
                status: data.type,
                notes: data.notes,
                documentUrl: data.documentUrl,
                checkIn: now
            },
            create: {
                teacherId: teacher.id,
                date: today,
                status: data.type,
                notes: data.notes,
                documentUrl: data.documentUrl,
                checkIn: now
            }
        })
        revalidatePath('/mobile-guru')
        return { success: true, message: `Berhasil mengajukan ${data.type} hari ini.` }
    } catch (e: any) {
        return { error: e.message }
    }
}

export async function submitLeaveRequest(data: { type: string, startDate: string, endDate: string, reason: string, documentUrl?: string }) {
    const session = await auth()
    if (!session?.user || session.user.role === 'SISWA') return { error: "Unauthorized" }

    const teacher = await prisma.teacher.findUnique({ where: { userId: session.user.id } })
    if (!teacher) return { error: "Teacher not found" }

    try {
        await (prisma as any).teacher_leave_request.create({
            data: {
                teacherId: teacher.id,
                type: data.type,
                startDate: new Date(data.startDate),
                endDate: new Date(data.endDate),
                reason: data.reason,
                documentUrl: data.documentUrl,
                status: 'PENDING'
            }
        })
        revalidatePath('/mobile-guru')
        return { success: true, message: "Permohonan cuti berhasil diajukan." }
    } catch (e: any) {
        return { error: e.message }
    }
}

export async function getMyLeaveRequests() {
    const session = await auth()
    if (!session?.user) return []

    const teacher = await prisma.teacher.findUnique({ where: { userId: session.user.id } })
    if (!teacher) return []

    return await (prisma as any).teacher_leave_request.findMany({
        where: { teacherId: teacher.id },
        orderBy: { createdAt: 'desc' },
        take: 10
    })
}

// --- Substitute Teacher Actions ---

export async function getAllTeachersForSubstitute() {
    const session = await auth()
    if (!session?.user) return []

    return await prisma.teacher.findMany({
        where: { user: { isActive: true } },
        select: { id: true, name: true, phone: true },
        orderBy: { name: 'asc' }
    })
}

export async function requestTeacherSubstitute(data: { 
    scheduleId: string, 
    substituteTeacherId: string, 
    reason: string 
}) {
    const session = await auth()
    if (!session?.user) return { error: "Unauthorized" }

    const originalTeacher = await prisma.teacher.findUnique({ 
        where: { userId: session.user.id } 
    })
    if (!originalTeacher) return { error: "Guru tidak ditemukan" }

    const substituteTeacher = await prisma.teacher.findUnique({
        where: { id: data.substituteTeacherId }
    })
    if (!substituteTeacher) return { error: "Guru pengganti tidak ditemukan" }

    const schedule = await prisma.schedule.findUnique({
        where: { id: data.scheduleId },
        include: { subject: true, rombel: true }
    })
    if (!schedule) return { error: "Jadwal tidak ditemukan" }

    const today = getJakartaDate()
    const token = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15)

    try {
        const request = await (prisma as any).teacher_substitute_request.create({
            data: {
                scheduleId: data.scheduleId,
                originalTeacherId: originalTeacher.id,
                substituteTeacherId: data.substituteTeacherId,
                date: today,
                reason: data.reason,
                token: token,
                status: 'PENDING'
            }
        })

        // Send WA to Substitute Teacher
        if (substituteTeacher.phone) {
            const baseUrl = process.env.NEXTAUTH_URL || "http://localhost:3000"
            const verifyUrl = `${baseUrl}/verify-substitute?token=${token}`
            
            const dateStr = format(today, "EEEE, dd MMMM yyyy", { locale: idLocale })
            const message = `*PERMINTAAN GURU PENGGANTI*\n\nHalo Bapak/Ibu *${substituteTeacher.name}*,\n\nBapak/Ibu *${originalTeacher.name}* meminta Anda untuk menggantikan kelas beliau:\n\n📅 *Hari/Tgl:* ${dateStr}\n📖 *Mapel:* ${schedule.subject.name}\n👥 *Kelas:* ${schedule.rombel.name}\n⏰ *Waktu:* ${schedule.startTime} - ${schedule.endTime}\n📝 *Alasan:* ${data.reason || "-"}\n\nSilakan konfirmasi permintaan ini melalui link berikut:\n\n✅ *TERIMA:* ${verifyUrl}&action=accept\n❌ *TOLAK:* ${verifyUrl}&action=reject\n\nTerima kasih.`
            
            await sendWhatsAppMessage(substituteTeacher.phone, message)
        }

        revalidatePath('/mobile-guru')
        return { success: true, message: "Permintaan guru pengganti berhasil dikirim ke " + substituteTeacher.name }
    } catch (error: any) {
        console.error("Substitute request error:", error)
        return { error: "Gagal membuat permintaan" }
    }
}

export async function verifySubstituteRequest(token: string, action: 'accept' | 'reject') {
    const p = prisma as any
    const request = await p.teacher_substitute_request.findUnique({
        where: { token },
        include: {
            originalTeacher: true,
            substituteTeacher: true,
            schedule: { include: { subject: true, rombel: true } }
        }
    })

    if (!request) return { error: "Permintaan tidak ditemukan atau token tidak valid" }
    if (request.status !== 'PENDING') return { error: "Permintaan ini sudah diproses sebelumnya (Status: " + request.status + ")" }

    const newStatus = action === 'accept' ? 'ACCEPTED' : 'REJECTED'

    try {
        await p.teacher_substitute_request.update({
            where: { id: request.id },
            data: { status: newStatus }
        })

        const dateStr = format(new Date(request.date), "EEEE, dd MMMM yyyy", { locale: idLocale })
        
        // Notify Original Teacher
        if (request.originalTeacher.phone) {
            const statusLabel = action === 'accept' ? "✅ *DITERIMA*" : "❌ *DITOLAK*"
            const message = `*HASIL PERMINTAAN GURU PENGGANTI*\n\nHalo *${request.originalTeacher.name}*,\n\nPermintaan guru pengganti Anda untuk:\n\n📅 *Hari/Tgl:* ${dateStr}\n📖 *Mapel:* ${request.schedule.subject.name}\n👥 *Kelas:* ${request.schedule.rombel.name}\n\nTelah ${statusLabel} oleh *${request.substituteTeacher.name}*.\n\nTerima kasih.`
            await sendWhatsAppMessage(request.originalTeacher.phone, message)
        }

        // Notify Substitute Teacher (Confirmation)
        if (action === 'accept' && request.substituteTeacher.phone) {
            const message = `*KONFIRMASI GURU PENGGANTI*\n\nHalo *${request.substituteTeacher.name}*,\n\nAnda telah *MENERIMA* permintaan untuk menggantikan kelas *${request.originalTeacher.name}* pada:\n\n📅 *Hari/Tgl:* ${dateStr}\n📖 *Mapel:* ${request.schedule.subject.name}\n👥 *Kelas:* ${request.schedule.rombel.name}\n\nJadwal ini sekarang dapat Anda akses di halaman Mobile Guru Anda.\n\nTerima kasih.`
            await sendWhatsAppMessage(request.substituteTeacher.phone, message)
        }

        return { success: true, status: newStatus, teacherName: request.substituteTeacher.name }
    } catch (error: any) {
        return { error: "Gagal memproses verifikasi" }
    }
}

export async function getMySubstituteRequests() {
    const session = await auth()
    if (!session?.user) return []

    const teacher = await prisma.teacher.findUnique({ where: { userId: session.user.id } })
    if (!teacher) return []

    const today = getJakartaDate()

    return await (prisma as any).teacher_substitute_request.findMany({
        where: {
            OR: [
                { originalTeacherId: teacher.id },
                { substituteTeacherId: teacher.id }
            ],
            date: today
        },
        include: {
            originalTeacher: true,
            substituteTeacher: true,
            schedule: { include: { subject: true, rombel: true } }
        },
        orderBy: { createdAt: 'desc' }
    })
}
