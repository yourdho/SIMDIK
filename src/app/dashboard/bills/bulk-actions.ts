"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { auth } from "@/auth"
import { triggerBillPaymentNotification } from "@/lib/whatsapp"

export async function processBulkPayment({
    studentId,
    amount,
    paymentMethod
}: {
    studentId: string,
    amount: number,
    paymentMethod: string
}) {
    const session = await auth()
    const operatorName = session?.user?.name || "System"

    // 1. Fetch Unpaid Bills
    const bills = await prisma.bill.findMany({
        where: {
            studentId,
            status: { not: 'PAID' }
        },
        orderBy: { dueDate: 'asc' }
    })

    // --- 1.5 Handle Savings Payment Prep ---
    if (paymentMethod === "DEPOSIT") {
        const student = await prisma.student.findUnique({
            where: { id: studentId }
        })
        if (!student) return { error: "Siswa tidak ditemukan" }
        if (student.savingsBalance < amount) {
            return { error: `Saldo dompet siswa tidak mencukupi (Saldo: Rp ${student.savingsBalance.toLocaleString('id-ID')})` }
        }

        // Decrement balance immediately or in transaction (PRISMA TRANSACTION RECOMMENDED)
        await prisma.student.update({
            where: { id: studentId },
            data: { savingsBalance: { decrement: amount } }
        })
    }

    let remainingAmount = amount
    let paidBillsCount = 0
    let transactionsData: any[] = []

    // 2. Loop bills
    for (const bill of bills) {
        if (remainingAmount <= 0) break;

        const billRemaining = bill.amount - bill.paidAmount
        let payAmount = 0
        let newStatus = bill.status

        if (remainingAmount >= billRemaining) {
            // Full Pay
            payAmount = billRemaining
            remainingAmount -= payAmount
            newStatus = 'PAID'

            await prisma.bill.update({
                where: { id: bill.id },
                data: {
                    paidAmount: bill.amount,
                    status: 'PAID'
                }
            })
        } else {
            // Partial Pay
            payAmount = remainingAmount
            remainingAmount = 0
            newStatus = 'PARTIAL'

            await prisma.bill.update({
                where: { id: bill.id },
                data: {
                    paidAmount: bill.paidAmount + payAmount,
                    status: newStatus
                }
            })
        }

        // Record Transaction
        transactionsData.push({
            billId: bill.id,
            studentId,
            amount: payAmount,
            type: 'IN', // Income
            category: bill.type,
            description: `Pembayaran ${bill.title} (Bulk)`,
            paymentMethod,
            status: 'SUCCESS',
            verifiedBy: operatorName,
            date: new Date()
        })

        paidBillsCount++
    }

    // 3. Handle Surplus (Savings)
    let savingsDeposit = 0
    if (remainingAmount > 0) {
        savingsDeposit = remainingAmount

        // Update Student Balance
        await prisma.student.update({
            where: { id: studentId },
            data: {
                // @ts-ignore
                savingsBalance: { increment: savingsDeposit }
            }
        })

        transactionsData.push({
            studentId,
            amount: savingsDeposit,
            type: 'IN',
            category: 'SAVINGS_DEPOSIT',
            description: `Sisa pembayaran masuk dompet siswa`,
            paymentMethod,
            status: 'SUCCESS',
            verifiedBy: operatorName,
            date: new Date()
        })
    }

    // 4. Create Transactions in Batch
    if (transactionsData.length > 0) {
        await prisma.transaction.createMany({
            data: transactionsData
        })
    }

    // 5. Trigger WhatsApp Notification
    if (amount > 0) {
        await triggerBillPaymentNotification(studentId, amount);
    }

    revalidatePath("/dashboard/bills")
    return { success: true, paidBillsCount, savingsDeposit }
}
