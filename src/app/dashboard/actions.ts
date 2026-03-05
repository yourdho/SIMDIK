"use server"

import { prisma } from "@/lib/prisma"

export async function getDashboardData() {
    try {
        const now = new Date()
        // Start of current month (00:00:00)
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

        // Fetch transactions for Chart (Income + Expense, this month)
        const transactions = await prisma.transaction.findMany({
            where: {
                createdAt: {
                    gte: startOfMonth,
                    lte: now
                }
            }
        })

        // Fetch Bills for Chart (New Bills Issued, this month)
        const bills = await prisma.bill.findMany({
            where: {
                createdAt: {
                    gte: startOfMonth,
                    lte: now
                }
            }
        })

        // Process Chart Data (1st to Today)
        const currentDay = now.getDate()
        const chartData = []

        for (let i = 1; i <= currentDay; i++) {
            const dateTx = transactions.filter(t => t.createdAt.getDate() === i)
            const dateBills = bills.filter(b => b.createdAt.getDate() === i)

            const dayIncome = dateTx
                .filter(t => t.type === 'IN')
                .reduce((sum, t) => sum + t.amount, 0)

            const dayExpense = dateTx
                .filter(t => t.type === 'OUT')
                .reduce((sum, t) => sum + t.amount, 0)

            const dayBills = dateBills.reduce((sum, b) => sum + b.amount, 0)

            chartData.push({
                day: i.toString(),
                date: `${i} ${now.toLocaleString('default', { month: 'short' })}`,
                income: dayIncome,
                expense: dayExpense,
                bills: dayBills
            })
        }

        // --- KPI Stats ---

        // 1. Total Income This Month (Real)
        const incomeThisMonth = transactions
            .filter(t => t.type === 'IN')
            .reduce((acc, curr) => acc + curr.amount, 0)

        // 2. Unpaid Bills (Total Arrears)
        const rawBills = await prisma.bill.findMany({
            where: {
                status: { not: "PAID" }
            },
            select: {
                amount: true,
                paidAmount: true
            }
        })
        const totalArrears = rawBills.reduce((acc, bill) => acc + (bill.amount - bill.paidAmount), 0)

        // 3. Total Students
        const totalStudents = await prisma.student.count()

        // 4. Today's Transactions
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
        const todaysTx = transactions.filter(t => t.createdAt >= todayStart)

        const incomeToday = todaysTx
            .filter(t => t.type === 'IN')
            .reduce((acc, t) => acc + t.amount, 0)

        const countToday = todaysTx.length

        return {
            chartData,
            stats: {
                incomeThisMonth,
                totalArrears,
                totalStudents,
                incomeToday,
                countToday
            }
        }
    } catch (error) {
        console.error("Dashboard Data Fetch Error:", error)
        return {
            chartData: [],
            stats: {
                incomeThisMonth: 0,
                totalArrears: 0,
                totalStudents: 0,
                incomeToday: 0,
                countToday: 0
            }
        }
    }
}
