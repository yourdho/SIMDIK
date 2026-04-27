"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { 
    FileText, CheckCircle2, XCircle, ExternalLink, 
    User, Home, Users, School, ClipboardCheck 
} from "lucide-react"
import { updateRegistrationStatus } from "./actions"
import { toast } from "sonner"

interface VerificationModalProps {
    registration: any | null
    open: boolean
    onOpenChange: (open: boolean) => void
}

export function VerificationModal({ registration, open, onOpenChange }: VerificationModalProps) {
    const [loading, setLoading] = useState(false)

    if (!registration) return null

    const docs = registration.docs || {}

    async function handleVerify(status: "VERIFIED" | "REJECTED") {
        setLoading(true)
        const res = await updateRegistrationStatus(registration.id, status)
        setLoading(false)
        if (res.success) {
            toast.success(status === "VERIFIED" ? "Berkas terverifikasi!" : "Pendaftaran ditolak.")
            onOpenChange(false)
        } else {
            toast.error(res.error)
        }
    }

    const DocRow = ({ label, url, color }: { label: string; url?: string | null; color: string }) => (
        <div className="flex items-center justify-between py-3 border-b border-slate-100 last:border-0">
            <div className="flex items-center gap-3">
                {url 
                    ? <CheckCircle2 className={`h-5 w-5 text-${color}-500 shrink-0`} />
                    : <XCircle className="h-5 w-5 text-slate-300 shrink-0" />
                }
                <span className={`text-sm font-semibold ${url ? "text-slate-800" : "text-slate-400"}`}>{label}</span>
            </div>
            {url ? (
                <a 
                    href={url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className={`flex items-center gap-1 text-xs font-bold text-${color}-600 hover:text-${color}-700 hover:underline`}
                >
                    Lihat File <ExternalLink className="h-3 w-3" />
                </a>
            ) : (
                <span className="text-xs text-slate-300 font-medium">Belum diunggah</span>
            )}
        </div>
    )

    const requiredDocs = [
        { label: "Kartu Keluarga (KK)", url: docs.kkUrl, color: "blue" },
        { label: "Akta Kelahiran", url: docs.birthCertificateUrl, color: "rose" },
        { label: "Ijazah / SKL", url: docs.diplomaUrl, color: "amber" },
    ]
    const optionalDocs = [
        { label: "Raport Terakhir", url: docs.reportCardUrl, color: "indigo" },
        { label: "Bukti KIP/PKH (Afirmasi)", url: docs.otherDocumentUrl, color: "emerald" },
    ]

    const allRequiredFilled = requiredDocs.every(d => !!d.url)

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl rounded-3xl p-0 overflow-hidden bg-white">
                <DialogHeader className="px-8 pt-8 pb-0">
                    <DialogTitle className="text-2xl font-black text-slate-900 flex items-center gap-3">
                        <div className="h-10 w-10 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center">
                            <ClipboardCheck className="h-5 w-5 text-blue-500" />
                        </div>
                        Verifikasi Berkas
                    </DialogTitle>
                </DialogHeader>

                <div className="px-8 pt-6 pb-8 space-y-6 max-h-[75vh] overflow-y-auto">
                    {/* Identity Summary */}
                    <div className="bg-slate-50 rounded-2xl p-5 space-y-3 border border-slate-100">
                        <p className="text-xs font-black uppercase tracking-widest text-slate-400">Data Pendaftar</p>
                        <div className="grid grid-cols-2 gap-x-6 gap-y-2">
                            <div className="flex items-start gap-2">
                                <User className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                                <div>
                                    <p className="text-xs text-slate-500">Nama Lengkap</p>
                                    <p className="text-sm font-bold text-slate-800">{registration.name}</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-2">
                                <FileText className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                                <div>
                                    <p className="text-xs text-slate-500">No. Registrasi</p>
                                    <p className="text-sm font-mono font-bold text-emerald-600">{registration.registrationNumber}</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-2">
                                <Home className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                                <div>
                                    <p className="text-xs text-slate-500">Jalur</p>
                                    <p className="text-sm font-bold text-slate-800">{registration.registrationPath || "UMUM"}</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-2">
                                <School className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                                <div>
                                    <p className="text-xs text-slate-500">Sekolah Asal</p>
                                    <p className="text-sm font-bold text-slate-800">{registration.previousSchool || "-"}</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-2">
                                <Users className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                                <div>
                                    <p className="text-xs text-slate-500">Kontak</p>
                                    <p className="text-sm font-bold text-slate-800">{registration.phone || registration.parentPhone || "-"}</p>
                                </div>
                            </div>
                            <div>
                                <p className="text-xs text-slate-500">Status Saat Ini</p>
                                <StatusBadge status={registration.status} />
                            </div>
                        </div>
                    </div>

                    {/* Required Documents */}
                    <div>
                        <p className="text-xs font-black uppercase tracking-widest text-slate-400 mb-3">Dokumen Wajib</p>
                        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-5">
                            {requiredDocs.map(d => <DocRow key={d.label} {...d} />)}
                        </div>
                    </div>

                    {/* Optional Documents */}
                    <div>
                        <p className="text-xs font-black uppercase tracking-widest text-slate-400 mb-3">Dokumen Pendukung</p>
                        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-5">
                            {optionalDocs.map(d => <DocRow key={d.label} {...d} />)}
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-3 pt-2">
                        <Button 
                            variant="outline"
                            className="flex-1 h-12 rounded-2xl font-bold border-rose-200 text-rose-600 hover:bg-rose-50"
                            disabled={loading}
                            onClick={() => handleVerify("REJECTED")}
                        >
                            <XCircle className="mr-2 h-4 w-4" />
                            Tolak
                        </Button>
                        <Button 
                            className="flex-1 h-12 rounded-2xl font-bold bg-blue-600 hover:bg-blue-700 text-white"
                            disabled={loading || !allRequiredFilled}
                            onClick={() => handleVerify("VERIFIED")}
                        >
                            <CheckCircle2 className="mr-2 h-4 w-4" />
                            {allRequiredFilled ? "Verifikasi Berkas" : "Dokumen Wajib Belum Lengkap"}
                        </Button>
                    </div>

                    {!allRequiredFilled && (
                        <p className="text-center text-xs text-amber-600 font-semibold -mt-3">
                            ⚠️ Tombol verifikasi akan aktif setelah pendaftar mengunggah semua dokumen wajib.
                        </p>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    )
}

function StatusBadge({ status }: { status: string }) {
    switch (status) {
        case 'PENDING': return <Badge className="mt-1 bg-amber-50 text-amber-600 border-amber-200 hover:bg-amber-100">Pending</Badge>
        case 'VERIFIED': return <Badge className="mt-1 bg-blue-50 text-blue-600 border-blue-200 hover:bg-blue-100">Terverifikasi</Badge>
        case 'ACCEPTED': return <Badge className="mt-1 bg-emerald-50 text-emerald-600 border-emerald-200 hover:bg-emerald-100">Diterima</Badge>
        case 'REJECTED': return <Badge className="mt-1 bg-rose-50 text-rose-600 border-rose-200 hover:bg-rose-100">Ditolak</Badge>
        default: return <Badge className="mt-1">{status}</Badge>
    }
}
