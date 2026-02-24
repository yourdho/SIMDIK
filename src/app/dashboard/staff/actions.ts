"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { UserSchema } from "@/lib/schemas"
import bcrypt from "bcryptjs"

export async function getStaff() {
    try {
        const studentRole = await prisma.role.findUnique({
            where: { name: 'SISWA' }
        })

        return await prisma.user.findMany({
            where: {
                NOT: {
                    roleId: studentRole?.id
                }
            },
            include: {
                role: true,
                teacher: true
            },
            orderBy: {
                name: 'asc'
            }
        })
    } catch (error) {
        console.error("Error fetching staff:", error)
        return []
    }
}

export async function getTeachers() {
    try {
        return await prisma.teacher.findMany({
            include: {
                user: {
                    include: {
                        role: true
                    }
                }
            },
            orderBy: {
                name: 'asc'
            }
        })
    } catch (error) {
        console.error("Error fetching teachers:", error)
        return []
    }
}

export async function getRoles() {
    try {
        return await prisma.role.findMany({
            where: {
                NOT: {
                    name: 'SISWA'
                }
            },
            orderBy: {
                name: 'asc'
            }
        })
    } catch (error) {
        console.error("Error fetching roles:", error)
        return []
    }
}


export async function createStaff(data: z.infer<typeof UserSchema>) {
    try {
        const existing = await prisma.user.findUnique({
            where: { username: data.username }
        })

        if (existing) {
            return { error: "Username sudah digunakan" }
        }

        if (!data.password) {
            return { error: "Password wajib diisi untuk pengguna baru" }
        }

        const hashedPassword = await bcrypt.hash(data.password, 10)

        // Find the "GURU" role to check if we need to create a teacher record
        const guruRole = await prisma.role.findUnique({ where: { name: 'GURU' } })

        const user = await prisma.user.create({
            data: {
                username: data.username,
                password: hashedPassword,
                name: data.name,
                roleId: data.roleId
            }
        })

        // If the role is GURU, create a linked teacher record
        if (guruRole && data.roleId === guruRole.id) {
            await prisma.teacher.create({
                data: {
                    name: data.name,
                    userId: user.id,
                    nip: data.nip,
                    phone: data.phone,
                    address: data.address
                }
            })
        }

        revalidatePath("/dashboard/staff")
        return { success: true }
    } catch (error) {
        console.error("Error creating staff:", error)
        return { error: "Gagal membuat data staff" }
    }
}

export async function updateStaff(id: string, data: z.infer<typeof UserSchema>) {
    try {
        const user = await prisma.user.findUnique({
            where: { id }
        })

        if (!user) {
            return { error: "Pengguna tidak ditemukan" }
        }

        // Check username uniqueness if changed
        if (data.username !== user.username) {
            const existing = await prisma.user.findUnique({
                where: { username: data.username }
            })
            if (existing) {
                return { error: "Username sudah digunakan" }
            }
        }

        const updateData: any = {
            username: data.username,
            name: data.name,
            roleId: data.roleId
        }

        if (data.password) {
            updateData.password = await bcrypt.hash(data.password, 10)
        }

        const guruRole = await prisma.role.findUnique({ where: { name: 'GURU' } })

        await prisma.$transaction(async (tx) => {
            await tx.user.update({
                where: { id },
                data: updateData
            })

            if (guruRole) {
                if (data.roleId === guruRole.id) {
                    // UPSERT teacher mapping
                    const existingTeacher = await tx.teacher.findFirst({
                        where: { userId: id }
                    })

                    if (existingTeacher) {
                        await tx.teacher.update({
                            where: { id: existingTeacher.id },
                            data: {
                                name: data.name,
                                nip: data.nip,
                                phone: data.phone,
                                address: data.address
                            }
                        })
                    } else {
                        await tx.teacher.create({
                            data: {
                                name: data.name,
                                userId: id,
                                nip: data.nip,
                                phone: data.phone,
                                address: data.address
                            }
                        })
                    }
                } else {
                    // If no longer a GURU, we might want to uncouple or keep. 
                    // Usually if role changes, they are no longer "active" as a teacher in the system.
                    // But deleting might break old relations. Let's just unlink.
                    await tx.teacher.updateMany({
                        where: { userId: id },
                        data: { userId: null }
                    })
                }
            }
        })

        revalidatePath("/dashboard/staff")
        return { success: true }
    } catch (error) {
        console.error("Error updating staff:", error)
        return { error: "Gagal memperbarui data staff" }
    }
}

export async function deleteStaff(id: string) {
    try {
        // Check if user is being used in other relations through teacher model
        const user = await prisma.user.findUnique({
            where: { id },
            include: {
                teacher: {
                    include: {
                        rombel: true,
                        schedule: true
                    }
                },
                student: true
            }
        })

        if (!user) return { error: "Pengguna tidak ditemukan" }

        const userData = user as any

        if (userData.student) {
            return { error: "Tidak dapat menghapus user yang terhubung dengan data siswa." }
        }

        if (userData.teacher) {
            if (userData.teacher.rombel.length > 0 || userData.teacher.schedule.length > 0) {
                return { error: "Tidak dapat menghapus staff yang masih bertugas sebagai wali kelas atau memiliki jadwal mengajar." }
            }
        }

        await prisma.user.delete({
            where: { id }
        })

        revalidatePath("/dashboard/staff")
        return { success: true }
    } catch (error) {
        console.error("Error deleting staff:", error)
        return { error: "Gagal menghapus data staff" }
    }
}
