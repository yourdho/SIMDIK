import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"

export async function GET() {
    try {
        const profile = await (prisma as any).schoolprofile.findFirst({
            orderBy: { updatedAt: 'desc' }
        })
        return NextResponse.json(profile)
    } catch (e) {
        return NextResponse.json({ error: "Failed to fetch profile" }, { status: 500 })
    }
}
