"use server"

import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { revalidatePath } from "next/cache"

export async function getSavingsTransactions() {
    return await prisma.pure_savings_transaction.findMany({
        include: {
            student: {
                select: {
                    id: true,
                    name: true,
                    nis: true,
                    rombel: { select: { name: true } }
                }
            }
        },
        orderBy: {
            createdAt: 'desc'
        }
    })
}

export async function createSavingsTransaction(data: {
    studentId: string,
    amount: number,
    type: "DEPOSIT" | "WITHDRAWAL",
    description?: string
}) {
    const session = await auth()
    if (!session?.user) return { error: "Unauthorized" }

    try {
        const student = await prisma.student.findUnique({
            where: { id: data.studentId }
        })

        if (!student) return { error: "Siswa tidak ditemukan" }

        if (data.type === "WITHDRAWAL" && student.pureSavingsBalance < data.amount) {
            return { error: `Saldo tidak mencukupi (Saldo: Rp ${student.pureSavingsBalance.toLocaleString("id-ID")})` }
        }

        const result = await prisma.$transaction([
            prisma.pure_savings_transaction.create({
                data: {
                    studentId: data.studentId,
                    amount: data.amount,
                    type: data.type,
                    description: data.description || (data.type === "DEPOSIT" ? "Setoran Tabungan" : "Penarikan Tabungan"),
                    date: new Date()
                }
            }),
            prisma.student.update({
                where: { id: data.studentId },
                data: {
                    pureSavingsBalance: {
                        increment: data.type === "DEPOSIT" ? data.amount : -data.amount
                    }
                }
            })
        ])

        revalidatePath("/dashboard/cash/savings")
        return { success: true, transaction: result[0] }
    } catch (error: any) {
        console.error("Savings Transaction Error:", error)
        return { error: error.message }
    }
}
