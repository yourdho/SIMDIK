"use server"

import { prisma } from "@/lib/prisma"
import { z } from "zod"
import { revalidatePath } from "next/cache"
import { TransactionSchema, TransactionCategorySchema } from "@/lib/schemas"
import { triggerSavingsNotification } from "@/lib/whatsapp"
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
            { student: { name: { contains: search } } },
            { student: { nis: { contains: search } } }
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
    try {
        const result = await prisma.$transaction(async (tx) => {
            const transactionData: any = {
                amount: data.amount,
                type: data.type,
                category: data.category,
                categoryId: data.categoryId,
                description: data.description,
                paymentMethod: data.paymentMethod,
                studentId: data.studentId === "null" || !data.studentId ? null : data.studentId,
                proofImage: data.proofImage,
                referenceNumber: data.referenceNumber,
                status: "SUCCESS"
            }

            const newTrx = await (tx as any).transaction.create({
                data: transactionData
            })

            // Update student balance if it's a successful deposit
            const category = data.category?.toUpperCase() || ""
            const isDeposit = ["DEPOSIT", "TOPUP", "TABUNGAN", "SIMPANAN"].includes(category) || 
                             category.startsWith("DEPOSIT") || 
                             category.startsWith("TABUNGAN") || 
                             category.startsWith("SIMPANAN")

            if (category === "PURE_SAVINGS" && transactionData.studentId) {
                await tx.student.update({
                    where: { id: transactionData.studentId },
                    data: {
                        pureSavingsBalance: {
                            increment: data.amount
                        }
                    }
                })
                await (tx as any).pure_savings_transaction.create({
                    data: {
                        studentId: transactionData.studentId,
                        amount: data.amount,
                        type: "DEPOSIT",
                        description: data.description || "Setoran Tabungan Murni (Mobile)",
                        date: new Date()
                    }
                })
            } else if (isDeposit && transactionData.studentId) {
                await tx.student.update({
                    where: { id: transactionData.studentId },
                    data: {
                        savingsBalance: {
                            increment: data.amount
                        }
                    }
                })
            }

            return newTrx
        })

        // Trigger WA Notification
        if (result.studentId) {
            triggerSavingsNotification(result.id)
        }

        revalidatePath("/dashboard/transactions")
        revalidatePath("/dashboard/cash/deposit")
        revalidatePath("/mobile-siswa")
        return { success: true }
    } catch (e: any) {
        console.error("Create Transaction Error:", e)
        return { error: "Gagal membuat transaksi: " + e.message }
    }
}

export async function updateTransaction(id: string, data: z.infer<typeof TransactionSchema>) {
    try {
        console.log("Updating transaction:", id, data)
        await (prisma as any).transaction.update({
            where: { id },
            data: {
                amount: data.amount,
                type: data.type,
                category: data.category,
                categoryId: data.categoryId,
                description: data.description,
                paymentMethod: data.paymentMethod,
                studentId: data.studentId === "null" || !data.studentId ? null : data.studentId,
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

export async function verifyTransaction(id: string) {
    try {
        const transaction = await (prisma as any).transaction.findUnique({
            where: { id },
            include: { student: true }
        })

        if (!transaction) return { error: "Transaksi tidak ditemukan" }
        if (transaction.status === "SUCCESS") return { error: "Transaksi sudah sukses" }

        await prisma.$transaction(async (tx) => {
            // 1. Update Transaction Status
            await (tx as any).transaction.update({
                where: { id },
                data: { status: "SUCCESS" }
            })

            // 2. If Deposit / Topup, update student balance
            const category = transaction.category?.toUpperCase() || ""
            const isDeposit = ["DEPOSIT", "TOPUP", "TABUNGAN", "SIMPANAN"].includes(category) || 
                             category.startsWith("DEPOSIT") || 
                             category.startsWith("TABUNGAN") || 
                             category.startsWith("SIMPANAN")

            if (category === "PURE_SAVINGS" && transaction.studentId) {
                const isWithdrawal = transaction.type === "OUT"
                await tx.student.update({
                    where: { id: transaction.studentId },
                    data: {
                        pureSavingsBalance: {
                            increment: isWithdrawal ? -transaction.amount : transaction.amount
                        }
                    }
                })
                await (tx as any).pure_savings_transaction.create({
                    data: {
                        studentId: transaction.studentId,
                        amount: transaction.amount,
                        type: isWithdrawal ? "WITHDRAWAL" : "DEPOSIT",
                        description: transaction.description || `${isWithdrawal ? 'Penarikan' : 'Setoran'} Tabungan Murni (Mobile - Verified)`,
                        date: new Date()
                    }
                })
            } else if (isDeposit && transaction.studentId) {
                await tx.student.update({
                    where: { id: transaction.studentId },
                    data: {
                        savingsBalance: {
                            increment: transaction.amount
                        }
                    }
                })
            }

            // 3. If Bill Payment, update bill status and paidAmount
            if (transaction.billId) {
                const bill = await tx.bill.findUnique({
                    where: { id: transaction.billId }
                })
                if (bill) {
                    const newPaidAmount = bill.paidAmount + transaction.amount
                    const newStatus = newPaidAmount >= bill.amount ? "PAID" : "PARTIAL"
                    await tx.bill.update({
                        where: { id: bill.id },
                        data: {
                            paidAmount: { increment: transaction.amount },
                            status: newStatus
                        }
                    })
                }
            }
        })

        triggerSavingsNotification(id)

        revalidatePath("/dashboard/transactions")
        revalidatePath("/dashboard/cash/deposit")
        revalidatePath("/mobile-siswa")
        
        return { success: true }
    } catch (e: any) {
        console.error("Verify Transaction Error:", e)
        return { error: "Gagal memverifikasi transaksi: " + e.message }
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
// --- Transaction Category Actions ---
export async function getTransactionCategories() {
    return await (prisma as any).transactioncategory.findMany({
        select: { id: true, name: true },
        orderBy: { name: 'asc' }
    })
}

export async function createTransactionCategory(data: z.infer<typeof TransactionCategorySchema>) {
    try {
        await (prisma as any).transactioncategory.create({ data })
        revalidatePath("/dashboard/transactions")
        revalidatePath("/dashboard/master")
        return { success: true }
    } catch (e: any) {
        return { success: false, error: "Gagal membuat kategori: " + (e.message || "Unknown error") }
    }
}

export async function updateTransactionCategory(id: string, data: z.infer<typeof TransactionCategorySchema>) {
    try {
        await (prisma as any).transactioncategory.update({ where: { id }, data })
        revalidatePath("/dashboard/transactions")
        revalidatePath("/dashboard/master")
        return { success: true }
    } catch (e: any) {
        return { success: false, error: "Gagal mengupdate kategori: " + (e.message || "Unknown error") }
    }
}

export async function deleteTransactionCategory(id: string) {
    try {
        await (prisma as any).transactioncategory.delete({ where: { id } })
        revalidatePath("/dashboard/transactions")
        revalidatePath("/dashboard/master")
        return { success: true }
    } catch (e: any) {
        return { error: "Gagal menghapus kategori. Pastikan tidak ada transaksi terkait." }
    }
}
