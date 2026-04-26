"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { PpdbSchema } from "@/lib/schemas"
import bcrypt from "bcryptjs"

export async function getRegistrations() {
    try {
        // Coba pakai prisma client jika sudah ter-generate
        const client = (prisma as any).ppdbRegistration
        if (client) {
            return await client.findMany({
                orderBy: { createdAt: 'desc' }
            })
        }
        throw new Error("Prisma client stale")
    } catch (e) {
        // Fallback ke Query Raw jika client belum di-generate ulang
        console.log("Using raw fallback for getRegistrations")
        return await prisma.$queryRaw`SELECT * FROM ppdb_registration ORDER BY createdAt DESC`
    }
}

export async function createRegistration(data: z.infer<typeof PpdbSchema>) {
    try {
        const client = (prisma as any).ppdbRegistration
        if (client) {
            await client.create({
                data: {
                    ...data,
                    dob: data.dob ? new Date(data.dob) : null
                }
            })
        } else {
            // Fallback Raw Insert
            await prisma.$executeRaw`
                INSERT INTO ppdb_registration (
                    id, registrationNumber, name, gender, pob, dob, address, 
                    phone, email, previousSchool, status, createdAt, updatedAt,
                    fatherName, motherName, parentPhone, note
                ) VALUES (
                    ${Math.random().toString(36).substring(7)}, 
                    ${data.registrationNumber}, 
                    ${data.name}, 
                    ${data.gender || null}, 
                    ${data.pob || null}, 
                    ${data.dob ? new Date(data.dob) : null}, 
                    ${data.address || null}, 
                    ${data.phone || null}, 
                    ${data.email || null}, 
                    ${data.previousSchool || null}, 
                    'PENDING', 
                    NOW(), 
                    NOW(),
                    ${data.fatherName || null},
                    ${data.motherName || null},
                    ${data.parentPhone || null},
                    ${data.note || null}
                )
            `
        }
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
        const client = (prisma as any).ppdbRegistration
        if (client) {
            await client.update({
                where: { id },
                data: { status }
            })
        } else {
            await prisma.$executeRaw`UPDATE ppdb_registration SET status = ${status}, updatedAt = NOW() WHERE id = ${id}`
        }
        revalidatePath("/dashboard/ppdb")
        return { success: true }
    } catch (error: any) {
        return { error: error.message }
    }
}

export async function deleteRegistration(id: string) {
    try {
        const client = (prisma as any).ppdbRegistration
        if (client) {
            await client.delete({
                where: { id }
            })
        } else {
            await prisma.$executeRaw`DELETE FROM ppdb_registration WHERE id = ${id}`
        }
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
        // Fetch registration data
        let registration: any
        const client = (prisma as any).ppdbRegistration
        if (client) {
            registration = await client.findUnique({ where: { id: registrationId } })
        } else {
            const results: any[] = await prisma.$queryRaw`SELECT * FROM ppdb_registration WHERE id = ${registrationId}`
            registration = results[0]
        }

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
            if ((tx as any).ppdbRegistration) {
                await (tx as any).ppdbRegistration.update({
                    where: { id: registrationId },
                    data: { status: 'ACCEPTED' }
                })
            } else {
                await tx.$executeRaw`UPDATE ppdb_registration SET status = 'ACCEPTED', updatedAt = NOW() WHERE id = ${registrationId}`
            }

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
