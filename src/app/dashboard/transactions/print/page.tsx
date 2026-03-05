import { getTransactions } from "../actions"
import { format } from "date-fns"
import { id } from "date-fns/locale"
import { PrintButton } from "./PrintButton"

export default async function PrintTransactionsPage({
    searchParams
}: {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
    const params = await searchParams
    const search = typeof params.search === 'string' ? params.search : undefined
    const type = typeof params.type === 'string' ? params.type : undefined
    const category = typeof params.category === 'string' ? params.category : undefined
    const period = typeof params.period === 'string' ? params.period : undefined
    const month = typeof params.month === 'string' ? parseInt(params.month) : undefined
    const year = typeof params.year === 'string' ? parseInt(params.year) : undefined
    const pageSize = 1000 // Always export/print all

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

    return (
        <div className="bg-white min-h-screen p-8 font-serif text-black">
            <style dangerouslySetInnerHTML={{
                __html: `
                @media print {
                    @page { size: A4 landscape; margin: 10mm; }
                    body { -webkit-print-color-adjust: exact; }
                    .no-print { display: none !important; }
                }
            `}} />

            {/* Header */}
            <div className="mb-8 border-b-2 border-black pb-4">
                <div className="flex justify-between items-start">
                    <div>
                        <h1 className="text-2xl font-bold uppercase tracking-wider mb-2">Laporan Transaksi Keuangan</h1>
                        <p className="text-sm">Sistem Informasi Manajemen Sekolah Terintegrasi</p>
                    </div>
                    <div className="text-right text-xs space-y-1">
                        <p className="font-bold">Info Laporan:</p>
                        <p>Dicetak pada: {currentDate}</p>
                        <p>
                            Periode: {
                                period === 'all' || !period ? "Semua Periode" :
                                    period === 'custom' ? `${month ? format(new Date(2024, month - 1), "MMMM", { locale: id }) : ""} ${year || ""}` :
                                        period === 'today' ? "Hari Ini" :
                                            period === 'this_week' ? "Minggu Ini" :
                                                period === 'this_month' ? "Bulan Ini" :
                                                    period === 'this_year' ? "Tahun Ini" : period
                            }
                        </p>
                        {type && type !== 'all' && <p>Jenis: {type === 'IN' ? 'Pemasukan' : 'Pengeluaran'}</p>}
                        {category && category !== 'all' && <p>Kategori: {category}</p>}
                        {search && <p>Kata Kunci: "{search}"</p>}
                    </div>
                </div>
            </div>

            {/* Summary Box */}
            <div className="grid grid-cols-3 gap-4 mb-8">
                <div className="border border-black p-3 rounded">
                    <p className="text-[10px] font-bold uppercase text-gray-600 mb-1">Total Pemasukan</p>
                    <p className="text-lg font-black text-emerald-700">Rp {stats.totalIncome.toLocaleString('id-ID')}</p>
                </div>
                <div className="border border-black p-3 rounded">
                    <p className="text-[10px] font-bold uppercase text-gray-600 mb-1">Total Pengeluaran</p>
                    <p className="text-lg font-black text-rose-700">Rp {stats.totalExpense.toLocaleString('id-ID')}</p>
                </div>
                <div className="border border-black p-3 rounded bg-gray-50">
                    <p className="text-[10px] font-bold uppercase text-gray-600 mb-1">Saldo Akhir</p>
                    <p className="text-lg font-black text-blue-700">Rp {stats.balance.toLocaleString('id-ID')}</p>
                </div>
            </div>

            {/* Table */}
            <table className="w-full border-collapse text-[11px]">
                <thead>
                    <tr className="bg-gray-100 border-y-2 border-black font-bold text-left">
                        <th className="py-2 px-2 border-x border-black">NO</th>
                        <th className="py-2 px-2 border-x border-black">TANGGAL</th>
                        <th className="py-2 px-2 border-x border-black">KATEGORI</th>
                        <th className="py-2 px-2 border-x border-black">STUDENT/REF</th>
                        <th className="py-2 px-2 border-x border-black">KETERANGAN</th>
                        <th className="py-2 px-2 border-x border-black text-right">PEMASUKAN</th>
                        <th className="py-2 px-2 border-x border-black text-right">PENGELUARAN</th>
                    </tr>
                </thead>
                <tbody>
                    {transactions.map((t: any, index: number) => (
                        <tr key={t.id} className="border-b border-black/20 break-inside-avoid">
                            <td className="py-2 px-2 border-x border-black/20 text-center">{index + 1}</td>
                            <td className="py-2 px-2 border-x border-black/20">{format(new Date(t.date), "dd/MM/yyyy")}</td>
                            <td className="py-2 px-2 border-x border-black/20 font-bold">{t.category}</td>
                            <td className="py-2 px-2 border-x border-black/20">
                                {t.student ? (
                                    <>
                                        <div className="font-bold">{t.student.name}</div>
                                        <div className="text-[9px] text-gray-500">{t.student.rombel?.name}</div>
                                    </>
                                ) : "-"}
                            </td>
                            <td className="py-2 px-2 border-x border-black/20">{t.description}</td>
                            <td className="py-2 px-2 border-x border-black/20 text-right font-mono">
                                {t.type === 'IN' ? `Rp ${t.amount.toLocaleString('id-ID')}` : ""}
                            </td>
                            <td className="py-2 px-2 border-x border-black/20 text-right font-mono text-rose-700">
                                {t.type === 'OUT' ? `Rp ${t.amount.toLocaleString('id-ID')}` : ""}
                            </td>
                        </tr>
                    ))}
                </tbody>
                <tfoot>
                    <tr className="bg-gray-100 border-y-2 border-black font-bold">
                        <td colSpan={5} className="py-3 px-2 text-right">TOTAL KESELURUHAN</td>
                        <td className="py-3 px-2 text-right">Rp {stats.totalIncome.toLocaleString('id-ID')}</td>
                        <td className="py-3 px-2 text-right">Rp {stats.totalExpense.toLocaleString('id-ID')}</td>
                    </tr>
                </tfoot>
            </table>

            <div className="mt-8 flex justify-end">
                <div className="text-center w-64">
                    <p className="mb-16">Bendahara Sekolah,</p>
                    <div className="border-b border-black w-48 mx-auto mb-1"></div>
                    <p className="text-xs italic">( Tanda Tangan & Nama Terang )</p>
                </div>
            </div>

            <div className="mt-8 no-print text-center">
                <PrintButton />
            </div>

            <script dangerouslySetInnerHTML={{
                __html: `window.onload = function() { window.print(); }`
            }} />
        </div>
    )
}
