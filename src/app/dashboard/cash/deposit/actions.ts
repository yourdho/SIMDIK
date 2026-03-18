"use server"

import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { revalidatePath } from "next/cache"
import { triggerSavingsNotification } from "@/lib/whatsapp"

export async function getSavingsTransactions() {
    return await prisma.transaction.findMany({
        where: {
            OR: [
                { category: { in: ["DEPOSIT", "WITHDRAWAL"] } },
                { paymentMethod: { in: ["SAVINGS", "DEPOSIT"] } }
            ]
        },
        include: {
            student: true
        },
        orderBy: {
            createdAt: 'desc'
        }
    })
}

export async function createDeposit(data: {
    studentId: string,
    amount: number,
    paymentMethod: string,
    description?: string
}) {
    const session = await auth()
    if (!session?.user) return { error: "Unauthorized" }

    try {
        // 1. Create transaction record
        const transaction = await prisma.transaction.create({
            data: {
                studentId: data.studentId,
                amount: data.amount,
                type: "IN",
                category: "DEPOSIT",
                paymentMethod: data.paymentMethod,
                description: data.description || "Setoran Tabungan",
                status: data.paymentMethod === "CASH" ? "SUCCESS" : "PENDING",
                date: new Date()
            }
        })

        // 2. If Cash, update student balance immediately
        if (data.paymentMethod === "CASH") {
            await prisma.student.update({
                where: { id: data.studentId },
                data: {
                    savingsBalance: {
                        increment: data.amount
                    }
                }
            })
            triggerSavingsNotification(transaction.id)
        }

        revalidatePath("/dashboard/cash/deposit")
        revalidatePath("/mobile-siswa")
        return { success: true, transaction }
    } catch (error: any) {
        return { error: error.message }
    }
}


export async function createWithdrawal(data: {
    studentId: string,
    amount: number,
    description?: string
}) {
    const session = await auth()
    if (!session?.user) return { error: "Unauthorized" }

    try {
        const student = await prisma.student.findUnique({
            where: { id: data.studentId }
        })

        if (!student) return { error: "Siswa tidak ditemukan" }
        if ((student as any).savingsBalance < data.amount) {
            return { error: `Saldo tidak mencukupi (Saldo: Rp ${((student as any).savingsBalance || 0).toLocaleString("id-ID")})` }
        }

        const result = await prisma.$transaction([
            prisma.transaction.create({
                data: {
                    studentId: data.studentId,
                    amount: data.amount,
                    type: "OUT",
                    category: "WITHDRAWAL",
                    paymentMethod: "CASH",
                    description: data.description || "Pengambilan Tabungan",
                    status: "SUCCESS",
                    date: new Date()
                }
            }),
            prisma.student.update({
                where: { id: data.studentId },
                data: {
                    savingsBalance: {
                        decrement: data.amount
                    }
                }
            })
        ])

        const tx = result[0]
        triggerSavingsNotification(tx.id)
        revalidatePath("/dashboard/cash/deposit")
        revalidatePath("/mobile-siswa")
        return { success: true, transaction: tx }
    } catch (error: any) {
        return { error: error.message }
    }
}
