"use server"

import { prisma } from "@/lib/prisma"
import { z } from "zod"
import { revalidatePath } from "next/cache"
import { auth } from "@/auth"
import { GenerateBillSchema } from "@/lib/schemas"

export async function getBills({
    page = 1,
    pageSize = 10,
    search,
    status,
    month,
    year,
    classId,
    academicYearId,
    semesterId
}: {
    page?: number,
    pageSize?: number,
    search?: string,
    status?: string,
    month?: number,
    year?: number,
    classId?: string,
    academicYearId?: string,
    semesterId?: string
} = {}) {
    const session = await auth()
    const skip = (page - 1) * pageSize

    const where: any = {}

    // Auth filter
    if (session?.user?.role === "SISWA") {
        const student = await prisma.student.findUnique({
            where: { userId: session.user.id }
        })
        if (student) {
            where.studentId = student.id
        } else {
            return { bills: [], total: 0, totalPages: 0, stats: { totalAmount: 0, totalPaid: 0, totalRemaining: 0 } }
        }
    }

    // Search filter
    if (search) {
        where.OR = [
            { title: { contains: search } }, // Case insensitive usually requires mode: 'insensitive' in Postgres but sqlite/mysql vary. Prisma uses default.
            { student: { name: { contains: search } } },
            { student: { nis: { contains: search } } }
        ]
    }

    // Status filter
    if (status && status !== 'all') {
        where.status = status
    }

    // Date filter
    if (month || year) {
        const targetYear = year || new Date().getFullYear()
        const startDate = month ? new Date(targetYear, month - 1, 1) : new Date(targetYear, 0, 1)
        const endDate = month ? new Date(targetYear, month, 0, 23, 59, 59) : new Date(targetYear, 11, 31, 23, 59, 59)

        where.dueDate = {
            gte: startDate,
            lte: endDate
        }
    }

    // Academic filters
    const academicFilters: any[] = []

    if (classId && classId !== 'all') academicFilters.push({ student: { rombel: { classId } } })
    if (semesterId && semesterId !== 'all') academicFilters.push({ student: { rombel: { semesterId } } })
    if (academicYearId && academicYearId !== 'all') academicFilters.push({ student: { rombel: { semester: { academicYearId } } } })

    if (academicFilters.length > 0) {
        where.AND = academicFilters
    }

    const [bills, total, stats] = await Promise.all([
        prisma.bill.findMany({
            where,
            skip,
            take: pageSize,
            orderBy: [
                { student: { rombel: { name: 'asc' } } }, // Sort by Class (Rombel)
                { student: { name: 'asc' } },             // Sort by Student Name
                { dueDate: 'asc' }                        // Sort by Due Date (Month)
            ],
            include: {
                student: {
                    include: { rombel: true }
                }
            }
        }),
        prisma.bill.count({ where }),
        prisma.bill.aggregate({
            where,
            _sum: {
                amount: true,
                paidAmount: true
            }
        })
    ])

    return {
        bills,
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
        stats: {
            totalAmount: stats._sum.amount || 0,
            totalPaid: stats._sum.paidAmount || 0,
            totalRemaining: (stats._sum.amount || 0) - (stats._sum.paidAmount || 0)
        }
    }
}

export async function generateMonthlySPP(data: { title: string, amount: number, dueDate: Date }) {
    const students = await prisma.student.findMany({
        where: {
            academicYear: { isActive: true }
        }
    })

    if (students.length === 0) return { error: "Tidak ada siswa aktif" }

    await prisma.$transaction(
        students.map(student => prisma.bill.create({
            data: {
                studentId: student.id,
                title: data.title,
                amount: data.amount,
                type: "SPP",
                dueDate: data.dueDate,
                status: "UNPAID"
            }
        }))
    )

    revalidatePath("/dashboard/bills")
    return { success: true, count: students.length }
}

export async function payBill(billId: string, amount: number, method: string) {
    const session = await auth()
    if (!session) return { error: "Unauthorized" }

    if (amount <= 0) return { error: "Jumlah pembayaran harus lebih dari 0" }

    const bill = await prisma.bill.findUnique({
        where: { id: billId },
        include: { student: true }
    })

    if (!bill) return { error: "Tagihan tidak ditemukan" }

    if (bill.status === "PAID") return { error: "Tagihan sudah lunas" }

    const remaining = bill.amount - bill.paidAmount
    if (amount > remaining) {
        return { error: `Pembayaran melebihi sisa tagihan (Sisa: ${remaining.toLocaleString("id-ID")})` }
    }

    const newPaidAmount = bill.paidAmount + amount
    const newStatus = newPaidAmount >= bill.amount ? "PAID" : "UNPAID"

    try {
        await prisma.$transaction([
            prisma.transaction.create({
                data: {
                    billId: bill.id,
                    studentId: bill.studentId,
                    amount: amount,
                    type: "IN",
                    category: "SPP",
                    paymentMethod: method,
                    description: `Pembayaran ${bill.title} (${amount < remaining ? 'Angsuran' : 'Lunas'})`,
                    status: "SUCCESS",
                    verifiedBy: session.user?.id
                }
            }),
            prisma.bill.update({
                where: { id: billId },
                data: {
                    paidAmount: { increment: amount },
                    status: newStatus
                }
            })
        ])

        revalidatePath("/dashboard/bills")
        return { success: true }
    } catch (error) {
        console.error("Payment error:", error)
        return { error: "Gagal memproses pembayaran" }
    }
}

export async function getBillRecap({
    page = 1,
    pageSize = 10,
    search,
    month,
    year,
    classId,
    academicYearId,
    semesterId
}: {
    page?: number,
    pageSize?: number,
    search?: string,
    month?: number,
    year?: number,
    classId?: string,
    academicYearId?: string,
    semesterId?: string
} = {}) {
    const skip = (page - 1) * pageSize
    const where: any = {}

    if (search) {
        where.OR = [
            { name: { contains: search } },
            { nis: { contains: search } }
        ]
    }

    const billsWhere: any = {}
    if (month || year) {
        const targetYear = year || new Date().getFullYear()
        const startDate = month ? new Date(targetYear, month - 1, 1) : new Date(targetYear, 0, 1)
        const endDate = month ? new Date(targetYear, month, 0, 23, 59, 59) : new Date(targetYear, 11, 31, 23, 59, 59)

        billsWhere.dueDate = {
            gte: startDate,
            lte: endDate
        }

        // Only return students that have bills in this period
        where.bills = {
            some: billsWhere
        }
    }

    // Academic filters for students
    if (classId && classId !== 'all') where.rombel = { ...where.rombel, classId }
    if (semesterId && semesterId !== 'all') where.rombel = { ...where.rombel, semesterId }
    if (academicYearId && academicYearId !== 'all') where.rombel = {
        ...where.rombel,
        semester: { ...where.rombel?.semester, academicYearId }
    }

    const [students, total] = await Promise.all([
        prisma.student.findMany({
            where,
            take: pageSize,
            skip,
            orderBy: { name: 'asc' },
            include: {
                rombel: {
                    include: {
                        homeroomTeacher: true
                    }
                },
                bills: {
                    where: billsWhere,
                    orderBy: { dueDate: 'asc' }
                }
            }
        }),
        prisma.student.count({ where })
    ])

    const recap = students.map(student => {
        const totalAmount = student.bills.reduce((sum, b) => sum + b.amount, 0)
        const totalPaid = student.bills.reduce((sum, b) => sum + b.paidAmount, 0)
        const totalRemaining = totalAmount - totalPaid

        // Filter unpaid bills
        const unpaidBills = student.bills.filter(b => b.status !== 'PAID')
        const unpaidTitles = unpaidBills.map(b => b.title)

        // Check overdue
        const overdueCount = unpaidBills.filter(b => b.dueDate < new Date()).length

        return {
            student,
            totalAmount,
            totalPaid,
            totalRemaining,
            unpaidTitles,
            overdueCount,
            hasOverdue: overdueCount > 0
        }
    })

    // Calculate global stats for the current filter
    const statsWhere: any = { ...billsWhere }
    if (search) {
        statsWhere.student = {
            OR: [
                { name: { contains: search } },
                { nis: { contains: search } }
            ]
        }
    }

    const stats_agg = await prisma.bill.aggregate({
        where: statsWhere,
        _sum: {
            amount: true,
            paidAmount: true
        }
    })

    return {
        recap,
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
        stats: {
            totalAmount: stats_agg._sum.amount || 0,
            totalPaid: stats_agg._sum.paidAmount || 0,
            totalRemaining: (stats_agg._sum.amount || 0) - (stats_agg._sum.paidAmount || 0)
        }
    }
}
