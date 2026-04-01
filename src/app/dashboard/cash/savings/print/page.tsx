import { prisma } from "@/lib/prisma"
import { format } from "date-fns"
import { id } from "date-fns/locale"
import { PrintAction } from "./PrintAction"

export default async function PrintSavingsPage({
    searchParams
}: {
    searchParams: Promise<{ 
        rombelId?: string, 
        onlyWithBalance?: string,
        studentId?: string,
        mode?: 'recap' | 'book'
    }>
}) {
    const params = await searchParams
    const mode = params.mode || 'recap'
    const studentId = params.studentId
    const rombelId = params.rombelId !== "all" ? params.rombelId : undefined
    const onlyWithBalance = params.onlyWithBalance === "true"

    if (mode === 'book' && studentId) {
        // BOOK MODE: One student's history
        const student = await prisma.student.findUnique({
            where: { id: studentId },
            include: {
                rombel: true,
                pure_savings_transaction: {
                    orderBy: { date: 'asc' }
                }
            }
        })

        if (!student) return <div className="p-10">Siswa tidak ditemukan</div>

        let runningBalance = 0
        const historyData = student.pure_savings_transaction.map(t => {
            if (t.type === 'DEPOSIT') runningBalance += t.amount
            else runningBalance -= t.amount
            return { ...t, balanceAfter: runningBalance }
        })

        return (
            <div className="p-10 bg-white min-h-screen font-sans text-slate-900 border">
                {/* Header Buku */}
                <div className="flex justify-between items-start mb-10 border-b-4 border-slate-900 pb-8">
                    <div className="space-y-1">
                        <h1 className="text-3xl font-black uppercase tracking-tighter">Buku Tabungan Siswa</h1>
                        <p className="text-lg font-bold text-slate-500 uppercase tracking-widest">{student.rombel?.name || "-"}</p>
                    </div>
                    <div className="text-right space-y-1">
                        <p className="text-2xl font-black">{student.name}</p>
                        <p className="text-sm font-bold text-slate-500">NIS: {student.nis}</p>
                    </div>
                </div>

                {/* Table Buku */}
                <table className="w-full border-collapse">
                    <thead>
                        <tr className="bg-slate-100 border-2 border-slate-900">
                            <th className="px-4 py-3 text-left font-black uppercase text-xs border border-slate-900 w-32">Tanggal</th>
                            <th className="px-4 py-3 text-left font-black uppercase text-xs border border-slate-900">Keterangan</th>
                            <th className="px-4 py-3 text-right font-black uppercase text-xs border border-slate-900">Setoran (+)</th>
                            <th className="px-4 py-3 text-right font-black uppercase text-xs border border-slate-900">Penarikan (-)</th>
                            <th className="px-4 py-3 text-right font-black uppercase text-xs border border-slate-900 bg-slate-200">Saldo</th>
                        </tr>
                    </thead>
                    <tbody>
                        {historyData.map((t, i) => (
                            <tr key={t.id} className="border border-slate-300">
                                <td className="px-4 py-2 text-[11px] border border-slate-300 font-bold uppercase leading-tight">
                                    {format(new Date(t.date), "dd/MM/yyyy HH:mm")}
                                </td>
                                <td className="px-4 py-2 text-xs border border-slate-300 italic font-medium">
                                    {t.description || (t.type === 'DEPOSIT' ? "Setoran Tunai" : "Penarikan Tunai")}
                                </td>
                                <td className="px-4 py-2 text-sm font-bold border border-slate-300 text-right text-emerald-600">
                                    {t.type === 'DEPOSIT' ? `Rp ${t.amount.toLocaleString("id-ID")}` : "-"}
                                </td>
                                <td className="px-4 py-2 text-sm font-bold border border-slate-300 text-right text-rose-600">
                                    {t.type === 'WITHDRAWAL' ? `Rp ${t.amount.toLocaleString("id-ID")}` : "-"}
                                </td>
                                <td className="px-4 py-2 text-sm font-black border border-slate-300 text-right bg-slate-50">
                                    Rp {t.balanceAfter.toLocaleString("id-ID")}
                                </td>
                            </tr>
                        ))}
                        {historyData.length === 0 && (
                            <tr>
                                <td colSpan={5} className="px-4 py-16 text-center italic text-slate-400 border border-slate-300">
                                    Belum ada catatan transaksi untuk buku ini.
                                </td>
                            </tr>
                        )}
                    </tbody>
                    <tfoot>
                        <tr className="bg-slate-900 text-white">
                            <td colSpan={4} className="px-4 py-4 text-right font-black uppercase text-sm border border-slate-900">
                                Saldo Akhir Per Tanggal {format(new Date(), "dd/MM/yyyy")}
                            </td>
                            <td className="px-4 py-4 text-right font-black text-xl border border-slate-900 bg-slate-800 text-white">
                                Rp {student.pureSavingsBalance.toLocaleString("id-ID")}
                            </td>
                        </tr>
                    </tfoot>
                </table>

                {/* Footer Signatures */}
                <div className="mt-16 grid grid-cols-2 gap-20">
                    <div className="text-center">
                        <p className="text-xs font-bold mb-20 text-slate-600 uppercase tracking-widest">Catatan Tambahan:</p>
                        <div className="text-[10px] text-left text-slate-400 font-medium leading-relaxed italic pr-10">
                            * Data ini merupakan pencatatan resmi sistem.<br/>
                            * Harap simpan bukti cetak ini dengan baik.<br/>
                            * Hubungi bendahara jika terdapat selisih saldo.
                        </div>
                    </div>
                    <div className="text-center">
                        <p className="text-sm font-bold mb-20 text-slate-600 uppercase tracking-widest">Bendahara Sekolah,</p>
                        <div className="w-48 border-b-2 border-slate-900 mx-auto" />
                        <p className="mt-2 font-bold uppercase">( ............................ )</p>
                    </div>
                </div>

                <PrintAction />
            </div>
        )
    }

    // RECAP MODE: All students list (existing logic)
    const students = await prisma.student.findMany({
        where: {
            AND: [
                rombelId ? { rombelId } : {},
                onlyWithBalance ? { pureSavingsBalance: { gt: 0 } } : {}
            ]
        },
        include: {
            rombel: true
        },
        orderBy: [
            { rombel: { name: 'asc' } },
            { name: 'asc' }
        ]
    })

    const rombelName = rombelId ? students[0]?.rombel?.name : "Semua Rombel"
    const totalBalance = students.reduce((acc, s) => acc + (s.pureSavingsBalance || 0), 0)

    return (
        <div className="p-10 bg-white min-h-screen font-sans text-slate-900 border">
            {/* Header Rekap */}
            <div className="text-center mb-10 space-y-2 border-b-2 border-slate-900 pb-6">
                <h1 className="text-3xl font-black uppercase tracking-tighter">Rekapitulasi Tabungan Siswa</h1>
                <p className="text-lg font-bold text-slate-600">Laporan Saldo Tabungan Murni</p>
                <div className="flex justify-center gap-6 text-sm font-bold mt-4 uppercase tracking-widest text-slate-500">
                    <span>Rombel: {rombelName}</span>
                    <span>•</span>
                    <span>Tanggal Cetak: {format(new Date(), "dd MMMM yyyy", { locale: id })}</span>
                </div>
            </div>

            {/* Table Rekap */}
            <table className="w-full border-collapse">
                <thead>
                    <tr className="bg-slate-100 border-2 border-slate-900">
                        <th className="px-4 py-3 text-left font-black uppercase text-xs border border-slate-900 w-16">No</th>
                        <th className="px-4 py-3 text-left font-black uppercase text-xs border border-slate-900">NIS</th>
                        <th className="px-4 py-3 text-left font-black uppercase text-xs border border-slate-900">Nama Siswa</th>
                        <th className="px-4 py-3 text-left font-black uppercase text-xs border border-slate-900">Rombel</th>
                        <th className="px-4 py-3 text-right font-black uppercase text-xs border border-slate-900">Saldo Akhir</th>
                    </tr>
                </thead>
                <tbody>
                    {students.map((s, i) => (
                        <tr key={s.id} className="border border-slate-300">
                            <td className="px-4 py-2 text-sm border border-slate-300 text-center">{i + 1}</td>
                            <td className="px-4 py-2 text-sm border border-slate-300">{s.nis}</td>
                            <td className="px-4 py-2 text-sm font-bold border border-slate-300 uppercase">{s.name}</td>
                            <td className="px-4 py-2 text-sm border border-slate-300 uppercase">{s.rombel?.name || "-"}</td>
                            <td className="px-4 py-2 text-sm font-black border border-slate-300 text-right">
                                Rp {(s.pureSavingsBalance || 0).toLocaleString("id-ID")}
                            </td>
                        </tr>
                    ))}
                    {students.length === 0 && (
                        <tr>
                            <td colSpan={5} className="px-4 py-10 text-center italic text-slate-400 border border-slate-300">
                                Tidak ada data untuk dicetak
                            </td>
                        </tr>
                    )}
                </tbody>
                <tfoot>
                    <tr className="bg-slate-50 border-2 border-slate-900">
                        <td colSpan={4} className="px-4 py-4 text-right font-black uppercase text-sm border border-slate-900">
                            Total Keseluruhan Saldo
                        </td>
                        <td className="px-4 py-4 text-right font-black text-lg border border-slate-900 bg-slate-100">
                            Rp {totalBalance.toLocaleString("id-ID")}
                        </td>
                    </tr>
                </tfoot>
            </table>

            {/* Footer Signatures */}
            <div className="mt-16 grid grid-cols-2 gap-20">
                <div className="text-center">
                    <p className="text-sm font-bold mb-20 text-slate-600 uppercase tracking-widest">Mengetahui,<br/>Bendahara Sekolah</p>
                    <div className="w-48 border-b-2 border-slate-900 mx-auto" />
                    <p className="mt-2 font-bold uppercase">( ............................ )</p>
                </div>
                <div className="text-center">
                    <p className="text-sm font-bold mb-20 text-slate-600 uppercase tracking-widest">Dicetak Oleh,<br/>Sistem Informasi</p>
                    <div className="w-48 border-b-2 border-slate-900 mx-auto" />
                    <p className="mt-2 font-bold uppercase">( {format(new Date(), "HH:mm:ss")} )</p>
                </div>
            </div>

            <PrintAction />
        </div>
    )
}
