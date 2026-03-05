import { getTransactions } from "@/app/dashboard/transactions/actions"
import { format } from "date-fns"
import { id } from "date-fns/locale"

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url)

    const search = searchParams.get('search') || undefined
    const type = searchParams.get('type') || undefined
    const category = searchParams.get('category') || undefined
    const period = searchParams.get('period') || undefined
    const month = searchParams.get('month') ? parseInt(searchParams.get('month')!) : undefined
    const year = searchParams.get('year') ? parseInt(searchParams.get('year')!) : undefined
    const pageSize = 5000 // Support more for general transactions

    const { transactions, stats } = await getTransactions({
        page: 1,
        pageSize,
        search,
        type,
        category,
        period,
        month,
        year
    })

    const currentDate = format(new Date(), "dd MMMM yyyy HH:mm", { locale: id })
    const title = "Transaksi Keuangan"

    const html = `
        <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
        <head>
            <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
            <style>
                body { font-family: Calibri, Arial, sans-serif; }
                table { border-collapse: collapse; width: 100%; }
                th, td { border: 1px solid #000000; padding: 5px; vertical-align: top; }
                .text-right { text-align: right; }
                .text-center { text-align: center; }
                .bg-gray { background-color: #f0f0f0; }
            </style>
        </head>
        <body>
            <h2 style="text-align: center; text-transform: uppercase;">Laporan ${title}</h2>
            <div style="margin-bottom: 20px;">
                <p><b>Dicetak pada:</b> ${currentDate}</p>
                <p><b>Periode:</b> ${
                    period === 'all' || !period ? "Semua Periode" :
                        period === 'custom' ? `${month ? format(new Date(2024, month - 1), "MMMM", { locale: id }) : ""} ${year || ""}` :
                            period === 'today' ? "Hari Ini" :
                                period === 'this_week' ? "Minggu Ini" :
                                    period === 'this_month' ? "Bulan Ini" :
                                        period === 'this_year' ? "Tahun Ini" : period
                }</p>
                ${type && type !== 'all' ? `<p><b>Jenis:</b> ${type === 'IN' ? 'Pemasukan' : 'Pengeluaran'}</p>` : ''}
                ${category && category !== 'all' ? `<p><b>Kategori:</b> ${category}</p>` : ''}
                ${search ? `<p><b>Kata Kunci:</b> "${search}"</p>` : ''}
            </div>
            <table>
                <thead>
                    <tr style="background-color: #f0f0f0; font-weight: bold;">
                        <th style="width: 50px;">NO</th>
                        <th style="width: 100px;">TANGGAL</th>
                        <th style="width: 120px;">KATEGORI</th>
                        <th style="width: 200px;">SISWA/REF</th>
                        <th style="width: 250px;">KETERANGAN</th>
                        <th style="width: 120px;">PEMASUKAN</th>
                        <th style="width: 120px;">PENGELUARAN</th>
                    </tr>
                </thead>
                <tbody>
                    ${transactions.map((t: any, index: number) => `
                        <tr>
                            <td style="text-align: center;">${index + 1}</td>
                            <td>${format(new Date(t.date), "dd/MM/yyyy")}</td>
                            <td>${t.category}</td>
                            <td>${t.student ? t.student.name : '-'}</td>
                            <td>${t.description || '-'}</td>
                            <td style="text-align: right;">${t.type === 'IN' ? t.amount : ''}</td>
                            <td style="text-align: right;">${t.type === 'OUT' ? t.amount : ''}</td>
                        </tr>
                    `).join('')}
                </tbody>
                <tfoot>
                    <tr style="background-color: #f9f9f9; font-weight: bold;">
                        <td colspan="5" style="text-align: right;">TOTAL PEMASUKAN</td>
                        <td style="text-align: right;">${stats.totalIncome}</td>
                        <td></td>
                    </tr>
                    <tr style="background-color: #f9f9f9; font-weight: bold;">
                        <td colspan="5" style="text-align: right;">TOTAL PENGELUARAN</td>
                        <td></td>
                        <td style="text-align: right;">${stats.totalExpense}</td>
                    </tr>
                    <tr style="background-color: #e9e9e9; font-weight: bold;">
                        <td colspan="5" style="text-align: right;">SALDO AKHIR</td>
                        <td colspan="2" style="text-align: center;">${stats.balance}</td>
                    </tr>
                </tfoot>
            </table>
        </body>
        </html>
    `

    return new Response(html, {
        headers: {
            'Content-Type': 'application/vnd.ms-excel',
            'Content-Disposition': `attachment; filename="Laporan_Transaksi_${format(new Date(), 'yyyyMMdd')}.xls"`
        }
    })
}
