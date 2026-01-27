"use server"

import { prisma } from "@/lib/prisma"
import { z } from "zod"
import { revalidatePath } from "next/cache"
import { ProductSchema, SaleSchema } from "@/lib/schemas"

// --- Products ---

export async function getProducts() {
    return await prisma.product.findMany({
        orderBy: { name: 'asc' }
    })
}

export async function createProduct(data: z.infer<typeof ProductSchema>) {
    try {
        await prisma.product.create({
            data
        })
        revalidatePath("/dashboard/sales")
        return { success: true }
    } catch (error: any) {
        console.error("Create product error:", error)
        return { error: `Gagal menambah produk: ${error.message}` }
    }
}

export async function updateProduct(id: string, data: z.infer<typeof ProductSchema>) {
    try {
        await prisma.product.update({
            where: { id },
            data
        })
        revalidatePath("/dashboard/sales")
        return { success: true }
    } catch (error: any) {
        return { error: `Gagal mengubah produk: ${error.message}` }
    }
}

export async function deleteProduct(id: string) {
    try {
        await prisma.product.delete({
            where: { id }
        })
        revalidatePath("/dashboard/sales")
        return { success: true }
    } catch (error: any) {
        return { error: "Gagal menghapus produk. Mungkin produk sudah digunakan dalam transaksi." }
    }
}

// --- Sales ---

export async function getSales({ page = 1, pageSize = 10 } = {}) {
    const skip = (page - 1) * pageSize
    const [sales, total] = await Promise.all([
        prisma.sale.findMany({
            skip,
            take: pageSize,
            orderBy: { createdAt: 'desc' },
            include: {
                student: { include: { rombel: true } },
                details: { include: { product: true } }
            }
        }),
        prisma.sale.count()
    ])

    return {
        sales,
        total,
        totalPages: Math.ceil(total / pageSize),
        page
    }
}

export async function createSale(data: z.infer<typeof SaleSchema>) {
    const totalAmount = data.items.reduce((acc, item) => acc + (item.quantity * item.price), 0)

    try {
        const sale = await prisma.$transaction(async (tx) => {
            // 1. Create Sale
            const newSale = await tx.sale.create({
                data: {
                    studentId: data.studentId === "null" || !data.studentId ? null : data.studentId,
                    customerName: data.customerName,
                    totalAmount,
                    paymentMethod: data.paymentMethod,
                    details: {
                        create: data.items.map(item => ({
                            productId: item.productId,
                            quantity: item.quantity,
                            price: item.price,
                            subtotal: item.quantity * item.price
                        }))
                    }
                }
            })

            // 2. Reduce Stock
            for (const item of data.items) {
                await tx.product.update({
                    where: { id: item.productId },
                    data: { stock: { decrement: item.quantity } }
                })
            }

            // 3. Create Transaction (User request: specific category "SERAGAM" for all sales)
            const student = data.studentId && data.studentId !== "null"
                ? await tx.student.findUnique({ where: { id: data.studentId } })
                : null

            const customerDisplay = student ? student.name : (data.customerName || "Umum")

            await tx.transaction.create({
                data: {
                    amount: totalAmount,
                    type: "IN",
                    category: "SERAGAM",
                    description: `Penjualan Item: ${customerDisplay}`,
                    paymentMethod: data.paymentMethod,
                    studentId: data.studentId === "null" || !data.studentId ? null : data.studentId,
                    saleId: newSale.id,
                    status: "SUCCESS"
                }
            })

            return newSale
        })

        revalidatePath("/dashboard/sales")
        revalidatePath("/dashboard/transactions")
        return { success: true, saleId: sale.id }
    } catch (error: any) {
        console.error("Sale error detailed:", error)
        return { error: `Gagal memproses penjualan: ${error.message || "Pastikan stok mencukupi dan data valid."}` }
    }
}
