"use server"

import { prisma } from "@/lib/prisma"
import { startOfMonth, endOfMonth, format, subMonths, startOfDay, endOfDay } from "date-fns"

export async function getReportStats(dateRange?: { from: Date; to: Date }) {
    const where: any = { status: "SUCCESS" }

    if (dateRange?.from && dateRange?.to) {
        where.date = {
            gte: startOfDay(dateRange.from),
            lte: endOfDay(dateRange.to)
        }
    }

    const transactions = await prisma.transaction.findMany({ 
        where: {
            ...where,
            category: { not: "Kantin" } // Exclude canteen from finance reports
        }
    })

    const income = transactions.filter(t => t.type === "IN").reduce((acc, t) => acc + t.amount, 0)
    const expense = transactions.filter(t => t.type === "OUT").reduce((acc, t) => acc + t.amount, 0)

    // Calculate Receivables (Tunggakan)
    const unpaidBills = await prisma.bill.findMany({
        where: { status: "UNPAID" }
    })
    const totalReceivables = unpaidBills.reduce((acc, b) => acc + (b.amount - b.paidAmount), 0)

    // Category Breakdown
    const categories = Array.from(new Set(transactions.map(t => t.category)))
    const breakdown = categories
        .filter(cat => cat !== "Kantin") // Extra safety filter
        .map(cat => ({
            name: cat,
            amount: transactions.filter(t => t.category === cat).reduce((acc, t) => acc + t.amount, 0),
            type: transactions.find(t => t.category === cat)?.type
        })).sort((a, b) => b.amount - a.amount)

    // Monthly Trend (Last 6 months)
    const months = []
    for (let i = 5; i >= 0; i--) {
        const date = subMonths(new Date(), i)
        const start = startOfMonth(date)
        const end = endOfMonth(date)

        const monthTransactions = await prisma.transaction.findMany({
            where: {
                status: "SUCCESS",
                category: { not: "Kantin" }, // Exclude canteen from trend too
                date: { gte: start, lte: end }
            }
        })

        months.push({
            name: format(date, "MMM yy"),
            income: monthTransactions.filter(t => t.type === "IN").reduce((acc, t) => acc + t.amount, 0),
            expense: monthTransactions.filter(t => t.type === "OUT").reduce((acc, t) => acc + t.amount, 0)
        })
    }

    return {
        income,
        expense,
        balance: income - expense,
        totalReceivables,
        breakdown,
        months,
        transactions: transactions.map(t => ({
            id: t.id,
            date: t.date,
            description: t.description,
            category: t.category,
            amount: t.amount,
            type: t.type,
            paymentMethod: t.paymentMethod
        }))
    }
}
