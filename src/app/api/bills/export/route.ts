
import { getBills, getBillRecap } from "@/app/dashboard/bills/actions"
import { format } from "date-fns"
import { id } from "date-fns/locale"

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url)

    const search = searchParams.get('search') || undefined
    const status = searchParams.get('status') || undefined
    const tab = searchParams.get('tab') || 'list'
    const month = searchParams.get('month') ? parseInt(searchParams.get('month')!) : undefined
    const year = searchParams.get('year') ? parseInt(searchParams.get('year')!) : undefined
    const classId = searchParams.get('classId') || undefined
    const academicYearId = searchParams.get('academicYearId') || undefined
    const semesterId = searchParams.get('semesterId') || undefined
    const pageSize = 1000

    let billsData = { bills: [], total: 0 }
    let recapData = { recap: [], total: 0 }

    if (tab === 'recap') {
        // @ts-ignore
        recapData = await getBillRecap({ page: 1, pageSize, search, month, year, classId, semesterId, academicYearId })
    } else {
        // @ts-ignore
        billsData = await getBills({ page: 1, pageSize, search, status, month, year, classId, semesterId, academicYearId })
    }

    const currentDate = format(new Date(), "dd MMMM yyyy HH:mm", { locale: id })
    const title = tab === 'recap' ? 'Rekap Tagihan' : 'Daftar Tagihan'

    let tableContent = ''

    if (tab === 'recap') {
        tableContent = `
            <thead>
                <tr style="background-color: #f0f0f0; font-weight: bold;">
                    <th>NO</th>
                    <th>NIS</th>
                    <th>NAMA SISWA</th>
                    <th>KELAS</th>
                    <th>ROMBEL</th>
                    <th>WALI KELAS</th>
                    <th>TOTAL TAGIHAN</th>
                    <th>TERBAYAR</th>
                    <th>SISA</th>
                    <th>STATUS</th>
                    <th>TAGIHAN BELUM LUNAS</th>
                </tr>
            </thead>
            <tbody>
                ${recapData.recap.map((item: any, index: number) => `
                    <tr>
                        <td style="text-align: center;">${index + 1}</td>
                        <td>'${item.student.nis}</td>
                        <td>${item.student.name}</td>
                        <td>${item.student.rombel?.class?.name || '-'}</td>
                        <td>${item.student.rombel?.name || '-'}</td>
                        <td>${item.student.rombel?.homeroomTeacher?.name || '-'}</td>
                        <td style="text-align: right;">${item.totalAmount}</td>
                        <td style="text-align: right;">${item.totalPaid}</td>
                        <td style="text-align: right;">${item.totalRemaining}</td>
                        <td>${item.totalRemaining === 0 ? "Lunas" : item.hasOverdue ? "Jatuh Tempo" : "Belum Lunas"}</td>
                        <td>${item.unpaidTitles.join(", ")}</td>
                    </tr>
                `).join('')}
            </tbody>
        `
    } else {
        tableContent = `
            <thead>
                <tr style="background-color: #f0f0f0; font-weight: bold;">
                    <th>NO</th>
                    <th>DUE DATE</th>
                    <th>NIS</th>
                    <th>NAMA SISWA</th>
                    <th>KELAS</th>
                    <th>JUDUL TAGIHAN</th>
                    <th>JUMLAH</th>
                    <th>TERBAYAR</th>
                    <th>STATUS</th>
                </tr>
            </thead>
            <tbody>
                ${billsData.bills.map((bill: any, index: number) => `
                    <tr>
                        <td style="text-align: center;">${index + 1}</td>
                        <td>${format(new Date(bill.dueDate), "dd/MM/yyyy")}</td>
                        <td>'${bill.student.nis}</td>
                        <td>${bill.student.name}</td>
                        <td>${bill.student.rombel?.class?.name || '-'} ${bill.student.rombel?.name || ''}</td>
                        <td>${bill.title}</td>
                        <td style="text-align: right;">${bill.amount}</td>
                        <td style="text-align: right;">${bill.paidAmount}</td>
                        <td>${bill.status === 'PAID' ? 'LUNAS' : 'BELUM'}</td>
                    </tr>
                `).join('')}
            </tbody>
        `
    }

    const html = `
        <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
        <head>
            <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
            <style>
                body { font-family: Calibri, Arial, sans-serif; }
                table { border-collapse: collapse; width: 100%; }
                th, td { border: 1px solid #000000; padding: 5px; vertical-align: top; }
            </style>
        </head>
        <body>
            <h2 style="text-align: center; text-transform: uppercase;">Laporan ${title}</h2>
            <p>Dicetak pada: ${currentDate}</p>
            <table>
                ${tableContent}
            </table>
        </body>
        </html>
    `

    return new Response(html, {
        headers: {
            'Content-Type': 'application/vnd.ms-excel',
            'Content-Disposition': `attachment; filename="Laporan_${title.replace(' ', '_')}_${format(new Date(), 'yyyyMMdd')}.xls"`
        }
    })
}
