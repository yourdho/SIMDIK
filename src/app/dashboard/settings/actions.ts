"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { writeFile, mkdir } from "fs/promises"
import { join } from "path"

const ProfileSchema = z.object({
    name: z.string().min(1, "Nama sekolah wajib diisi"),
    address: z.string().nullable().optional(),
    village: z.string().nullable().optional(),
    district: z.string().nullable().optional(),
    city: z.string().nullable().optional(),
    province: z.string().nullable().optional(),
    phone: z.string().nullable().optional(),
    email: z.preprocess((v) => (v === "" || v === null ? undefined : v), z.string().email("Format Email tidak valid").optional()),
    website: z.preprocess((v) => (v === "" || v === null ? undefined : v), z.string().url("Format Website tidak valid (harus diawali http:// atau https://)").optional()),
    latitude: z.coerce.number().optional().default(-6.2),
    longitude: z.coerce.number().optional().default(106.816666),
    radius: z.coerce.number().int("Radius harus berupa angka bulat").optional().default(100),
    enableMidtrans: z.string().optional().transform(v => v === "on"),
    enableCash: z.string().optional().transform(v => v === "on"),
    enableSavings: z.string().optional().transform(v => v === "on"),
    enableBankTransfer: z.string().optional().transform(v => v === "on"),
    midtransClientKey: z.string().nullable().optional(),
    midtransServerKey: z.string().nullable().optional(),
    bankName: z.string().nullable().optional(),
    bankAccountName: z.string().nullable().optional(),
    bankAccountNumber: z.string().nullable().optional(),
    offDays: z.string().optional().default("0"),
    adminFee: z.coerce.number().optional().default(2500),
    adminFeeType: z.enum(["FIXED", "PERCENTAGE"]).optional().default("FIXED"),
})

import { cache } from "react"

export const getSchoolProfile = cache(async function getSchoolProfile() {
    try {
        return await (prisma as any).schoolprofile.findFirst({
            orderBy: { updatedAt: 'desc' }
        })
    } catch (e) {
        console.error("Error fetching profile:", e)
        return null
    }
})

export async function updateSchoolProfile(formData: FormData) {
    const rawData = {
        name: formData.get("name") as string,
        address: formData.get("address") as string,
        village: formData.get("village") as string,
        district: formData.get("district") as string,
        city: formData.get("city") as string,
        province: formData.get("province") as string,
        phone: formData.get("phone") as string,
        email: formData.get("email") as string,
        website: formData.get("website") as string,
        latitude: formData.get("latitude") || undefined,
        longitude: formData.get("longitude") || undefined,
        radius: formData.get("radius") || undefined,
        enableMidtrans: formData.get("enableMidtrans") || "off",
        enableCash: formData.get("enableCash") || "off",
        enableSavings: formData.get("enableSavings") || "off",
        enableBankTransfer: formData.get("enableBankTransfer") || "off",
        midtransClientKey: formData.get("midtransClientKey") as string,
        midtransServerKey: formData.get("midtransServerKey") as string,
        bankName: formData.get("bankName") as string,
        bankAccountName: formData.get("bankAccountName") as string,
        bankAccountNumber: formData.get("bankAccountNumber") as string,
        offDays: formData.get("offDays") as string,
        adminFee: formData.get("adminFee") || undefined,
        adminFeeType: formData.get("adminFeeType") as string || "FIXED",
    }

    const validated = ProfileSchema.safeParse(rawData)
    if (!validated.success) {
        return { error: validated.error.issues[0].message }
    }

    try {
        // Handle Logo Upload
        const file = formData.get("logo") as File | null;
        let logoUrl: string | undefined = undefined;

        if (file && file.size > 0 && typeof file.name === 'string' && file.name !== 'undefined') {
            const bytes = await file.arrayBuffer()
            const buffer = Buffer.from(bytes)
            
            // Dapatkan ekstensi file asli
            const ext = file.name.split('.').pop() || 'png'
            const fileName = `logo-${Date.now()}.${ext}`
            const uploadDir = join(process.cwd(), "public", "uploads")
            
            // Pastikan direktori ada
            try {
                await mkdir(uploadDir, { recursive: true })
            } catch (err) {
                console.error("Error creating uploads directory:", err)
            }
            
            const path = join(uploadDir, fileName)
            try {
                await writeFile(path, buffer)
                logoUrl = `/uploads/${fileName}`
            } catch (err: any) {
                console.error("File write error:", err)
                return { error: `Gagal menulis file ke server: ${err.message}. Pastikan folder public/uploads di VPS memiliki izin tulis (chmod 775 atau 777).` }
            }
        }

        const { 
            name, address, village, district, city, province, 
            phone, email, website, latitude, longitude, radius,
            enableMidtrans, enableCash, enableSavings, enableBankTransfer,
            midtransClientKey, midtransServerKey,
            bankName, bankAccountName, bankAccountNumber,
            offDays, adminFee, adminFeeType
        } = validated.data

        // Check if profile exists
        const existingProfile = await prisma.schoolprofile.findFirst();

        if (existingProfile) {
            await (prisma.schoolprofile as any).update({
                where: { id: existingProfile.id },
                data: {
                    name,
                    address,
                    village,
                    district,
                    city,
                    province,
                    phone,
                    email,
                    website,
                    latitude,
                    longitude,
                    radius,
                    enableMidtrans,
                    enableCash,
                    enableSavings,
                    enableBankTransfer,
                    midtransClientKey,
                    midtransServerKey,
                    bankName,
                    bankAccountName,
                    bankAccountNumber,
                    offDays,
                    adminFee,
                    adminFeeType,
                    ...(logoUrl ? { logo: logoUrl } : {})
                }
            })
        } else {
            await (prisma.schoolprofile as any).create({
                data: {
                    name,
                    address,
                    village,
                    district,
                    city,
                    province,
                    phone,
                    email,
                    website,
                    latitude,
                    longitude,
                    radius,
                    enableMidtrans,
                    enableCash,
                    enableSavings,
                    enableBankTransfer,
                    midtransClientKey,
                    midtransServerKey,
                    bankName,
                    bankAccountName,
                    bankAccountNumber,
                    offDays,
                    adminFee,
                    adminFeeType,
                    logo: logoUrl
                }
            })
        }

        revalidatePath("/", "layout")
        return { success: true }
    } catch (error: any) {
        console.error("Error saving profile:", error)
        return { error: "Gagal menyimpan pengaturan: " + error.message }
    }
}

export async function updateAdminFeeSettings(fee: number, feeType: string) {
    try {
        const existingProfile = await prisma.schoolprofile.findFirst();
        if (existingProfile) {
            await (prisma.schoolprofile as any).update({
                where: { id: existingProfile.id },
                data: {
                    adminFee: fee,
                    adminFeeType: feeType
                }
            })
        } else {
            await (prisma.schoolprofile as any).create({
                data: {
                    name: "Default School",
                    adminFee: fee,
                    adminFeeType: feeType
                }
            })
        }
        revalidatePath("/dashboard/settings")
        return { success: true }
    } catch (error: any) {
        console.error("Error updating admin fee:", error)
        return { error: "Gagal memperbarui biaya admin" }
    }
}

export async function updateAttendanceTimeSettings(formData: FormData) {
    try {
        const studentCheckInTime = formData.get("studentCheckInTime") as string
        const studentLateTime = formData.get("studentLateTime") as string
        const studentCheckOutTime = formData.get("studentCheckOutTime") as string
        const teacherCheckInTime = formData.get("teacherCheckInTime") as string
        const teacherLateTime = formData.get("teacherLateTime") as string
        const teacherCheckOutTime = formData.get("teacherCheckOutTime") as string

        const existingProfile = await prisma.schoolprofile.findFirst();
        if (existingProfile) {
            await (prisma.schoolprofile as any).update({
                where: { id: existingProfile.id },
                data: {
                    studentCheckInTime,
                    studentLateTime,
                    studentCheckOutTime,
                    teacherCheckInTime,
                    teacherLateTime,
                    teacherCheckOutTime
                }
            })
        } else {
            await (prisma.schoolprofile as any).create({
                data: {
                    name: "Default School",
                    studentCheckInTime,
                    studentLateTime,
                    studentCheckOutTime,
                    teacherCheckInTime,
                    teacherLateTime,
                    teacherCheckOutTime
                }
            })
        }
        revalidatePath("/dashboard/settings")
        return { success: true }
    } catch (error: any) {
        console.error("Error updating attendance time settings:", error)
        return { error: "Gagal memperbarui pengaturan jam absensi" }
    }
}


// Placeholder for legacy/orphaned UserForm
export async function createUser(data: any) {
    return { error: "Fitur manajemen user belum diaktifkan kembali." }
}

// --- Major / Jurusan Actions ---

export async function getMajors() {
    try {
        return await prisma.major.findMany({
            orderBy: { name: 'asc' }
        })
    } catch (e) {
        console.error("Failed to fetch majors", e)
        return []
    }
}

export async function createMajor(formData: FormData) {
    const name = formData.get("name") as string
    const code = formData.get("code") as string
    const description = formData.get("description") as string

    if (!name || !code) return { error: "Nama dan Kode Jurusan wajib diisi" }

    try {
        await prisma.major.create({
            data: {
                name,
                code,
                description
            }
        })
        revalidatePath("/dashboard")
        return { success: true }
    } catch (e: any) {
        console.error("Create Major Error:", e)
        if (e.code === 'P2002' || e.message?.includes("Unique constraint")) {
            return { error: "Kode Jurusan sudah digunakan" }
        }
        return { error: "Gagal menyimpan jurusan" }
    }
}

export async function deleteMajor(id: string) {
    try {
        await prisma.major.delete({
            where: { id }
        })
        revalidatePath("/dashboard")
        return { success: true }
    } catch (e) {
        return { error: "Gagal menghapus jurusan" }
    }
}

export async function updateMajor(id: string, formData: FormData) {
    const name = formData.get("name") as string
    const code = formData.get("code") as string
    const description = formData.get("description") as string

    if (!name || !code) return { error: "Nama dan Kode Jurusan wajib diisi" }

    try {
        await prisma.major.update({
            where: { id },
            data: {
                name,
                code,
                description
            }
        })
        revalidatePath("/dashboard")
        return { success: true }
    } catch (e: any) {
        console.error("Update Major Error:", e)
        if (e.code === 'P2002' || e.message?.includes("Unique constraint")) {
            return { error: "Kode Jurusan sudah digunakan" }
        }
        return { error: "Gagal menyimpan perubahan jurusan" }
    }
}

// --- Holiday Actions ---

export async function getHolidays() {
    try {
        return await (prisma as any).holiday.findMany({
            orderBy: { startDate: 'desc' }
        })
    } catch (e) {
        console.error("Failed to fetch holidays", e)
        return []
    }
}

export async function createHoliday(formData: FormData) {
    const name = formData.get("name") as string
    const startDate = formData.get("startDate") as string
    const endDate = formData.get("endDate") as string
    const description = formData.get("description") as string

    if (!name || !startDate || !endDate) return { error: "Nama, Tanggal Mulai dan Selesai wajib diisi" }

    try {
        await (prisma as any).holiday.create({
            data: {
                name,
                startDate: new Date(startDate),
                endDate: new Date(endDate),
                description
            }
        })
        revalidatePath("/dashboard")
        return { success: true }
    } catch (e) {
        console.error("Create Holiday Error:", e)
        return { error: "Gagal menyimpan data libur" }
    }
}

export async function deleteHoliday(id: string) {
    try {
        await (prisma as any).holiday.delete({
            where: { id }
        })
        revalidatePath("/dashboard")
        return { success: true }
    } catch (e) {
        return { error: "Gagal menghapus data libur" }
    }
}


export async function updateOffDays(offDays: string) {
    try {
        const existingProfile = await prisma.schoolprofile.findFirst();
        if (existingProfile) {
            await (prisma.schoolprofile as any).update({
                where: { id: existingProfile.id },
                data: { offDays }
            })
        } else {
            await (prisma.schoolprofile as any).create({
                data: {
                    name: "Default School",
                    offDays
                }
            })
        }
        revalidatePath("/dashboard/settings")
        return { success: true }
    } catch (error) {
        console.error("Error updating off days:", error)
        return { error: "Gagal memperbarui hari libur rutin" }
    }
}

export async function resetDatabase() {
    try {
        // Run in transaction to handle foreign key constraints and atomicity
        await prisma.$transaction(async (tx) => {
            // Order is important to avoid FK violations
            
            // 1. Exam & Learning Data
            await tx.student_answer.deleteMany({})
            await tx.exam_participation.deleteMany({})
            await tx.question.deleteMany({})
            await tx.exam_package.deleteMany({})
            await tx.exam_session_rombel.deleteMany({})
            await tx.exam_session.deleteMany({})
            
            // 2. Attendance & Schedule
            await tx.teacher_lesson_attendance.deleteMany({})
            await tx.lessonattendance.deleteMany({})
            await tx.teacher_attendance.deleteMany({})
            await tx.attendance.deleteMany({})
            await tx.schedule.deleteMany({})
            
            // 3. Social & Feed
            await tx.student_activity_comment.deleteMany({})
            await tx.student_activity_like.deleteMany({})
            await tx.student_activity_view.deleteMany({})
            await tx.student_activity.deleteMany({})
            await tx.student_follow.deleteMany({})
            await tx.user_follow.deleteMany({})
            
            // 4. Financial & Inventory
            await tx.transaction.deleteMany({})
            await tx.bill.deleteMany({})
            await tx.saledetail.deleteMany({})
            await tx.sale.deleteMany({})
            await tx.purchasedetail.deleteMany({})
            await tx.purchasetransaction.deleteMany({})
            await tx.supplier.deleteMany({})
            await tx.bosfund.deleteMany({})
            await tx.feedefinition.deleteMany({})
            
            // 5. Academic Structures
            await tx.studenthistory.deleteMany({})
            
            // 6. Users - Keep only non-student/non-teacher users (Admins, Bendahara, etc)
            // First find students and teachers to get their userIds
            const students = await tx.student.findMany({ select: { userId: true } })
            const teachers = await tx.teacher.findMany({ select: { userId: true } })
            
            const studentUserIds = students.map(s => s.userId).filter(Boolean) as string[]
            const teacherUserIds = teachers.map(t => t.userId).filter(Boolean) as string[]
            
            // Clear student and teacher specific profiles
            await tx.student.deleteMany({})
            await tx.teacher.deleteMany({})
            
            // Delete users associated with students/teachers if they exist
            if (studentUserIds.length > 0 || teacherUserIds.length > 0) {
                await tx.user.deleteMany({
                    where: {
                        id: { in: [...studentUserIds, ...teacherUserIds] }
                    }
                })
            }
            
            // 7. Base Academic Data
            await tx.rombel.deleteMany({})
            await (tx as any).class.deleteMany({}) // Model name is Class but mapping is class
            await tx.semester.deleteMany({})
            await tx.academicyear.deleteMany({})
            
            // Note: We KEEP Roles, Permissions, TransactionCategories (COA), SchoolProfile, SchoolLevel, Major, Subject, Jabatan, Holiday
        })

        revalidatePath("/", "layout")
        return { success: true }
    } catch (error: any) {
        console.error("Database Reset Error:", error)
        return { error: "Gagal mereset data: " + (error.message || "Terjadi kesalahan internal.") }
    }
}

