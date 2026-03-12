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
                saledetail: { include: { product: true } }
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
                    saledetail: {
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

            // 3. Create Transaction (Default category: "Kantin")
            const student = data.studentId && data.studentId !== "null"
                ? await tx.student.findUnique({ where: { id: data.studentId } })
                : null

            const customerDisplay = student ? student.name : (data.customerName || "Umum")

            // Find or create "Kantin" category
            const txAny = tx as any
            let category = await txAny.transactioncategory.findUnique({ 
                where: { name: "Kantin" },
                select: { id: true, name: true }
            })
            if (!category) {
                category = await txAny.transactioncategory.create({
                    data: { name: "Kantin" },
                    select: { id: true, name: true }
                })
            }

            await (tx as any).transaction.create({
                data: {
                    amount: totalAmount,
                    type: "IN",
                    category: "Kantin",
                    categoryId: category.id,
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
        revalidatePath("/dashboard/cash")
        return { success: true, saleId: sale.id }
    } catch (error: any) {
        console.error("Sale error detailed:", error)
        return { error: `Gagal memproses penjualan: ${error.message || "Pastikan stok mencukupi dan data valid."}` }
    }
}

export async function deleteSale(saleId: string) {
    try {
        await prisma.$transaction(async (tx) => {
            // 1. Get sale details to restore stock
            const sale = await tx.sale.findUnique({
                where: { id: saleId },
                include: { saledetail: true }
            })

            if (!sale) throw new Error("Data penjualan tidak ditemukan")

            // 2. Restore Stock (Increment back because it was a sale)
            for (const detail of sale.saledetail) {
                await tx.product.update({
                    where: { id: detail.productId },
                    data: { stock: { increment: detail.quantity } }
                })
            }

            // 3. Delete related transaction record first (due to FK constraints if any, though here it's 1-1)
            await tx.transaction.deleteMany({
                where: { saleId: saleId }
            })

            // 4. Delete Sale Details
            await tx.saledetail.deleteMany({
                where: { saleId: saleId }
            })

            // 5. Delete Sale record
            await tx.sale.delete({
                where: { id: saleId }
            })
        })

        revalidatePath("/dashboard/sales")
        revalidatePath("/dashboard/transactions")
        revalidatePath("/dashboard/cash")

        return { success: true }
    } catch (error: any) {
        console.error("Delete sale error:", error)
        return { success: false, error: error.message || "Gagal menghapus data penjualan" }
    }
}

export async function updateSale(saleId: string, data: z.infer<typeof SaleSchema>) {
    const totalAmount = data.items.reduce((acc, item) => acc + (item.quantity * item.price), 0)

    try {
        await prisma.$transaction(async (tx) => {
            // 1. Get old sale to restore stock
            const oldSale = await tx.sale.findUnique({
                where: { id: saleId },
                include: { saledetail: true }
            })

            if (!oldSale) throw new Error("Data penjualan tidak ditemukan")

            // 2. Restore Old Stock
            for (const detail of oldSale.saledetail) {
                await tx.product.update({
                    where: { id: detail.productId },
                    data: { stock: { increment: detail.quantity } }
                })
            }

            // 3. Update Sale Header
            await tx.sale.update({
                where: { id: saleId },
                data: {
                    studentId: data.studentId === "null" || !data.studentId ? null : data.studentId,
                    customerName: data.customerName,
                    totalAmount,
                    paymentMethod: data.paymentMethod,
                }
            })

            // 4. Replace Sale Details
            await tx.saledetail.deleteMany({ where: { saleId } })
            await tx.saledetail.createMany({
                data: data.items.map(item => ({
                    saleId,
                    productId: item.productId,
                    quantity: item.quantity,
                    price: item.price,
                    subtotal: item.quantity * item.price
                }))
            })

            // 5. Deduct New Stock
            for (const item of data.items) {
                const qty = parseInt(item.quantity.toString())
                await tx.product.update({
                    where: { id: item.productId },
                    data: { stock: { decrement: qty } }
                })
            }

            // 6. Update Related Transaction
            const student = data.studentId && data.studentId !== "null"
                ? await tx.student.findUnique({ where: { id: data.studentId } })
                : null
            const customerDisplay = student ? student.name : (data.customerName || "Umum")

            // Find or create "Kantin" category
            const txAny = tx as any
            let category = await txAny.transactioncategory.findUnique({ 
                where: { name: "Kantin" },
                select: { id: true, name: true }
            })
            if (!category) {
                category = await txAny.transactioncategory.create({
                    data: { name: "Kantin" },
                    select: { id: true, name: true }
                })
            }

            await txAny.transaction.updateMany({
                where: { saleId: saleId },
                data: {
                    amount: totalAmount,
                    category: "Kantin",
                    categoryId: category.id,
                    description: `Penjualan Item: ${customerDisplay}`,
                    paymentMethod: data.paymentMethod,
                    studentId: data.studentId === "null" || !data.studentId ? null : data.studentId,
                }
            })
        })

        revalidatePath("/dashboard/sales")
        revalidatePath("/dashboard/transactions")
        revalidatePath("/dashboard/cash")
        return { success: true }
    } catch (error: any) {
        console.error("Update sale error:", error)
        return { error: `Gagal memperbarui penjualan: ${error.message}` }
    }
}
