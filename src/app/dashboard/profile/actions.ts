"use server"

import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { revalidatePath } from "next/cache"
import fs from "fs"
import path from "path"

export async function getMyProfile() {
    const session = await auth()
    if (!session) return null

    const user = await prisma.user.findUnique({
        where: { id: session.user.id },
        include: {
            teacher: {
                include: { jabatan: true }
            }
        }
    })
    return user
}

export async function getAllJabatan() {
    return prisma.jabatan.findMany({ orderBy: { name: 'asc' } })
}

export async function updateMyProfile(formData: FormData) {
    const session = await auth()
    if (!session) return { error: "Not authenticated" }

    try {
        const teacher = await (prisma as any).teacher.findUnique({
            where: { userId: session.user.id }
        })
        if (!teacher) return { error: "Profil pegawai tidak ditemukan. Hubungi Administrator." }

        const name = formData.get("name") as string
        const nip = formData.get("nip") as string || undefined
        const nik = formData.get("nik") as string || undefined
        const gender = formData.get("gender") as string || undefined
        const pob = formData.get("pob") as string || undefined
        const dob = formData.get("dob") as string
        const religion = formData.get("religion") as string || undefined
        const nationality = formData.get("nationality") as string || "WNI"
        const phone = formData.get("phone") as string || undefined
        const address = formData.get("address") as string || undefined
        const maritalStatus = formData.get("maritalStatus") as string || undefined
        const jabatanId = formData.get("jabatanId") as string || undefined
        const photoBase64 = formData.get("photoBase64") as string || undefined

        let photoUrl = teacher.photo
        if (photoBase64 && photoBase64.startsWith('data:image')) {
            photoUrl = saveBase64Image(photoBase64, 'profiles', teacher.id)
        }

        // Update teacher record
        await (prisma as any).teacher.update({
            where: { id: teacher.id },
            data: {
                name,
                nip: nip || null,
                nik: nik || null,
                gender: gender || null,
                pob: pob || null,
                dob: dob ? new Date(dob) : null,
                religion: religion || null,
                nationality,
                phone: phone || null,
                address: address || null,
                maritalStatus: maritalStatus || null,
                jabatanId: jabatanId || null,
                photo: photoUrl
            }
        })

        // Update display name in user table too
        await prisma.user.update({
            where: { id: session.user.id },
            data: { name }
        })

        revalidatePath("/dashboard")
        revalidatePath("/dashboard/social")
        return { success: true }
    } catch (e: any) {
        console.error("Error updating profile:", e)
        return { error: e.message }
    }
}

function saveBase64Image(base64Data: string, prefix: string, ownerId: string): string | null {
    if (!base64Data) return null
    if (!base64Data.startsWith('data:image')) return base64Data
    try {
        const matches = base64Data.match(/^data:image\/([A-Za-z-+\/]+);base64,(.+)$/)
        if (!matches || matches.length !== 3) return null
        const ext = matches[1] === 'jpeg' ? 'jpg' : matches[1]
        const buffer = Buffer.from(matches[2], 'base64')
        const uploadDir = path.join(process.cwd(), 'public', 'uploads', prefix)
        if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true })
        const filename = `${prefix}_${ownerId}_${Date.now()}.${ext}`
        fs.writeFileSync(path.join(uploadDir, filename), buffer)
        return `/uploads/${prefix}/${filename}`
    } catch (e) {
        console.error("Error saving image:", e)
        return null
    }
}
