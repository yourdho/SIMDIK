import { verifySubstituteRequest } from "../mobile-guru/actions"
import { CheckCircle2, XCircle, Clock, AlertCircle, ArrowLeft } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"

export default async function VerifySubstitutePage({
    searchParams
}: {
    searchParams: { token?: string, action?: string }
}) {
    const { token, action } = searchParams

    if (!token || !action || (action !== 'accept' && action !== 'reject')) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
                <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 text-center border border-slate-100">
                    <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6">
                        <AlertCircle className="w-10 h-10 text-red-500" />
                    </div>
                    <h1 className="text-2xl font-bold text-slate-800 mb-2">Link Tidak Valid</h1>
                    <p className="text-slate-500 mb-8">Token atau aksi verifikasi tidak ditemukan. Silakan cek kembali link di WhatsApp Anda.</p>
                    <Link href="/">
                        <Button className="w-full bg-slate-900 hover:bg-slate-800 rounded-xl h-12">
                            Ke Halaman Utama
                        </Button>
                    </Link>
                </div>
            </div>
        )
    }

    const result = await verifySubstituteRequest(token, action as 'accept' | 'reject')

    if (result.error) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
                <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 text-center border border-slate-100">
                    <div className="w-20 h-20 bg-amber-50 rounded-full flex items-center justify-center mx-auto mb-6">
                        <Clock className="w-10 h-10 text-amber-500" />
                    </div>
                    <h1 className="text-2xl font-bold text-slate-800 mb-2">Sudah Diproses</h1>
                    <p className="text-slate-500 mb-8">{result.error}</p>
                    <Link href="/">
                        <Button className="w-full bg-slate-900 hover:bg-slate-800 rounded-xl h-12">
                            Ke Halaman Utama
                        </Button>
                    </Link>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
            <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 text-center border border-slate-100">
                <div className={`w-20 h-20 ${action === 'accept' ? 'bg-emerald-50' : 'bg-red-50'} rounded-full flex items-center justify-center mx-auto mb-6`}>
                    {action === 'accept' ? (
                        <CheckCircle2 className="w-10 h-10 text-emerald-500" />
                    ) : (
                        <XCircle className="w-10 h-10 text-red-500" />
                    )}
                </div>
                <h1 className="text-2xl font-bold text-slate-800 mb-2">
                    {action === 'accept' ? 'Berhasil Diterima' : 'Berhasil Ditolak'}
                </h1>
                <p className="text-slate-500 mb-8">
                    {action === 'accept' 
                        ? `Terima kasih Bapak/Ibu ${result.teacherName || ''}, Anda telah menyetujui permintaan sebagai guru pengganti.` 
                        : 'Permintaan guru pengganti telah berhasil ditolak. Sistem akan memberitahu guru yang bersangkutan.'}
                </p>
                <div className="space-y-3">
                    <Link href="/mobile-guru">
                        <Button className="w-full bg-slate-900 hover:bg-slate-800 rounded-xl h-12">
                            Buka Mobile Guru
                        </Button>
                    </Link>
                </div>
            </div>
        </div>
    )
}
