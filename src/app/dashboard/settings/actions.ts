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
})

export async function getSchoolProfile() {
    try {
        return await (prisma as any).schoolprofile.findFirst({
            orderBy: { updatedAt: 'desc' }
        })
    } catch (e) {
        console.error("Error fetching profile:", e)
        return null
    }
}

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
    }

    const validated = ProfileSchema.safeParse(rawData)
    if (!validated.success) {
        return { error: validated.error.issues[0].message }
    }

    try {
        // Handle Logo Upload
        const file = formData.get("logo") as File | null;
        let logoUrl: string | undefined = undefined;

        if (file && file.size > 0 && file.name !== 'undefined') {
            const bytes = await file.arrayBuffer()
            const buffer = Buffer.from(bytes)
            const fileName = `logo-${Date.now()}.png`
            const uploadDir = join(process.cwd(), "public/uploads")
            
            // Ensure directory exists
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
                return { error: `Gagal menulis file ke server: ${err.message}. Pastikan folder public/uploads di VPS memiliki izin tulis (chmod 775).` }
            }
        }

        const { 
            name, address, village, district, city, province, 
            phone, email, website, latitude, longitude, radius,
            enableMidtrans, enableCash, enableSavings, enableBankTransfer,
            midtransClientKey, midtransServerKey,
            bankName, bankAccountName, bankAccountNumber,
            offDays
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

