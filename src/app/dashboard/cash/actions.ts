"use server"

import { prisma } from "@/lib/prisma"
import { z } from "zod"
import { revalidatePath } from "next/cache"
import { BosFundSchema } from "@/lib/schemas"

export async function getBosFunds() {
    return await prisma.bosFund.findMany({
        include: {
            academicYear: true
        },
        orderBy: { receivedDate: 'desc' }
    })
}

export async function createBosFund(data: z.infer<typeof BosFundSchema>) {
    try {
        const result = await prisma.$transaction(async (tx) => {
            // 1. Create BosFund record
            const bosFund = await tx.bosFund.create({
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
                    description: `Dana BOS ${data.stage} TA ${data.academicYearId}`, // TA name would be better but ID is what we have here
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

export async function getCashSummary() {
    const transactions = await prisma.transaction.findMany({
        where: { status: "SUCCESS" }
    })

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
