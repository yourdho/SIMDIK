"use server"

import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { revalidatePath } from "next/cache"

export async function submitZiswaf(data: { amount: number, category: "ZAKAT" | "INFAK" | "SODAQAOH" | "WAKAF", notes?: string, proofUrl?: string }) {
    const session = await auth()
    if (!session || !session.user) return { error: "Belum login" }

    // If USER is SISWA, find their student ID
    let studentId = ""
    if (session.user.role === 'SISWA') {
        const student = await prisma.student.findUnique({ where: { userId: session.user.id } })
        if (!student) return { error: "Data siswa tidak ditemukan." }
        studentId = student.id
    } else {
        // Alternatively, if Ortu has a specific role, adjust here. 
        // For simplicity, we assume the session ID directly links if they act as Student role.
        return { error: "Hanya siswa/orang tua yang dapat menyetor ZISWAF melalui menu ini." }
    }

    try {
        await prisma.ziswafTransaction.create({
            data: {
                studentId,
                amount: data.amount,
                category: data.category,
                notes: data.notes || "",
                proofUrl: data.proofUrl || "",
                status: "PENDING"
            }
        })
        revalidatePath('/dashboard/students/ziswaf')
        return { success: true }
    } catch (e: any) {
        return { error: e.message }
    }
}

export async function approveZiswaf(id: string, status: "VALIDATED" | "REJECTED", _formData: FormData) {
    const session = await auth()
    if (!session || !session.user) return { error: "Belum login" }

    try {
        await prisma.ziswafTransaction.update({
            where: { id },
            data: {
                status: status,
                validatedById: session.user.id
            }
        })
        revalidatePath('/dashboard/ziswaf-manager')
        return { success: true }
    } catch (e: any) {
        return { error: e.message }
    }
}

export async function getZiswafSummary() {
    try {
        const totals = await prisma.ziswafTransaction.groupBy({
            by: ['status'],
            _sum: {
                amount: true
            }
        })
        
        const validated = totals.find((t: any) => t.status === 'VALIDATED')?._sum.amount || 0
        const pending = totals.find((t: any) => t.status === 'PENDING')?._sum.amount || 0
        
        const rawTxs = await prisma.ziswafTransaction.findMany({
            orderBy: { createdAt: 'desc' },
            include: {
                student: { select: { name: true, nis: true } },
                validatedBy: { select: { name: true } }
            }
        })
        
        return { success: true, summary: { validated, pending }, transactions: rawTxs }
    } catch (e: any) {
        return { error: e.message, summary: { validated: 0, pending: 0 }, transactions: [] }
    }
}
