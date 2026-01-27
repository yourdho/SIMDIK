"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { randomUUID } from "crypto"
import { writeFile } from "fs/promises"
import { join } from "path"

const ProfileSchema = z.object({
    name: z.string().min(1, "Nama sekolah wajib diisi"),
    address: z.string().optional().or(z.literal("")),
    phone: z.string().optional().or(z.literal("")),
    email: z.string().email("Email tidak valid").optional().or(z.literal("")),
    website: z.string().url("URL tidak valid").optional().or(z.literal("")),
})

export async function getSchoolProfile() {
    try {
        // @ts-ignore
        if (typeof prisma.schoolProfile !== 'undefined') {
            // @ts-ignore
            return await prisma.schoolProfile.findFirst()
        }

        const res: any[] = await prisma.$queryRaw`SELECT * FROM SchoolProfile LIMIT 1`
        return res[0] || null
    } catch (e) {
        console.error("Error fetching profile:", e)
        return null
    }
}

export async function updateSchoolProfile(formData: FormData) {
    const rawData = {
        name: formData.get("name") as string,
        address: formData.get("address") as string,
        phone: formData.get("phone") as string,
        email: formData.get("email") as string,
        website: formData.get("website") as string,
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
            const path = join(process.cwd(), "public/uploads", fileName)
            await writeFile(path, buffer)
            logoUrl = `/uploads/${fileName}`
        }

        const { name, address, phone, email, website } = validated.data
        const now = new Date()

        // Fallback Raw Query Logic to bypass broken Client
        const exists: any[] = await prisma.$queryRaw`SELECT id FROM SchoolProfile LIMIT 1`
        const id = exists[0]?.id

        if (id) {
            if (logoUrl) {
                await prisma.$executeRaw`
                    UPDATE SchoolProfile 
                    SET name=${name}, address=${address}, phone=${phone}, email=${email}, website=${website}, logo=${logoUrl}, updatedAt=${now}
                    WHERE id=${id}
                `
            } else {
                await prisma.$executeRaw`
                    UPDATE SchoolProfile 
                    SET name=${name}, address=${address}, phone=${phone}, email=${email}, website=${website}, updatedAt=${now}
                    WHERE id=${id}
                `
            }
        } else {
            const newId = randomUUID()
            const finalLogo = logoUrl || ""
            await prisma.$executeRaw`
                INSERT INTO SchoolProfile (id, name, address, phone, email, website, logo, updatedAt)
                VALUES (${newId}, ${name}, ${address}, ${phone}, ${email}, ${website}, ${finalLogo}, ${now})
            `
        }

        revalidatePath("/dashboard")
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

// --- Major / Jurusan Actions (Raw Mode) ---

export async function getMajors() {
    try {
        const majors: any[] = await prisma.$queryRaw`SELECT * FROM Major ORDER BY name ASC`
        return majors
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
        const newId = randomUUID()
        const now = new Date()
        await prisma.$executeRaw`
            INSERT INTO Major (id, name, code, description, createdAt, updatedAt)
            VALUES (${newId}, ${name}, ${code}, ${description}, ${now}, ${now})
        `
        revalidatePath("/dashboard")
        return { success: true }
    } catch (e: any) {
        console.error("Create Major Error:", e)
        if (e.message?.includes("Unique constraint")) {
            return { error: "Kode Jurusan sudah digunakan" }
        }
        return { error: "Gagal menyimpan jurusan" }
    }
}

// ... existing code ...
export async function deleteMajor(id: string) {
    try {
        await prisma.$executeRaw`DELETE FROM Major WHERE id=${id}`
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
        const now = new Date()
        await prisma.$executeRaw`
            UPDATE Major 
            SET name=${name}, code=${code}, description=${description}, updatedAt=${now}
            WHERE id=${id}
        `
        revalidatePath("/dashboard")
        return { success: true }
    } catch (e: any) {
        console.error("Update Major Error:", e)
        if (e.message?.includes("Unique constraint")) {
            return { error: "Kode Jurusan sudah digunakan" }
        }
        return { error: "Gagal menyimpan perubahan jurusan" }
    }
}
