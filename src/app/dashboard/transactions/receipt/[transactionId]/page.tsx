
import { getTransactionById } from "../../actions"
import { getSchoolProfile } from "../../../settings/actions"
import { format } from "date-fns"
import { id } from "date-fns/locale"
import { ReceiptActions } from "./ReceiptActions"
import { notFound } from "next/navigation"

export default async function TransactionReceiptPage({
    params
}: {
    params: Promise<{ transactionId: string }>
}) {
    const { transactionId } = await params
    const transaction = await getTransactionById(transactionId)
    const profile = await getSchoolProfile()

    if (!transaction) {
        notFound()
    }

    const currentDate = format(new Date(), "dd MMMM yyyy HH:mm", { locale: id })

    // Helper to format currency
    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0
        }).format(amount)
    }

    // Number to words helper (simple Indonesian version)
    const terbilang = (n: number): string => {
        const bilangan = [
            "", "Satu", "Dua", "Tiga", "Empat", "Lima",
            "Enam", "Tujuh", "Delapan", "Sembilan", "Sepuluh", "Sebelas"
        ]
        if (n < 12) return bilangan[n]
        if (n < 20) return terbilang(n - 10) + " Belas"
        if (n < 100) return terbilang(Math.floor(n / 10)) + " Puluh " + terbilang(n % 10)
        if (n < 200) return " Seratus " + terbilang(n - 100)
        if (n < 1000) return terbilang(Math.floor(n / 100)) + " Ratus " + terbilang(n % 100)
        if (n < 2000) return " Seribu " + terbilang(n - 1000)
        if (n < 1000000) return terbilang(Math.floor(n / 1000)) + " Ribu " + terbilang(n % 1000)
        if (n < 1000000000) return terbilang(Math.floor(n / 1000000)) + " Juta " + terbilang(n % 1000000)
        return ""
    }

    return (
        <div className="bg-white min-h-screen p-0 font-mono text-black print:p-0">
            <style dangerouslySetInnerHTML={{
                __html: `
                @media print {
                    @page { 
                        size: 210mm 148mm; 
                        margin: 5mm; 
                    }
                    body { 
                        background-color: white !important; 
                        -webkit-print-color-adjust: exact;
                    }
                    .no-print { display: none !important; }
                }
                .dot-matrix {
                    font-family: 'Courier New', Courier, monospace;
                    line-height: 1.2;
                }
                .border-dot {
                    border: 1px dashed #000;
                }
                .border-b-dot {
                    border-bottom: 1px dashed #000;
                }
            `}} />

            <div className="max-w-[210mm] mx-auto p-4 dot-matrix print:border-none border border-black relative">
                {/* Header Section - Hidden on print for pre-printed paper */}
                <div className="flex justify-between items-start border-b-2 border-black pb-2 mb-4 print:hidden">
                    <div className="flex gap-4">
                        {profile?.logo && (
                            <img src={profile.logo} alt="Logo" className="h-12 w-12 object-contain grayscale" />
                        )}
                        <div>
                            <h1 className="text-lg font-bold uppercase">{profile?.name || "SCHOOL CASH"}</h1>
                            <p className="text-[10px] leading-tight">
                                {profile?.address || "Alamat Sekolah"}<br/>
                                Telp: {profile?.phone || "-"}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Receipt Title & Number (Visible on Screen & Print) */}
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-xl font-bold border-2 border-black px-4 py-1 inline-block uppercase tracking-wider">KWITANSI PEMBAYARAN</h2>
                    <div className="text-right">
                        <p className="text-xs font-bold">No: {transaction.id.toUpperCase().substring(0, 8)}</p>
                        <p className="text-[10px] text-gray-500 hidden print:block">Tgl Cetak: {currentDate}</p>
                    </div>
                </div>

                {/* Receipt Content */}
                <div className="space-y-3 text-sm">
                    <div className="flex items-start">
                        <span className="w-48 flex-shrink-0">Sudah Terima Dari</span>
                        <span className="px-2">:</span>
                        <div className="flex-1 border-b-dot font-bold uppercase">
                            {transaction.student ? transaction.student.name : "UMUM / NON-SISWA"}
                        </div>
                    </div>

                    {transaction.student && (
                        <div className="flex items-start">
                            <span className="w-48 flex-shrink-0">NIS / Kelas</span>
                            <span className="px-2">:</span>
                            <div className="flex-1 border-b-dot">
                                {transaction.student.nis} / {transaction.student.rombel?.name || "-"}
                            </div>
                        </div>
                    )}

                    <div className="flex items-start py-1">
                        <span className="w-48 flex-shrink-0">Banyaknya Uang</span>
                        <span className="px-2">:</span>
                        <div className="flex-1 bg-gray-100 p-2 italic border border-black min-h-[40px]">
                            *** {terbilang(transaction.amount)} Rupiah ***
                        </div>
                    </div>

                    <div className="flex items-start">
                        <span className="w-48 flex-shrink-0">Untuk Pembayaran</span>
                        <span className="px-2">:</span>
                        <div className="flex-1 border-b-dot">
                            {transaction.description || `Pembayaran ${transaction.category}`}
                        </div>
                    </div>

                    <div className="flex items-start">
                        <span className="w-48 flex-shrink-0">Metode / Kategori</span>
                        <span className="px-2">:</span>
                        <div className="flex-1 border-b-dot">
                            {transaction.paymentMethod} / {transaction.category}
                        </div>
                    </div>
                </div>

                {/* Nominal & Signatures */}
                <div className="mt-8 flex justify-between items-end">
                    <div className="space-y-1">
                        <div className="text-xl font-bold border-double border-4 border-black px-4 py-2 bg-gray-50 inline-block">
                            Rp. {transaction.amount.toLocaleString('id-ID')},-
                        </div>
                        <p className="text-[9px] italic">*) Bukti pembayaran sah jika terdapat cap dan tanda tangan</p>
                    </div>

                    <div className="text-center w-64 space-y-12">
                        <p className="text-xs">
                            Garut, {format(new Date(transaction.date), "dd MMMM yyyy", { locale: id })}
                        </p>
                        <div>
                            <div className="border-b border-black w-48 mx-auto"></div>
                            <p className="text-[10px] uppercase mt-1">Petugas Kasir</p>
                        </div>
                    </div>
                </div>

                {/* Decorative border for dot matrix feel */}
                <div className="absolute top-0 right-0 p-1 text-[8px] text-gray-300 pointer-events-none uppercase tracking-tighter hidden print:block">
                    Original Copy
                </div>
            </div>

            <div className="mt-10 no-print">
                <ReceiptActions />
            </div>

            <script dangerouslySetInnerHTML={{
                __html: `window.onload = function() { window.print(); }`
            }} />
        </div>
    )
}
