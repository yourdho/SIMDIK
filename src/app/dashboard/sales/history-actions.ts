"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"

export async function getPurchaseHistory(params: { page?: number, search?: string }) {
    const page = params.page || 1
    const pageSize = 10
    const skip = (page - 1) * pageSize

    try {
        const [purchases, total] = await prisma.$transaction([
            prisma.purchasetransaction.findMany({
                where: {
                    supplier: {
                        name: {
                            contains: params.search
                        }
                    }
                },
                include: {
                    supplier: true,
                    purchasedetail: {
                        include: {
                            product: true
                        }
                    },
                    transaction: true
                },
                orderBy: {
                    date: 'desc'
                },
                skip,
                take: pageSize
            }),
            prisma.purchasetransaction.count({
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
        const purchase = await prisma.purchasetransaction.findUnique({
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
            await tx.purchasetransaction.update({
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
                    type: "OUT",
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

export async function getPurchaseTransactions(purchaseId: string) {
    try {
        // Find transactions where description contains the purchase ID or linked via expenseId
        const transactions = await prisma.transaction.findMany({
            where: {
                OR: [
                    { description: { contains: purchaseId.substring(0, 8) } },
                    { purchasetransaction: { id: purchaseId } }
                ]
            },
            orderBy: { date: 'desc' }
        })
        return { success: true, transactions }
    } catch (error) {
        return { success: false, error: "Gagal memuat riwayat pembayaran" }
    }
}

export async function updatePurchase(purchaseId: string, data: any) {
    try {
        const items = data.items
        const totalAmount = items.reduce((sum: number, item: any) => sum + (item.quantity * item.costPrice), 0)
        const paidAmount = parseFloat(data.paidAmount) || 0
        const remainingAmount = totalAmount - paidAmount
        const status = remainingAmount <= 0 ? "PAID" : (paidAmount > 0 ? "PARTIAL" : "UNPAID")

        await prisma.$transaction(async (tx) => {
            // 1. Restore Stock from Old Purchase Details
            const oldPurchase = await tx.purchasetransaction.findUnique({
                where: { id: purchaseId },
                include: { purchasedetail: true }
            })
            if (!oldPurchase) throw new Error("Transaksi tidak ditemukan")

            for (const detail of oldPurchase.purchasedetail) {
                await tx.product.update({
                    where: { id: detail.productId },
                    data: { stock: { decrement: detail.quantity } }
                })
            }

            // 2. Update Purchase Header
            await tx.purchasetransaction.update({
                where: { id: purchaseId },
                data: {
                    supplierId: data.supplierId,
                    date: new Date(data.date),
                    totalAmount,
                    paidAmount,
                    remainingAmount,
                    status
                }
            })

            // 3. Replace Purchase Details
            await tx.purchasedetail.deleteMany({ where: { purchaseTransactionId: purchaseId } })
            await tx.purchasedetail.createMany({
                data: items.map((item: any) => ({
                    purchaseTransactionId: purchaseId,
                    productId: item.productId,
                    quantity: parseInt(item.quantity),
                    costPrice: parseFloat(item.costPrice),
                    subtotal: parseInt(item.quantity) * parseFloat(item.costPrice)
                }))
            })

            // 4. Update Stock for New Purchase Details
            for (const item of items) {
                const qty = parseInt(item.quantity.toString())
                if (isNaN(qty)) continue;
                
                await tx.product.update({
                    where: { id: item.productId },
                    data: { stock: { increment: qty } }
                })
            }

            // 5. Update initial payment transaction ...
            // (keeping existing logic for payment updates)
            const firstTx = await tx.transaction.findFirst({
                where: {
                    purchasetransaction: { id: purchaseId },
                    category: "PEMBELIAN_STOK"
                },
                orderBy: { date: 'asc' }
            })

            if (firstTx) {
                if (paidAmount > 0) {
                    await tx.transaction.update({
                        where: { id: firstTx.id },
                        data: {
                            amount: paidAmount,
                            paymentMethod: data.paymentMethod || "CASH",
                        }
                    })
                } else {
                    await tx.transaction.delete({ where: { id: firstTx.id } })
                }
            } else if (paidAmount > 0) {
                await tx.transaction.create({
                    data: {
                        amount: paidAmount,
                        type: "OUT",
                        category: "PEMBELIAN_STOK",
                        description: `Pembelian stok dari supplier (Ref: ${purchaseId.substring(0, 8)})`,
                        paymentMethod: data.paymentMethod || "CASH",
                        purchasetransaction: { connect: { id: purchaseId } }
                    }
                })
            }
        })

        revalidatePath("/dashboard/sales")
        revalidatePath("/dashboard/transactions")
        revalidatePath("/dashboard/cash")
        return { success: true }
    } catch (error: any) {
        console.error("Update purchase error:", error)
        return { success: false, error: error.message || "Gagal memperbarui pembelian" }
    }
}

export async function deletePurchase(purchaseId: string) {
    try {
        await prisma.$transaction(async (tx) => {
            // 1. Get purchase details to restore stock
            const purchase = await tx.purchasetransaction.findUnique({
                where: { id: purchaseId },
                include: { purchasedetail: true }
            })

            if (!purchase) throw new Error("Transaksi tidak ditemukan")

            // 2. Restore Stock
            for (const detail of purchase.purchasedetail) {
                await tx.product.update({
                    where: { id: detail.productId },
                    data: { stock: { decrement: detail.quantity } }
                })
            }

            // 3. Delete Purchase Details
            await tx.purchasedetail.deleteMany({
                where: { purchaseTransactionId: purchaseId }
            })

            // 4. Delete related transactions (linked via description or relation)
            await tx.transaction.deleteMany({
                where: {
                    OR: [
                        { description: { contains: purchaseId.substring(0, 8) } },
                        { purchasetransaction: { id: purchaseId } }
                    ]
                }
            })

            // 5. Delete the purchase transaction itself
            await tx.purchasetransaction.delete({
                where: { id: purchaseId }
            })
        })

        revalidatePath("/dashboard/sales")
        revalidatePath("/dashboard/transactions")
        revalidatePath("/dashboard/cash")
        
        return { success: true }
    } catch (error: any) {
        console.error("Delete purchase error:", error)
        return { success: false, error: error.message || "Gagal menghapus transaksi" }
    }
}
