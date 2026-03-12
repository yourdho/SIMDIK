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

export async function getTeacherDashboardData(userId: string) {
    try {
        const teacher = await prisma.teacher.findFirst({
            where: { userId },
            include: {
                schedule: {
                    include: {
                        rombel: {
                            include: {
                                student: true
                            }
                        }
                    }
                },
                packages: true
            }
        })

        if (!teacher) return null;

        const allStudentsSet = new Set();
        const rombelSet = new Set();
        
        teacher.schedule.forEach(s => {
            rombelSet.add(s.rombelId);
            s.rombel.student.forEach(student => allStudentsSet.add(student.id));
        });

        // Current Day in Jakarta
        const now = new Date();
        const jakartaDayStr = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Jakarta', weekday: 'long' }).format(now)
        const dayMap: Record<string, number> = { Sunday: 0, Monday: 1, Tuesday: 2, Wednesday: 3, Thursday: 4, Friday: 5, Saturday: 6 }
        const dayOfWeek = dayMap[jakartaDayStr] ?? now.getDay()
        
        const schedulesToday = teacher.schedule.filter(s => s.dayOfWeek === dayOfWeek);

        return {
            stats: {
                totalRombel: rombelSet.size,
                totalStudents: allStudentsSet.size,
                totalPackages: teacher.packages.length,
                schedulesTodayCount: schedulesToday.length
            },
            teacherName: teacher.name
        }
    } catch (error) {
        console.error("Teacher Dashboard Data Fetch Error:", error);
        return null;
    }
}
