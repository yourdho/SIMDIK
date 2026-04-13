"use server"

import { prisma } from "@/lib/prisma"
import { z } from "zod"
import { revalidatePath } from "next/cache"
import { auth } from "@/auth"
import { GenerateBillSchema, BillSchema } from "@/lib/schemas"
import { triggerBillDueNotification } from "@/lib/whatsapp"

export async function getBills({
    page = 1,
    pageSize = 10,
    search,
    status,
    month,
    year,
    classId,
    academicYearId,
    semesterId,
    rombelId,
    teacherId,
    period,
    startDate,
    endDate,
    dueFilter
}: {
    page?: number,
    pageSize?: number,
    search?: string,
    status?: string,
    month?: number,
    year?: number,
    classId?: string,
    academicYearId?: string,
    semesterId?: string,
    rombelId?: string,
    teacherId?: string,
    period?: string,
    startDate?: Date,
    endDate?: Date,
    dueFilter?: string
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

    // Date/Period filter
    if (period && period !== 'all' && period !== 'custom') {
        const now = new Date()
        let sDate = new Date()
        let eDate = new Date()

        if (period === 'today') {
            sDate = new Date(now.setHours(0, 0, 0, 0))
            eDate = new Date(now.setHours(23, 59, 59, 999))
        } else if (period === 'this_week') {
            const first = now.getDate() - now.getDay()
            sDate = new Date(now.setDate(first))
            sDate.setHours(0, 0, 0, 0)
            eDate = new Date(now.setDate(first + 6))
            eDate.setHours(23, 59, 59, 999)
        } else if (period === 'this_month') {
            sDate = new Date(now.getFullYear(), now.getMonth(), 1)
            eDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59)
        } else if (period === 'this_year') {
            sDate = new Date(now.getFullYear(), 0, 1)
            eDate = new Date(now.getFullYear(), 11, 31, 23, 59, 59)
        }

        where.dueDate = {
            gte: sDate,
            lte: eDate
        }
    } else if (startDate || endDate) {
        where.dueDate = {}
        if (startDate) where.dueDate.gte = new Date(startDate)
        if (endDate) where.dueDate.lte = new Date(endDate)
    } else if (month || year) {
        const targetYear = year || new Date().getFullYear()
        const sDate = month ? new Date(targetYear, month - 1, 1) : new Date(targetYear, 0, 1)
        const eDate = month ? new Date(targetYear, month, 0, 23, 59, 59) : new Date(targetYear, 11, 31, 23, 59, 59)

        where.dueDate = {
            gte: sDate,
            lte: eDate
        }
    }

    // Due Filter (Jatuh Tempo)
    if (dueFilter && dueFilter !== 'all') {
        const now = new Date()
        if (dueFilter === 'overdue') {
            where.dueDate = { ...where.dueDate, lt: now }
            where.status = { not: 'PAID' }
        } else if (dueFilter === 'today') {
            const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0)
            const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59)
            where.dueDate = { ...where.dueDate, gte: startOfDay, lte: endOfDay }
        } else if (dueFilter === 'this_week') {
            const dayOfWeek = now.getDay()
            const startOfWeek = new Date(now)
            startOfWeek.setDate(now.getDate() - dayOfWeek)
            startOfWeek.setHours(0, 0, 0, 0)
            const endOfWeek = new Date(startOfWeek)
            endOfWeek.setDate(startOfWeek.getDate() + 6)
            endOfWeek.setHours(23, 59, 59, 999)
            where.dueDate = { ...where.dueDate, gte: startOfWeek, lte: endOfWeek }
        } else if (dueFilter === 'this_month') {
            const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
            const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59)
            where.dueDate = { ...where.dueDate, gte: startOfMonth, lte: endOfMonth }
        }
    }

    // Academic filters
    const academicFilters: any[] = []

    if (classId && classId !== 'all') academicFilters.push({ student: { rombel: { classId } } })
    if (rombelId && rombelId !== 'all') academicFilters.push({ student: { rombelId } })
    if (teacherId && teacherId !== 'all') academicFilters.push({ student: { rombel: { homeroomTeacher: { userId: teacherId } } } })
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

export async function getSchoolProfile() {
    return await prisma.schoolprofile.findFirst()
}

export async function generateBills(data: { title: string, amount: number, dueDate: Date, rombelId?: string, studentId?: string, type: string }) {
    const where: any = {
        academicyear: { isActive: true }
    }

    if (data.studentId && data.studentId !== 'all') {
        where.id = data.studentId
    } else if (data.rombelId && data.rombelId !== 'all') {
        where.rombelId = data.rombelId
    }

    const [activeSemester, students] = await Promise.all([
        prisma.semester.findFirst({ where: { isActive: true } }),
        prisma.student.findMany({ where })
    ])

    if (students.length === 0) return { error: "Tidak ada siswa aktif" }

    await prisma.$transaction(
        students.map(student => prisma.bill.create({
            data: {
                studentId: student.id,
                semesterId: activeSemester?.id || null,
                title: data.title,
                amount: data.amount,
                type: data.type,
                dueDate: data.dueDate,
                status: "UNPAID"
            }
        }))
    )

    revalidatePath("/dashboard/bills")
    return { success: true, count: students.length }
}

export async function payBill(billId: string, amount: number, method: string, proofImage: string | null = null, ziswafAmount: number = 0, ziswafType: string = "FIXED") {
    const session = await auth()
    if (!session) return { error: "Unauthorized" }

    if (amount <= 0) return { error: "Jumlah pembayaran harus lebih dari 0" }

    const bill = await prisma.bill.findUnique({
        where: { id: billId },
        include: { student: true }
    })

    if (!bill) return { error: "Tagihan tidak ditemukan" }

    // Ownership check for students
    if (session.user.role === "SISWA") {
        const student = await prisma.student.findUnique({
            where: { userId: session.user.id }
        })
        if (!student || bill.studentId !== student.id) {
            return { error: "Anda tidak berwenang membayar tagihan ini" }
        }
    }

    if (bill.status === "PAID") return { error: "Tagihan sudah lunas" }

    const remaining = bill.amount - bill.paidAmount
    if (amount > remaining) {
        return { error: `Pembayaran melebihi sisa tagihan (Sisa: ${remaining.toLocaleString("id-ID")})` }
    }

    const newPaidAmount = bill.paidAmount + amount
    const newStatus = newPaidAmount >= bill.amount ? "PAID" : "UNPAID"

    try {
        await prisma.$transaction(async (tx) => {
            // If paying with Deposit, check and update balance first
            // If paying with Deposit or Pure Savings, check and update balance first
            if (method === "DEPOSIT" || method === "PURE_SAVINGS") {
                const student = await tx.student.findUnique({
                    where: { id: bill.studentId }
                })
                if (!student) throw new Error("Profil siswa tidak ditemukan")
                
                const profile = await (tx as any).schoolprofile.findFirst()
                const feeConfig = (profile as any)?.adminFee || 0
                const feeType = (profile as any)?.adminFeeType || "FIXED"
                const ADMIN_FEE = method === "PURE_SAVINGS" ? (feeType === "PERCENTAGE" ? (amount * (feeConfig / 100)) : feeConfig) : 0
                
                const currentBalance = method === "DEPOSIT" ? student.savingsBalance : student.pureSavingsBalance
                const calculatedZiswaf = ziswafType === "PERCENTAGE" ? (amount * (ziswafAmount / 100)) : ziswafAmount
                const totalDeduction = amount + ADMIN_FEE + calculatedZiswaf

                if (currentBalance < totalDeduction) {
                    throw new Error(`Saldo ${method === "DEPOSIT" ? "dompet" : "tabungan"} tidak mencukupi (Diperlukan Rp ${totalDeduction.toLocaleString("id-ID")}${ADMIN_FEE > 0 ? ` termasuk Admin Rp ${ADMIN_FEE.toLocaleString("id-ID")}` : ''}${calculatedZiswaf > 0 ? ` + Infaq Rp ${calculatedZiswaf.toLocaleString("id-ID")}` : ''})`)
                }

                await tx.student.update({
                    where: { id: student.id },
                    data: {
                        [method === "DEPOSIT" ? "savingsBalance" : "pureSavingsBalance"]: { decrement: totalDeduction }
                    }
                })

                // If PURE_SAVINGS, record it in its own history
                if (method === "PURE_SAVINGS") {
                    const entries = [
                        {
                            studentId: student.id,
                            amount: amount,
                            type: "WITHDRAWAL",
                            description: `Bayar Tagihan: ${bill.title}`,
                            date: new Date()
                        }
                    ]
                    if (ADMIN_FEE > 0) {
                        entries.push({
                            studentId: student.id,
                            amount: ADMIN_FEE,
                            type: "WITHDRAWAL",
                            description: `Biaya Admin (Bayar Tagihan: ${bill.title})`,
                            date: new Date()
                        })
                    }
                    if (calculatedZiswaf > 0) {
                        entries.push({
                            studentId: student.id,
                            amount: calculatedZiswaf,
                            type: "WITHDRAWAL",
                            description: `Infaq (Bayar Tagihan: ${bill.title})`,
                            date: new Date()
                        })
                    }
                    await (tx as any).pure_savings_transaction.createMany({
                        data: entries
                    })
                }

                // Create Ziswaf transaction if any
                if (calculatedZiswaf > 0) {
                    await (tx as any).ziswafTransaction.create({
                        data: {
                            studentId: student.id,
                            amount: calculatedZiswaf,
                            category: "INFAK",
                            paymentMethod: method,
                            description: `Infaq melalui Pembayaran ${bill.title}`,
                            status: "SUCCESS",
                            date: new Date()
                        }
                    })
                }
            }

            // 1. Create Transaction (Pending Approval)
            await (tx as any).transaction.create({
                data: {
                    billId: bill.id,
                    studentId: bill.studentId,
                    amount: amount,
                    type: "IN",
                    category: bill.type,
                    paymentMethod: method,
                    description: `Pembayaran ${bill.title} via ${method} (${amount < remaining ? 'Angsuran' : 'Lunas'})`,
                    status: "PENDING",
                    proofImage: proofImage
                }
            })
        })

        revalidatePath("/dashboard/bills")
        revalidatePath("/dashboard/transactions")
        revalidatePath("/mobile-siswa")
        return { success: true, message: "Pembayaran telah diajukan dan menunggu verifikasi admin." }
    } catch (error: any) {
        console.error("Payment error:", error)
        return { error: error.message || "Gagal memproses pembayaran" }
    }
}

export async function getBillTransactions(billId: string) {
    try {
        const transactions = await prisma.transaction.findMany({
            where: { billId },
            orderBy: { date: 'desc' },
            include: {
                student: true
            }
        })
        return { transactions }
    } catch (error) {
        console.error("Error fetching bill transactions:", error)
        return { error: "Gagal memuat riwayat pembayaran" }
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
    semesterId,
    rombelId,
    teacherId,
    period,
    startDate,
    endDate,
    dueFilter
}: {
    page?: number,
    pageSize?: number,
    search?: string,
    month?: number,
    year?: number,
    classId?: string,
    academicYearId?: string,
    semesterId?: string,
    rombelId?: string,
    teacherId?: string,
    period?: string,
    startDate?: Date,
    endDate?: Date,
    dueFilter?: string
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
    if (period && period !== 'all' && period !== 'custom') {
        const now = new Date()
        let sDate = new Date()
        let eDate = new Date()

        if (period === 'today') {
            sDate = new Date(now.setHours(0, 0, 0, 0))
            eDate = new Date(now.setHours(23, 59, 59, 999))
        } else if (period === 'this_week') {
            const first = now.getDate() - now.getDay()
            sDate = new Date(now.setDate(first))
            sDate.setHours(0, 0, 0, 0)
            eDate = new Date(now.setDate(first + 6))
            eDate.setHours(23, 59, 59, 999)
        } else if (period === 'this_month') {
            sDate = new Date(now.getFullYear(), now.getMonth(), 1)
            eDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59)
        } else if (period === 'this_year') {
            sDate = new Date(now.getFullYear(), 0, 1)
            eDate = new Date(now.getFullYear(), 11, 31, 23, 59, 59)
        }

        billsWhere.dueDate = {
            gte: sDate,
            lte: eDate
        }
        where.bill = { some: billsWhere }
    } else if (startDate || endDate) {
        billsWhere.dueDate = {}
        if (startDate) billsWhere.dueDate.gte = new Date(startDate)
        if (endDate) billsWhere.dueDate.lte = new Date(endDate)
        where.bill = { some: billsWhere }
    } else if (month || year) {
        const targetYear = year || new Date().getFullYear()
        const sDate = month ? new Date(targetYear, month - 1, 1) : new Date(targetYear, 0, 1)
        const eDate = month ? new Date(targetYear, month, 0, 23, 59, 59) : new Date(targetYear, 11, 31, 23, 59, 59)

        billsWhere.dueDate = {
            gte: sDate,
            lte: eDate
        }

        // Only return students that have bills in this period
        where.bill = {
            some: billsWhere
        }
    }

    // Academic filters for students
    if (classId && classId !== 'all') where.rombel = { ...where.rombel, classId }
    if (rombelId && rombelId !== 'all') where.rombelId = rombelId
    if (teacherId && teacherId !== 'all') where.rombel = { ...where.rombel, homeroomTeacher: { userId: teacherId } }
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
                bill: {
                    where: billsWhere,
                    orderBy: { dueDate: 'asc' }
                }
            }
        }),
        prisma.student.count({ where })
    ])

    const recap = students.map(student => {
        const studentBills = (student as any).bill || []
        const totalAmount = studentBills.reduce((sum: number, b: any) => sum + b.amount, 0)
        const totalPaid = studentBills.reduce((sum: number, b: any) => sum + b.paidAmount, 0)
        const totalRemaining = totalAmount - totalPaid

        // Filter unpaid bills
        const unpaidBills = studentBills.filter((b: any) => b.status !== 'PAID')
        const unpaidTitles = unpaidBills.map((b: any) => b.title)

        // Check overdue
        const overdueCount = unpaidBills.filter((b: any) => b.dueDate < new Date()).length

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

export async function updateBill(id: string, data: z.infer<typeof BillSchema>) {
    try {
        await prisma.bill.update({
            where: { id },
            data: {
                title: data.title,
                amount: data.amount,
                dueDate: data.dueDate,
                status: data.status,
            }
        })
        revalidatePath("/dashboard/bills")
        return { success: true }
    } catch (e) {
        return { error: "Gagal memperbarui tagihan" }
    }
}

export async function deleteBill(id: string) {
    try {
        // Check if there are related transactions
        const transactions = await prisma.transaction.count({
            where: { billId: id }
        })

        if (transactions > 0) {
            return { error: "Tidak dapat menghapus tagihan yang sudah memiliki riwayat pembayaran" }
        }

        await prisma.bill.delete({
            where: { id }
        })
        revalidatePath("/dashboard/bills")
        return { success: true }
    } catch (e) {
        return { error: "Gagal menghapus tagihan" }
    }
}

export async function getLatestTransactionIdByBillId(billId: string) {
    const tx = await prisma.transaction.findFirst({
        where: { billId },
        orderBy: { date: 'desc' },
        select: { id: true }
    })
    return tx?.id
}

export async function deleteBills(ids: string[]) {
    try {
        // Only delete bills that have no transactions
        const billsWithTransactions = await prisma.transaction.findMany({
            where: { billId: { in: ids } },
            select: { billId: true }
        })

        const billsWithTxIds = new Set(billsWithTransactions.map(t => t.billId))
        const deletableIds = ids.filter(id => !billsWithTxIds.has(id))

        if (deletableIds.length === 0) {
            return { error: "Semua tagihan terpilih sudah memiliki riwayat pembayaran dan tidak dapat dihapus." }
        }

        const count = await prisma.bill.deleteMany({
            where: { id: { in: deletableIds } }
        })

        revalidatePath("/dashboard/bills")
        return { 
            success: true, 
            count: count.count, 
            skipped: ids.length - deletableIds.length 
        }
    } catch (e) {
        console.error("Error bulk deleting bills:", e)
        return { error: "Gagal menghapus tagihan terpilih" }
    }
}

export async function getAllStudents() {
    return await prisma.student.findMany({
        where: { academicyear: { isActive: true } },
        orderBy: { name: 'asc' },
        select: { 
            id: true, 
            name: true, 
            nis: true,
            rombelId: true,
            rombel: {
                select: { name: true }
            }
        }
    })
}

export async function sendBillNotificationWA(billId: string) {
    try {
        const res = await triggerBillDueNotification(billId)
        if (res?.success) {
            return { success: true }
        }
        return { error: res?.error || "Gagal mengirim notifikasi" }
    } catch (err) {
        console.error("WA Action Error:", err)
        return { error: "Terjadi kesalahan sistem" }
    }
}
