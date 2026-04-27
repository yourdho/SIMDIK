"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { StudentSchema } from "@/lib/schemas"
import bcrypt from "bcryptjs"
import fs from "fs"
import path from "path"
import { auth } from "@/auth"

async function savePhoto(photoData: string | null | undefined, nis: string): Promise<string | null> {
    if (!photoData || !photoData.startsWith('data:image')) {
        return photoData || null; // Return as is if existing URL or null
    }

    try {
        const matches = photoData.match(/^data:image\/([a-zA-Z0-9]+);base64,(.+)$/);
        if (!matches || matches.length !== 3) {
            console.error("Invalid base64 image format");
            return null;
        }

        const ext = matches[1];
        const data = matches[2];
        const buffer = Buffer.from(data, 'base64');

        const timestamp = Date.now();
        const filename = `${timestamp}-${nis}.${ext}`;
        const dir = path.join(process.cwd(), 'public', 'images', 'foto-siswa');

        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }

        const filepath = path.join(dir, filename);
        await fs.promises.writeFile(filepath, buffer);

        return `/images/foto-siswa/${filename}`;
    } catch (error) {
        console.error("Error saving photo:", error);
        return null;
    }
}

function deletePhoto(photoPath: string | null | undefined) {
    if (!photoPath || !photoPath.startsWith('/images/')) return;

    try {
        const absolutePath = path.join(process.cwd(), 'public', photoPath);
        if (fs.existsSync(absolutePath)) {
            fs.unlinkSync(absolutePath);
            console.log("Deleted old photo:", photoPath);
        }
    } catch (error) {
        console.error("Error deleting photo:", error);
    }
}

export async function getStudents({
    search,
    rombelId,
    academicYearId,
    teacherId,
    page = 1,
    pageSize = 10
}: {
    search?: string,
    rombelId?: string,
    academicYearId?: string,
    teacherId?: string,
    page?: number,
    pageSize?: number
}) {
    const session = await auth()
    const userRole = session?.user?.role
    const currentUserId = session?.user?.id

    const skip = (page - 1) * pageSize

    const andConditions: any[] = []
    const userRoleUpper = userRole?.toUpperCase() || ''
    const isSuperAdmin = userRoleUpper === 'SUPER_ADMIN' || userRoleUpper === 'ADMIN'
    const isStaff = userRoleUpper === 'STAFF'
    const readonlyRoles = ['WALI_KELAS', 'WALI KELAS', 'WALIKELAS', 'KEPALA_SEKOLAH', 'KEPALA SEKOLAH', 'WAKASEK', 'YAYASAN', 'KETUA YAYASAN']
    const isReadonly = readonlyRoles.includes(userRoleUpper)
    const isGuruOnly = userRoleUpper !== '' && !isSuperAdmin && !isStaff && !isReadonly && userRoleUpper !== 'SISWA'

    if (isGuruOnly) {
        const teacherProfile = await prisma.teacher.findUnique({
            where: { userId: currentUserId }
        })
        if (teacherProfile) {
            const schedules = await prisma.schedule.findMany({
                where: { teacherId: teacherProfile.id },
                select: { rombelId: true }
            })
            const rombelIds = Array.from(new Set(schedules.map(s => s.rombelId)))
            
            andConditions.push({
                OR: [
                    { rombel: { homeroomTeacherId: teacherProfile.id } },
                    { rombelId: { in: rombelIds } }
                ]
            })
        } else {
            return { students: [], pagination: { total: 0, page, pageSize, totalPages: 0 } }
        }
    }

    if (search) {
        andConditions.push({
            OR: [
                { name: { contains: search } },
                { nis: { contains: search } },
                { rombel: { name: { contains: search } } }
            ]
        })
    }

    if (rombelId && rombelId !== 'all') {
        andConditions.push({ rombelId })
    }

    if (academicYearId && academicYearId !== 'all') {
        andConditions.push({ academicYearId })
    }

    if (teacherId && teacherId !== 'all') {
        andConditions.push({ rombel: { homeroomTeacherId: teacherId } })
    }

    const where: any = andConditions.length > 0 ? { AND: andConditions } : {}

    const [studentsData, total] = await Promise.all([
        prisma.student.findMany({
            where,
            select: {
                id: true,
                name: true,
                nis: true,
                photo: true,
                rombelId: true,
                rombel: {
                    select: {
                        id: true,
                        name: true,
                        Renamedclass: {
                            select: { name: true }
                        },
                        semester: {
                            select: { name: true }
                        },
                        homeroomTeacher: {
                            select: { name: true }
                        }
                    }
                },
                academicyear: {
                    select: { name: true }
                }
            },
            skip,
            take: pageSize,
            orderBy: [
                {
                    rombel: {
                        name: 'asc'
                    }
                },
                {
                    name: 'asc'
                }
            ]
        }),
        prisma.student.count({ where })
    ])


    // Map the results to match expected frontend structure
    const students = studentsData.map((s: any) => ({
        ...s,
        academicYear: s.academicyear,
        rombel: s.rombel ? {
            ...s.rombel,
            class: s.rombel.Renamedclass,
            homeroomTeacher: s.rombel.homeroomTeacher
        } : null
    }))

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
    const rombels = await prisma.rombel.findMany({
        select: {
            id: true,
            name: true,
            homeroomTeacherId: true,
            Renamedclass: {
                select: { id: true, name: true }
            },
            semester: {
                select: { id: true, name: true }
            },
            homeroomTeacher: {
                select: { id: true, name: true }
            }
        },
        orderBy: { name: 'asc' }
    })


    return rombels.map((r: any) => ({
        ...r,
        class: r.Renamedclass,
        homeroomTeacher: r.homeroomTeacher
    }))
}

export async function getSemesters() {
    const semesters = await prisma.semester.findMany({
        include: {
            academicyear: true
        },
        orderBy: { name: 'asc' }
    })
    return semesters.map((s: any) => ({
        ...s,
        academicYear: s.academicyear
    }))
}

export async function getAcademicYears() {
    return await prisma.academicyear.findMany({
        orderBy: { name: 'desc' }
    })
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

        const studentUsername = data.username && data.username.trim() !== "" ? data.username : data.nis
        const studentPassword = data.password && data.password.trim() !== "" ? data.password : 'password123'
        const hashedPassword = await bcrypt.hash(studentPassword, 10)

        await prisma.$transaction(async (tx) => {
            // 1. Create User
            const user = await tx.user.create({
                data: {
                    username: studentUsername,
                    password: hashedPassword,
                    name: data.name,
                    roleId: studentRole.id
                }
            })

            // 2. Handle Photo Upload
            const photoUrl = await savePhoto(data.photo, data.nis);

            // 3. Create Student
            await tx.student.create({
                data: {
                    name: data.name,
                    nis: data.nis,
                    nisn: data.nisn,
                    rombelId: data.rombelId,
                    academicYearId: data.academicYearId,
                    gender: data.gender,
                    pob: data.pob,
                    dob: data.dob ? new Date(data.dob) : null,
                    religion: data.religion,
                    nationality: data.nationality,
                    address: data.address,
                    phone: data.phone,
                    email: data.email,
                    fatherName: data.fatherName,
                    motherName: data.motherName,
                    guardianName: data.guardianName,
                    parentJob: data.parentJob,
                    parentPhone: data.parentPhone,
                    parentAddress: data.parentAddress,
                    bloodType: data.bloodType,
                    healthHistory: data.healthHistory,
                    photo: photoUrl,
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
    return await prisma.teacher.findMany({
        select: {
            id: true,
            name: true,
            userId: true
        },
        orderBy: { name: 'asc' }
    })

}

export async function deleteStudent(id: string) {
    try {
        const student = await prisma.student.findUnique({
            where: { id },
            select: { userId: true, photo: true }
        })

        if (!student) return { success: false, error: "Siswa tidak ditemukan" }

        await prisma.$transaction(async (tx) => {
            const studentIds = [id]
            const userIds = student.userId ? [student.userId] : []

            // Find associated Sale IDs
            const sales = await tx.sale.findMany({
                where: { studentId: id },
                select: { id: true }
            })
            const saleIds = sales.map(s => s.id)

            // Find associated Bill IDs
            const bills = await tx.bill.findMany({
                where: { studentId: id },
                select: { id: true }
            })
            const billIds = bills.map(b => b.id)

            // 1. Delete child records
            await tx.transaction.deleteMany({ 
                where: { 
                    OR: [
                        { studentId: id },
                        { billId: { in: billIds } },
                        { saleId: { in: saleIds } }
                    ] 
                } 
            })

            await tx.bill.deleteMany({ where: { studentId: id } })

            if (saleIds.length > 0) {
                await tx.saledetail.deleteMany({ where: { saleId: { in: saleIds } } })
            }
            await tx.sale.deleteMany({ where: { studentId: id } })

            await tx.attendance.deleteMany({ where: { studentId: id } })
            await tx.lessonattendance.deleteMany({ where: { studentId: id } })
            await tx.student_answer.deleteMany({ where: { participation: { studentId: id } } })
            await tx.exam_participation.deleteMany({ where: { studentId: id } })
            await tx.studenthistory.deleteMany({ where: { studentId: id } })
            await tx.student_activity_view.deleteMany({ where: { studentId: id } })
            
            if (userIds.length > 0) {
                await tx.student_activity_like.deleteMany({ where: { userId: { in: userIds } } })
                await tx.student_activity_comment.deleteMany({ where: { userId: { in: userIds } } })
            }
            
            await tx.student_follow.deleteMany({ where: { OR: [{ followerId: id }, { followingId: id }] } })
            await tx.student_activity.deleteMany({ where: { studentId: id } })

            // 2. Delete Student
            await tx.student.delete({ where: { id } })

            // 3. Delete User
            if (student.userId) {
                await tx.user.delete({ where: { id: student.userId } })
            }
        })

        // Cleanup Photo
        deletePhoto(student.photo);

        revalidatePath("/dashboard/students")
        return { success: true }
    } catch (error: any) {
        console.error("Error deleting student:", error)
        return { success: false, error: "Gagal menghapus data siswa: " + (error.message || "Unknown error") }
    }
}

export async function resetStudentPassword(id: string) {
    try {
        const student = await prisma.student.findUnique({
            where: { id },
            select: { userId: true, nis: true }
        })

        if (!student) return { error: "Siswa tidak ditemukan" }

        const hashedPassword = await bcrypt.hash('password123', 10)

        await prisma.user.update({
            where: { id: student.userId },
            data: { password: hashedPassword }
        })

        return { success: true }
    } catch (error) {
        console.error("Error resetting password:", error)
        return { error: "Gagal mereset password" }
    }
}

export async function updateStudent(id: string, data: z.infer<typeof StudentSchema>) {
    console.log("Updating student:", id, data)
    try {
        const student = await prisma.student.findUnique({
            where: { id },
            select: { userId: true, nis: true, photo: true }
        })

        if (!student) {
            console.error("Student not found for update:", id)
            return { error: "Siswa tidak ditemukan" }
        }

        // Check if NIS changed and if new NIS is taken
        if (data.nis !== student.nis) {
            const existing = await prisma.student.findUnique({
                where: { nis: data.nis }
            })
            if (existing) {
                console.error("NIS already registered:", data.nis)
                return { error: "NIS sudah terdaftar" }
            }
        }

        await prisma.$transaction(async (tx) => {
            // 1. Update User
            console.log("Updating user record for ID:", student.userId)
            const studentUsername = data.username && data.username.trim() !== "" ? data.username : data.nis

            // Check if username is taken by another user
            const existingUserWithUsername = await tx.user.findUnique({
                where: { username: studentUsername },
                select: { id: true }
            })

            if (existingUserWithUsername && existingUserWithUsername.id !== student.userId) {
                throw new Error("USERNAME_ALREADY_TAKEN")
            }

            const userDataToUpdate: any = {
                name: data.name,
                username: studentUsername,
            }

            if (data.password && data.password.trim() !== "") {
                userDataToUpdate.password = await bcrypt.hash(data.password, 10)
            }

            await tx.user.update({
                where: { id: student.userId },
                data: userDataToUpdate
            })

            // 2. Handle Photo Upload
            console.log("Handling photo for student:", data.nis)
            const photoUrl = await savePhoto(data.photo, data.nis);

            // 3. Update Student
            console.log("Updating student record for ID:", id)
            await tx.student.update({
                where: { id },
                data: {
                    name: data.name,
                    nis: data.nis,
                    nisn: data.nisn,
                    rombelId: data.rombelId,
                    academicYearId: data.academicYearId,
                    gender: data.gender,
                    pob: data.pob,
                    dob: data.dob ? new Date(data.dob) : null,
                    religion: data.religion,
                    nationality: data.nationality,
                    address: data.address,
                    phone: data.phone,
                    email: data.email,
                    fatherName: data.fatherName,
                    motherName: data.motherName,
                    guardianName: data.guardianName,
                    parentJob: data.parentJob,
                    parentPhone: data.parentPhone,
                    parentAddress: data.parentAddress,
                    bloodType: data.bloodType,
                    healthHistory: data.healthHistory,
                    photo: photoUrl,
                }
            })

            // 4. Cleanup old photo if changed
            if (photoUrl !== student.photo) {
                deletePhoto(student.photo);
            }
        })

        console.log("Student updated successfully")
        revalidatePath("/dashboard/students")
        return { success: true }
    } catch (error: any) {
        console.error("CRITICAL ERROR updating student:", error)

        if (error.message === "USERNAME_ALREADY_TAKEN") {
            return { error: "Gagal: Username sudah digunakan oleh pengguna lain." }
        }

        // Check for specific Prisma errors
        if (error.code === 'P2002') {
            const target = error.meta?.target || []
            const targetString = Array.isArray(target) ? target.join(', ') : String(target)
            
            if (targetString.toLowerCase().includes('username')) {
                return { error: "Gagal: Username sudah digunakan oleh pengguna lain." }
            }
            if (targetString.toLowerCase().includes('nis')) {
                return { error: "Gagal: NIS sudah terdaftar untuk siswa lain." }
            }
            return { error: `Gagal: Data ${targetString} sudah digunakan oleh siswa lain.` }
        }
        return { error: `Gagal memperbarui data: ${error.message || "Terdapat kesalahan pada input data"}` }
    }
}



export async function getStudentById(id: string) {
    console.log("Fetching student by ID:", id)
    try {
        const student = await prisma.student.findUnique({
            where: { id },
            include: {
                rombel: {
                    include: {
                        Renamedclass: true,
                        semester: true,
                        homeroomTeacher: true
                    }
                },
                user: {
                    select: {
                        username: true
                    }
                },
                academicyear: true,
                bill: true,
                sale: true,
                transaction: {
                    orderBy: {
                        date: 'desc'
                    }
                },
                pure_savings_transaction: {
                    orderBy: {
                        date: 'desc'
                    }
                }
            }
        })

        if (!student) return null

        // Map for consistent return if needed, though this function returns prisma type directly usually
        // But for safety let's map properties that are renamed
        const mappedStudent = {
            ...student,
            academicYear: (student as any).academicyear,
            rombel: (student as any).rombel ? {
                ...(student as any).rombel,
                class: (student as any).rombel.Renamedclass,
                homeroomTeacher: (student as any).rombel.homeroomTeacher
            } : null,
            bills: (student as any).bill, // Schema has 'bill' relation, but type might expect 'bills'
            transactions: (student as any).transaction, // Include transactions
            pureSavingsTransactions: (student as any).pure_savings_transaction
        }

        console.log("Student found:", mappedStudent ? mappedStudent.name : "Not found")
        return mappedStudent
    } catch (error: any) {
        fs.appendFileSync('prisma-error.log', `Error fetching student ${id}: ${error.message}\n`)
        console.error("Error in getStudentById:", error)

        // Fallback: Try minimal fetch if include fails
        try {
            return await prisma.student.findUnique({ where: { id } })
        } catch (e) {
            return null
        }
    }
}
export async function resetStudentDevice(studentId: string) {
    try {
        const student = await prisma.student.findUnique({
            where: { id: studentId },
            select: { userId: true }
        })

        if (!student?.userId) return { success: false, error: "User tidak ditemukan" }

        await (prisma as any).user.update({
            where: { id: student.userId },
            data: { 
                deviceId: null,
                sessionToken: null,
                lastActive: null
            } as any
        })

        revalidatePath("/dashboard/students")
        return { success: true }
    } catch (error: any) {
        console.error("Error resetting device:", error)
        return { success: false, error: error.message }
    }
}

export async function getOnlineStudents() {
    const session = await auth()
    if (!session) return []

    // 5 minutes ago
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000)

    // Find users who were active globally (at login) OR have an active exam session
    const onlineUsers = await prisma.user.findMany({
        where: {
            role: { name: 'SISWA' },
            OR: [
                { lastActive: { gte: fiveMinutesAgo } },
                { 
                    student: {
                        exam_participation: {
                            some: {
                                lastActive: { gte: fiveMinutesAgo },
                                status: 'STARTED'
                            }
                        }
                    }
                }
            ]
        },
        select: {
            id: true,
            lastActive: true,
            student: {
                select: {
                    id: true,
                    name: true,
                    nis: true,
                    photo: true,
                    rombel: {
                        select: { name: true }
                    },
                    exam_participation: {
                        where: {
                            lastActive: { gte: fiveMinutesAgo },
                            status: 'STARTED'
                        },
                        select: { lastActive: true },
                        orderBy: { lastActive: 'desc' },
                        take: 1
                    }
                }
            }
        },
        orderBy: { lastActive: 'desc' }
    })


    return onlineUsers.map((u: any) => {
        // Use the latest activity between global lastActive and exam lastActive
        const examActive = u.student?.exam_participation?.[0]?.lastActive
        const globalActive = u.lastActive
        
        let finalActive = globalActive
        if (examActive && (!globalActive || examActive > globalActive)) {
            finalActive = examActive
        }

        return {
            id: u.student?.id,
            name: u.student?.name,
            nis: u.student?.nis,
            photo: u.student?.photo,
            lastActive: finalActive,
            rombelName: u.student?.rombel?.name
        }
    })
}

export async function getRecentActivities(unreadOnly: boolean = false) {
    const session = await auth()
    if (!session) return []

    try {
        return await (prisma.student_activity as any).findMany({
            where: {
                isArchived: false,
                ...(unreadOnly ? { isRead: false } : {})
            },
            include: {
                student: {
                    include: {
                        rombel: true
                    }
                },
                teacher: {
                    include: {
                        jabatan: true
                    }
                },
                student_taggedstudents: true
            },
            orderBy: { createdAt: 'desc' },
            take: 50
        })
    } catch (error) {
        // Stale client fallback: Fetch all and filter in JS if new columns aren't recognized by client metadata
        const all = await (prisma.student_activity as any).findMany({
            include: {
                student: {
                    include: {
                        rombel: true
                    }
                },
                teacher: {
                    include: {
                        jabatan: true
                    }
                },
                student_taggedstudents: true
            },
            orderBy: { createdAt: 'desc' },
            take: 100
        })

        return all.filter((act: any) => {
            // Check if fields exist on the object (they will exist in DB, but might be missing if client skipped them)
            // But usually db push makes them exist in result sets even if client doesn't know 'where'
            const archived = act.isArchived === true
            const read = act.isRead === true
            if (archived) return false
            if (unreadOnly && read) return false
            return true
        }).slice(0, 50)
    }
}

export async function markActivityAsRead(id: string) {
    const session = await auth()
    if (!session) return { error: "Unauthorized" }

    try {
        await (prisma.student_activity as any).update({
            where: { id },
            data: { isRead: true }
        })
        revalidatePath("/dashboard/students")
        return { success: true }
    } catch (e: any) {
        // Fallback for stale client using raw query
        try {
            await prisma.$executeRaw`UPDATE student_activity SET isRead = 1 WHERE id = ${id}`
            revalidatePath("/dashboard/students")
            return { success: true }
        } catch (rawError: any) {
            return { error: e.message }
        }
    }
}

export async function markAllActivitiesAsRead() {
    const session = await auth()
    if (!session) return { error: "Unauthorized" }

    try {
        await (prisma.student_activity as any).updateMany({
            where: { isRead: false },
            data: { isRead: true }
        })
        revalidatePath("/dashboard/students")
        return { success: true }
    } catch (e: any) {
        // Fallback for stale client
        try {
            await prisma.$executeRaw`UPDATE student_activity SET isRead = 1 WHERE isRead = 0`
            revalidatePath("/dashboard/students")
            return { success: true }
        } catch (rawError: any) {
            return { error: e.message }
        }
    }
}

export async function deleteActivityEntry(id: string) {
    const session = await auth()
    if (!session) return { error: "Unauthorized" }

    try {
        await (prisma.student_activity as any).update({
            where: { id },
            data: { isArchived: true }
        })
        revalidatePath("/dashboard/students")
        return { success: true }
    } catch (e: any) {
        // Fallback for stale client
        try {
            await prisma.$executeRaw`UPDATE student_activity SET isArchived = 1 WHERE id = ${id}`
            revalidatePath("/dashboard/students")
            return { success: true }
        } catch (rawError: any) {
            return { error: e.message }
        }
    }
}
