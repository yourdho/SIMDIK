import { getBills, getBillRecap } from "../actions"
import { format } from "date-fns"
import { id } from "date-fns/locale"
import { PrintButton } from "./PrintButton"

export default async function PrintBillsPage({
    searchParams
}: {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
    const params = await searchParams
    const search = typeof params.search === 'string' ? params.search : undefined
    const status = typeof params.status === 'string' ? params.status : undefined
    const tab = typeof params.tab === 'string' ? params.tab : 'list'
    const month = typeof params.month === 'string' ? parseInt(params.month) : undefined
    const year = typeof params.year === 'string' ? parseInt(params.year) : undefined
    const classId = typeof params.classId === 'string' ? params.classId : undefined
    const academicYearId = typeof params.academicYearId === 'string' ? params.academicYearId : undefined
    const semesterId = typeof params.semesterId === 'string' ? params.semesterId : undefined
    const pageSize = 1000 // Always export/print all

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
                        <h1 className="text-2xl font-bold uppercase tracking-wider mb-2">Laporan {tab === 'recap' ? 'Rekap Tagihan' : 'Daftar Tagihan'}</h1>
                        <p className="text-sm">Sistem Informasi Manajemen Sekolah Terintegrasi</p>
                    </div>
                    <div className="text-right text-xs">
                        <p>Dicetak pada: {currentDate}</p>
                        {month && year && <p>Periode: {format(new Date(year, month - 1), "MMMM yyyy", { locale: id })}</p>}
                    </div>
                </div>
            </div>

            {/* Content */}
            {tab === 'recap' ? (
                <table className="w-full border-collapse text-xs">
                    <thead>
                        <tr className="bg-gray-100 border-y border-black font-bold text-left">
                            <th className="py-2 px-1">NO</th>
                            <th className="py-2 px-1">NIS</th>
                            <th className="py-2 px-1">NAMA SISWA</th>
                            <th className="py-2 px-1">KELAS</th>
                            <th className="py-2 px-1 text-right">TOTAL TAGIHAN</th>
                            <th className="py-2 px-1 text-right">TERBAYAR</th>
                            <th className="py-2 px-1 text-right">SISA</th>
                            <th className="py-2 px-1">STATUS</th>
                        </tr>
                    </thead>
                    <tbody>
                        {recapData.recap.map((item: any, index: number) => (
                            <tr key={index} className="border-b border-gray-200 break-inside-avoid">
                                <td className="py-2 px-1">{index + 1}</td>
                                <td className="py-2 px-1">{item.student.nis}</td>
                                <td className="py-2 px-1 font-semibold">{item.student.name}</td>
                                <td className="py-2 px-1">
                                    {item.student.rombel?.class?.name} {item.student.rombel?.name}
                                    <div className="text-[10px] text-gray-500">{item.student.rombel?.homeroomTeacher?.name}</div>
                                </td>
                                <td className="py-2 px-1 text-right">Rp {item.totalAmount.toLocaleString('id-ID')}</td>
                                <td className="py-2 px-1 text-right">Rp {item.totalPaid.toLocaleString('id-ID')}</td>
                                <td className="py-2 px-1 text-right font-bold">Rp {item.totalRemaining.toLocaleString('id-ID')}</td>
                                <td className="py-2 px-1">
                                    {item.totalRemaining === 0 ? "Lunas" : item.hasOverdue ? "Jatuh Tempo" : "Belum Lunas"}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            ) : (
                <table className="w-full border-collapse text-xs">
                    <thead>
                        <tr className="bg-gray-100 border-y border-black font-bold text-left">
                            <th className="py-2 px-1">NO</th>
                            <th className="py-2 px-1">DUE DATE</th>
                            <th className="py-2 px-1">SISWA</th>
                            <th className="py-2 px-1">JUDUL TAGIHAN</th>
                            <th className="py-2 px-1 text-right">JUMLAH</th>
                            <th className="py-2 px-1 text-right">TERBAYAR</th>
                            <th className="py-2 px-1">STATUS</th>
                        </tr>
                    </thead>
                    <tbody>
                        {billsData.bills.map((bill: any, index: number) => (
                            <tr key={bill.id} className="border-b border-gray-200 break-inside-avoid">
                                <td className="py-2 px-1">{index + 1}</td>
                                <td className="py-2 px-1">{format(new Date(bill.dueDate), "dd/MM/yyyy")}</td>
                                <td className="py-2 px-1">
                                    <div className="font-semibold">{bill.student.name}</div>
                                    <div className="text-[10px] text-gray-500">{bill.student.nis}</div>
                                </td>
                                <td className="py-2 px-1">{bill.title}</td>
                                <td className="py-2 px-1 text-right">Rp {bill.amount.toLocaleString('id-ID')}</td>
                                <td className="py-2 px-1 text-right">Rp {bill.paidAmount.toLocaleString('id-ID')}</td>
                                <td className="py-2 px-1">
                                    <span className={`px-2 py-0.5 rounded-full text-[10px] border ${bill.status === 'PAID' ? 'border-green-500 text-green-700' :
                                        'border-red-500 text-red-700'
                                        }`}>
                                        {bill.status === 'PAID' ? 'LUNAS' : 'BELUM'}
                                    </span>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}

            <div className="mt-8 no-print text-center">
                <PrintButton />
            </div>

            <script dangerouslySetInnerHTML={{
                __html: `window.onload = function() { window.print(); }`
            }} />
        </div>
    )
}
