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
    RombelSchema,
    SubjectSchema
} from "@/lib/schemas"

const normalizeGradeName = (name: string) => {
    if (!name) return name;
    return name
        .replace(/007/g, "VII")
        .replace(/008/g, "VIII")
        .replace(/009/g, "IX")
        .replace(/010/g, "X")
        .replace(/011/g, "XI")
        .replace(/012/g, "XII");
}

// --- Subject Actions ---
export async function getSubjects() {
    return await prisma.subject.findMany({
        orderBy: { name: 'asc' }
    })
}

export async function createSubject(data: z.infer<typeof SubjectSchema>) {
    try {
        await prisma.subject.create({ data })
        revalidatePath("/dashboard/master")
        return { success: true }
    } catch (e: any) {
        return { success: false, error: "Gagal membuat mapel: " + (e.message || "Unknown error") }
    }
}

export async function updateSubject(id: string, data: z.infer<typeof SubjectSchema>) {
    try {
        await prisma.subject.update({ where: { id }, data })
        revalidatePath("/dashboard/master")
        return { success: true }
    } catch (e: any) {
        return { success: false, error: "Gagal mengupdate mapel: " + (e.message || "Unknown error") }
    }
}

export async function deleteSubject(id: string) {
    try {
        await prisma.subject.delete({ where: { id } })
        revalidatePath("/dashboard/master")
        return { success: true }
    } catch (e: any) {
        return { error: "Gagal menghapus mapel. Pastikan tidak ada jadwal atau ujian terkait." }
    }
}


export async function getActivePeriod() {
    try {
        const semester = await prisma.semester.findFirst({
            where: { isActive: true },
            include: { academicyear: true }
        })
        if (!semester) return null
        return {
            semester: semester.name,
            academicYear: semester.academicyear.name
        }
    } catch (e) {
        return null
    }
}

// --- School Level Actions ---
export async function getSchoolLevels() {
    return await prisma.schoollevel.findMany({
        orderBy: { name: 'asc' }
    })
}

export async function createSchoolLevel(data: z.infer<typeof SchoolLevelSchema>) {
    try {
        await prisma.schoollevel.create({ data })
        revalidatePath("/dashboard/master")
        return { success: true }
    } catch (e: any) {
        return { success: false, error: "Gagal membuat tingkatan: " + (e.message || "Unknown error") }
    }
}

// --- Class Actions ---
export async function getClasses() {
    try {
        const rows: any[] = await prisma.$queryRaw`
            SELECT c.id, c.name, c.schoolLevelId, c.majorId,
                   s.id as s_id, s.name as s_name,
                   m.id as m_id, m.name as m_name
            FROM class c
            LEFT JOIN schoollevel s ON c.schoolLevelId = s.id
            LEFT JOIN major m ON c.majorId = m.id
            ORDER BY c.name ASC
        `
        return rows.map(r => ({
            id: r.id,
            name: r.name,
            schoolLevelId: r.schoolLevelId,
            majorId: r.majorId,
            schoolLevel: {
                id: r.s_id,
                name: r.s_name
            },
            major: r.m_id ? {
                id: r.m_id,
                name: r.m_name
            } : null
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
        const normalizedName = normalizeGradeName(data.name)
        await prisma.$executeRaw`
            INSERT INTO class (id, name, schoolLevelId, majorId, createdAt, updatedAt)
            VALUES (${newId}, ${normalizedName}, ${data.schoolLevelId}, ${data.majorId || null}, ${now}, ${now})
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
    return await prisma.academicyear.findMany({
        orderBy: { name: 'desc' }
    })
}

export async function createAcademicYear(data: z.infer<typeof AcademicYearSchema>) {
    if (data.isActive) {
        await prisma.academicyear.updateMany({
            where: { isActive: true },
            data: { isActive: false }
        })
    }
    await prisma.academicyear.create({ data })
    revalidatePath("/dashboard/master")
    return { success: true }
}

// --- Semester Actions ---
export async function getSemesters() {
    const data = await prisma.semester.findMany({
        include: { academicyear: true },
        orderBy: [
            { isActive: 'desc' },
            { academicyear: { name: 'desc' } }
        ]
    })
    return data.map(s => ({
        ...s,
        academicYear: s.academicyear
    }))
}

export async function toggleSemesterStatus(id: string) {
    try {
        const semester = await prisma.semester.findUnique({ where: { id } })
        if (!semester) return { error: "Semester tidak ditemukan" }

        const newStatus = !semester.isActive

        if (newStatus) {
            // Deactivate all others globally
            await prisma.semester.updateMany({
                where: { isActive: true },
                data: { isActive: false }
            })
        }

        await prisma.semester.update({
            where: { id },
            data: { isActive: newStatus }
        })

        revalidatePath("/dashboard/master")
        return { success: true }
    } catch (e) {
        return { error: "Gagal mengubah status" }
    }
}

export async function createSemester(data: z.infer<typeof SemesterSchema>) {
    try {
        if (data.isActive) {
            await prisma.semester.updateMany({
                where: { isActive: true },
                data: { isActive: false }
            })
        }
        await prisma.semester.create({ data })
        revalidatePath("/dashboard/master")
        return { success: true }
    } catch (e: any) {
        return { success: false, error: e.message || "Gagal membuat semester" }
    }
}

// --- Rombel Actions ---
export async function getRombels() {
    const data = await prisma.rombel.findMany({
        include: {
            Renamedclass: true,
            semester: { include: { academicyear: true } },
            homeroomTeacher: true,
            major: true
        },
        orderBy: { createdAt: 'desc' }
    })
    return data.map((r: any) => ({
        ...r,
        class: r.Renamedclass,
        homeroomTeacher: r.user,
        academicYear: r.semester.academicyear, // For convenience
        semester: {
            ...r.semester,
            academicYear: r.semester.academicyear
        }
    }))
}

export async function createRombel(data: z.infer<typeof RombelSchema>) {
    const normalizedData = {
        ...data,
        name: normalizeGradeName(data.name)
    }
    await prisma.rombel.create({ data: normalizedData })
    revalidatePath("/dashboard/master")
    return { success: true }
}

export async function getTeachers() {
    return await prisma.teacher.findMany({
        select: {
            id: true,
            name: true,
            nip: true,
            userId: true
        },
        orderBy: { name: 'asc' }
    })
}

// --- UPDATE & DELETE ACTIONS ---

// School Level
export async function updateSchoolLevel(id: string, data: z.infer<typeof SchoolLevelSchema>) {
    try {
        await prisma.schoollevel.update({ where: { id }, data })
        revalidatePath("/dashboard/master")
        revalidatePath("/dashboard/settings")
        return { success: true }
    } catch (e: any) {
        return { success: false, error: "Gagal mengupdate tingkatan: " + (e.message || "Unknown error") }
    }
}

export async function deleteSchoolLevel(id: string) {
    try {
        await prisma.schoollevel.delete({ where: { id } })
        revalidatePath("/dashboard/master")
        revalidatePath("/dashboard/settings")
        return { success: true }
    } catch (e: any) {
        if (e.code === 'P2003') return { error: "Tidak dapat menghapus data yang sedang digunakan" }
        return { error: "Gagal menghapus tingkatan" }
    }
}

// Class
export async function updateClass(id: string, data: z.infer<typeof ClassSchema>) {
    try {
        const now = new Date()
        const normalizedName = normalizeGradeName(data.name)
        await prisma.$executeRaw`
            UPDATE class 
            SET name=${normalizedName}, schoolLevelId=${data.schoolLevelId}, majorId=${data.majorId || null}, updatedAt=${now}
            WHERE id=${id}
        `
        revalidatePath("/dashboard/master")
        revalidatePath("/dashboard/settings")
        return { success: true }
    } catch (e: any) {
        return { error: "Gagal mengupdate kelas: " + e.message }
    }
}

export async function deleteClass(id: string) {
    try {
        await prisma.$executeRaw`DELETE FROM class WHERE id=${id}`
        revalidatePath("/dashboard/master")
        revalidatePath("/dashboard/settings")
        return { success: true }
    } catch (e: any) {
        if (e.message?.includes("Foreign key constraint")) {
            return { error: "Kelas sedang digunakan oleh data lain (Siswa/Rombel)" }
        }
        return { error: "Gagal menghapus kelas" }
    }
}

// Academic Year
export async function updateAcademicYear(id: string, data: z.infer<typeof AcademicYearSchema>) {
    if (data.isActive) {
        await prisma.academicyear.updateMany({
            where: { isActive: true, NOT: { id } },
            data: { isActive: false }
        })
    }
    await prisma.academicyear.update({ where: { id }, data })
    revalidatePath("/dashboard/master")
    revalidatePath("/dashboard/settings")
    return { success: true }
}

export async function toggleAcademicYearStatus(id: string) {
    try {
        const year = await prisma.academicyear.findUnique({ where: { id } })
        if (!year) return { error: "Tahun ajaran tidak ditemukan" }

        const newStatus = !year.isActive

        if (newStatus) {
            // Deactivate all others
            await prisma.academicyear.updateMany({
                where: { isActive: true },
                data: { isActive: false }
            })
        }

        await prisma.academicyear.update({
            where: { id },
            data: { isActive: newStatus }
        })

        revalidatePath("/dashboard/master")
        return { success: true }
    } catch (e) {
        return { error: "Gagal mengubah status" }
    }
}

export async function deleteAcademicYear(id: string) {
    try {
        await prisma.academicyear.delete({ where: { id } })
        revalidatePath("/dashboard/master")
        revalidatePath("/dashboard/settings")
        return { success: true }
    } catch (e) {
        return { error: "Gagal menghapus tahun ajaran" }
    }
}

// Semester
export async function updateSemester(id: string, data: z.infer<typeof SemesterSchema>) {
    try {
        if (data.isActive) {
            await prisma.semester.updateMany({
                where: { isActive: true, NOT: { id } },
                data: { isActive: false }
            })
        }
        await prisma.semester.update({ where: { id }, data })
        revalidatePath("/dashboard/master")
        revalidatePath("/dashboard/settings")
        return { success: true }
    } catch (e: any) {
        return { success: false, error: e.message || "Gagal update semester" }
    }
}

export async function deleteSemester(id: string) {
    try {
        await prisma.semester.delete({ where: { id } })
        revalidatePath("/dashboard/master")
        revalidatePath("/dashboard/settings")
        return { success: true }
    } catch (e) {
        return { error: "Gagal menghapus semester" }
    }
}

// Rombel
export async function updateRombel(id: string, data: z.infer<typeof RombelSchema>) {
    const normalizedData = {
        ...data,
        name: normalizeGradeName(data.name)
    }
    await prisma.rombel.update({ where: { id }, data: normalizedData })
    revalidatePath("/dashboard/master")
    revalidatePath("/dashboard/settings")
    return { success: true }
}

export async function deleteRombel(id: string) {
    try {
        await prisma.rombel.delete({ where: { id } })
        revalidatePath("/dashboard/master")
        revalidatePath("/dashboard/settings")
        return { success: true }
    } catch (e) {
        return { error: "Gagal menghapus rombel. Pastikan tidak ada siswa atau tagihan terkait." }
    }
}

export async function bulkDeleteRombels(ids: string[]) {
    try {
        await prisma.rombel.deleteMany({
            where: { id: { in: ids } }
        })
        revalidatePath("/dashboard/master")
        revalidatePath("/dashboard/settings")
        return { success: true }
    } catch (error) {
        return { success: false, error: "Gagal menghapus beberapa rombel. Pastikan tidak ada data terkait (siswa/tagihan)." }
    }
}
