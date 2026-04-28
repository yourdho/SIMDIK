import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import * as XLSX from "xlsx"

export async function GET(req: NextRequest) {
    const session = await auth()
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const { searchParams } = new URL(req.url)
    const rombelId = searchParams.get("rombelId") || undefined
    const academicYearId = searchParams.get("academicYearId") || undefined
    const search = searchParams.get("search") || undefined

    try {
        // Build where clause similar to getStudents action
        const where: any = {}

        if (rombelId) where.rombelId = rombelId
        if (academicYearId) where.academicYearId = academicYearId
        if (search) {
            where.OR = [
                { name: { contains: search } },
                { nis: { contains: search } }
            ]
        }

        const students = await prisma.student.findMany({
            where,
            include: {
                rombel: true,
                user: true
            },
            orderBy: { name: 'asc' }
        })

        // Format data for Excel
        const data = students.map(s => ({
            "Nama Lengkap": s.name,
            "NIS": s.nis,
            "Rombel": s.rombel?.name || "-",
            "Username Mobile": s.user?.username || "-",
            "Password Default": s.nis, // Usually NIS is used as default password
            "Status Akun": s.user ? "Aktif" : "Belum Dibuat"
        }))

        const worksheet = XLSX.utils.json_to_sheet(data)
        const workbook = XLSX.utils.book_new()
        XLSX.utils.book_append_sheet(workbook, worksheet, "Info Login Siswa")

        // Set column widths
        const wscols = [
            { wch: 30 }, // Nama
            { wch: 15 }, // NIS
            { wch: 15 }, // Rombel
            { wch: 20 }, // Username
            { wch: 20 }, // Password
            { wch: 15 }  // Status
        ]
        worksheet["!cols"] = wscols

        const buf = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" })

        return new NextResponse(buf, {
            headers: {
                "Content-Disposition": `attachment; filename="Info_Login_Siswa_${new Date().getTime()}.xlsx"`,
                "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            }
        })

    } catch (error: any) {
        console.error("Export error:", error)
        return NextResponse.json({ 
            error: "Internal Server Error", 
            message: error.message,
            details: process.env.NODE_ENV === 'development' ? error : undefined
        }, { status: 500 })
    }
}
