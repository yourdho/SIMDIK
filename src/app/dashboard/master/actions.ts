"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { randomUUID } from "crypto"
import { z } from "zod"
import {
    SchoolLevelSchema,
    ClassSchema,
    AcademicYearSchema,
    SemesterSchema,
    RombelSchema
} from "@/lib/schemas"

// --- School Level Actions ---
export async function getSchoolLevels() {
    return await prisma.schoolLevel.findMany({
        orderBy: { name: 'asc' }
    })
}

export async function createSchoolLevel(data: z.infer<typeof SchoolLevelSchema>) {
    await prisma.schoolLevel.create({ data })
    revalidatePath("/dashboard/master")
    return { success: true }
}

// --- Class Actions ---
export async function getClasses() {
    try {
        const rows: any[] = await prisma.$queryRaw`
            SELECT c.id, c.name, c.schoolLevelId, c.majorId,
                   s.id as s_id, s.name as s_name,
                   m.name as m_name
            FROM class c
            LEFT JOIN SchoolLevel s ON c.schoolLevelId = s.id
            LEFT JOIN Major m ON c.majorId = m.id
            ORDER BY c.name ASC
        `
        return rows.map(r => ({
            id: r.id,
            name: r.name,
            schoolLevelId: r.schoolLevelId,
            majorId: r.majorId,
            majorName: r.m_name,
            schoolLevel: {
                id: r.s_id,
                name: r.s_name
            }
        }))
    } catch (e) {
        console.error("Get Classes Raw Error", e)
        return []
    }
}

export async function createClass(data: z.infer<typeof ClassSchema>) {
    try {
        const newId = randomUUID()
        const now = new Date()
        const majorId = (data.majorId && data.majorId !== 'none' && data.majorId !== '') ? data.majorId : null

        await prisma.$executeRaw`
            INSERT INTO class (id, name, schoolLevelId, majorId, createdAt, updatedAt)
            VALUES (${newId}, ${data.name}, ${data.schoolLevelId}, ${majorId}, ${now}, ${now})
        `
        revalidatePath("/dashboard/settings")
        return { success: true }
    } catch (e: any) {
        console.error("Create Class Error:", e)
        return { success: false, error: "Gagal membuat kelas: " + e.message }
    }
}

// --- Academic Year Actions ---
export async function getAcademicYears() {
    return await prisma.academicYear.findMany({
        orderBy: { name: 'desc' }
    })
}

export async function createAcademicYear(data: z.infer<typeof AcademicYearSchema>) {
    if (data.isActive) {
        await prisma.academicYear.updateMany({
            where: { isActive: true },
            data: { isActive: false }
        })
    }
    await prisma.academicYear.create({ data })
    revalidatePath("/dashboard/master")
    return { success: true }
}

// --- Semester Actions ---
export async function getSemesters() {
    return await prisma.semester.findMany({
        include: { academicYear: true },
        orderBy: { academicYear: { name: 'desc' } }
    })
}

export async function createSemester(data: z.infer<typeof SemesterSchema>) {
    if (data.isActive) {
        await prisma.semester.updateMany({
            where: { academicYearId: data.academicYearId, isActive: true },
            data: { isActive: false }
        })
    }
    await prisma.semester.create({ data })
    revalidatePath("/dashboard/master")
    return { success: true }
}

// --- Rombel Actions ---
export async function getRombels() {
    return await prisma.rombel.findMany({
        include: {
            class: true,
            semester: { include: { academicYear: true } },
            homeroomTeacher: true
        },
        orderBy: { createdAt: 'desc' }
    })
}

export async function createRombel(data: z.infer<typeof RombelSchema>) {
    await prisma.rombel.create({ data })
    revalidatePath("/dashboard/master")
    return { success: true }
}

export async function getTeachers() {
    const staffRoles = await prisma.role.findMany({
        where: { name: { in: ['STAFF', 'OPERATOR', 'ADMIN'] } }
    })
    const roleIds = staffRoles.map(r => r.id)
    return await prisma.user.findMany({
        where: { roleId: { in: roleIds } },
        orderBy: { name: 'asc' }
    })
}
