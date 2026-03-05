"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { z } from "zod"

const SupplierSchema = z.object({
    name: z.string().min(1, "Nama supplier wajib diisi"),
    contact: z.string().optional(),
    address: z.string().optional(),
    email: z.string().email().optional().or(z.literal("")),
})

const PurchaseSchema = z.object({
    supplierId: z.string().min(1, "Supplier wajib dipilih"),
    date: z.date(),
    items: z.array(z.object({
        productId: z.string(),
        quantity: z.number().min(1),
        costPrice: z.number().min(0),
    })).min(1, "Minimal satu barang harus dipilih"),
    paidAmount: z.number().min(0),
    paymentMethod: z.string().optional(),
})

export async function getSuppliers() {
    try {
        const suppliers = await prisma.supplier.findMany({
            orderBy: { name: 'asc' }
        })
        return { success: true, suppliers }
    } catch (error) {
        console.error("Failed to fetch suppliers:", error)
        return { success: false, suppliers: [] }
    }
}

export async function createSupplier(data: z.infer<typeof SupplierSchema>) {
    try {
        const validated = SupplierSchema.parse(data)
        await prisma.supplier.create({
            data: validated
        })
        revalidatePath("/dashboard/sales")
        return { success: true }
    } catch (error) {
        return { success: false, error: "Gagal membuat supplier" }
    }
}

export async function createPurchase(data: any) { // using any for raw input, then parsing
    try {
        // 1. Calculate totals
        const items = data.items
        const totalAmount = items.reduce((sum: number, item: any) => sum + (item.quantity * item.costPrice), 0)
        const paidAmount = parseFloat(data.paidAmount) || 0
        const remainingAmount = totalAmount - paidAmount
        const status = remainingAmount <= 0 ? "PAID" : (paidAmount > 0 ? "PARTIAL" : "UNPAID")

        // 2. Create Transaction
        const result = await prisma.$transaction(async (tx) => {
            // Create the purchase record
            const purchase = await tx.purchasetransaction.create({
                data: {
                    supplierId: data.supplierId,
                    date: new Date(data.date),
                    totalAmount,
                    paidAmount,
                    remainingAmount,
                    status,
                    purchasedetail: {
                        create: items.map((item: any) => ({
                            productId: item.productId,
                            quantity: parseInt(item.quantity),
                            costPrice: parseFloat(item.costPrice),
                            subtotal: parseInt(item.quantity) * parseFloat(item.costPrice)
                        }))
                    }
                }
            })

            // Update Stock
            for (const item of items) {
                const qty = parseInt(item.quantity.toString())
                await tx.product.update({
                    where: { id: item.productId },
                    data: {
                        stock: {
                            increment: qty
                        }
                    }
                })
            }

            // If there is a payment made, record it in the main Transaction log (Cash Out)
            if (paidAmount > 0) {
                await tx.transaction.create({
                    data: {
                        amount: paidAmount,
                        type: "OUT",
                        category: "PEMBELIAN_STOK",
                        description: `Pembelian stok dari supplier (Ref: ${purchase.id.substring(0, 8)})`,
                        paymentMethod: data.paymentMethod || "CASH",
                        purchasetransaction: {
                            connect: { id: purchase.id }
                        }
                    }
                })
            }

            return purchase
        })

        revalidatePath("/dashboard/sales")
        revalidatePath("/dashboard/transactions")
        revalidatePath("/dashboard/cash")
        return { success: true, data: result }
    } catch (error) {
        console.error("Purchase creation failed:", error)
        return { success: false, error: "Gagal memproses pembelian" }
    }
}
