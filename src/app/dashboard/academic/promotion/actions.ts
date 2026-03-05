"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { z } from "zod"

// --- Data Fetching ---

export async function getSemestersForDropdown() {
    // Fetch semesters with academic year info
    const semesters = await prisma.semester.findMany({
        include: { academicyear: true },
        orderBy: { createdAt: 'desc' }
    })

    return semesters.map(s => ({
        id: s.id,
        name: `${s.academicyear.name} - ${s.name} (${s.isActive ? 'Aktif' : 'Non-aktif'})`,
        isActive: s.isActive,
        academicYearId: s.academicYearId
    }))
}

export async function getRombelsBySemester(semesterId: string) {
    const rombels = await prisma.rombel.findMany({
        where: { semesterId },
        include: {
            Renamedclass: true,
            major: true,
            _count: {
                select: { student: true }
            }
        }
    })
    return rombels
}

export async function getPromotionPreview(sourceSemesterId: string, targetSemesterId: string) {
    const sourceRombels = await getRombelsBySemester(sourceSemesterId)
    const targetRombels = await getRombelsBySemester(targetSemesterId)

    // Auto-match logic
    const preview = sourceRombels.map(source => {
        // Find a matching target rombel (Same Class, Same Major)
        // Note: Name might differ slightly if it includes semester info, so match by Class ID and Major ID
        const match = targetRombels.find(t =>
            t.classId === source.classId &&
            t.majorId === source.majorId
        )

        return {
            source,
            targetMatch: match || null,
            suggestedAction: match ? 'MOVE' : 'CREATE' // MOVE to existing, or CREATE new
        }
    })

    return preview
}

// --- Execution Actions ---

const PromotionMappingSchema = z.object({
    sourceRombelId: z.string(),
    targetRombelId: z.string().optional(),
    action: z.enum(['MOVE', 'CREATE']),
    newRombelName: z.string().optional(), // For create action
})

const PromotionSchema = z.object({
    targetSemesterId: z.string(),
    mappings: z.array(PromotionMappingSchema)
})

export async function executePromotion(data: z.infer<typeof PromotionSchema>) {
    const { targetSemesterId, mappings } = data

    try {
        const targetSemester = await prisma.semester.findUnique({
            where: { id: targetSemesterId }
        })
        if (!targetSemester) throw new Error("Semester tujuan tidak valid")

        await prisma.$transaction(async (tx) => {
            for (const m of mappings) {
                let targetId = m.targetRombelId

                if (m.action === 'CREATE') {
                    // Fetch source details to copy
                    const source = await tx.rombel.findUnique({
                        where: { id: m.sourceRombelId }
                    })
                    if (!source) continue

                    // Create new rombel
                    const newRombel = await tx.rombel.create({
                        data: {
                            name: m.newRombelName || source.name, // Use provided name or copy old
                            semesterId: targetSemesterId,
                            classId: source.classId,
                            majorId: source.majorId,
                            homeroomTeacherId: source.homeroomTeacherId // Copy teacher by default
                        }
                    })
                    targetId = newRombel.id
                }

                if (targetId) {
                    // 1. Fetch source students to log history
                    const sourceStudents = await tx.student.findMany({
                        where: { rombelId: m.sourceRombelId },
                        include: { rombel: true }
                    })

                    // 2. Create History Records
                    if (sourceStudents.length > 0) {
                        await tx.studenthistory.createMany({
                            data: sourceStudents.map(s => ({
                                studentId: s.id,
                                rombelId: s.rombelId,
                                academicYearId: s.academicYearId,
                                semesterId: s.rombel.semesterId // Correct: Source Semester
                            }))
                        })
                    }

                    // 3. Move students
                    await tx.student.updateMany({
                        where: { rombelId: m.sourceRombelId },
                        data: {
                            rombelId: targetId,
                            academicYearId: targetSemester.academicYearId
                        }
                    })
                }
            }
        })

        revalidatePath("/dashboard/academic/promotion")
        revalidatePath("/dashboard/students")
        return { success: true }
    } catch (e: any) {
        console.error("Promotion Error:", e)
        return { success: false, error: e.message || "Gagal memproses kenaikan kelas" }
    }
}


// --- Random Distribution Actions ---

export async function executeRandomDistribution(
    sourceRombelIds: string[],
    targetRombelConfigs: { name: string, classId: string, limit: number }[],
    targetSemesterId: string
) {
    try {
        const targetSemester = await prisma.semester.findUnique({ where: { id: targetSemesterId } })
        if (!targetSemester) throw new Error("Target semester invalid")

        await prisma.$transaction(async (tx) => {
            // 1. Fetch all students from source rombels with current details
            const students = await tx.student.findMany({
                where: { rombelId: { in: sourceRombelIds } },
                include: { rombel: true }
            })

            // 1b. Archive History for All Selected Students
            if (students.length > 0) {
                await tx.studenthistory.createMany({
                    data: students.map(s => ({
                        studentId: s.id,
                        rombelId: s.rombelId,
                        academicYearId: s.academicYearId,
                        semesterId: s.rombel.semesterId, // Correctly capture the source semester
                        startDate: s.createdAt // Or just default now() as the 'record creation time' of history
                    }))
                })
            }

            const studentIds = students.map(s => s.id)

            // Shuffle studentIds (Fisher-Yates)
            for (let i = studentIds.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [studentIds[i], studentIds[j]] = [studentIds[j], studentIds[i]];
            }

            // 2. Create Target Rombels
            const newRombels = []
            for (const config of targetRombelConfigs) {
                // Fetch class to get majorId
                const masterClass = await tx.class.findUnique({ where: { id: config.classId } })

                const r = await tx.rombel.create({
                    data: {
                        name: config.name,
                        classId: config.classId,
                        semesterId: targetSemesterId,
                        majorId: masterClass?.majorId || null
                    }
                })
                newRombels.push({ ...r, limit: Number(config.limit) })
            }

            // 3. Distribute
            let currentStudentIdx = 0
            for (const rombel of newRombels) {
                const countToTake = rombel.limit
                const chunk = studentIds.slice(currentStudentIdx, currentStudentIdx + countToTake)
                currentStudentIdx += countToTake

                if (chunk.length > 0) {
                    await tx.student.updateMany({
                        where: { id: { in: chunk } },
                        data: {
                            rombelId: rombel.id,
                            academicYearId: targetSemester.academicYearId
                        }
                    })
                }
            }
        })

        revalidatePath("/dashboard/academic/promotion")
        return { success: true }

    } catch (e: any) {
        return { success: false, error: e.message }
    }
}
