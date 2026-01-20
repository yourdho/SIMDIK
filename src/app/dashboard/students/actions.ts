"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { StudentSchema } from "@/lib/schemas"
import bcrypt from "bcryptjs"

export async function getStudents({
    search,
    rombelId,
    semesterId,
    academicYearId,
    teacherId,
    page = 1,
    pageSize = 10
}: {
    search?: string,
    rombelId?: string,
    semesterId?: string,
    academicYearId?: string,
    teacherId?: string,
    page?: number,
    pageSize?: number
}) {
    const skip = (page - 1) * pageSize

    const where: any = {}

    if (search) {
        where.OR = [
            { name: { contains: search } },
            { nis: { contains: search } }
        ]
    }

    if (rombelId && rombelId !== 'all') {
        where.rombelId = rombelId
    }

    if (semesterId && semesterId !== 'all') {
        where.rombel = {
            semesterId: semesterId
        }
    }

    if (academicYearId && academicYearId !== 'all') {
        where.academicYearId = academicYearId
    }

    if (teacherId && teacherId !== 'all') {
        where.rombel = {
            ...where.rombel,
            homeroomTeacherId: teacherId
        }
    }

    const [students, total] = await Promise.all([
        prisma.student.findMany({
            where,
            include: {
                rombel: {
                    include: {
                        class: true,
                        semester: true,
                        homeroomTeacher: true
                    }
                },
                academicYear: true
            },
            skip,
            take: pageSize,
            orderBy: {
                createdAt: 'desc'
            }
        }),
        prisma.student.count({ where })
    ])

    return {
        students,
        pagination: {
            total,
            page,
            pageSize,
            totalPages: Math.ceil(total / pageSize)
        }
    }
}

export async function getRombels() {
    return await prisma.rombel.findMany({
        include: {
            class: true,
            semester: true,
            homeroomTeacher: true
        }
    })
}

export async function getSemesters() {
    return await prisma.semester.findMany({
        include: {
            academicYear: true
        }
    })
}

export async function getAcademicYears() {
    return await prisma.academicYear.findMany()
}

export async function createStudent(data: z.infer<typeof StudentSchema>) {
    // Check unique NIS
    const existing = await prisma.student.findUnique({
        where: { nis: data.nis }
    })

    if (existing) {
        return { error: "NIS sudah terdaftar" }
    }

    try {
        const studentRole = await prisma.role.findUnique({
            where: { name: 'SISWA' }
        })

        if (!studentRole) {
            return { error: "Role SISWA tidak ditemukan" }
        }

        const hashedPassword = await bcrypt.hash('password123', 10)

        await prisma.$transaction(async (tx) => {
            // 1. Create User
            const user = await tx.user.create({
                data: {
                    username: data.nis,
                    password: hashedPassword,
                    name: data.name,
                    roleId: studentRole.id
                }
            })

            // 2. Create Student
            await tx.student.create({
                data: {
                    name: data.name,
                    nis: data.nis,
                    rombelId: data.rombelId,
                    academicYearId: data.academicYearId,
                    userId: user.id
                }
            })
        })

        revalidatePath("/dashboard/students")
        return { success: true }
    } catch (error) {
        console.error("Error creating student:", error)
        return { error: "Terjadi kesalahan saat menyimpan data" }
    }
}

export async function getTeachers() {
    const roles = await prisma.role.findMany({
        where: {
            name: {
                in: ['STAFF', 'OPERATOR', 'ADMIN']
            }
        }
    })

    const roleIds = roles.map(r => r.id)

    return await prisma.user.findMany({
        where: {
            roleId: {
                in: roleIds
            }
        },
        orderBy: {
            name: 'asc'
        }
    })
}
