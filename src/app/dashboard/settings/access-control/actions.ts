"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import bcrypt from "bcryptjs"
import { z } from "zod"

// --- User Actions ---
export async function getUsers() {
    // Note: We orderBy user name here as a fallback, but the UI prioritizes teacher/student names.
    return await prisma.user.findMany({
        include: { role: true, teacher: true, student: true },
        orderBy: { name: 'asc' }
    })
}

export async function createUser(formData: FormData) {
    const name = formData.get("name") as string
    const username = formData.get("username") as string
    const password = formData.get("password") as string
    const roleId = formData.get("roleId") as string
    const isActive = formData.get("isActive") === "true"

    if (!name || !username || !password || !roleId) {
        return { error: "Semua field wajib diisi" }
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 10)
        await prisma.user.create({
            data: {
                name,
                username,
                password: hashedPassword,
                roleId,
                isActive
            }
        })
        revalidatePath("/dashboard/settings/access-control")
        return { success: true }
    } catch (e: any) {
        if (e.code === 'P2002') return { error: "Username sudah digunakan" }
        return { error: "Gagal membuat user" }
    }
}

export async function updateUser(id: string, formData: FormData) {
    const name = formData.get("name") as string
    const username = formData.get("username") as string
    const password = formData.get("password") as string
    const roleId = formData.get("roleId") as string
    const isActive = formData.get("isActive") === "true"

    try {
        const data: any = { name, username, roleId, isActive }
        if (password && password.length > 0) {
            data.password = await bcrypt.hash(password, 10)
        }

        await prisma.user.update({
            where: { id },
            data
        })
        revalidatePath("/dashboard/settings/access-control")
        return { success: true }
    } catch (e: any) {
        return { error: "Gagal memperbarui user" }
    }
}
export async function toggleUserStatus(id: string, isActive: boolean) {
    try {
        await prisma.user.update({
            where: { id },
            data: { isActive }
        })
        revalidatePath("/dashboard/settings/access-control")
        return { success: true }
    } catch (e) {
        return { error: "Gagal mengubah status user" }
    }
}

export async function deleteUser(id: string) {
    try {
        await prisma.user.delete({ where: { id } })
        revalidatePath("/dashboard/settings/access-control")
        return { success: true }
    } catch (e) {
        return { error: "Gagal menghapus user" }
    }
}

export async function bulkDeleteUsers(ids: string[]) {
    try {
        await prisma.user.deleteMany({
            where: {
                id: { in: ids }
            }
        })
        revalidatePath("/dashboard/settings/access-control")
        return { success: true }
    } catch (e) {
        return { error: "Gagal menghapus beberapa user" }
    }
}

export async function generateTeacherUsers() {
    try {
        // Find all teachers who DON'T have a user account
        const teachersWithoutUser = await prisma.teacher.findMany({
            where: {
                userId: null
            }
        })

        if (teachersWithoutUser.length === 0) {
            return { error: "Semua guru sudah memiliki akun" }
        }

        const roleGuru = await prisma.role.findFirst({ where: { name: 'GURU' } })
        if (!roleGuru) return { error: "Role GURU tidak ditemukan" }

        const defaultPassword = await bcrypt.hash("password123", 10)
        let createdCount = 0

        for (const teacher of teachersWithoutUser) {
            const username = teacher.name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 15) + Math.floor(Math.random() * 100)

            const user = await prisma.user.create({
                data: {
                    name: teacher.name,
                    username,
                    password: defaultPassword,
                    roleId: roleGuru.id
                }
            })

            await prisma.teacher.update({
                where: { id: teacher.id },
                data: { userId: user.id }
            })

            createdCount++
        }

        revalidatePath("/dashboard/settings/access-control")
        revalidatePath("/dashboard/staff")
        return { success: true, count: createdCount }
    } catch (e) {
        console.error(e)
        return { error: "Gagal generate akun guru" }
    }
}

// --- Role Actions ---
export async function getRoles() {
    return await prisma.role.findMany({
        include: { permission: true, _count: { select: { user: true } } },
        orderBy: { name: 'asc' }
    })
}

export async function createRole(formData: FormData) {
    const name = formData.get("name") as string
    const description = formData.get("description") as string
    const dashboardLayout = formData.get("dashboardLayout") as string

    try {
        await prisma.role.create({
            data: { name, description, dashboardLayout }
        })
        revalidatePath("/dashboard/settings/access-control")
        return { success: true }
    } catch (e) {
        return { error: "Gagal membuat role" }
    }
}

export async function updateRole(id: string, formData: FormData) {
    const name = formData.get("name") as string
    const description = formData.get("description") as string
    const dashboardLayout = formData.get("dashboardLayout") as string

    try {
        await prisma.role.update({
            where: { id },
            data: { name, description, dashboardLayout }
        })
        revalidatePath("/dashboard/settings/access-control")
        return { success: true }
    } catch (e) {
        return { error: "Gagal memperbarui role" }
    }
}

export async function deleteRole(id: string) {
    try {
        // Check if role has users
        const usersCount = await prisma.user.count({ where: { roleId: id } })
        if (usersCount > 0) return { error: "Role ini masih digunakan oleh user" }

        await prisma.role.delete({ where: { id } })
        revalidatePath("/dashboard/settings/access-control")
        return { success: true }
    } catch (e) {
        return { error: "Gagal menghapus role" }
    }
}

// --- Permission Actions ---
export async function getPermissions() {
    return await prisma.permission.findMany({
        orderBy: { name: 'asc' }
    })
}

export async function createPermission(formData: FormData) {
    const name = formData.get("name") as string
    const description = formData.get("description") as string

    try {
        await prisma.permission.create({
            data: { name, description }
        })
        revalidatePath("/dashboard/settings/access-control")
        return { success: true }
    } catch (e) {
        return { error: "Gagal membuat permission" }
    }
}

export async function deletePermission(id: string) {
    try {
        await prisma.permission.delete({ where: { id } })
        revalidatePath("/dashboard/settings/access-control")
        return { success: true }
    } catch (e) {
        return { error: "Gagal menghapus permission" }
    }
}

export async function syncRolePermissions(roleId: string, permissionIds: string[]) {
    try {
        await prisma.role.update({
            where: { id: roleId },
            data: {
                permission: {
                    set: permissionIds.map(id => ({ id }))
                }
            }
        })
        revalidatePath("/dashboard/settings/access-control")
        return { success: true }
    } catch (e) {
        return { error: "Gagal sinkronisasi permission" }
    }
}
export async function forceResetUser(userId: string) {
    try {
        await (prisma as any).user.update({
            where: { id: userId },
            data: { 
                deviceId: null,
                sessionToken: null,
                lastActive: null
            } as any
        })
        revalidatePath("/dashboard/settings/access-control")
        return { success: true }
    } catch (error: any) {
        console.error("Error resetting user:", error)
        return { error: "Gagal melakukan reset user" }
    }
}
