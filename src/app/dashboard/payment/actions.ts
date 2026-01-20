"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { writeFile } from "fs/promises"
import { join } from "path"

export async function getBill(id: string) {
    return await prisma.bill.findUnique({
        where: { id },
        include: { student: true }
    })
}

export async function submitPayment(billId: string, formData: FormData) {
    const file = formData.get("proof") as File
    const method = formData.get("method") as string

    let proofData = ""

    if (file && file.size > 0) {
        // Save file (stub implementation)
        // In real app: upload to S3/Blob storage
        // Here we just mock it
        proofData = `/uploads/mock-${Date.now()}.jpg`
        // await writeFile(join(process.cwd(), "public", proofData), Buffer.from(await file.arrayBuffer()))
    }

    // Create Transaction (Pending)
    const bill = await prisma.bill.findUnique({ where: { id: billId } })
    if (!bill) return { error: "Tagihan tidak ditemukan" }

    await prisma.transaction.create({
        data: {
            billId: billId,
            studentId: bill.studentId,
            amount: bill.amount,
            type: "IN",
            category: "SPP",
            description: `Pembayaran ${bill.title}`,
            paymentMethod: method,
            proofImage: proofData,
            status: "PENDING", // Needs operator verification
        }
    })

    // Update bill status to PARTIAL or PAID? 
    // Usually keep UNPAID until verified. Or "PENDING_VERIFICATION".
    // Schema has UNPAID, PARTIAL, PAID.
    // We won't update Bill status yet until transaction is SUCCESS.

    revalidatePath("/dashboard/bills")
    return { success: true }
}
