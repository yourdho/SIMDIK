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

export type ActionResponse = {
    success: boolean;
    error?: string;
}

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
        select: {
            id: true,
            name: true,
            code: true,
            description: true
        },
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

export async function deleteSubject(id: string): Promise<ActionResponse> {
    try {
        await prisma.subject.delete({ where: { id } })
        revalidatePath("/dashboard/master")
        return { success: true }
    } catch (e: any) {
        return { success: false, error: "Gagal menghapus mapel. Pastikan tidak ada jadwal atau ujian terkait." }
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
        orderBy: { name: 'asc' }
    })
    return data.map((r: any) => ({
        ...r,
        class: r.Renamedclass,
        homeroomTeacher: r.homeroomTeacher,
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

export async function getSchoolLevelStats(id: string) {
    try {
        const classes = await prisma.class.findMany({ where: { schoolLevelId: id }, select: { id: true } })
        const classIds = classes.map(c => c.id)
        const rombels = await prisma.rombel.findMany({ where: { classId: { in: classIds } }, select: { id: true } })
        const studentCount = await prisma.student.count({ 
            where: { rombelId: { in: rombels.map(r => r.id) } } 
        })
        return { classCount: classes.length, rombelCount: rombels.length, studentCount }
    } catch (e) {
        return { classCount: 0, rombelCount: 0, studentCount: 0 }
    }
}

export async function deleteSchoolLevel(id: string): Promise<ActionResponse> {
    try {
        const classes = await prisma.class.findMany({
            where: { schoolLevelId: id },
            select: { id: true }
        })

        for (const c of classes) {
            const res = await deleteClass(c.id)
            if (res.error) return res
        }

        await prisma.schoollevel.delete({ where: { id } })
        
        revalidatePath("/dashboard/master")
        revalidatePath("/dashboard/settings")
        return { success: true }
    } catch (e: any) {
        console.error("Delete SchoolLevel Error:", e)
        return { success: false, error: "Gagal menghapus tingkatan: " + (e.message || "Unknown error") }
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

export async function deleteClass(id: string): Promise<ActionResponse> {
    try {
        // 1. Get all rombels in this class
        const rombels = await prisma.rombel.findMany({
            where: { classId: id },
            select: { id: true }
        })

        // 2. Delete each rombel using the deep delete logic
        for (const r of rombels) {
            const res = await deleteRombel(r.id)
            if (res.error) return res
        }

        // 3. Delete the class itself
        await prisma.class.delete({ where: { id } })
        
        revalidatePath("/dashboard/master")
        revalidatePath("/dashboard/settings")
        return { success: true }
    } catch (e: any) {
        console.error("Delete Class Error:", e)
        return { success: false, error: "Gagal menghapus kelas: " + (e.message || "Unknown error") }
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

export async function getAcademicYearStats(id: string) {
    try {
        const semesters = await prisma.semester.findMany({ where: { academicYearId: id }, select: { id: true } })
        const semesterIds = semesters.map(s => s.id)
        const rombels = await prisma.rombel.findMany({ where: { semesterId: { in: semesterIds } }, select: { id: true } })
        const studentCount = await prisma.student.count({ 
            where: { rombelId: { in: rombels.map(r => r.id) } } 
        })
        return { semesterCount: semesters.length, rombelCount: rombels.length, studentCount }
    } catch (e) {
        return { semesterCount: 0, rombelCount: 0, studentCount: 0 }
    }
}

export async function deleteAcademicYear(id: string): Promise<ActionResponse> {
    try {
        const semesters = await prisma.semester.findMany({
            where: { academicYearId: id },
            select: { id: true }
        })

        for (const s of semesters) {
            const res = await deleteSemester(s.id)
            if (res.error) return res
        }

        // Clean other direct relations
        await prisma.bosfund.deleteMany({ where: { academicYearId: id } })
        await prisma.feedefinition.deleteMany({ where: { academicYearId: id } })
        
        await prisma.academicyear.delete({ where: { id } })
        
        revalidatePath("/dashboard/master")
        revalidatePath("/dashboard/settings")
        return { success: true }
    } catch (e: any) {
        console.error("Delete AcademicYear Error:", e)
        return { success: false, error: "Gagal menghapus tahun ajaran: " + (e.message || "Unknown error") }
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

export async function getSemesterStats(id: string) {
    try {
        const rombels = await prisma.rombel.findMany({ where: { semesterId: id }, select: { id: true } })
        const studentCount = await prisma.student.count({ 
            where: { rombelId: { in: rombels.map(r => r.id) } } 
        })
        const billCount = await prisma.bill.count({ where: { semesterId: id } })
        return { rombelCount: rombels.length, studentCount, billCount }
    } catch (e) {
        return { rombelCount: 0, studentCount: 0, billCount: 0 }
    }
}

export async function deleteSemester(id: string): Promise<ActionResponse> {
    try {
        const rombels = await prisma.rombel.findMany({
            where: { semesterId: id },
            select: { id: true }
        })

        for (const r of rombels) {
            const res = await deleteRombel(r.id)
            if (res.error) return res
        }

        // Clean semester-specific data
        await prisma.bill.updateMany({
            where: { semesterId: id },
            data: { semesterId: null }
        })
        
        await prisma.exam_session.deleteMany({ where: { semesterId: id } })
        // Packages usually span school levels but can be semester specific in some schemas. 
        // In our schema, packages have semesterId. 
        await prisma.exam_package.updateMany({
            where: { semesterId: id },
            data: { semesterId: null }
        })

        await prisma.semester.delete({ where: { id } })
        
        revalidatePath("/dashboard/master")
        revalidatePath("/dashboard/settings")
        return { success: true }
    } catch (e: any) {
        console.error("Delete Semester Error:", e)
        return { success: false, error: "Gagal menghapus semester: " + (e.message || "Unknown error") }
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

export async function getRombelStats(id: string) {
    try {
        const studentCount = await prisma.student.count({ where: { rombelId: id } })
        return { studentCount }
    } catch (e) {
        return { studentCount: 0 }
    }
}

export async function getClassStats(id: string) {
    try {
        const rombels = await prisma.rombel.findMany({ where: { classId: id }, select: { id: true } })
        const studentCount = await prisma.student.count({ 
            where: { rombelId: { in: rombels.map(r => r.id) } } 
        })
        return { rombelCount: rombels.length, studentCount }
    } catch (e) {
        return { rombelCount: 0, studentCount: 0 }
    }
}

export async function deleteRombel(id: string): Promise<ActionResponse> {
    try {
        // Start a heavy transaction to clean EVERYTHING
        await prisma.$transaction(async (tx) => {
            // 1. Find all students in this rombel
            const students = await tx.student.findMany({
                where: { rombelId: id },
                select: { id: true, userId: true }
            })

            const studentIds = students.map(s => s.id)
            const userIds = students.map(s => s.userId).filter(Boolean) as string[]

            if (studentIds.length > 0) {
                // Find associated Sale IDs to clean them properly
                const sales = await tx.sale.findMany({
                    where: { studentId: { in: studentIds } },
                    select: { id: true }
                })
                const saleIds = sales.map(s => s.id)

                // Find associated Bill IDs
                const bills = await tx.bill.findMany({
                    where: { studentId: { in: studentIds } },
                    select: { id: true }
                })
                const billIds = bills.map(b => b.id)

                // 2. Delete child records first to satisfy foreign keys
                
                // Transactions point to students, bills, and sales
                await tx.transaction.deleteMany({ 
                    where: { 
                        OR: [
                            { studentId: { in: studentIds } },
                            { billId: { in: billIds } },
                            { saleId: { in: saleIds } }
                        ] 
                    } 
                })

                // Bills point to students and sales
                await tx.bill.deleteMany({ where: { studentId: { in: studentIds } } })

                // SaleDetails point to sales
                if (saleIds.length > 0) {
                    await tx.saledetail.deleteMany({ where: { saleId: { in: saleIds } } })
                }

                // Sales point to students
                await tx.sale.deleteMany({ where: { studentId: { in: studentIds } } })

                // Attendance and other academic data
                await tx.attendance.deleteMany({ where: { studentId: { in: studentIds } } })
                await tx.lessonattendance.deleteMany({ where: { studentId: { in: studentIds } } })
                
                // Exam data
                await tx.student_answer.deleteMany({ where: { participation: { studentId: { in: studentIds } } } })
                await tx.exam_participation.deleteMany({ where: { studentId: { in: studentIds } } })
                
                // History and Social
                await tx.studenthistory.deleteMany({ where: { studentId: { in: studentIds } } })
                await tx.student_activity_view.deleteMany({ where: { studentId: { in: studentIds } } })
                await tx.student_activity_like.deleteMany({ where: { userId: { in: userIds } } })
                await tx.student_activity_comment.deleteMany({ where: { userId: { in: userIds } } })
                await tx.student_follow.deleteMany({ where: { OR: [{ followerId: { in: studentIds } }, { followingId: { in: studentIds } }] } })
                
                // Activities
                await tx.student_activity.deleteMany({ where: { studentId: { in: studentIds } } })

                // 3. Delete Student records
                await tx.student.deleteMany({ where: { id: { in: studentIds } } })

                // 4. Delete User accounts
                if (userIds.length > 0) {
                    await tx.user.deleteMany({ where: { id: { in: userIds } } })
                }
            }

            // 5. Clean Rombel-specific metadata
            const schedules = await tx.schedule.findMany({ 
                where: { rombelId: id },
                select: { id: true }
            })
            const scheduleIds = schedules.map(s => s.id)

            if (scheduleIds.length > 0) {
                await tx.teacher_lesson_attendance.deleteMany({ where: { scheduleId: { in: scheduleIds } } })
                await tx.lessonattendance.deleteMany({ where: { scheduleId: { in: scheduleIds } } })
            }
            
            await tx.schedule.deleteMany({ where: { rombelId: id } })
            await tx.exam_session_rombel.deleteMany({ where: { rombelId: id } })

            // 6. Finally delete the Rombel
            await tx.rombel.delete({ where: { id } })
        })

        revalidatePath("/dashboard/master")
        revalidatePath("/dashboard/settings")
        return { success: true }
    } catch (e: any) {
        return { success: false, error: "Gagal menghapus rombel: " + (e.message || "Unknown error") }
    }
}

export async function bulkDeleteRombels(ids: string[]) {
    try {
        for (const id of ids) {
            const res = await deleteRombel(id)
            if (res.error) return res
        }
        revalidatePath("/dashboard/master")
        revalidatePath("/dashboard/settings")
        return { success: true }
    } catch (error: any) {
        return { success: false, error: "Gagal menghapus beberapa rombel: " + error.message }
    }
}
