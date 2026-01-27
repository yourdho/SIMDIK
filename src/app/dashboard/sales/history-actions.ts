"use server"

import { prisma } from "@/lib/prisma"

export async function getPurchaseHistory(params: { page?: number, search?: string }) {
    const page = params.page || 1
    const pageSize = 10
    const skip = (page - 1) * pageSize

    try {
        const [purchases, total] = await prisma.$transaction([
            prisma.purchaseTransaction.findMany({
                where: {
                    supplier: {
                        name: {
                            contains: params.search
                        }
                    }
                },
                include: {
                    supplier: true,
                    details: {
                        include: {
                            product: true
                        }
                    },
                    expense: true
                },
                orderBy: {
                    date: 'desc'
                },
                skip,
                take: pageSize
            }),
            prisma.purchaseTransaction.count({
                where: {
                    supplier: {
                        name: {
                            contains: params.search
                        }
                    }
                }
            })
        ])

        return { success: true, purchases, total, totalPages: Math.ceil(total / pageSize) }
    } catch (error) {
        console.error("Failed to fetch purchase history:", error)
        return { success: false, purchases: [], total: 0, totalPages: 0 }
    }
}

export async function payPurchaseDebt(purchaseId: string, amount: number) {
    try {
        const purchase = await prisma.purchaseTransaction.findUnique({
            where: { id: purchaseId }
        })

        if (!purchase) return { success: false, error: "Transaksi tidak ditemukan" }

        const newPaidAmount = purchase.paidAmount + amount
        if (newPaidAmount > purchase.totalAmount) {
            return { success: false, error: "Jumlah pembayaran melebihi sisa hutang" }
        }

        const newRemaining = purchase.totalAmount - newPaidAmount
        const status = newRemaining <= 0 ? "PAID" : "PARTIAL"

        await prisma.$transaction(async (tx) => {
            // Update Purchase
            await tx.purchaseTransaction.update({
                where: { id: purchaseId },
                data: {
                    paidAmount: newPaidAmount,
                    remainingAmount: newRemaining,
                    status
                }
            })

            // Record Expense Transaction
            await tx.transaction.create({
                data: {
                    amount,
                    type: "EXPENSE",
                    category: "PEMBAYARAN_HUTANG",
                    description: `Pembayaran hutang supplier (Ref: ${purchase.id.substring(0, 8)})`,
                    paymentMethod: "CASH",
                    // We don't link to expenseId on purchaseTransaction heavily because it's 1-to-1 there, 
                    // but we can trace by description or add a relation table if needed.
                    // For now, simple logging.
                }
            })
        })

        return { success: true }
    } catch (error) {
        return { success: false, error: "Gagal memproses pembayaran" }
    }
}
