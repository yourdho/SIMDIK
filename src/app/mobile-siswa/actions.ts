'use server'

import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { payBill } from "../dashboard/bills/actions"
import fs from 'fs'
import path from 'path'
const Midtrans = require('midtrans-client')

function getJakartaDate() {
    const todayStr = new Intl.DateTimeFormat('en-CA', { timeZone: (process.env.NEXT_PUBLIC_TIMEZONE || (process.env.NEXT_PUBLIC_TIMEZONE || 'Asia/Jakarta')) }).format(new Date())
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
    const profile = await (prisma as any).schoolprofile.findFirst({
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


export async function getHolidayToday() {
    return await checkHoliday()
}

// Haversine formula to calculate distance in meters
function getDistanceFromLatLonInM(lat1: number, lon1: number, lat2: number, lon2: number) {
    const R = 6371; // Radius of the earth in km
    const dLat = deg2rad(lat2 - lat1);  // deg2rad below
    const dLon = deg2rad(lon2 - lon1);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2)
        ;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const d = R * c; // Distance in km
    return d * 1000; // Distance in meters
}

function deg2rad(deg: number) {
    return deg * (Math.PI / 180)
}

export async function checkIn(latitude: number, longitude: number, photoUrl?: string, nisCode?: string) {
    const session = await auth()
    if (!session?.user || session.user.role !== 'SISWA') {
        return { error: "Unauthorized" }
    }

    const user = await prisma.user.findUnique({
        where: { id: session.user.id },
        include: { student: true }
    })

    if (!user?.student) {
        return { error: "Student profile not found" }
    }

    const holiday = await checkHoliday()
    if (holiday) {
        return { error: `Hari ini libur: ${holiday.name}. Absensi dinonaktifkan.` }
    }

    const schedule = await getTodaySchedule()
    if (schedule.length === 0) {
        return { error: "Hari ini tidak ada jadwal pelajaran. Absensi dinonaktifkan." }
    }

    // Operational Hours Check
    const jakartaTime = new Intl.DateTimeFormat('en-GB', {
        timeZone: (process.env.NEXT_PUBLIC_TIMEZONE || (process.env.NEXT_PUBLIC_TIMEZONE || 'Asia/Jakarta')),
        hour: '2-digit', minute: '2-digit', hour12: false
    }).format(new Date())
    const [nowH, nowM] = jakartaTime.split(':').map(Number);
    const nowMinutes = nowH * 60 + nowM;

    const [startH, startM] = schedule[0].startTime.split(':').map(Number);
    const startMins = startH * 60 + startM;

    let maxEndMins = 0;
    for (const sch of schedule) {
        const [h, m] = sch.endTime.split(':').map(Number);
        const mins = h * 60 + m;
        if (mins > maxEndMins) maxEndMins = mins;
    }

    if (nowMinutes < startMins - 120 || nowMinutes > maxEndMins + 240) {
        return { error: "Di luar jam operasional. Absensi hanya dapat dilakukan mulai 2 jam sebelum pelajaran pertama dan maksimal 4 jam setelah pelajaran terakhir." }
    }

    if (!photoUrl && !nisCode) {
        return { error: "Foto selfie atau Kode NIS diperlukan untuk absen." }
    }

    if (nisCode) {
        if (!user.student.nis) {
            return { error: "Data NIS Anda belum terdaftar di sistem." }
        }
        if (user.student.nis !== nisCode) {
            return { error: "NIS yang dimasukkan tidak sesuai dengan data Anda." }
        }
    }

    // 1. Validate Location (Geofencing)
    const schoolProfile = await prisma.schoolprofile.findFirst()
    if (!schoolProfile?.latitude || !schoolProfile?.longitude) {
        return { error: "School location not configured" }
    }

    const distance = getDistanceFromLatLonInM(
        latitude, longitude,
        schoolProfile.latitude,
        schoolProfile.longitude
    )

    if (distance > schoolProfile.radius) {
        return { error: `You are too far from school (${Math.round(distance)}m). Max radius: ${schoolProfile.radius}m` }
    }

    // 2. Check if already checked in today
    const today = getJakartaDate()

    const existingAttendance = await prisma.attendance.findUnique({
        where: {
            studentId_date: {
                studentId: user.student.id,
                date: today
            }
        }
    })

    if (existingAttendance?.checkIn) {
        return { error: "Already checked in today" }
    }

    // 3. Create/Update Attendance
    const now = new Date()
    // Determine status based on time using configured studentLateTime
    // Use the nowH and nowM from Jakarta time calculated above
    let status = "PRESENT"
    const lateTimeStr = schoolProfile?.studentLateTime || "07:15"
    const [lateH, lateM] = lateTimeStr.split(":").map(Number)

    if (nowH > lateH || (nowH === lateH && nowM >= lateM)) {
        status = "LATE"
    }

    await prisma.attendance.upsert({
        where: {
            studentId_date: {
                studentId: user.student.id,
                date: today
            }
        },
        update: {
            checkIn: now,
            status: status,
            locationLat: latitude,
            locationLng: longitude,
            photoUrl: photoUrl
        },
        create: {
            studentId: user.student.id,
            date: today,
            checkIn: now,
            status: status,
            locationLat: latitude,
            locationLng: longitude,
            photoUrl: photoUrl
        }
    })

    // Record activity
    await prisma.student_activity.create({
        data: {
            studentId: user.student.id,
            type: "ATTENDANCE",
            caption: `Melakukan Absensi Masuk (Status: ${status})`,
        }
    })

    revalidatePath('/mobile')
    return { success: true, message: `Checked in successfully (${status})` }
}

export async function checkOut(latitude: number, longitude: number, photoUrl?: string, nisCode?: string) {
    const session = await auth()
    if (!session?.user || session.user.role !== 'SISWA') {
        return { error: "Unauthorized" }
    }

    const user = await prisma.user.findUnique({
        where: { id: session.user.id },
        include: { student: true }
    })

    if (!user?.student) {
        return { error: "Student profile not found" }
    }

    const holiday = await checkHoliday()
    if (holiday) {
        return { error: `Hari ini libur: ${holiday.name}. Absensi dinonaktifkan.` }
    }

    const schedule = await getTodaySchedule()
    if (schedule.length === 0) {
        return { error: "Hari ini tidak ada jadwal pelajaran. Absensi dinonaktifkan." }
    }

    // Operational Hours Check
    const jakartaTime = new Intl.DateTimeFormat('en-GB', {
        timeZone: (process.env.NEXT_PUBLIC_TIMEZONE || (process.env.NEXT_PUBLIC_TIMEZONE || 'Asia/Jakarta')),
        hour: '2-digit', minute: '2-digit', hour12: false
    }).format(new Date())
    const [nowH, nowM] = jakartaTime.split(':').map(Number);
    const nowMinutes = nowH * 60 + nowM;

    const [startH, startM] = schedule[0].startTime.split(':').map(Number);
    const startMins = startH * 60 + startM;

    let maxEndMins = 0;
    for (const sch of schedule) {
        const [h, m] = sch.endTime.split(':').map(Number);
        const mins = h * 60 + m;
        if (mins > maxEndMins) maxEndMins = mins;
    }

    if (nowMinutes < startMins - 120 || nowMinutes > maxEndMins + 240) {
        return { error: "Di luar jam operasional. Absensi hanya dapat dilakukan mulai 2 jam sebelum pelajaran pertama dan maksimal 4 jam setelah pelajaran terakhir." }
    }

    if (!photoUrl && !nisCode) {
        return { error: "Foto selfie atau Kode NIS diperlukan untuk absen keluar." }
    }

    if (nisCode) {
        if (!user.student.nis) {
            return { error: "Data NIS Anda belum terdaftar di sistem." }
        }
        if (user.student.nis !== nisCode) {
            return { error: "NIS yang dimasukkan tidak sesuai dengan data Anda." }
        }
    }

    // Validate Location
    const schoolProfile = await prisma.schoolprofile.findFirst()
    if (schoolProfile?.latitude && schoolProfile?.longitude) {
        const distance = getDistanceFromLatLonInM(
            latitude, longitude,
            schoolProfile.latitude,
            schoolProfile.longitude
        )
        if (distance > schoolProfile.radius) {
            return { error: `You are too far from school (${Math.round(distance)}m).` }
        }
    }

    if (schoolProfile?.studentCheckOutTime) {
        const [coH, coM] = schoolProfile.studentCheckOutTime.split(":").map(Number)
        const checkOutMins = coH * 60 + coM
        const currentMins = nowH * 60 + nowM

        if (currentMins < checkOutMins) {
            return { error: `Belum waktu pulang (Batas jam pulang: ${schoolProfile.studentCheckOutTime}).` }
        }
    }

    const today = getJakartaDate()

    await prisma.attendance.update({
        where: {
            studentId_date: {
                studentId: user.student.id,
                date: today
            }
        },
        data: {
            checkOut: new Date(),
            locationLat: latitude,
            locationLng: longitude,
            photoUrl: photoUrl ?? null
        }
    })

    // Record activity
    await prisma.student_activity.create({
        data: {
            studentId: user.student.id,
            type: "ATTENDANCE",
            caption: "Melakukan Absensi Keluar",
        }
    })

    revalidatePath('/mobile')
    return { success: true }
}

export async function getStudentData() {
    const session = await auth()
    if (!session?.user || session.user.role !== 'SISWA') return null

    const studentData = await prisma.student.findUnique({
        where: { userId: session.user.id },
        include: {
            rombel: true,
            academicyear: true
        }
    })

    if (studentData) {
        // Map back to expected format
        return {
            ...studentData,
            academicYear: (studentData as { academicyear: any }).academicyear
        }
    }
    return null
}

export async function getTodayAttendance(studentId: string) {
    const today = getJakartaDate()

    return await prisma.attendance.findUnique({
        where: {
            studentId_date: {
                studentId,
                date: today
            }
        }
    })
}

export async function getFinancialData() {
    const session = await auth()
    if (!session?.user || session.user.role !== 'SISWA') return { bills: [], transactions: [] }

    const student = await prisma.student.findUnique({
        where: { userId: session.user.id }
    })
    if (!student) return { bills: [], transactions: [] }

    const bills = await prisma.bill.findMany({
        where: {
            studentId: student.id,
            status: { in: ['UNPAID', 'PARTIAL'] }
        },
        orderBy: { dueDate: 'asc' }
    })

    const transactions = await prisma.transaction.findMany({
        where: { 
            studentId: student.id,
            status: { in: ['SUCCESS', 'PENDING', 'FAILED'] }
        },
        orderBy: { date: 'desc' },
        take: 50
    })

    const pureSavingsTransactions = await prisma.pure_savings_transaction.findMany({
        where: { studentId: student.id },
        orderBy: { date: 'desc' },
        take: 20
    })

    return { 
        bills, 
        transactions, 
        savingsBalance: (student as any).savingsBalance || 0,
        pureSavingsBalance: (student as any).pureSavingsBalance || 0,
        pureSavingsTransactions
    }
}

export async function getProducts() {
    return await prisma.product.findMany({
        where: { stock: { gt: 0 } },
        orderBy: { category: 'asc' }
    })
}

export async function buyProduct(items: { productId: string, quantity: number }[], paymentMethod: string) {
    const session = await auth()
    if (!session?.user || session.user.role !== 'SISWA') return { error: "Unauthorized" }

    const student = await prisma.student.findUnique({
        where: { userId: session.user.id }
    })
    if (!student) return { error: "Student not found" }

    // Calculate total and validation
    let totalAmount = 0
    const saleDetails = []

    for (const item of items) {
        const product = await prisma.product.findUnique({ where: { id: item.productId } })
        if (!product || product.stock < item.quantity) {
            return { error: `Stock unavailable for product ${product?.name || item.productId}` }
        }
        totalAmount += product.price * item.quantity
        saleDetails.push({
            productId: item.productId,
            quantity: item.quantity,
            price: product.price,
            subtotal: product.price * item.quantity
        })
    }

    // Create Sale
    const sale = await prisma.sale.create({
        data: {
            studentId: student.id,
            totalAmount: totalAmount,
            paymentMethod: paymentMethod, // 'CASH', 'TRANSFER', 'INSTALLMENT'
            saledetail: {
                create: saleDetails
            }
        }
    })

    // Update Stock
    for (const item of items) {
        await prisma.product.update({
            where: { id: item.productId },
            data: { stock: { decrement: item.quantity } }
        })
    }

    // Handle Payment
    if (paymentMethod === 'DEPOSIT') {
        if ((student as any).savingsBalance < totalAmount) {
            return { error: `Saldo dompet siswa tidak mencukupi (Saldo: Rp ${((student as any).savingsBalance || 0).toLocaleString("id-ID")})` }
        }

        await prisma.$transaction([
            prisma.student.update({
                where: { id: student.id },
                data: { savingsBalance: { decrement: totalAmount } }
            }),
            prisma.transaction.create({
                data: {
                    saleId: sale.id,
                    studentId: student.id,
                    amount: totalAmount,
                    type: 'IN',
                    category: 'PENJUALAN_TOKO',
                    description: `Proses Pembelian Mobile via Dompet #${sale.id.substring(0, 8)}`,
                    paymentMethod: 'DEPOSIT',
                    status: 'PENDING'
                }
            })
        ])
        revalidatePath('/mobile-siswa')
        return { success: true, message: "Pembelian diajukan menggunakan dompet siswa! Tunggu verifikasi admin." }
    } else if (paymentMethod === 'INSTALLMENT') {
        // Create Bill
        await prisma.bill.create({
            data: {
                studentId: student.id,
                saleId: sale.id,
                title: `Hutang Pembelian #${sale.id.substring(0, 8)}`,
                amount: totalAmount,
                type: 'INSTALLMENT',
                dueDate: new Date(new Date().setDate(new Date().getDate() + 30)), // Due in 30 days
                status: 'UNPAID'
            }
        })
        revalidatePath('/mobile-siswa')
        return { success: true, message: "Pembelian berhasil! Tagihan hutang telah dibuat." }
    } else {
        await prisma.transaction.create({
            data: {
                saleId: sale.id,
                studentId: student.id,
                amount: totalAmount,
                type: 'IN',
                category: 'PENJUALAN_TOKO',
                description: `Proses Pembelian Mobile #${sale.id.substring(0, 8)}`,
                paymentMethod: paymentMethod,
                status: 'PENDING'
            }
        })
        revalidatePath('/mobile-siswa')
        return { success: true, message: "Pembelian diajukan! Tunggu verifikasi admin." }
    }
}

export async function getTodaySchedule(dayOfWeekOverride?: number) {
    const session = await auth()
    if (!session?.user || session.user.role !== 'SISWA') return []

    const student = await prisma.student.findUnique({
        where: { userId: session.user.id },
        include: { rombel: true }
    })
    if (!student) return []

    // Use Jakarta date for dayOfWeek if not overridden
    let dayOfWeek = dayOfWeekOverride;
    if (!dayOfWeek) {
        const now = new Date()
        const jakartaDayStr = new Intl.DateTimeFormat('en-US', { timeZone: (process.env.NEXT_PUBLIC_TIMEZONE || (process.env.NEXT_PUBLIC_TIMEZONE || 'Asia/Jakarta')), weekday: 'long' }).format(now)
        const dayMap: Record<string, number> = { Sunday: 7, Monday: 1, Tuesday: 2, Wednesday: 3, Thursday: 4, Friday: 5, Saturday: 6 }
        dayOfWeek = dayMap[jakartaDayStr]
    }

    const schedulesData = await prisma.schedule.findMany({
        where: {
            rombelId: student.rombelId,
            dayOfWeek: dayOfWeek
        },
        include: {
            subject: true,
            teacher: true,
            lessonattendance: {
                where: {
                    studentId: student.id,
                    date: getJakartaDate()
                }
            }
        },
        orderBy: { startTime: 'asc' }
    })

    // Get teacher lesson attendance for today to check who has checked in
    const todayStart = getJakartaDate()
    const todayEnd = getJakartaDate()
    const scheduleIds = schedulesData.map((s: any) => s.id)
    
    const teacherLessonAttendances = await (prisma as any).teacher_lesson_attendance.findMany({
        where: {
            scheduleId: { in: scheduleIds },
            date: getJakartaDate()
        }
    })

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return schedulesData.map((s: any) => ({
        ...s,
        teacher: s.teacher,
        lessonAttendances: s.lessonattendance,
        teacherAttendance: teacherLessonAttendances.find((ta: any) => ta.scheduleId === s.id) || null
    }))
}

export async function checkInLesson(scheduleId: string, lat: number, lng: number, nisCode?: string) {
    const session = await auth()
    if (!session?.user || session.user.role !== 'SISWA') return { error: "Unauthorized" }

    const student = await prisma.student.findUnique({
        where: { userId: session.user.id }
    })
    if (!student) return { error: "Student not found" }

    const holiday = await checkHoliday()
    if (holiday) {
        return { error: `Hari ini libur: ${holiday.name}. Absensi pelajaran dinonaktifkan.` }
    }

    // --- 1. Verify teacher has checked in first ---
    const todayDate = getJakartaDate()
    
    const teacherAttendance = await (prisma as any).teacher_lesson_attendance.findFirst({
        where: {
            scheduleId,
            date: todayDate,
            checkIn: { not: null } // teacher must have checked in
        }
    })

    if (!teacherAttendance) {
        return { error: "Guru belum melakukan absen untuk pelajaran ini. Tunggu guru absen terlebih dahulu." }
    }

    // --- 2. Check location using TEACHER's check-in location as center ---
    if (teacherAttendance.locationLat && teacherAttendance.locationLng) {
        const distance = getDistanceFromLatLonInM(
            lat, lng,
            teacherAttendance.locationLat,
            teacherAttendance.locationLng
        )
        // Use teacher's captured radius or school radius config or default 100m
        const schoolProfile = await prisma.schoolprofile.findFirst()
        const maxRadius = teacherAttendance.radius || schoolProfile?.radius || 100
        
        if (distance > maxRadius) {
            return { error: `Kamu terlalu jauh dari lokasi kelas (${Math.round(distance)}m). Maksimal ${maxRadius}m dari lokasi guru.` }
        }
    } else {
        // If teacher has no location data, fall back to school location
        const schoolProfile = await prisma.schoolprofile.findFirst()
        if (schoolProfile?.latitude && schoolProfile?.longitude) {
            const distance = getDistanceFromLatLonInM(
                lat, lng,
                schoolProfile.latitude,
                schoolProfile.longitude
            )
            if (distance > schoolProfile.radius) {
                return { error: `Kamu terlalu jauh dari sekolah (${Math.round(distance)}m).` }
            }
        }
    }

    // --- 3. Record student lesson attendance ---
    if (nisCode) {
        if (!student.nis) {
            return { error: "Data NIS Anda belum terdaftar di sistem." }
        }
        if (student.nis !== nisCode) {
            return { error: "NIS yang dimasukkan tidak sesuai." }
        }
    }
    
    const todayMidnight = getJakartaDate()

    await prisma.lessonattendance.upsert({
        where: {
            scheduleId_studentId_date: {
                scheduleId,
                studentId: student.id,
                date: todayMidnight
            }
        },
        update: { status: "PRESENT", date: todayMidnight, notes: "MANDIRI" },
        create: {
            scheduleId,
            studentId: student.id,
            status: "PRESENT",
            date: todayMidnight,
            notes: "MANDIRI"
        }
    })

    revalidatePath('/mobile')
    return { success: true }
}
export async function getLastScheduleTime() {
    const session = await auth()
    if (!session?.user || session.user.role !== 'SISWA') return null

    const student = await prisma.student.findUnique({
        where: { userId: session.user.id },
        include: { rombel: true }
    })
    if (!student) return null

    const now = new Date()
    const jakartaDayStr = new Intl.DateTimeFormat('en-US', { timeZone: (process.env.NEXT_PUBLIC_TIMEZONE || (process.env.NEXT_PUBLIC_TIMEZONE || 'Asia/Jakarta')), weekday: 'long' }).format(now)
    const dayMap: Record<string, number> = { Sunday: 7, Monday: 1, Tuesday: 2, Wednesday: 3, Thursday: 4, Friday: 5, Saturday: 6 }
    const dayOfWeek = dayMap[jakartaDayStr]

    const lastSchedule = await prisma.schedule.findFirst({
        where: {
            rombelId: student.rombelId,
            dayOfWeek: dayOfWeek
        },
        orderBy: { endTime: 'desc' }
    })

    if (lastSchedule) return lastSchedule.endTime;

    const schoolProfile = await prisma.schoolprofile.findFirst();
    return schoolProfile?.studentCheckOutTime?.substring(0, 5) || "15:00";
}

export async function getAttendanceHistory(date?: string) {
    const session = await auth()
    if (!session?.user || session.user.role !== 'SISWA') return { daily: [], lessons: [] }

    const student = await prisma.student.findUnique({
        where: { userId: session.user.id }
    })
    if (!student) return { daily: [], lessons: [] }

    let dateQuery: any = {}
    if (date) {
        const selectedDate = new Date(date)
        const startDate = new Date(selectedDate.setHours(0, 0, 0, 0))
        const endDate = new Date(selectedDate.setHours(23, 59, 59, 999))
        dateQuery = {
            gte: startDate,
            lte: endDate
        }
    }

    const daily = await prisma.attendance.findMany({
        where: { 
            studentId: student.id,
            ...(date ? { date: dateQuery } : {})
        },
        orderBy: { date: 'desc' },
        take: date ? 50 : 30
    })

    const lessons = await prisma.lessonattendance.findMany({
        where: { 
            studentId: student.id,
            ...(date ? { date: dateQuery } : {})
        },
        include: {
            schedule: {
                include: { 
                    subject: true,
                    teacher: true
                }
            }
        },
        orderBy: { date: 'desc' },
        take: date ? 100 : 50
    })

    return { daily, lessons }
}

export async function updateStudentProfile(data: {
    name?: string,
    religion?: string,
    pob?: string,
    dob?: string,
    address?: string,
    fatherName?: string,
    motherName?: string,
    parentJob?: string,
    parentPhone?: string,
    parentAddress?: string,
    photo?: string,
    bio?: string,
    coverPhoto?: string,
    publishProfile?: boolean,
    publishActivities?: boolean,
    showFamily?: boolean
}) {
    const session = await auth()
    if (!session?.user || session.user.role !== 'SISWA') return { error: "Unauthorized" }

    try {
        const student = await prisma.student.findUnique({
            where: { userId: session.user.id }
        })

        if (!student) return { error: "Student not found" }

        // Update User info if provided
        const userUpdateData: any = {}
        if (data.name !== undefined) userUpdateData.name = data.name;
        if (data.bio !== undefined) userUpdateData.bio = data.bio;

        // Prepare update data
        const updateData: any = { ...data }
        
        // Handle dob specifically to avoid Prisma error with empty strings
        if (data.dob && data.dob.trim() !== "") {
            const dateObj = new Date(data.dob)
            if (!isNaN(dateObj.getTime())) {
                updateData.dob = dateObj
            } else {
                delete updateData.dob
            }
        } else {
            // If empty string or undefined, set to null in DB (or omit if you prefer)
            updateData.dob = null
        }

        if (data.photo) {
            const photoUrl = saveBase64ToFile(data.photo, 'profiles', student.id);
            if (photoUrl) {
                updateData.photo = photoUrl;
                userUpdateData.photo = photoUrl;
            } else {
                delete updateData.photo;
            }
        }

        if (data.coverPhoto) {
            const coverUrl = saveBase64ToFile(data.coverPhoto, 'covers', student.id);
            if (coverUrl) {
                updateData.coverPhoto = coverUrl;
            } else {
                delete updateData.coverPhoto;
            }
        }

        if (Object.keys(userUpdateData).length > 0) {
            await prisma.user.update({
                where: { id: session.user.id },
                data: userUpdateData
            })
        }

        await prisma.student.update({
            where: { id: student.id },
            data: updateData
        })

        return { success: true }
    } catch (e: any) {
        console.error("Update profile error:", e)
        return { error: e.message || "Failed to update profile" }
    }
}

function saveBase64ToFile(base64Data: string, prefix: string, studentId: string): string | null {
    if (!base64Data) return null;
    if (!base64Data.startsWith('data:image')) return base64Data; // Ignore if already a URL

    try {
        const matches = base64Data.match(/^data:image\/([A-Za-z-+\/]+);base64,(.+)$/);
        if (!matches || matches.length !== 3) {
            return null;
        }

        const ext = matches[1] === 'jpeg' ? 'jpg' : matches[1];
        const buffer = Buffer.from(matches[2], 'base64');

        // Ensure directory exists
        const uploadDir = path.join(process.cwd(), 'public', 'uploads', prefix);
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }

        const filename = `${prefix}_${studentId}_${Date.now()}.${ext}`;
        const filePath = path.join(uploadDir, filename);

        fs.writeFileSync(filePath, buffer);

        return `/uploads/${prefix}/${filename}`;
    } catch (e) {
        console.error("Error saving file:", e);
        return null;
    }
}

export async function uploadActivity(photoBase64: string = '', caption: string = '', location?: string, type: string = 'POST', taggedStudentIds: string[] = []) {
    const session = await auth()
    if (!session?.user) return { error: "Unauthorized" }

    try {
        let studentId: string | undefined;
        let teacherId: string | undefined;

        if (session.user.role === 'SISWA') {
            const student = await prisma.student.findUnique({
                where: { userId: session.user.id }
            })
            if (!student) return { error: "Student not found" }
            studentId = student.id;
        } else if (session.user.role === 'GURU' || session.user.role === 'ADMIN') {
            const teacher = await prisma.teacher.findUnique({
                where: { userId: session.user.id }
            })
            if (!teacher) return { error: "Teacher profile not found" }
            teacherId = teacher.id;
        } else {
            return { error: "Unauthorized role" }
        }

        let photoUrl: string | null = null;
        if (photoBase64) {
            photoUrl = await saveBase64ToFile(photoBase64, 'activities', studentId || teacherId || 'anon');
            if (!photoUrl) return { error: "Gagal menyimpan foto" }
        }

        const activity = await (prisma.student_activity as any).create({
            data: {
                studentId: studentId,
                teacherId: teacherId,
                photoUrl: photoUrl,
                caption: caption,
                location: location,
                type: type,
                ...(taggedStudentIds.length > 0 && {
                    taggedStudents: {
                        connect: taggedStudentIds.map(id => ({ id }))
                    }
                })
            }
        });

        revalidatePath('/mobile-siswa')
        revalidatePath('/mobile-guru')
        return { success: true, activity }
    } catch (e: any) {
        return { error: e.message }
    }
}

export async function getStudentActivities() {
    const session = await auth()
    if (!session?.user || session.user.role !== 'SISWA') return { error: "Unauthorized" }

    try {
        const student = await prisma.student.findUnique({
            where: { userId: session.user.id }
        })
        if (!student) return { error: "Student not found" }

        const activities = await prisma.student_activity.findMany({
            where: { studentId: student.id },
            orderBy: { date: 'desc' }
        })
        return { success: true, activities }
    } catch (e: any) {
        return { error: e.message }
    }
}

export async function recordActivity(type: string, caption: string) {
    const session = await auth()
    if (!session?.user) return { error: "Unauthorized" }

    try {
        let studentId: string | undefined;
        let teacherId: string | undefined;

        if (session.user.role === 'SISWA') {
            const student = await prisma.student.findUnique({
                where: { userId: session.user.id }
            })
            if (!student) return { error: "Student not found" }
            studentId = student.id;
        } else if (session.user.role === 'GURU' || session.user.role === 'ADMIN') {
            const teacher = await prisma.teacher.findUnique({
                where: { userId: session.user.id }
            })
            if (!teacher) return { error: "Teacher profile not found" }
            teacherId = teacher.id;
        }

        await (prisma.student_activity as any).create({
            data: {
                studentId: studentId,
                teacherId: teacherId,
                type: type,
                caption: caption,
            }
        })
        revalidatePath('/mobile-siswa')
        revalidatePath('/mobile-guru')
        return { success: true }
    } catch (e: any) {
        return { error: e.message }
    }
}

export async function getAllStudentActivities() {
    const session = await auth()
    if (!session?.user) return { error: "Unauthorized" }

    try {
        // Find all public activities
        const activities = await (prisma.student_activity as any).findMany({
            where: {
                isArchived: false,
                type: { notIn: ['LOGIN', 'MENU_ACCESS', 'LOGOUT'] },
            },
            include: {
                teacher: {
                    select: {
                        name: true,
                        photo: true,
                        jabatan: { select: { name: true } }
                    }
                },
                student: {
                    select: {
                        user: { select: { name: true } },
                        photo: true,
                        nis: true
                    }
                },
                taggedStudents: {
                    select: {
                        id: true,
                        user: { select: { name: true } }
                    }
                },
                views: {
                    include: {
                        student: {
                            select: {
                                id: true,
                                user: { select: { name: true } },
                                photo: true,
                                nis: true
                            }
                        }
                    },
                    orderBy: { viewedAt: 'desc' }
                },
                likes: {
                    where: { userId: session.user.id }
                },
                comments: {
                    take: 5,
                    include: { user: { select: { id: true, name: true } } },
                    orderBy: { createdAt: 'desc' }
                },
                _count: {
                    select: { views: true, likes: true, comments: true }
                }
            } as any,
            orderBy: { date: 'desc' }
        })
        return { success: true, activities }
    } catch (e: any) {
        return { error: e.message }
    }
}

export async function searchAndGetFriends(query: string = '') {
    const session = await auth()
    if (!session?.user || session.user.role !== 'SISWA') return { error: "Unauthorized" }

    try {
        const student = await prisma.student.findUnique({
            where: { userId: session.user.id },
            include: { following: true }
        })
        if (!student) return { error: "Student not found" }

        const friends = await prisma.student.findMany({
            where: {
                id: { not: student.id }, // don't show self
                OR: [
                    { user: { name: { contains: query } } },
                    { nis: { contains: query } }
                ]
            },
            select: {
                id: true,
                nis: true,
                photo: true,
                user: { select: { name: true } }
            },
            take: 20
        })

        const mappedFriends = friends.map(f => ({
            ...f,
            isFollowing: student.following.some(follow => follow.followingId === f.id)
        }))

        return { success: true, friends: mappedFriends }
    } catch (e: any) {
        return { error: e.message }
    }
}

export async function toggleFollowStudent(targetStudentId: string) {
    const session = await auth()
    if (!session?.user || session.user.role !== 'SISWA') return { error: "Unauthorized" }

    try {
        const student = await prisma.student.findUnique({
            where: { userId: session.user.id }
        })
        if (!student) return { error: "Student not found" }

        const existingFollow = await prisma.student_follow.findUnique({
            where: {
                followerId_followingId: {
                    followerId: student.id,
                    followingId: targetStudentId
                }
            }
        })

        if (existingFollow) {
            await prisma.student_follow.delete({
                where: {
                    followerId_followingId: {
                        followerId: student.id,
                        followingId: targetStudentId
                    }
                }
            })
            return { success: true, isFollowing: false }
        } else {
            await prisma.student_follow.create({
                data: {
                    followerId: student.id,
                    followingId: targetStudentId
                }
            })
            return { success: true, isFollowing: true }
        }
    } catch (e: any) {
        return { error: e.message }
    }
}

export async function deleteStudentActivity(activityId: string) {
    const session = await auth()
    if (!session?.user || session.user.role !== 'SISWA') return { error: "Unauthorized" }

    try {
        const student = await prisma.student.findUnique({
            where: { userId: session.user.id }
        })
        if (!student) return { error: "Student not found" }

        const activity = await prisma.student_activity.findUnique({
            where: { id: activityId }
        })

        if (!activity || activity.studentId !== student.id) {
            return { error: "Postingan tidak ditemukan atau Anda tidak berwenang." }
        }

        // Delete photo from filesystem if exists
        if (activity.photoUrl && activity.photoUrl.startsWith('/uploads/')) {
            const filePath = path.join(process.cwd(), 'public', activity.photoUrl);
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
            }
        }

        await prisma.student_activity.delete({
            where: { id: activityId }
        })

        revalidatePath('/mobile-siswa')
        return { success: true }
    } catch (e: any) {
        return { error: e.message }
    }
}

export async function recordStoryView(activityId: string) {
    const session = await auth()
    if (!session?.user || session.user.role !== 'SISWA') return { error: "Unauthorized" }

    try {
        const student = await prisma.student.findUnique({
            where: { userId: session.user.id }
        })
        if (!student) return { error: "Student not found" }

        // Only record for stories
        const activity = await prisma.student_activity.findUnique({
            where: { id: activityId }
        })
        if (!activity || activity.type !== 'STORY') return { error: "Not a story" }

        // Record or update view
        await (prisma as any).student_activity_view.upsert({
            where: {
                activityId_studentId: {
                    activityId,
                    studentId: student.id
                }
            },
            update: { viewedAt: new Date() },
            create: {
                activityId: activityId,
                studentId: student.id
            }
        })

        revalidatePath('/mobile-siswa')
        return { success: true }
    } catch (e: any) {
        return { error: e.message }
    }
}

export async function fetchPublicProfile(id: string, type: 'STUDENT' | 'TEACHER') {
    const session = await auth()
    if (!session?.user || session.user.role !== 'SISWA') return { error: "Unauthorized" }

    try {
        let profile: any = null;
        if (type === 'STUDENT') {
            profile = await (prisma as any).student.findUnique({
                where: { id },
                include: {
                    user: { select: { name: true, photo: true, bio: true } },
                    rombel: { include: { Renamedclass: true } },
                    activities: {
                        where: { type: 'POST' },
                        orderBy: { date: 'desc' },
                        take: 50,
                        include: {
                            views: true,
                            likes: true,
                            comments: { 
                                take: 5,
                                include: { 
                                    user: { 
                                        select: { 
                                            id: true, 
                                            name: true,
                                            photo: true
                                        } 
                                    } 
                                },
                                orderBy: { createdAt: 'desc' }
                            },
                            _count: { select: { views: true, likes: true, comments: true } }
                        }
                    },
                    followers: {
                        take: 24,
                        include: {
                            follower: {
                                include: { user: { select: { name: true, photo: true } } }
                            }
                        }
                    },
                    _count: {
                        select: { followers: true, following: true, activities: true }
                    }
                }
            })
        } else {
            profile = await (prisma as any).teacher.findUnique({
                where: { id },
                include: {
                    user: { select: { name: true, photo: true, bio: true } },
                    jabatan: true,
                    activities: {
                        where: { isArchived: false },
                        orderBy: { date: 'desc' },
                        take: 50,
                        include: {
                            views: true,
                            likes: true,
                            comments: { 
                                take: 5,
                                include: { 
                                    user: { 
                                        select: { 
                                            id: true, 
                                            name: true,
                                            photo: true
                                        } 
                                    } 
                                },
                                orderBy: { createdAt: 'desc' }
                            },
                            _count: { select: { views: true, likes: true, comments: true } }
                        }
                    },
                    _count: {
                        select: { activities: true }
                    }
                }
            })
            // Normalize teacher counts/names for UI
            if (profile) {
                // Generate semi-permanent dummy counts based on ID
                const hash = profile.id.split('').reduce((acc: number, char: string) => acc + char.charCodeAt(0), 0);
                profile._count.followers = 500 + (hash % 500);
                profile._count.following = 20 + (hash % 80);
            }
        }

        if (!profile) return { error: "Profil tidak ditemukan" }

        const me = await prisma.student.findUnique({
            where: { userId: session.user.id },
            include: { following: true }
        })

        const isFollowing = type === 'STUDENT' 
            ? me?.following?.some(f => f.followingId === id) 
            : false // Add teacher follow logic if schema updated

        return { success: true, profile, isFollowing, type }
    } catch (e: any) {
        return { error: e.message }
    }
}

export async function getPaymentSettings() {
    const session = await auth()
    if (!session?.user || session.user.role !== 'SISWA') return null

    return await (prisma.schoolprofile as any).findFirst({
        select: {
            enableMidtrans: true,
            enableCash: true,
            enableBankTransfer: true,
            bankName: true,
            bankAccountName: true,
            bankAccountNumber: true,
            midtransClientKey: true
        }
    })
}

export async function requestDeposit(amount: number, paymentMethod: string, category: string = "DEPOSIT", proofImage: string | null = null, ziswafAmount: number = 0, ziswafType: string = "FIXED") {
    const session = await auth()
    if (!session?.user || session.user.role !== 'SISWA') return { error: "Unauthorized" }

    try {
        const student = await prisma.student.findUnique({
            where: { userId: session.user.id }
        })
        if (!student) return { error: "Student not found" }
        
        // Save image if provided as base64
        let proofImageUrl = proofImage
        if (proofImage && proofImage.startsWith('data:image')) {
            try {
                const matches = proofImage.match(/^data:image\/([a-zA-Z0-9]+);base64,(.+)$/)
                if (matches && matches.length === 3) {
                    const ext = matches[1]
                    const data = matches[2]
                    const buffer = Buffer.from(data, 'base64')
                    const filename = `proof-${Date.now()}.${ext}`
                    const dir = path.join(process.cwd(), 'public', 'uploads', 'proofs')
                    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
                    const filepath = path.join(dir, filename)
                    await fs.promises.writeFile(filepath, buffer)
                    proofImageUrl = `/uploads/proofs/${filename}`
                }
            } catch (e) {
                console.error("Error saving proof image:", e)
            }
        }

        const schoolProfile = await (prisma.schoolprofile as any).findFirst()
        const feeConfig = schoolProfile?.adminFee || 0
        const feeType = schoolProfile?.adminFeeType || "FIXED"
        const adminFee = feeType === "PERCENTAGE" ? (amount * (feeConfig / 100)) : feeConfig

        const calculatedZiswaf = ziswafType === "PERCENTAGE" ? (amount * (ziswafAmount / 100)) : ziswafAmount

        // Create transaction
        // For student requests, CASH and TRANSFER are always PENDING until verified by admin.
        const transaction = await prisma.transaction.create({
            data: {
                studentId: student.id,
                amount: amount + adminFee, // Main amount + fee
                type: "IN",
                category: category,
                paymentMethod: paymentMethod,
                description: `Setoran ${category === 'PURE_SAVINGS' ? 'Tabungan Murni' : 'Dompet'} via ${paymentMethod} (Mobile)${calculatedZiswaf > 0 ? ' + Infaq' : ''}`,
                status: "PENDING",
                proofImage: proofImageUrl,
                date: new Date()
            }
        })

        if (calculatedZiswaf > 0) {
            await (prisma as any).ziswafTransaction.create({
                data: {
                    studentId: student.id,
                    amount: calculatedZiswaf,
                    category: "INFAK",
                    paymentMethod: paymentMethod,
                    description: `Infaq melalui Setoran ${category} (Mobile)`,
                    status: "PENDING",
                    date: new Date()
                }
            })
        }

        revalidatePath('/mobile-siswa')
        return { success: true, transaction }
    } catch (e: any) {
        return { error: e.message }
    }
}

export async function requestWithdrawal(amount: number, description: string = "", ziswafAmount: number = 0, ziswafType: string = "FIXED") {
    const session = await auth()
    if (!session?.user || session.user.role !== 'SISWA') return { error: "Unauthorized" }

    try {
        const student = await prisma.student.findUnique({
            where: { userId: session.user.id }
        })
        if (!student) return { error: "Student not found" }

        if (student.pureSavingsBalance < amount) {
            return { error: `Saldo tabungan murni tidak mencukupi (Saldo: Rp ${student.pureSavingsBalance.toLocaleString("id-ID")})` }
        }

        const schoolProfile = await (prisma.schoolprofile as any).findFirst()
        const feeConfig = schoolProfile?.adminFee || 0
        const feeType = schoolProfile?.adminFeeType || "FIXED"
        const adminFee = feeType === "PERCENTAGE" ? (amount * (feeConfig / 100)) : feeConfig

        const calculatedZiswaf = ziswafType === "PERCENTAGE" ? (amount * (ziswafAmount / 100)) : ziswafAmount
        const totalDeduction = amount + adminFee + calculatedZiswaf

        if (student.pureSavingsBalance < totalDeduction) {
            return { error: `Saldo tidak mencukupi untuk penarikan + admin + infaq (Total: Rp ${totalDeduction.toLocaleString("id-ID")})` }
        }

        const transaction = await (prisma as any).transaction.create({
            data: {
                studentId: student.id,
                amount: amount + adminFee, // Withdrawal amount + fee
                type: "OUT",
                category: "PURE_SAVINGS",
                paymentMethod: "CASH",
                description: description || "Pengajuan Penarikan Tabungan Murni (Mobile)",
                status: "PENDING",
                date: new Date()
            }
        })

        if (calculatedZiswaf > 0) {
            await (prisma as any).ziswafTransaction.create({
                data: {
                    studentId: student.id,
                    amount: calculatedZiswaf,
                    category: "INFAK",
                    paymentMethod: "CASH",
                    description: `Infaq melalui Penarikan Tabungan (Mobile)`,
                    status: "PENDING",
                    date: new Date()
                }
            })
        }

        revalidatePath('/mobile-siswa')
        return { success: true, transaction }
    } catch (e: any) {
        console.error("Withdrawal request error:", e)
        return { error: "Gagal mengirim permintaan penarikan" }
    }
}

export async function createMidtransSnapToken(amount: number, category: string = "DEPOSIT") {
    const session = await auth()
    if (!session?.user || session.user.role !== 'SISWA') return { error: "Unauthorized" }

    try {
        const student = await prisma.student.findUnique({
            where: { userId: session.user.id },
            include: { user: true }
        })
        if (!student) return { error: "Student not found" }

        const schoolProfile = await (prisma.schoolprofile as any).findFirst()
        if (!schoolProfile?.midtransServerKey) {
            return { error: "Midtrans not configured by school" }
        }

        const snap = new Midtrans.Snap({
            isProduction: false, // Change to true for production
            serverKey: schoolProfile.midtransServerKey
        })

        const orderId = `DEP-${Date.now()}-${student.id.substring(0, 4)}`

        // Create a PENDING transaction first
        await prisma.transaction.create({
            data: {
                studentId: student.id,
                amount: amount,
                type: "IN",
                category: category,
                paymentMethod: "MIDTRANS",
                description: `Setoran ${category === 'PURE_SAVINGS' ? 'Tabungan Murni' : 'Dompet'} Online #${orderId}`,
                status: "PENDING",
                date: new Date()
            }
        })

        const parameter = {
            transaction_details: {
                order_id: orderId,
                gross_amount: amount
            },
            customer_details: {
                first_name: student.user.name,
                email: (student.user as any).email || `${student.id}@school.com`
            }
        }

        const transaction = await snap.createTransaction(parameter)
        return { success: true, token: transaction.token, orderId }
    } catch (e: any) {
        console.error("Midtrans Error:", e)
        return { error: e.message }
    }
}
export async function submitZiswafAction(amount: number, category: "ZAKAT" | "INFAK" | "SODAQAOH" | "WAKAF", paymentMethod: string, notes?: string, proofUrl?: string) {
    const session = await auth()
    if (!session?.user || session.user.role !== 'SISWA') return { error: "Unauthorized" }

    const student = await prisma.student.findUnique({ where: { userId: session.user.id } })
    if (!student) return { error: "Student not found" }

    try {
        if (paymentMethod === 'DEPOSIT' || paymentMethod === 'PURE_SAVINGS') {
            const profile = await (prisma as any).schoolprofile.findFirst()
            const feeConfig = (profile as any)?.adminFee || 0
            const feeType = (profile as any)?.adminFeeType || "FIXED"
            const ADMIN_FEE = paymentMethod === 'PURE_SAVINGS' ? (feeType === "PERCENTAGE" ? (amount * (feeConfig / 100)) : feeConfig) : 0
            
            const balanceToUse = paymentMethod === 'DEPOSIT' ? (student as any).savingsBalance : (student as any).pureSavingsBalance
            const totalDeduction = amount + ADMIN_FEE

            if ((balanceToUse || 0) < totalDeduction) {
                return { error: `Saldo tidak mencukupi. Diperlukan Rp${totalDeduction.toLocaleString("id-ID")}${ADMIN_FEE > 0 ? ` termasuk Admin Rp${ADMIN_FEE.toLocaleString("id-ID")}` : ''}` }
            }

            // Deduct balance
            if (paymentMethod === 'DEPOSIT') {
                await prisma.student.update({
                    where: { id: student.id },
                    data: { savingsBalance: { decrement: totalDeduction } }
                })
                await prisma.transaction.create({
                    data: {
                        studentId: student.id,
                        amount: amount,
                        type: 'OUT',
                        category: 'ZISWAF',
                        description: `Setoran ZISWAF via Dompet - ${category}`,
                        status: 'SUCCESS',
                        paymentMethod: 'DEPOSIT'
                    }
                })
            } else {
                await prisma.student.update({
                    where: { id: student.id },
                    data: { pureSavingsBalance: { decrement: totalDeduction } }
                })
                await (prisma as any).pure_savings_transaction.createMany({
                    data: [
                        {
                            studentId: student.id,
                            amount: amount,
                            type: 'WITHDRAWAL',
                            description: `Setoran ZISWAF via Tabungan Murni - ${category}`,
                            date: new Date()
                        },
                        {
                            studentId: student.id,
                            amount: ADMIN_FEE,
                            type: 'WITHDRAWAL',
                            description: `Biaya Admin (ZISWAF: ${category})`,
                            date: new Date()
                        }
                    ]
                })
            }

            // Create validated ZISWAF because it's systematically deducted
            await prisma.ziswafTransaction.create({
                data: {
                    studentId: student.id,
                    amount: amount,
                    category: category,
                    status: 'VALIDATED',
                    notes: notes || "Disetorkan otomatis via aplikasi"
                }
            })
            return { success: true, message: "Berhasil menyetor ZISWAF melalui saldo." }

        } else if (paymentMethod === 'MIDTRANS') {
            const ztx = await prisma.ziswafTransaction.create({
                data: {
                    studentId: student.id,
                    amount: amount,
                    category: category,
                    status: 'PENDING',
                    notes: notes
                }
            })

            const schoolProfile = await (prisma as any).schoolprofile.findFirst()
            if (!(schoolProfile as any)?.midtransServerKey) return { error: "Midtrans belum dikonfigurasi sekolah" }

            const Midtrans = require('midtrans-client')
            const snap = new Midtrans.Snap({
                isProduction: false,
                serverKey: schoolProfile.midtransServerKey
            })

            const orderId = `ZISWAF-${Date.now()}-${ztx.id.substring(0, 5)}`
            const parameter = {
                transaction_details: { order_id: orderId, gross_amount: amount },
                customer_details: { first_name: student.name || 'Siswa' },
                item_details: [{ id: ztx.id, price: amount, quantity: 1, name: `Setoran ${category}` }]
            }

            const transaction = await snap.createTransaction(parameter)
            // Midtrans webhook would be needed to turn it to VALIDATED later.
            return { success: true, token: transaction.token, message: "Sesi Midtrans dibuat." }

        } else {
            // Cash or Transfer
            await prisma.ziswafTransaction.create({
                data: {
                    studentId: student.id,
                    amount: amount,
                    category: category,
                    status: 'PENDING',
                    notes: notes,
                    proofUrl: proofUrl
                }
            })
            return { success: true, message: "Setoran ZISWAF diajukan. Menunggu persetujuan admin." }
        }
    } catch (e: any) {
        return { error: e.message }
    }
}

export async function createMidtransSnapTokenForBill(billId: string, amount: number) {
    const session = await auth()
    if (!session?.user || session.user.role !== 'SISWA') return { error: "Unauthorized" }

    if (amount <= 0) return { error: "Jumlah pembayaran tidak valid" }

    try {
        const student = await prisma.student.findUnique({
            where: { userId: session.user.id },
            include: { user: true }
        })
        if (!student) return { error: "Student not found" }

        const bill = await prisma.bill.findUnique({
            where: { id: billId }
        })
        if (!bill) return { error: "Tagihan tidak ditemukan" }
        
        const remaining = bill.amount - bill.paidAmount
        if (remaining <= 0) return { error: "Tagihan sudah lunas" }
        if (amount > remaining) return { error: `Jumlah melebihi sisa tagihan (${remaining})` }

        const schoolProfile = await (prisma.schoolprofile as any).findFirst()
        if (!schoolProfile?.midtransServerKey) {
            return { error: "Midtrans not configured by school" }
        }

        const snap = new Midtrans.Snap({
            isProduction: false, // Change to true for production
            serverKey: schoolProfile.midtransServerKey
        })

        const orderId = `BILL-${Date.now()}-${bill.id.substring(0, 4)}`

        // Create a PENDING transaction first
        await prisma.transaction.create({
            data: {
                billId: bill.id,
                studentId: student.id,
                amount: amount,
                type: "IN",
                category: bill.type,
                paymentMethod: "MIDTRANS",
                description: `Pembayaran ${bill.title} #${orderId} (Angsuran)`,
                status: "PENDING",
                date: new Date(),
                referenceNumber: orderId
            }
        })

        const parameter = {
            transaction_details: {
                order_id: orderId,
                gross_amount: amount
            },
            customer_details: {
                first_name: student.user.name,
                email: (student.user as any).email || `${student.id}@school.com`
            },
            item_details: [{
                id: bill.id,
                price: amount,
                quantity: 1,
                name: bill.title
            }]
        }

        const transaction = await snap.createTransaction(parameter)
        return { success: true, token: transaction.token, orderId }
    } catch (e: any) {
        console.error("Midtrans Error:", e)
        return { error: e.message }
    }
}

export async function getFollowStats() {
    const session = await auth()
    if (!session?.user) return { followers: [], following: [], followerCount: 0, followingCount: 0 }

    try {
        const userData = await (prisma as any).user.findUnique({
            where: { id: session.user.id },
            include: {
                followers: {
                    include: {
                        follower: {
                            include: {
                                student: { select: { id: true, photo: true, nis: true } },
                                teacher: { select: { id: true, photo: true } }
                            }
                        }
                    }
                },
                following: {
                    include: {
                        following: {
                            include: {
                                student: { select: { id: true, photo: true, nis: true } },
                                teacher: { select: { id: true, photo: true } }
                            }
                        }
                    }
                },
                _count: {
                    select: { followers: true, following: true }
                }
            }
        })

        if (!userData) return { success: false, followers: [], following: [], followerCount: 0, followingCount: 0 }

        // Map to match the previous structure as much as possible to avoid UI break
        const followers = userData.followers.map((f: any) => ({
            id: f.follower.student?.id || f.follower.teacher?.id || f.follower.id,
            nis: f.follower.student?.nis || '',
            photo: f.follower.student?.photo || f.follower.teacher?.photo || f.follower.photo,
            user: { name: f.follower.name, role: f.follower.roleId }
        }))

        const following = userData.following.map((f: any) => ({
            id: f.following.student?.id || f.following.teacher?.id || f.following.id,
            nis: f.following.student?.nis || '',
            photo: f.following.student?.photo || f.following.teacher?.photo || f.following.photo,
            user: { name: f.following.name, role: f.following.roleId }
        }))

        return { 
            success: true,
            followers, 
            following, 
            followerCount: userData._count.followers, 
            followingCount: userData._count.following 
        }
    } catch (e: any) {
        console.error("Error in getFollowStats:", e)
        return { success: false, followers: [], following: [], followerCount: 0, followingCount: 0 }
    }
}

export async function getDeviceOwner(deviceId: string) {
    if (!deviceId) return null
    try {
        const user = await prisma.user.findFirst({
            where: { 
                deviceId: deviceId,
                role: { name: 'SISWA' }
            },
            select: { name: true, username: true }
        })
        return user
    } catch (e) {
        return null
    }
}

export async function getSchoolProfile() {
    try {
        return await prisma.schoolprofile.findFirst()
    } catch (e) {
        console.error("Error fetching school profile:", e)
        return null
    }
}

export async function payBillAction(billId: string, amount: number, method: string, proofImage: string | null = null, ziswafAmount: number = 0, ziswafType: string = "FIXED") {
    // Save image if provided as base64
    let proofImageUrl = proofImage
    if (proofImage && proofImage.startsWith('data:image')) {
        try {
            const matches = proofImage.match(/^data:image\/([a-zA-Z0-9]+);base64,(.+)$/)
            if (matches && matches.length === 3) {
                const ext = matches[1]
                const data = matches[2]
                const buffer = Buffer.from(data, 'base64')
                const filename = `proof-${Date.now()}.${ext}`
                const dir = path.join(process.cwd(), 'public', 'uploads', 'proofs')
                if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
                const filepath = path.join(dir, filename)
                await fs.promises.writeFile(filepath, buffer)
                proofImageUrl = `/uploads/proofs/${filename}`
            }
        } catch (e) {
            console.error("Error saving proof image:", e)
        }
    }

    return await payBill(billId, amount, method, proofImageUrl)
}

export async function getStudentAcademicInsights() {
    const session = await auth()
    if (!session?.user || session.user.role !== 'SISWA') return null

    try {
        // 0. Get Active Semester & Academic Year
        const activeSemester = await prisma.semester.findFirst({
            where: { isActive: true },
            include: { academicyear: true }
        })
        if (!activeSemester) return null

        const student = await prisma.student.findUnique({
            where: { userId: session.user.id },
            include: { 
                rombel: {
                    include: {
                        Renamedclass: {
                            include: { schoolLevel: true }
                        }
                    }
                } 
            }
        })
        if (!student) return null

        const schoolLevelId = student.rombel.Renamedclass.schoolLevelId
        const schoolLevelName = student.rombel.Renamedclass.schoolLevel.name
        const rombelId = student.rombelId

        // 1. All students in the same School Level (e.g., all SMK students)
        const levelStudents = await prisma.student.findMany({
            where: {
                rombel: {
                    Renamedclass: { schoolLevelId },
                    semesterId: activeSemester.id
                }
            },
            include: { rombel: true }
        })
        const studentIds = levelStudents.map(s => s.id)

        const examParticipations = await prisma.exam_participation.findMany({
            where: {
                studentId: { in: studentIds },
                status: { in: ['FINISHED', 'SUBMITTED'] },
                score: { not: null },
                session: {
                    semesterId: activeSemester.id
                }
            },
            include: {
                student: { include: { rombel: true } },
                session: {
                    include: {
                        package: {
                            include: {
                                subject: true
                            }
                        }
                    }
                }
            }
        })

        const lessonAtts = await prisma.lessonattendance.findMany({
            where: {
                studentId: { in: studentIds },
                schedule: {
                    rombel: { semesterId: activeSemester.id }
                }
            },
            include: {
                student: { include: { rombel: true } }
            }
        })

        // Calculations
        const studentScores: Record<string, { id: string, name: string, total: number, count: number, rombelId: string, rombelName: string, avg: number, photo?: string | null }> = {}
        examParticipations.forEach(p => {
            if (!studentScores[p.studentId]) {
                studentScores[p.studentId] = { 
                    id: p.studentId,
                    name: p.student.name, 
                    total: 0, 
                    count: 0, 
                    rombelId: p.student.rombelId,
                    rombelName: p.student.rombel.name.trim(),
                    avg: 0,
                    photo: p.student.photo
                }
            }
            studentScores[p.studentId].total += p.score || 0
            studentScores[p.studentId].count += 1
            studentScores[p.studentId].avg = studentScores[p.studentId].total / studentScores[p.studentId].count
        })

        const studentAttendance: Record<string, { id: string, name: string, rombelId: string, rombelName: string, present: number, late: number, absent: number, photo?: string | null }> = {}
        lessonAtts.forEach(att => {
            if (!studentAttendance[att.studentId]) {
                const s = levelStudents.find(ls => ls.id === att.studentId)
                studentAttendance[att.studentId] = {
                    id: att.studentId,
                    name: s?.name || "Unknown",
                    rombelId: s?.rombelId || "",
                    rombelName: s?.rombel.name.trim() || "",
                    present: 0,
                    late: 0,
                    absent: 0,
                    photo: s?.photo
                }
            }
            if (att.status === 'PRESENT') studentAttendance[att.studentId].present += 1
            else if (att.status === 'LATE') studentAttendance[att.studentId].late += 1
            else if (att.status === 'ALPA' || att.status === 'ABSENT') studentAttendance[att.studentId].absent += 1
        })

        // Rankings (Juara Umum Tingkatan)
        const gradeRankings = Object.values(studentScores)
            .sort((a, b) => b.avg - a.avg)
            .slice(0, 5)

        // Rankings (Juara Kelas)
        const rombelRankings = Object.values(studentScores)
            .filter(s => s.rombelId === rombelId)
            .sort((a, b) => b.avg - a.avg)
            .slice(0, 5)
            
        // Siswa Terajin (Rombel)
        const rombelAttendance = Object.values(studentAttendance)
            .filter(s => s.rombelId === rombelId)
            .sort((a, b) => b.present - a.present)
            .slice(0, 5)

        // Siswa Paling Tepat Waktu (Rombel)
        const rombelPunctual = Object.values(studentAttendance)
            .filter(s => s.rombelId === rombelId && (s.present + s.late) > 0)
            .sort((a, b) => a.late - b.late || b.present - a.present)
            .slice(0, 5)

        // Popular Subjects (Grade)
        const subjectStats: Record<string, number> = {}
        examParticipations.forEach(p => {
            const subjectName = p.session.package.subject.name.trim()
            subjectStats[subjectName] = (subjectStats[subjectName] || 0) + 1
        })
        const popularSubjects = Object.entries(subjectStats)
            .map(([name, count]) => ({ name, count }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 5)

        // Teacher Performance (Punctuality)
        const teacherLessonAtts = await prisma.teacher_lesson_attendance.findMany({
            where: {
                schedule: {
                    rombel: { semesterId: activeSemester.id }
                }
            },
            include: {
                teacher: true
            }
        })
        const teacherStats: Record<string, { id: string, name: string, photo?: string | null, onTime: number, total: number, ratio: number }> = {}
        teacherLessonAtts.forEach(att => {
            if (!att.teacher) return
            if (!teacherStats[att.teacherId]) {
                teacherStats[att.teacherId] = { 
                    id: att.teacherId, 
                    name: att.teacher.name, 
                    photo: att.teacher.photo,
                    onTime: 0, 
                    total: 0,
                    ratio: 0
                }
            }
            teacherStats[att.teacherId].total++
            if (att.checkIn) teacherStats[att.teacherId].onTime++
            teacherStats[att.teacherId].ratio = teacherStats[att.teacherId].onTime / teacherStats[att.teacherId].total
        })

        const topTeachers = Object.values(teacherStats)
            .filter(t => t.total >= 1) 
            .sort((a, b) => b.ratio - a.ratio || b.total - a.total)
            .slice(0, 5)

        // Find my position
        const myScoreRank = Object.values(studentScores)
            .sort((a, b) => b.avg - a.avg)
            .findIndex(s => s.id === student.id) + 1

        const myAttendanceRank = Object.values(studentAttendance)
            .sort((a, b) => b.present - a.present)
            .findIndex(s => s.id === student.id) + 1

        return {
            gradeRankings,
            rombelRankings,
            rombelAttendance,
            rombelPunctual,
            popularSubjects,
            topTeachers,
            myStats: {
                avgScore: studentScores[student.id]?.avg || 0,
                attendanceCount: (studentAttendance[student.id]?.present || 0) + (studentAttendance[student.id]?.late || 0),
                scoreRank: myScoreRank || 0,
                attendanceRank: myAttendanceRank || 0,
                totalGradeStudents: levelStudents.length,
                attendancePercentage: studentAttendance[student.id] 
                    ? Math.round(((studentAttendance[student.id].present + studentAttendance[student.id].late) / 
                        Math.max(1, studentAttendance[student.id].present + studentAttendance[student.id].late + studentAttendance[student.id].absent)) * 100)
                    : 100
            },
            studentInfo: {
                id: student.id,
                rombelId: student.rombelId,
                rombelName: student.rombel.name,
                gradeLevel: schoolLevelName
            }
        }

    } catch (e) {
        console.error("Error fetching student academic insights:", e)
        return null
    }
}

export async function getStudentGrades() {
    const session = await auth()
    if (!session?.user || session.user.role !== 'SISWA') return null

    try {
        const activeSemester = await prisma.semester.findFirst({
            where: { isActive: true }
        })
        if (!activeSemester) return null

        const student = await prisma.student.findUnique({
            where: { userId: session.user.id }
        })
        if (!student) return null

        const participations = await prisma.exam_participation.findMany({
            where: {
                studentId: student.id,
                session: {
                    semesterId: activeSemester.id
                },
                status: { in: ['FINISHED', 'SUBMITTED'] }
            },
            include: {
                session: {
                    include: {
                        package: {
                            include: {
                                subject: true
                            }
                        }
                    }
                }
            },
            orderBy: {
                finishedAt: 'desc'
            }
        })

        const subjectGrades: Record<string, { subject: string, scores: any[], avg: number, latest: number }> = {}
        
        participations.forEach(p => {
            const subjectName = p.session.package.subject.name
            if (!subjectGrades[subjectName]) {
                subjectGrades[subjectName] = {
                    subject: subjectName,
                    scores: [],
                    avg: 0,
                    latest: p.score || 0
                }
            }
            subjectGrades[subjectName].scores.push({
                examName: p.session.name,
                score: p.score,
                date: p.finishedAt
            })
        })

        const gradesList = Object.values(subjectGrades).map(item => {
            const total = item.scores.reduce((acc, s) => acc + (s.score || 0), 0)
            const avg = total / item.scores.length
            return {
                ...item,
                avg,
                isRemedial: item.latest < 75
            }
        })

        const overallAvg = gradesList.length > 0 
            ? gradesList.reduce((acc, g) => acc + g.avg, 0) / gradesList.length 
            : 0

        return {
            subjects: gradesList,
            overallAvg,
            semesterName: activeSemester.name
        }
    } catch (error) {
        console.error("Error fetching student grades:", error)
        return null
    }
}

export async function searchStudents(query: string) {
    const session = await auth()
    if (!session?.user || session.user.role !== 'SISWA') return []

    try {
        const students = await prisma.student.findMany({
            where: {
                OR: [
                    { name: { contains: query } },
                    { nis: { contains: query } }
                ],
                userId: { not: session.user.id }
            },
            include: { rombel: true },
            take: 10
        })

        return students
    } catch (e) {
        return []
    }
}

export async function transferBalance(amount: number, targetType: 'FRIEND' | 'SELF_SAVINGS', targetStudentId?: string) {
    const session = await auth()
    if (!session?.user || session.user.role !== 'SISWA') return { error: "Unauthorized" }

    try {
        const user = await prisma.user.findUnique({
            where: { id: session.user.id },
            include: { student: true }
        })

        const student = user?.student
        if (!student) return { error: "Student not found" }

        const currentBalance = (student as any).savingsBalance || 0
        if (currentBalance < amount) {
            return { error: `Saldo dompet tidak mencukupi (Saldo: Rp ${currentBalance.toLocaleString("id-ID")})` }
        }

        if (targetType === 'SELF_SAVINGS') {
            await prisma.$transaction([
                // Decrement wallet
                prisma.student.update({
                    where: { id: student.id },
                    data: { savingsBalance: { decrement: amount } }
                }),
                // Increment pure savings
                prisma.student.update({
                    where: { id: student.id },
                    data: { pureSavingsBalance: { increment: amount } }
                }),
                // Record transactions
                prisma.transaction.create({
                    data: {
                        studentId: student.id,
                        amount: amount,
                        type: 'OUT',
                        category: 'LAINNYA',
                        description: 'Simpan ke Tabungan Murni',
                        status: 'SUCCESS',
                        date: new Date(),
                        paymentMethod: 'DEPOSIT'
                    }
                }),
                (prisma as any).pure_savings_transaction.create({
                    data: {
                        studentId: student.id,
                        amount: amount,
                        type: 'DEPOSIT',
                        description: 'Transfer dari Dompet Utama',
                        date: new Date()
                    }
                })
            ])
            revalidatePath('/mobile-siswa')
            revalidatePath('/dashboard/cash/savings')
            return { success: true, message: "Berhasil memindahkan saldo ke tabungan sendiri" }
        } else {
            if (!targetStudentId) return { error: "Target siswa belum dipilih" }
            const targetStudent = await prisma.student.findUnique({ where: { id: targetStudentId } })
            if (!targetStudent) return { error: "Siswa penerima tidak ditemukan" }

            await prisma.$transaction([
                // Decrement sender wallet
                prisma.student.update({
                    where: { id: student.id },
                    data: { savingsBalance: { decrement: amount } }
                }),
                // Increment receiver pure savings
                prisma.student.update({
                    where: { id: targetStudentId },
                    data: { pureSavingsBalance: { increment: amount } }
                }),
                // Record sender wallet transaction
                prisma.transaction.create({
                    data: {
                        studentId: student.id,
                        amount: amount,
                        type: 'OUT',
                        category: 'LAINNYA',
                        description: `Transfer (Tabungan) kepada ${targetStudent.name}`,
                        status: 'SUCCESS',
                        date: new Date(),
                        paymentMethod: 'DEPOSIT'
                    }
                }),
                // Record receiver pure savings transaction
                prisma.pure_savings_transaction.create({
                    data: {
                        studentId: targetStudentId,
                        amount: amount,
                        type: 'DEPOSIT',
                        description: `Terima transfer dari ${student.name}`,
                        date: new Date()
                    }
                })
            ])
            revalidatePath('/mobile-siswa')
            revalidatePath('/dashboard/cash/savings')
            return { success: true, message: `Transfer kepada ${targetStudent.name} berhasil terkirim ke Tabungan` }
        }
    } catch (e: any) {
        console.error("Transfer error:", e)
        return { error: "Terjadi kesalahan sistem saat memproses transfer" }
    }
}

export async function savePushSubscription(subscription: string) {
    const session = await auth()
    if (!session?.user) return { success: false }

    try {
        // Use Raw query to bypass stale client field lock issues in Windows environment
        await prisma.$executeRawUnsafe(
            `UPDATE user SET pushSubscription = ? WHERE id = ?`,
            subscription, session.user.id
        )
        return { success: true }
    } catch (error) {
        console.error("Save Sub Raw Error:", error)
        return { success: false }
    }
}
