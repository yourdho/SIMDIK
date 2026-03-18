import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import crypto from "crypto";

export async function POST(req: Request) {
    try {
        const body = await req.json();
        
        const {
            order_id,
            status_code,
            gross_amount,
            signature_key,
            transaction_status
        } = body;

        // 1. Verify Signature
        const schoolProfile = await (prisma.schoolprofile as any).findFirst();
        if (!schoolProfile?.midtransServerKey) {
            return NextResponse.json({ error: "Midtrans not configured" }, { status: 500 });
        }

        const serverKey = schoolProfile.midtransServerKey;
        const hash = crypto.createHash('sha512')
            .update(order_id + status_code + gross_amount + serverKey)
            .digest('hex');

        if (hash !== signature_key) {
            return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
        }

        console.log(`Midtrans Webhook: ${order_id} status is ${transaction_status}`);

        // 2. Process Transaction
        // Find the transaction by referenceNumber (which we stored as orderId)
        const transaction = await prisma.transaction.findFirst({
            where: { referenceNumber: order_id }
        });

        if (!transaction) {
            return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
        }

        if (transaction.status === "SUCCESS") {
            return NextResponse.json({ message: "Already processed" });
        }

        if (transaction_status === 'capture' || transaction_status === 'settlement') {
            // Update transaction to SUCCESS
            await prisma.$transaction(async (tx) => {
                await tx.transaction.update({
                    where: { id: transaction.id },
                    data: {
                        status: "SUCCESS",
                        verifiedBy: "MIDTRANS_CALLBACK"
                    }
                });

                // If it's a DEPOSIT
                if (transaction.category === "DEPOSIT" && transaction.studentId) {
                    await tx.student.update({
                        where: { id: transaction.studentId },
                        data: {
                            savingsBalance: { increment: transaction.amount }
                        }
                    });
                }

                // If it's a BILL payment (category is usually the bill type like SPP, etc)
                if (transaction.billId) {
                    const bill = await tx.bill.findUnique({
                        where: { id: transaction.billId }
                    });

                    if (bill) {
                        const newPaidAmount = bill.paidAmount + transaction.amount;
                        const newStatus = newPaidAmount >= bill.amount ? "PAID" : "UNPAID";

                        await tx.bill.update({
                            where: { id: transaction.billId },
                            data: {
                                paidAmount: newPaidAmount,
                                status: newStatus
                            }
                        });
                    }
                }
            });
        } else if (transaction_status === 'cancel' || transaction_status === 'deny' || transaction_status === 'expire') {
            await prisma.transaction.update({
                where: { id: transaction.id },
                data: { status: "FAILED" }
            });
        }

        return NextResponse.json({ message: "OK" });

    } catch (error: any) {
        console.error("Midtrans Webhook Error:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
