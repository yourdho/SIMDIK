"use server"

import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { writeFile, mkdir } from "fs/promises"
import path from "path"
import { existsSync } from "fs"

export async function getCandidateDocuments() {
    const session = await auth()
    if (!session?.user?.id) return null

    const userRow = await prisma.user.findUnique({ where: { id: session.user.id } })
    if (!userRow) return null

    const studentResults: any[] = await prisma.$queryRaw`
        SELECT 
            s.id, r.registrationPath,
            d.kkUrl, d.birthCertificateUrl, d.diplomaUrl, d.reportCardUrl, d.otherDocumentUrl
        FROM ppdb_student s
        LEFT JOIN ppdb_registration_detail r ON s.id = r.studentId
        LEFT JOIN ppdb_document d ON s.id = d.studentId
        WHERE s.nik = ${userRow.username}
    `
    const row = studentResults[0]
    if (!row) return null

    return {
        id: row.id,
        registrationDetail: { registrationPath: row.registrationPath },
        document: {
            kkUrl: row.kkUrl,
            birthCertificateUrl: row.birthCertificateUrl,
            diplomaUrl: row.diplomaUrl,
            reportCardUrl: row.reportCardUrl,
            otherDocumentUrl: row.otherDocumentUrl,
        }
    }
}

export async function uploadPpdbDocuments(formData: FormData) {
    try {
        const session = await auth()
        if (!session?.user?.id) return { error: "Unauthorized" }

        const userRow = await prisma.user.findUnique({ where: { id: session.user.id } })
        if (!userRow) return { error: "User not found" }

        const studentResults: any[] = await prisma.$queryRaw`SELECT id FROM ppdb_student WHERE nik = ${userRow.username}`
        const student = studentResults[0]

        if (!student) return { error: "Data siswa tidak ditemukan" }

        // Setup upload directory
        const uploadDir = path.join(process.cwd(), "public", "uploads", "ppdb", student.id)
        if (!existsSync(uploadDir)) {
            await mkdir(uploadDir, { recursive: true })
        }

        const files = ["kk", "akta", "ijazah", "raport", "bantuan"]
        const urls: any = {}

        for (const key of files) {
            const file = formData.get(key) as File
            if (file && file.size > 0) {
                const buffer = Buffer.from(await file.arrayBuffer())
                const ext = path.extname(file.name)
                const filename = `${key}_${Date.now()}${ext}`
                const filepath = path.join(uploadDir, filename)
                await writeFile(filepath, buffer)
                urls[key] = `/uploads/ppdb/${student.id}/${filename}`
            }
        }

        // Upsert Document using raw query
        const docResults: any[] = await prisma.$queryRaw`SELECT id FROM ppdb_document WHERE studentId = ${student.id}`
        if (docResults.length > 0) {
            await prisma.$executeRaw`
                UPDATE ppdb_document SET
                    kkUrl = COALESCE(${urls.kk || null}, kkUrl),
                    birthCertificateUrl = COALESCE(${urls.akta || null}, birthCertificateUrl),
                    diplomaUrl = COALESCE(${urls.ijazah || null}, diplomaUrl),
                    reportCardUrl = COALESCE(${urls.raport || null}, reportCardUrl),
                    otherDocumentUrl = COALESCE(${urls.bantuan || null}, otherDocumentUrl),
                    updatedAt = NOW()
                WHERE studentId = ${student.id}
            `
        } else {
            await prisma.$executeRaw`
                INSERT INTO ppdb_document (
                    id, studentId, kkUrl, birthCertificateUrl, diplomaUrl, reportCardUrl, otherDocumentUrl, createdAt, updatedAt
                ) VALUES (
                    ${Math.random().toString(36).substring(7)}, ${student.id}, ${urls.kk || null}, 
                    ${urls.akta || null}, ${urls.ijazah || null}, ${urls.raport || null}, ${urls.bantuan || null}, NOW(), NOW()
                )
            `
        }

        revalidatePath("/ppdb/dashboard")
        revalidatePath("/ppdb/dashboard/documents")

        return { success: true }

    } catch (error: any) {
        console.error("Upload Error:", error)
        return { error: error.message || "Gagal mengunggah dokumen" }
    }
}
