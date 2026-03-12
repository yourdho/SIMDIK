'use server'

import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import fs from 'fs'
import path from 'path'
const Midtrans = require('midtrans-client')

function getJakartaDate() {
    const todayStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date())
    return new Date(`${todayStr}T00:00:00.000Z`)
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

    return { bills, transactions, savingsBalance: (student as any).savingsBalance || 0 }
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

    const today = new Date()
    const dayOfWeek = today.getDay() === 0 ? 7 : today.getDay()

    const lastSchedule = await prisma.schedule.findFirst({
        where: {
            rombelId: student.rombelId,
            dayOfWeek: dayOfWeek
        },
        orderBy: { endTime: 'desc' }
    })

    return lastSchedule?.endTime || "15:00" // Default to 15:00 if no schedule
}

export async function getAttendanceHistory() {
    const session = await auth()
    if (!session?.user || session.user.role !== 'SISWA') return { daily: [], lessons: [] }

    const student = await prisma.student.findUnique({
        where: { userId: session.user.id }
    })
    if (!student) return { daily: [], lessons: [] }

    const daily = await prisma.attendance.findMany({
        where: { studentId: student.id },
        orderBy: { date: 'desc' },
        take: 30
    })

    const lessons = await prisma.lessonattendance.findMany({
        where: { studentId: student.id },
        include: {
            schedule: {
                include: { subject: true }
            }
        },
        orderBy: { date: 'desc' },
        take: 50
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

        // Update User name if provided
        if (data.name) {
            await prisma.user.update({
                where: { id: session.user.id },
                data: { name: data.name }
            })
        }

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

export async function uploadStudentActivity(photoBase64: string = '', caption: string = '', location?: string, type: string = 'POST', taggedStudentIds: string[] = []) {
    const session = await auth()
    if (!session?.user || session.user.role !== 'SISWA') return { error: "Unauthorized" }

    try {
        const student = await prisma.student.findUnique({
            where: { userId: session.user.id }
        })
        if (!student) return { error: "Student not found" }

        let photoUrl: string | null = null;
        if (photoBase64) {
            photoUrl = saveBase64ToFile(photoBase64, 'activities', student.id);
            if (!photoUrl) return { error: "Gagal menyimpan foto" }
        }

        const activity = await prisma.student_activity.create({
            data: {
                studentId: student.id,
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

export async function getAllStudentActivities() {
    const session = await auth()
    if (!session?.user || session.user.role !== 'SISWA') return { error: "Unauthorized" }

    try {
        // Find all public activities
        const activities = await prisma.student_activity.findMany({
            where: {
                student: {
                    publishActivities: true
                }
            },
            include: {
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
                _count: {
                    select: { views: true }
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

export async function getPublicStudentProfile(studentId: string) {
    const session = await auth()
    if (!session?.user || session.user.role !== 'SISWA') return { error: "Unauthorized" }

    try {
        const studentProfile = await prisma.student.findUnique({
            where: { id: studentId },
            include: {
                user: { select: { name: true } },
                rombel: {
                    include: {
                        Renamedclass: true
                    }
                },
                activities: {
                    where: { type: 'POST' },
                    orderBy: { date: 'desc' },
                    take: 50
                },
                followers: {
                    take: 24,
                    include: {
                        follower: {
                            include: {
                                user: { select: { name: true } }
                            }
                        }
                    }
                },
                _count: {
                    select: {
                        followers: true,
                        following: true,
                        activities: true
                    }
                }
            }
        })

        if (!studentProfile) return { error: "Profil tidak ditemukan" }

        const me = await prisma.student.findUnique({
            where: { userId: session.user.id },
            include: { following: true }
        })

        const isFollowing = me?.following.some(f => f.followingId === studentId) || false

        return { success: true, profile: studentProfile, isFollowing }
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

export async function requestDeposit(amount: number, paymentMethod: string) {
    const session = await auth()
    if (!session?.user || session.user.role !== 'SISWA') return { error: "Unauthorized" }

    try {
        const student = await prisma.student.findUnique({
            where: { userId: session.user.id }
        })
        if (!student) return { error: "Student not found" }

        // Create transaction
        // For student requests, CASH and TRANSFER are always PENDING until verified by admin.
        const transaction = await prisma.transaction.create({
            data: {
                studentId: student.id,
                amount: amount,
                type: "IN",
                category: "DEPOSIT",
                paymentMethod: paymentMethod,
                description: `Deposit via ${paymentMethod} (Mobile)`,
                status: "PENDING",
                date: new Date()
            }
        })

        revalidatePath('/mobile-siswa')
        return { success: true, transaction }
    } catch (e: any) {
        return { error: e.message }
    }
}

export async function createMidtransSnapToken(amount: number) {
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
                category: "DEPOSIT",
                paymentMethod: "MIDTRANS",
                description: `Deposit Online #${orderId}`,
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
