"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { PpdbSchema } from "@/lib/schemas"
import bcrypt from "bcryptjs"

export async function getRegistrations() {
    try {
        // Main query - core student + registration data
        const results: any[] = await prisma.$queryRaw`
            SELECT 
                s.id, 
                s.registrationNumber, 
                s.fullName as name, 
                s.gender, 
                s.placeOfBirth as pob,
                s.dateOfBirth as dob,
                s.studentPhone as phone,
                s.email,
                p.guardianPhone as parentPhone, 
                ps.schoolName as previousSchool, 
                r.registrationStatus as status,
                r.registrationPath,
                s.createdAt
            FROM ppdb_student s
            LEFT JOIN ppdb_parent p ON s.id = p.studentId
            LEFT JOIN ppdb_previous_school ps ON s.id = ps.studentId
            LEFT JOIN ppdb_registration_detail r ON s.id = r.studentId
            ORDER BY s.createdAt DESC
        `

        // Document query - separate so it doesn't break the main list
        // even if ppdb_document table doesn't exist yet (e.g. before prisma db push)
        let docMap: Record<string, any> = {}
        try {
            const docs: any[] = await prisma.$queryRaw`
                SELECT studentId, kkUrl, birthCertificateUrl, diplomaUrl, reportCardUrl, otherDocumentUrl
                FROM ppdb_document
            `
            docs.forEach(d => { docMap[d.studentId] = d })
        } catch (_) {
            // Table might not exist on server yet — safe to ignore
        }

        return results.map(r => ({
            ...r,
            docs: docMap[r.id] || {
                kkUrl: null,
                birthCertificateUrl: null,
                diplomaUrl: null,
                reportCardUrl: null,
                otherDocumentUrl: null,
            }
        }))
    } catch (e) {
        console.error("Error getRegistrations:", e)
        return []
    }
}

export async function registerPpdbAccount(data: any) {
    try {
        const studentId = Math.random().toString(36).substring(7)
        
        // Cek NIK unik
        const existingStudent: any[] = await prisma.$queryRaw`SELECT id FROM ppdb_student WHERE nik = ${data.nik}`
        if (existingStudent.length > 0) return { error: "NIK sudah terdaftar" }

        // Pastikan Role CALON_SISWA ada
        let roleId = ""
        const existingRole = await prisma.role.findUnique({ where: { name: 'CALON_SISWA' } })
        if (existingRole) {
            roleId = existingRole.id
        } else {
            const newRole = await prisma.role.create({
                data: {
                    name: 'CALON_SISWA',
                    description: 'Role untuk calon siswa PPDB',
                    dashboardLayout: 'PPDB_CANDIDATE'
                }
            })
            roleId = newRole.id
        }

        const hashedPassword = await bcrypt.hash(data.password, 10)

        await prisma.$transaction(async (tx) => {
            // 1. Create User
            await tx.user.create({
                data: {
                    username: data.nik,
                    password: hashedPassword,
                    name: data.name,
                    roleId: roleId
                }
            })

            // 2. Insert Student Draft
            await tx.$executeRaw`
                INSERT INTO ppdb_student (
                    id, registrationNumber, fullName, nik, studentPhone, email, createdAt, updatedAt
                ) VALUES (
                    ${studentId}, ${'REG-' + Date.now()}, ${data.name}, ${data.nik}, 
                    ${data.phone}, ${data.email || null}, NOW(), NOW()
                )
            `

            // 3. Insert Registration Detail (PENDING)
            await tx.$executeRaw`
                INSERT INTO ppdb_registration_detail (id, studentId, registrationPath, registrationStatus, createdAt, updatedAt) 
                VALUES (${Math.random().toString(36).substring(7)}, ${studentId}, 'UMUM', 'PENDING', NOW(), NOW())
            `
        })

        return { success: true }
    } catch (error: any) {
        console.error("Error in registerPpdbAccount:", error)
        if (error.code === 'P2002' || error.message?.includes('Duplicate entry')) {
            return { error: "NIK atau Username sudah digunakan" }
        }
        return { error: "Gagal membuat akun: " + error.message }
    }
}

export async function createRegistration(data: z.infer<typeof PpdbSchema>) {
    try {
        const studentId = Math.random().toString(36).substring(7)
        
        await prisma.$transaction(async (tx) => {
            // 1. Insert Student
            await tx.$executeRaw`
                INSERT INTO ppdb_student (
                    id, registrationNumber, fullName, gender, placeOfBirth, dateOfBirth, 
                    studentPhone, email, createdAt, updatedAt
                ) VALUES (
                    ${studentId}, ${data.registrationNumber}, ${data.name}, ${data.gender || null}, 
                    ${data.pob || null}, ${data.dob ? new Date(data.dob) : null}, 
                    ${data.phone || null}, ${data.email || null}, NOW(), NOW()
                )
            `

            // 2. Insert Address
            if (data.address) {
                await tx.$executeRaw`
                    INSERT INTO ppdb_address (id, studentId, fullAddress, createdAt, updatedAt) 
                    VALUES (${Math.random().toString(36).substring(7)}, ${studentId}, ${data.address}, NOW(), NOW())
                `
            }

            // 3. Insert Parent
            if (data.fatherName || data.motherName || data.parentPhone) {
                await tx.$executeRaw`
                    INSERT INTO ppdb_parent (id, studentId, fatherName, motherName, guardianPhone, createdAt, updatedAt) 
                    VALUES (${Math.random().toString(36).substring(7)}, ${studentId}, ${data.fatherName || null}, ${data.motherName || null}, ${data.parentPhone || null}, NOW(), NOW())
                `
            }

            // 4. Insert Previous School
            if (data.previousSchool) {
                await tx.$executeRaw`
                    INSERT INTO ppdb_previous_school (id, studentId, schoolName, createdAt, updatedAt) 
                    VALUES (${Math.random().toString(36).substring(7)}, ${studentId}, ${data.previousSchool}, NOW(), NOW())
                `
            }

            // 5. Insert Registration Detail
            await tx.$executeRaw`
                INSERT INTO ppdb_registration_detail (id, studentId, registrationPath, registrationStatus, createdAt, updatedAt) 
                VALUES (${Math.random().toString(36).substring(7)}, ${studentId}, 'ZONASI', 'PENDING', NOW(), NOW())
            `
        })

        revalidatePath("/dashboard/ppdb")
        return { success: true }
    } catch (error: any) {
        console.error("Error in createRegistration:", error)
        if (error.code === 'P2002' || error.message?.includes('Duplicate entry')) {
            return { error: "Nomor registrasi sudah digunakan" }
        }
        return { error: "Gagal membuat pendaftaran: " + error.message }
    }
}
export async function updateRegistrationStatus(id: string, status: string) {
    try {
        await prisma.$executeRaw`UPDATE ppdb_registration_detail SET registrationStatus = ${status}, updatedAt = NOW() WHERE studentId = ${id}`
        revalidatePath("/dashboard/ppdb")
        return { success: true }
    } catch (error: any) {
        return { error: error.message }
    }
}

export async function deleteRegistration(id: string) {
    try {
        // Menggunakan Cascade Delete pada Student akan menghapus Address, Parent, Detail otomatis
        await prisma.$executeRaw`DELETE FROM ppdb_student WHERE id = ${id}`
        revalidatePath("/dashboard/ppdb")
        return { success: true }
    } catch (error: any) {
        return { error: error.message }
    }
}

export async function graduateToStudent(
    registrationId: string, 
    data: { 
        nis: string, 
        rombelId: string, 
        academicYearId: string 
    }
) {
    try {
        // Fetch registration data using JOIN
        const results: any[] = await prisma.$queryRaw`
            SELECT 
                s.id, s.fullName as name, s.gender, s.placeOfBirth as pob, s.dateOfBirth as dob, 
                s.studentPhone as phone, s.email, a.fullAddress as address,
                p.fatherName, p.motherName, p.guardianPhone as parentPhone
            FROM ppdb_student s
            LEFT JOIN ppdb_address a ON s.id = a.studentId
            LEFT JOIN ppdb_parent p ON s.id = p.studentId
            WHERE s.id = ${registrationId}
        `
        const registration = results[0]

        if (!registration) return { error: "Data pendaftaran tidak ditemukan" }

        const studentRole = await prisma.role.findUnique({
            where: { name: 'SISWA' }
        })

        if (!studentRole) return { error: "Role SISWA tidak ditemukan" }

        const hashedPassword = await bcrypt.hash('password123', 10)

        const result = await prisma.$transaction(async (tx) => {
            // 1. Create User
            const user = await tx.user.create({
                data: {
                    username: data.nis,
                    password: hashedPassword,
                    name: registration.name,
                    roleId: studentRole.id
                }
            })

            // 2. Create Student
            const student = await tx.student.create({
                data: {
                    name: registration.name,
                    nis: data.nis,
                    rombelId: data.rombelId,
                    academicYearId: data.academicYearId,
                    gender: registration.gender,
                    pob: registration.pob,
                    dob: registration.dob,
                    address: registration.address,
                    phone: registration.phone,
                    email: registration.email,
                    fatherName: registration.fatherName,
                    motherName: registration.motherName,
                    parentPhone: registration.parentPhone,
                    userId: user.id
                }
            })

            // 3. Update Registration status
            await tx.$executeRaw`UPDATE ppdb_registration_detail SET registrationStatus = 'ACCEPTED', updatedAt = NOW() WHERE studentId = ${registrationId}`

            return student
        })

        revalidatePath("/dashboard/ppdb")
        revalidatePath("/dashboard/students")
        return { success: true, studentId: result.id }
    } catch (error: any) {
        console.error("Error graduating student:", error)
        if (error.code === 'P2002' || error.message?.includes('Duplicate entry')) {
            return { error: "NIS atau Username sudah terdaftar" }
        }
        return { error: "Gagal memproses data: " + error.message }
    }
}
