"use server"

import { prisma } from "@/lib/prisma"
import { z } from "zod"
import { revalidatePath } from "next/cache"
import { BosFundSchema } from "@/lib/schemas"

export async function getBosFunds(filters: { month?: number, year?: number, period?: string } = {}) {
    const where: any = {}
    
    if (filters.year) {
        where.academicyear = { name: { contains: filters.year.toString() } }
    }

    const data = await prisma.bosfund.findMany({
        where,
        include: {
            academicyear: true
        },
        orderBy: { receivedDate: 'desc' }
    })
    return data.map(b => ({
        ...b,
        academicYear: b.academicyear
    }))
}

export async function createBosFund(data: z.infer<typeof BosFundSchema>) {
    try {
        const result = await prisma.$transaction(async (tx) => {
            // 1. Create BosFund record
            const bosFund = await tx.bosfund.create({
                data: {
                    amount: data.amount,
                    receivedDate: data.receivedDate,
                    stage: data.stage,
                    academicYearId: data.academicYearId,
                    description: data.description
                }
            })

            // 2. Create corresponding IN Transaction
            await tx.transaction.create({
                data: {
                    amount: data.amount,
                    type: "IN",
                    category: "BOS",
                    description: `Dana BOS ${data.stage} TA ${data.academicYearId}`,
                    paymentMethod: "TRANSFER",
                    status: "SUCCESS"
                }
            })

            return bosFund
        })

        revalidatePath("/dashboard/cash")
        revalidatePath("/dashboard/transactions")
        return { success: true }
    } catch (error) {
        console.error("BOS create error:", error)
        return { error: "Gagal menyimpan Dana BOS" }
    }
}

export async function getCashSummary(filters: { month?: number, year?: number, period?: string } = {}) {
    const where: any = { status: "SUCCESS" }

    if (filters.period && filters.period !== 'all' && filters.period !== 'custom') {
        const now = new Date()
        let sDate = new Date()
        let eDate = new Date()

        if (filters.period === 'today') {
            sDate = new Date(now.setHours(0, 0, 0, 0))
            eDate = new Date(now.setHours(23, 59, 59, 999))
        } else if (filters.period === 'this_week') {
            const first = now.getDate() - now.getDay()
            sDate = new Date(now.setDate(first))
            sDate.setHours(0, 0, 0, 0)
            eDate = new Date(now.setDate(first + 6))
            eDate.setHours(23, 59, 59, 999)
        } else if (filters.period === 'this_month') {
            sDate = new Date(now.getFullYear(), now.getMonth(), 1)
            eDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59)
        } else if (filters.period === 'this_year') {
            sDate = new Date(now.getFullYear(), 0, 1)
            eDate = new Date(now.getFullYear(), 11, 31, 23, 59, 59)
        }

        where.date = { gte: sDate, lte: eDate }
    } else if (filters.month || filters.year) {
        const targetYear = filters.year || new Date().getFullYear()
        const sDate = filters.month ? new Date(targetYear, filters.month - 1, 1) : new Date(targetYear, 0, 1)
        const eDate = filters.month ? new Date(targetYear, filters.month, 0, 23, 59, 59) : new Date(targetYear, 11, 31, 23, 59, 59)
        
        where.date = { gte: sDate, lte: eDate }
    }

    const transactions = await prisma.transaction.findMany({ where })

    const totalIn = transactions
        .filter(t => t.type === "IN")
        .reduce((acc, t) => acc + t.amount, 0)

    const totalOut = transactions
        .filter(t => t.type === "OUT")
        .reduce((acc, t) => acc + t.amount, 0)

    return {
        balance: totalIn - totalOut,
        totalIn,
        totalOut
    }
}
