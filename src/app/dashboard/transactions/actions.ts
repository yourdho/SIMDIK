"use server"

import { prisma } from "@/lib/prisma"
import { z } from "zod"
import { revalidatePath } from "next/cache"
import { TransactionSchema } from "@/lib/schemas"

export async function getTransactions({
    page = 1,
    pageSize = 10,
    search,
    type,
    category,
    rombelId
}: {
    page?: number,
    pageSize?: number,
    search?: string,
    type?: string,
    category?: string,
    rombelId?: string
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

    if (rombelId && rombelId !== 'all') {
        where.student = {
            rombelId: rombelId
        }
    }

    const [transactions, total] = await Promise.all([
        prisma.transaction.findMany({
            where,
            skip,
            take: pageSize,
            orderBy: { date: 'desc' },
            include: {
                student: {
                    include: {
                        rombel: true
                    }
                }
            }
        }),
        prisma.transaction.count({ where })
    ])

    return {
        transactions,
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize)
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
            status: "SUCCESS"
        }
    })
    revalidatePath("/dashboard/transactions")
    return { success: true }
}
