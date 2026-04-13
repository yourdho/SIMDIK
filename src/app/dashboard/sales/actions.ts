"use server"

import { prisma } from "@/lib/prisma"
import { z } from "zod"
import { revalidatePath } from "next/cache"
import { ProductSchema, SaleSchema } from "@/lib/schemas"
import { triggerSaleNotification } from "@/lib/whatsapp"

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
                    description: data.paymentMethod === "SAVINGS" ? `Belanja Kantin via Dompet Siswa` : `Penjualan Item: ${customerDisplay}`,
                    paymentMethod: data.paymentMethod,
                    studentId: data.studentId === "null" || !data.studentId ? null : data.studentId,
                    saleId: newSale.id,
                    status: "SUCCESS"
                }
            })

            // 4. Handle Savings Balance deduction if payment method is SAVINGS
            if (data.paymentMethod === "SAVINGS" && data.studentId && data.studentId !== "null") {
                const studentData = await tx.student.findUnique({
                    where: { id: data.studentId },
                    select: { savingsBalance: true }
                })

                if (!studentData) throw new Error("Siswa tidak ditemukan")
                if (studentData.savingsBalance < totalAmount) {
                    throw new Error(`Saldo dompet siswa tidak mencukupi (Saldo: Rp ${studentData.savingsBalance.toLocaleString()})`)
                }

                await tx.student.update({
                    where: { id: data.studentId },
                    data: { savingsBalance: { decrement: totalAmount } }
                })
            }

            return newSale
        })

        // Trigger WA Notification (Outside transaction to avoid blocking)
        if (sale.studentId) {
            triggerSaleNotification(sale.id)
        }

        revalidatePath("/dashboard/sales")
        revalidatePath("/dashboard/transactions")
        revalidatePath("/dashboard/cash")
        revalidatePath("/mobile-siswa")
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

            // 2b. Restore Savings Balance if payment was SAVINGS
            if (sale.paymentMethod === "SAVINGS" && sale.studentId) {
                await tx.student.update({
                    where: { id: sale.studentId },
                    data: { savingsBalance: { increment: Number(sale.totalAmount) } }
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
        revalidatePath("/mobile-siswa")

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

            // 6b. Handle Savings Balance Update
            // If old was SAVINGS, restore it first
            if (oldSale.paymentMethod === "SAVINGS" && oldSale.studentId) {
                await tx.student.update({
                    where: { id: oldSale.studentId },
                    data: { savingsBalance: { increment: Number(oldSale.totalAmount) } }
                })
            }

            // If new is SAVINGS, deduct it
            if (data.paymentMethod === "SAVINGS" && data.studentId && data.studentId !== "null") {
                const sData = await tx.student.findUnique({
                    where: { id: data.studentId },
                    select: { savingsBalance: true }
                })
                if (!sData) throw new Error("Siswa tidak ditemukan")
                if (sData.savingsBalance < totalAmount) {
                    throw new Error(`Saldo dompet siswa tidak mencukupi (Saldo: Rp ${sData.savingsBalance.toLocaleString()})`)
                }

                await tx.student.update({
                    where: { id: data.studentId },
                    data: { savingsBalance: { decrement: totalAmount } }
                })
            }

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
                    description: data.paymentMethod === "SAVINGS" ? `Belanja Kantin via Dompet Siswa` : `Penjualan Item: ${customerDisplay}`,
                    paymentMethod: data.paymentMethod,
                    studentId: data.studentId === "null" || !data.studentId ? null : data.studentId,
                }
            })
        })

        revalidatePath("/dashboard/sales")
        revalidatePath("/dashboard/transactions")
        revalidatePath("/dashboard/cash")
        revalidatePath("/mobile-siswa")
        return { success: true }
    } catch (error: any) {
        console.error("Update sale error:", error)
        return { error: `Gagal memperbarui penjualan: ${error.message}` }
    }
}
export async function getCanteenReport(dateRange?: { from: Date; to: Date }) {
    const where: any = {}
    if (dateRange?.from && dateRange?.to) {
        where.createdAt = {
            gte: dateRange.from,
            lte: dateRange.to
        }
    }

    const [salesRaw, topProductsRaw, paymentBreakdownRaw] = await Promise.all([
        prisma.sale.findMany({
            where,
            include: { 
                student: true,
                saledetail: {
                    include: { product: true }
                }
            }
        }),
        prisma.saledetail.groupBy({
            by: ['productId'],
            where: {
                sale: where
            },
            _sum: {
                quantity: true,
                subtotal: true
            },
            orderBy: {
                _sum: {
                    quantity: 'desc'
                }
            },
            take: 5
        }),
        prisma.sale.groupBy({
            by: ['paymentMethod'],
            where,
            _sum: {
                totalAmount: true
            },
            _count: {
                id: true
            }
        })
    ])

    // Get product names for top products
    const productIds = topProductsRaw.map(p => p.productId)
    const products = await prisma.product.findMany({
        where: { id: { in: productIds } }
    })

    const topProducts = topProductsRaw.map(p => ({
        name: products.find(prod => prod.id === p.productId)?.name || "Unknown",
        quantity: p._sum.quantity || 0,
        total: p._sum.subtotal || 0
    }))

    const totalIncome = salesRaw.reduce((acc, s) => acc + Number(s.totalAmount), 0)
    const totalTransactions = salesRaw.length

    // Calculate Profit
    const totalProfit = salesRaw.reduce((acc, s) => {
        const saleProfit = s.saledetail.reduce((subAcc, detail) => {
            const purchasePrice = (detail.product as any)?.purchasePrice || 0
            return subAcc + ((detail.price - purchasePrice) * detail.quantity)
        }, 0)
        return acc + saleProfit
    }, 0)

    return {
        totalIncome,
        totalProfit,
        totalTransactions,
        topProducts,
        paymentBreakdown: paymentBreakdownRaw.map(p => ({
            method: p.paymentMethod,
            amount: p._sum.totalAmount || 0,
            count: p._count.id || 0
        })),
        allSales: salesRaw.map(s => ({
            id: s.id,
            customer: s.student?.name || s.customerName || "Umum",
            amount: s.totalAmount,
            date: s.createdAt,
            method: s.paymentMethod
        }))
    }
}
