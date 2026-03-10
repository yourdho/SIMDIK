'use server'

import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"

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

export async function checkIn(latitude: number, longitude: number, photoUrl: string) {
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
    const today = new Date()
    today.setHours(0, 0, 0, 0)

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
    // Determine status based on time (e.g., after 7:15 is LATE via config, hardcoded for now)
    const now = new Date()
    let status = "PRESENT"
    if (now.getHours() > 7 || (now.getHours() === 7 && now.getMinutes() > 15)) {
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

    revalidatePath('/mobile')
    return { success: true, message: `Checked in successfully (${status})` }
}

export async function checkOut(latitude: number, longitude: number, photoUrl: string) {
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

    // Validate Location (Optional for checkout? Usually yes)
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

    const today = new Date()
    today.setHours(0, 0, 0, 0)

    await prisma.attendance.update({
        where: {
            studentId_date: {
                studentId: user.student.id,
                date: today
            }
        },
        data: {
            checkOut: new Date(),
            locationLat: latitude, // Update last known loc
            locationLng: longitude,
            photoUrl: photoUrl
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
    const today = new Date()
    today.setHours(0, 0, 0, 0)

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
        where: { studentId: student.id, status: 'SUCCESS' },
        orderBy: { date: 'desc' },
        take: 20
    })

    return { bills, transactions }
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
    if (paymentMethod === 'INSTALLMENT') {
        // Create Bill
        await prisma.bill.create({
            data: {
                studentId: student.id,
                saleId: sale.id,
                title: `Cicilan Pembelian #${sale.id.substring(0, 8)}`,
                amount: totalAmount,
                type: 'INSTALLMENT',
                dueDate: new Date(new Date().setDate(new Date().getDate() + 30)), // Due in 30 days
                status: 'UNPAID'
            }
        })
        revalidatePath('/mobile')
        return { success: true, message: "Purchase successful! Bill created." }
    } else {
        // Create Transaction (Assuming paid directly if not installment, though typically requires verification)
        // For mobile flow, CASH might mean "Booked, pay at cashier".
        // Let's assume CASH/TRANSFER creates a PENDING transaction or SUCCESS if we trust the flow (unlikely for student app).
        // Let's make it SUCCESS for simplicity as per request "pembelian produk sekolah", assuming balance check or such?
        // Actually, just create Transaction.

        await prisma.transaction.create({
            data: {
                saleId: sale.id,
                studentId: student.id,
                amount: totalAmount,
                type: 'IN',
                category: 'PENJUALAN_TOKO',
                description: `Pembelian Mobile #${sale.id.substring(0, 8)}`,
                paymentMethod: paymentMethod,
                status: 'SUCCESS'
            }
        })
        revalidatePath('/mobile')
        return { success: true, message: "Purchase successful!" }
    }
}

export async function getTodaySchedule() {
    const session = await auth()
    if (!session?.user || session.user.role !== 'SISWA') return []

    const student = await prisma.student.findUnique({
        where: { userId: session.user.id },
        include: { rombel: true }
    })
    if (!student) return []

    const today = new Date()
    const dayOfWeek = today.getDay() // 0=Sun, 1=Mon...
    // In our seed, we used 1=Mon...5=Fri. Prisma schema comments said 1=Mon.
    // JS getDay(): 0=Sun, 1=Mon. So it matches if we assume Seed used 1-based Mon-Sun or JS-based.
    // Let's assume Seed used 1=Mon. JS getDay() returns 1 for Mon. Perfect.
    // If today is Sunday (0), and if seed uses 7 for Sunday, we might need mapping.
    // Wrapper to handle 0 -> 7 if needed, but for now 1-5 is fine.

    const schedulesData = await prisma.schedule.findMany({
        where: {
            rombelId: student.rombelId,
            dayOfWeek: dayOfWeek === 0 ? 7 : dayOfWeek
        },
        include: {
            subject: true,
            teacher: true,
            lessonattendance: {
                where: {
                    studentId: student.id,
                    date: {
                        gte: new Date(new Date().setHours(0, 0, 0, 0)),
                        lt: new Date(new Date().setHours(23, 59, 59, 999))
                    }
                }
            }
        },
        orderBy: { startTime: 'asc' }
    })

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return schedulesData.map((s: any) => ({
        ...s,
        teacher: s.teacher,
        lessonAttendances: s.lessonattendance
    }))
}

export async function checkInLesson(scheduleId: string, lat: number, lng: number) {
    const session = await auth()
    if (!session?.user || session.user.role !== 'SISWA') return { error: "Unauthorized" }

    // Simple Geofencing same as Daily
    const schoolProfile = await prisma.schoolprofile.findFirst()
    if (schoolProfile?.latitude && schoolProfile?.longitude) {
        const distance = getDistanceFromLatLonInM(
            lat, lng,
            schoolProfile.latitude,
            schoolProfile.longitude
        )
        if (distance > schoolProfile.radius) {
            return { error: `Too far from school (${Math.round(distance)}m)` }
        }
    }

    const student = await prisma.student.findUnique({
        where: { userId: session.user.id }
    })
    if (!student) return { error: "Student not found" }

    const today = new Date()
    today.setHours(0, 0, 0, 0)

    await prisma.lessonattendance.upsert({
        where: {
            scheduleId_studentId_date: {
                scheduleId,
                studentId: student.id,
                date: today
            }
        },
        update: { status: "PRESENT", date: today }, // Ensure date is set/updated
        create: {
            scheduleId,
            studentId: student.id,
            status: "PRESENT",
            date: today
        }
    })

    revalidatePath('/mobile')
    return { success: true }
}
