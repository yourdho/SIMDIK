import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"

export const dynamic = 'force-dynamic'

export async function GET() {
    const profile = await (prisma as any).schoolprofile.findFirst({
        orderBy: { updatedAt: 'desc' }
    })

    const schoolName = profile?.name || "Sistem Informasi Sekolah"
    const logoUrl = profile?.logo || "/logo.png"
    const extension = logoUrl.split('.').pop()?.toLowerCase()
    const imageType = extension === 'png' ? 'image/png' : 'image/jpeg'

    return NextResponse.json({
        name: schoolName,
        short_name: schoolName,
        description: `Sistem Manajemen Keuangan & Akademik Sekolah ${schoolName}`,
        start_url: "/",
        display: "standalone",
        background_color: "#ffffff",
        theme_color: "#13133dff",
        orientation: "portrait",
        scope: "/",
        icons: [
            {
                src: logoUrl,
                sizes: "512x512",
                type: imageType,
                purpose: "any"
            },
            {
                src: logoUrl,
                sizes: "384x384",
                type: imageType,
                purpose: "any"
            },
            {
                src: logoUrl,
                sizes: "192x192",
                type: imageType,
                purpose: "any"
            },
            {
                src: logoUrl,
                sizes: "144x144",
                type: imageType,
                purpose: "any"
            }
        ]
    })
}
