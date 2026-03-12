import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET(request: NextRequest) {
    const { searchParams } = new URL(request.url)

    const q = searchParams.get("q") || ""
    const paymentMethod = searchParams.get("payment_method") || "all"
    const startDate = searchParams.get("start_date") || ""
    const endDate = searchParams.get("end_date") || ""

    try {
        const where: any = {}

        // Search: by customer name or student name
        if (q.trim()) {
            where.OR = [
                { customerName: { contains: q, mode: "insensitive" } },
                { student: { name: { contains: q, mode: "insensitive" } } },
            ]
        }

        // Filter payment method
        if (paymentMethod !== "all") {
            where.paymentMethod = paymentMethod
        }

        // Filter date range
        if (startDate || endDate) {
            where.createdAt = {}
            if (startDate) {
                where.createdAt.gte = new Date(startDate + "T00:00:00")
            }
            if (endDate) {
                where.createdAt.lte = new Date(endDate + "T23:59:59")
            }
        }

        const sales = await prisma.sale.findMany({
            where,
            orderBy: { createdAt: "desc" },
            include: {
                student: { include: { rombel: true } },
                saledetail: { include: { product: true } },
            },
        })

        // Serialize for JSON (Decimal -> Number)
        const serialized = sales.map((s: any) => ({
            ...s,
            totalAmount: Number(s.totalAmount),
            createdAt: s.createdAt.toISOString(),
            updatedAt: s.updatedAt?.toISOString() || null,
            student: s.student
                ? {
                      ...s.student,
                      createdAt: s.student.createdAt?.toISOString() || null,
                      updatedAt: s.student.updatedAt?.toISOString() || null,
                  }
                : null,
            saledetail: s.saledetail.map((d: any) => ({
                ...d,
                price: Number(d.price),
                subtotal: Number(d.subtotal),
            })),
        }))

        return NextResponse.json(serialized)
    } catch (error: any) {
        console.error("Sales API error:", error)
        return NextResponse.json({ error: error.message }, { status: 500 })
    }
}
