'use server'

import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { sendPushNotification } from "@/lib/push-notification"
import { revalidatePath } from "next/cache"

export async function broadcastPushAction(title: string, body: string, targetRole: string = 'ALL', rombelId?: string) {
    const session = await auth()
    if (!session?.user || session.user.role !== 'ADMIN') return { error: "Unauthorized" }

    try {
        // Collect all users with pushSubscription using raw query to bypass stale client field locks
        let users: any[] = []
        
        if (targetRole === 'ALL') {
            users = await prisma.$queryRawUnsafe(`SELECT * FROM user WHERE pushSubscription IS NOT NULL`)
        } else if (targetRole === 'SISWA' && rombelId) {
            // Find students in specific rombel, then get their userIds
            const students = await prisma.student.findMany({
                where: { rombelId: rombelId },
                select: { userId: true }
            });
            const userIds = students.map(s => s.userId).filter(Boolean);
            if (userIds.length) {
                const idList = userIds.map(id => `'${id}'`).join(',');
                users = await prisma.$queryRawUnsafe(`SELECT * FROM user WHERE id IN (${idList}) AND pushSubscription IS NOT NULL`)
            }
        } else {
            // Filter by role name
            const role = await prisma.role.findFirst({ where: { name: targetRole } });
            if (role) {
                users = await prisma.$queryRawUnsafe(`SELECT * FROM user WHERE roleId = '${role.id}' AND pushSubscription IS NOT NULL`)
            }
        }

        if (!users.length) {
            return { success: false, error: "Belum ada target yang mendaftarkan notifikasi di HP mereka." }
        }

        let successCount = 0
        for (const user of users) {
             if (user.pushSubscription) {
                 const res = await sendPushNotification(user.pushSubscription, title, body)
                 if (res.success) successCount++
             }
        }

        return { success: true, count: successCount }
    } catch (e: any) {
        console.error("Broadcast Error:", e)
        return { error: e.message }
    }
}

export async function getBroadcastFilters() {
    try {
        const rombels = await prisma.rombel.findMany({
            where: { semester: { isActive: true } },
            include: { Renamedclass: true },
            orderBy: { name: 'asc' }
        })
        const roles = await prisma.role.findMany({
            where: { name: { in: ['SISWA', 'GURU', 'STAFF'] } },
            orderBy: { name: 'asc' }
        })
        return { rombels, roles }
    } catch (e) {
        return { rombels: [], roles: [] }
    }
}
