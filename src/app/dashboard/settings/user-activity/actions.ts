"use server"

import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { revalidatePath } from "next/cache"

export async function updateLastActive(path: string) {
    const session = await auth()
    if (!session?.user?.id) return

    try {
        await (prisma.user.update as any)({
            where: { id: session.user.id },
            data: {
                lastActive: new Date(),
                currentPath: path,
                lastAction: "Menu Access"
            }
        })
    } catch (error) {
        console.error("Error updating last active:", error)
    }
}

export async function getUserActivities() {
    try {
        const users = await prisma.user.findMany({
            include: {
                role: true,
                student: {
                    select: {
                        name: true,
                        rombel: {
                            select: { name: true }
                        }
                    }
                },
                teacher: {
                    select: {
                        name: true,
                        jabatan: {
                            select: { name: true }
                        }
                    }
                }
            },
            orderBy: {
                lastActive: 'desc'
            }
        })

        return users.map(user => {
            const u = user as any
            return {
                id: u.id,
                name: u.name || (u.student?.name) || (u.teacher?.name) || u.username,
                username: u.username,
                role: u.role.name,
                lastActive: u.lastActive,
                currentPath: u.currentPath,
                lastAction: u.lastAction,
                isOnline: u.lastActive ? (new Date().getTime() - new Date(u.lastActive).getTime() < 5 * 60 * 1000) : false, // Online if active in last 5 mins
                details: u.student ? `Siswa - ${u.student.rombel?.name || "-"}` : u.teacher ? `Staff - ${u.teacher.jabatan?.name || "-"}` : "Administrator"
            }
        })
    } catch (error) {
        console.error("Error fetching user activities:", error)
        return []
    }
}
