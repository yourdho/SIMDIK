"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { toast } from "sonner"
import { Loader2, ArrowLeft, UploadCloud, CheckCircle2, FileText, AlertCircle } from "lucide-react"
import Link from "next/link"
import { getCandidateDocuments, uploadPpdbDocuments } from "./actions"

export default function DocumentUploadPage() {
    const router = useRouter()
    const [loading, setLoading] = useState(false)
    const [fetching, setFetching] = useState(true)
    const [studentData, setStudentData] = useState<any>(null)

    useEffect(() => {
        async function loadData() {
            try {
                const data = await getCandidateDocuments()
                setStudentData(data)
            } catch (err) {
                console.error(err)
            } finally {
                setFetching(false)
            }
        }
        loadData()
    }, [])

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        setLoading(true)

        const formData = new FormData(e.currentTarget)
        const res = await uploadPpdbDocuments(formData)
        
        setLoading(false)

        if (res.error) {
            toast.error(res.error)
        } else {
            toast.success("Dokumen berhasil diunggah!", {
                description: "Status pendaftaran Anda sekarang Menunggu Verifikasi."
            })
            router.push("/ppdb/dashboard")
        }
    }

    if (fetching) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center">
                <Loader2 className="h-10 w-10 text-emerald-500 animate-spin" />
            </div>
        )
    }

    const docs = studentData?.document || {}
    const isAfirmasi = studentData?.registrationDetail?.registrationPath === "AFIRMASI"

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900 selection:bg-emerald-500/30 font-sans pb-20">
            {/* Header */}
            <header className="bg-white border-b border-slate-200 sticky top-0 z-50 shadow-sm">
                <div className="max-w-4xl mx-auto px-6 h-16 flex items-center justify-between">
                    <Link href="/ppdb/dashboard" className="flex items-center gap-2 text-slate-500 hover:text-emerald-600 transition-colors group">
                        <ArrowLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform" />
                        <span className="text-xs font-black uppercase tracking-widest">Kembali ke Dashboard</span>
                    </Link>
                    <span className="font-black tracking-tight text-emerald-600">Upload Dokumen</span>
                </div>
            </header>

            <main className="max-w-3xl mx-auto px-6 py-10 space-y-8">
                <div className="space-y-3">
                    <h1 className="text-3xl font-black text-slate-900">Upload Dokumen Persyaratan</h1>
                    <p className="text-slate-600 leading-relaxed">
                        Silakan unggah pindaian (*scan*) atau foto dokumen asli yang jelas dan dapat dibaca. Format yang didukung: JPG, PNG, atau PDF (Maks. 2MB per file).
                    </p>
                </div>

                {docs.kkUrl && docs.birthCertificateUrl && docs.diplomaUrl && (
                    <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex gap-4 mb-8 items-start">
                        <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
                        <div className="space-y-1">
                            <p className="text-sm font-bold text-emerald-700">Dokumen Wajib Sudah Lengkap</p>
                            <p className="text-xs text-emerald-600/90 leading-relaxed">
                                Anda sudah mengunggah seluruh dokumen wajib. Panitia akan segera memverifikasi data Anda. Anda dapat mengunggah ulang jika ada kesalahan file.
                            </p>
                        </div>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-6">
                    {/* KK */}
                    <Card className="border-0 shadow-lg shadow-slate-200/40 rounded-3xl overflow-hidden bg-white">
                        <CardHeader className="border-b border-slate-100 bg-slate-50/50 pb-4">
                            <CardTitle className="text-lg flex items-center justify-between text-slate-800">
                                <span className="flex items-center gap-2">
                                    <FileText className="h-5 w-5 text-blue-500" /> Kartu Keluarga (KK) <span className="text-red-500">*</span>
                                </span>
                                {docs.kkUrl && <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-200">Terunggah</Badge>}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-6">
                            <Input type="file" name="kk" accept="image/jpeg,image/png,application/pdf" className="h-12 border-slate-200 bg-white" required={!docs.kkUrl} />
                            <p className="text-xs text-slate-500 mt-2">Scan KK asli atau fotokopi legalisir terbaru.</p>
                        </CardContent>
                    </Card>

                    {/* Akta Lahir */}
                    <Card className="border-0 shadow-lg shadow-slate-200/40 rounded-3xl overflow-hidden bg-white">
                        <CardHeader className="border-b border-slate-100 bg-slate-50/50 pb-4">
                            <CardTitle className="text-lg flex items-center justify-between text-slate-800">
                                <span className="flex items-center gap-2">
                                    <FileText className="h-5 w-5 text-rose-500" /> Akta Kelahiran <span className="text-red-500">*</span>
                                </span>
                                {docs.birthCertificateUrl && <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-200">Terunggah</Badge>}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-6">
                            <Input type="file" name="akta" accept="image/jpeg,image/png,application/pdf" className="h-12 border-slate-200 bg-white" required={!docs.birthCertificateUrl} />
                            <p className="text-xs text-slate-500 mt-2">Scan Akta Kelahiran asli.</p>
                        </CardContent>
                    </Card>

                    {/* Ijazah / SKL */}
                    <Card className="border-0 shadow-lg shadow-slate-200/40 rounded-3xl overflow-hidden bg-white">
                        <CardHeader className="border-b border-slate-100 bg-slate-50/50 pb-4">
                            <CardTitle className="text-lg flex items-center justify-between text-slate-800">
                                <span className="flex items-center gap-2">
                                    <FileText className="h-5 w-5 text-amber-500" /> Ijazah / Surat Keterangan Lulus <span className="text-red-500">*</span>
                                </span>
                                {docs.diplomaUrl && <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-200">Terunggah</Badge>}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-6">
                            <Input type="file" name="ijazah" accept="image/jpeg,image/png,application/pdf" className="h-12 border-slate-200 bg-white" required={!docs.diplomaUrl} />
                            <p className="text-xs text-slate-500 mt-2">Scan Ijazah Asli atau Surat Keterangan Lulus (SKL) sementara.</p>
                        </CardContent>
                    </Card>

                    {/* Raport */}
                    <Card className="border-0 shadow-lg shadow-slate-200/40 rounded-3xl overflow-hidden bg-white">
                        <CardHeader className="border-b border-slate-100 bg-slate-50/50 pb-4">
                            <CardTitle className="text-lg flex items-center justify-between text-slate-800">
                                <span className="flex items-center gap-2">
                                    <FileText className="h-5 w-5 text-indigo-500" /> Raport Terakhir (Opsional)
                                </span>
                                {docs.reportCardUrl && <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-200">Terunggah</Badge>}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-6">
                            <Input type="file" name="raport" accept="image/jpeg,image/png,application/pdf" className="h-12 border-slate-200 bg-white" />
                            <p className="text-xs text-slate-500 mt-2">Scan raport semester terakhir (terutama untuk jalur prestasi).</p>
                        </CardContent>
                    </Card>

                    {/* Bukti Bantuan (Khusus Afirmasi) */}
                    {isAfirmasi && (
                        <Card className="border-0 shadow-lg shadow-slate-200/40 rounded-3xl overflow-hidden bg-white border-l-4 border-l-emerald-500">
                            <CardHeader className="border-b border-slate-100 bg-emerald-50/50 pb-4">
                                <CardTitle className="text-lg flex items-center justify-between text-slate-800">
                                    <span className="flex items-center gap-2">
                                        <AlertCircle className="h-5 w-5 text-emerald-600" /> Bukti KIP/PKH (Wajib Afirmasi) <span className="text-red-500">*</span>
                                    </span>
                                    {docs.otherDocumentUrl && <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-200">Terunggah</Badge>}
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="p-6">
                                <Input type="file" name="bantuan" accept="image/jpeg,image/png,application/pdf" className="h-12 border-emerald-200 bg-white" required={!docs.otherDocumentUrl} />
                                <p className="text-xs text-emerald-700 mt-2">Scan Kartu Indonesia Pintar (KIP) atau Program Keluarga Harapan (PKH).</p>
                            </CardContent>
                        </Card>
                    )}

                    <div className="pt-4">
                        <Button type="submit" disabled={loading} size="lg" className="w-full h-16 rounded-2xl text-lg font-black bg-emerald-600 hover:bg-emerald-700 text-white shadow-xl shadow-emerald-600/30 transition-all hover:scale-[1.01]">
                            {loading ? <Loader2 className="mr-2 h-6 w-6 animate-spin" /> : <UploadCloud className="mr-2 h-6 w-6" />}
                            Simpan & Unggah Dokumen
                        </Button>
                        <p className="text-center text-xs font-semibold text-slate-500 mt-4">Pastikan kembali file yang diunggah tidak terpotong dan dapat dibaca.</p>
                    </div>
                </form>
            </main>
        </div>
    )
}
