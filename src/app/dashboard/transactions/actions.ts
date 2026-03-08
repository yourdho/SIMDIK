"use server"

import { prisma } from "@/lib/prisma"
import { z } from "zod"
import { revalidatePath } from "next/cache"
import { TransactionSchema } from "@/lib/schemas"
import fs from "fs"
import path from "path"

export async function getTransactions({
    page = 1,
    pageSize = 10,
    search,
    type,
    category,
    period,
    month,
    year
}: {
    page?: number,
    pageSize?: number,
    search?: string,
    type?: string,
    category?: string,
    period?: string,
    month?: number,
    year?: number
} = {}) {
    const skip = (page - 1) * pageSize

    const where: any = {}

    if (search) {
        where.OR = [
            { description: { contains: search } },
            { category: { contains: search } },
            { student: { name: { contains: search } } }
        ]
    }

    if (type && type !== 'all') {
        where.type = type
    }

    if (category && category !== 'all') {
        where.category = category
    }



    // Date/Period filters
    let sDate: Date | undefined
    let eDate: Date | undefined

    if (period && period !== 'all' && period !== 'custom') {
        const now = new Date()
        sDate = new Date()
        eDate = new Date()

        if (period === 'today') {
            sDate.setHours(0, 0, 0, 0)
            eDate.setHours(23, 59, 59, 999)
        } else if (period === 'this_week') {
            const day = now.getDay()
            const diff = now.getDate() - day + (day === 0 ? -6 : 1) // Monday as start
            sDate = new Date(now.setDate(diff))
            sDate.setHours(0, 0, 0, 0)
            eDate = new Date(sDate)
            eDate.setDate(sDate.getDate() + 6)
            eDate.setHours(23, 59, 59, 999)
        } else if (period === 'this_month') {
            sDate = new Date(now.getFullYear(), now.getMonth(), 1)
            eDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59)
        } else if (period === 'this_year') {
            sDate = new Date(now.getFullYear(), 0, 1)
            eDate = new Date(now.getFullYear(), 11, 31, 23, 59, 59)
        }
    } else if (month || year) {
        const targetYear = year || new Date().getFullYear()
        if (month) {
            sDate = new Date(targetYear, month - 1, 1)
            eDate = new Date(targetYear, month, 0, 23, 59, 59)
        } else {
            sDate = new Date(targetYear, 0, 1)
            eDate = new Date(targetYear, 11, 31, 23, 59, 59)
        }
    }

    if (sDate && eDate) {
        where.date = {
            gte: sDate,
            lte: eDate
        }
    }

    const [transactions, total, stats] = await Promise.all([
        prisma.transaction.findMany({
            where,
            skip,
            take: pageSize,
            orderBy: { date: 'desc' },
            include: {
                student: {
                    include: {
                        rombel: {
                            include: { homeroomTeacher: true }
                        }
                    }
                }
            }
        }),
        prisma.transaction.count({ where }),
        prisma.transaction.groupBy({
            where,
            by: ['type'],
            _sum: {
                amount: true
            }
        })
    ])

    const totalIncome = stats.find(s => s.type === 'IN')?._sum.amount || 0
    const totalExpense = stats.find(s => s.type === 'OUT')?._sum.amount || 0

    return {
        transactions,
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
        stats: {
            totalIncome,
            totalExpense,
            balance: totalIncome - totalExpense
        }
    }
}

export async function createTransaction(data: z.infer<typeof TransactionSchema>) {
    await prisma.transaction.create({
        data: {
            amount: data.amount,
            type: data.type,
            category: data.category,
            description: data.description,
            paymentMethod: data.paymentMethod,
            studentId: data.studentId === "null" ? null : data.studentId,
            proofImage: data.proofImage,
            referenceNumber: data.referenceNumber,
            status: "SUCCESS"
        }
    })
    revalidatePath("/dashboard/transactions")
    return { success: true }
}

export async function updateTransaction(id: string, data: z.infer<typeof TransactionSchema>) {
    try {
        console.log("Updating transaction:", id, data)
        await prisma.transaction.update({
            where: { id },
            data: {
                amount: data.amount,
                type: data.type,
                category: data.category,
                description: data.description,
                paymentMethod: data.paymentMethod,
                studentId: data.studentId === "null" ? null : data.studentId,
                proofImage: data.proofImage,
                referenceNumber: data.referenceNumber,
            }
        })
        revalidatePath("/dashboard/transactions")
        return { success: true }
    } catch (e) {
        console.error("Update error:", e)
        return { error: "Gagal memperbarui transaksi: " + (e instanceof Error ? e.message : String(e)) }
    }
}

export async function deleteTransaction(id: string) {
    try {
        const transaction = await prisma.transaction.findUnique({
            where: { id },
            select: { proofImage: true }
        })

        if (transaction?.proofImage) {
            const filePath = path.join(process.cwd(), 'public', transaction.proofImage)
            if (fs.existsSync(filePath)) fs.unlinkSync(filePath)
        }

        await prisma.transaction.delete({
            where: { id }
        })
        revalidatePath("/dashboard/transactions")
        return { success: true }
    } catch (e) {
        console.error("Delete Transaction Error:", e)
        return { error: "Gagal menghapus transaksi" }
    }
}

export async function getTransactionById(id: string) {
    return await prisma.transaction.findUnique({
        where: { id },
        include: {
            student: {
                include: {
                    rombel: true
                }
            }
        }
    })
}
