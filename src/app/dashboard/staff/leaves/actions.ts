'use server'

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"

export async function getLeaveRequests(status?: string) {
    return await (prisma as any).teacher_leave_request.findMany({
        where: status && status !== 'ALL' ? { status } : {},
        include: {
            teacher: {
                select: {
                    id: true,
                    name: true,
                    nip: true,
                    photo: true
                }
            }
        },
        orderBy: { createdAt: 'desc' }
    })
}

export async function updateLeaveStatus(requestId: string, status: 'APPROVED' | 'REJECTED') {
    try {
        await (prisma as any).teacher_leave_request.update({
            where: { id: requestId },
            data: { status }
        })
        
        revalidatePath('/dashboard/staff/leaves')
        revalidatePath('/mobile-guru')
        return { success: true }
    } catch (error: any) {
        return { error: error.message }
    }
}

export async function deleteLeaveRequest(requestId: string) {
    try {
        await (prisma as any).teacher_leave_request.delete({
            where: { id: requestId }
        })
        
        revalidatePath('/dashboard/staff/leaves')
        revalidatePath('/mobile-guru')
        return { success: true }
    } catch (error: any) {
        return { error: error.message }
    }
}
