import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import jsPDF from "jspdf"
import autoTable from "jspdf-autotable"

export async function GET(req: NextRequest) {
    const session = await auth()
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const { searchParams } = new URL(req.url)
    const rombelId = searchParams.get("rombelId") || undefined
    const academicYearId = searchParams.get("academicYearId") || undefined
    const search = searchParams.get("search") || undefined
    const teacherId = searchParams.get("teacherId") || undefined

    try {
        const andConditions: any[] = []
        
        if (search) {
            andConditions.push({
                OR: [
                    { name: { contains: search } },
                    { nis: { contains: search } },
                    { rombel: { name: { contains: search } } }
                ]
            })
        }

        if (rombelId && rombelId !== 'all') andConditions.push({ rombelId })
        if (academicYearId && academicYearId !== 'all') andConditions.push({ academicYearId })
        if (teacherId && teacherId !== 'all') andConditions.push({ rombel: { homeroomTeacherId: teacherId } })

        const where: any = andConditions.length > 0 ? { AND: andConditions } : {}

        const [students, schoolProfile] = await Promise.all([
            prisma.student.findMany({
                where,
                include: {
                    rombel: {
                        include: {
                            Renamedclass: true,
                            major: true
                        }
                    },
                    user: true
                },
                orderBy: [
                    { rombel: { name: 'asc' } },
                    { name: 'asc' }
                ]
            }),
            (prisma as any).schoolprofile.findFirst()
        ])

        const doc = new jsPDF()
        const schoolName = schoolProfile?.name || "SISTEM INFORMASI SEKOLAH"
        
        // Header
        doc.setFontSize(16)
        doc.text(schoolName.toUpperCase(), 105, 15, { align: "center" })
        doc.setFontSize(14)
        doc.text("DATA LOGIN AKSES MOBILE SISWA", 105, 22, { align: "center" })
        
        doc.setFontSize(10)
        doc.text(`Dicetak pada: ${new Date().toLocaleString('id-ID')}`, 14, 30)

        const tableData = students.map((s, i) => [
            i + 1,
            s.name,
            s.nis,
            s.rombel?.name || "-",
            s.user?.username || "-",
            s.nis, // Default password is NIS
            s.user ? "AKTIF" : "BELUM DIBUAT"
        ])

        autoTable(doc, {
            startY: 35,
            head: [['NO', 'NAMA LENGKAP', 'NIS', 'ROMBEL', 'USERNAME', 'PASSWORD', 'STATUS']],
            body: tableData,
            theme: 'grid',
            headStyles: { fillColor: [63, 81, 181], textColor: 255, fontStyle: 'bold' },
            styles: { fontSize: 8, cellPadding: 2 },
            columnStyles: {
                0: { cellWidth: 10 },
                1: { cellWidth: 50 },
                2: { cellWidth: 25 },
                3: { cellWidth: 25 },
                4: { cellWidth: 30 },
                5: { cellWidth: 30 },
                6: { cellWidth: 20 }
            }
        })

        const pdfBuffer = doc.output('arraybuffer')

        return new NextResponse(pdfBuffer, {
            headers: {
                "Content-Disposition": `attachment; filename="Login_Siswa_${new Date().getTime()}.pdf"`,
                "Content-Type": "application/pdf"
            }
        })

    } catch (error: any) {
        console.error("Export PDF error:", error)
        return NextResponse.json({ 
            error: "Internal Server Error", 
            message: error.message 
        }, { status: 500 })
    }
}
