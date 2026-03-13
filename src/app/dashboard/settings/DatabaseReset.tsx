"use client"

import { useState } from "react"
import { resetDatabase } from "./actions"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { AlertTriangle, Database, Loader2, RefreshCw } from "lucide-react"
import { toast } from "sonner"
import { 
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog"

export function DatabaseReset() {
    const [loading, setLoading] = useState(false)
    const [showConfirm, setShowConfirm] = useState(false)

    async function handleReset() {
        setLoading(true)
        try {
            const res = await resetDatabase()
            if (res.success) {
                toast.success("Database berhasil direset ke kondisi awal")
                // Force reload to clear any cached data in UI
                window.location.reload()
            } else {
                toast.error(res.error || "Gagal mereset database")
            }
        } catch (error) {
            toast.error("Terjadi kesalahan sistem")
        } finally {
            setLoading(false)
            setShowConfirm(false)
        }
    }

    return (
        <Card className="border-red-100 shadow-md h-full">
            <CardHeader>
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-red-50 rounded-lg">
                        <Database className="h-6 w-6 text-red-600" />
                    </div>
                    <div>
                        <CardTitle className="text-xl text-red-900">Reset Data Aplikasi</CardTitle>
                        <CardDescription className="text-red-600/70 font-medium">
                            Bersihkan seluruh data operasional dan akademik.
                        </CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="bg-red-50/50 border border-red-100 rounded-xl p-4 space-y-3">
                    <div className="flex items-start gap-3">
                        <AlertTriangle className="h-5 w-5 text-red-600 mt-0.5 shrink-0" />
                        <div className="text-sm text-red-800 space-y-2">
                            <p className="font-bold underline">PERHATIAN: Tindakan ini tidak dapat dibatalkan!</p>
                            <p>Fitur ini akan menghapus seluruh data berikut:</p>
                            <ul className="list-disc list-inside space-y-1 ml-2 opacity-90">
                                <li>Semua data Siswa & Guru (beserta akun loginnya)</li>
                                <li>Seluruh riwayat Transaksi Keuangan (Billing & Sales)</li>
                                <li>Data Akademik (Tahun Ajaran, Semester, Kelas, Rombel)</li>
                                <li>Data Absensi, Jadwal, dan Hasil Ujian</li>
                                <li>Seluruh Feed & Aktivitas Sosial Siswa</li>
                            </ul>
                            <div className="pt-2 border-t border-red-200">
                                <p className="font-semibold italic">Data yang TETAP DIPERTAHANKAN:</p>
                                <ul className="list-disc list-inside space-y-1 ml-2 opacity-80 decoration-indigo-800">
                                    <li>Profil Sekolah & Akun Admin/Bendahara</li>
                                    <li>Role, Permission, & Kategori Transaksi (COA)</li>
                                    <li>Master Mapel, Tingkatan, & Jabatan</li>
                                </ul>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="flex justify-end pt-4">
                    <Button 
                        variant="destructive" 
                        size="lg"
                        className="w-full sm:w-auto font-bold gap-2 shadow-sm hover:shadow-red-200 transition-all rounded-xl py-6"
                        onClick={() => setShowConfirm(true)}
                        disabled={loading}
                    >
                        {loading ? (
                            <Loader2 className="h-5 w-5 animate-spin" />
                        ) : (
                            <RefreshCw className="h-5 w-5" />
                        )}
                        Reset Database Sekarang
                    </Button>
                </div>
            </CardContent>

            <AlertDialog open={showConfirm} onOpenChange={setShowConfirm}>
                <AlertDialogContent className="rounded-2xl border-2 border-red-100 shadow-2xl">
                    <AlertDialogHeader>
                        <AlertDialogTitle className="text-2xl font-black text-red-600 flex items-center gap-2">
                            <AlertTriangle className="h-8 w-8" />
                            KONFIRMASI RESET TOTAL
                        </AlertDialogTitle>
                        <AlertDialogDescription className="text-base text-slate-700 font-medium leading-relaxed">
                            Apakah Anda benar-benar yakin? Seluruh data operasional akan <span className="text-red-600 font-bold underline text-lg">DIHAPUS PERMANEN</span> dari server.
                            <br /><br />
                            Pastikan Anda telah melakukan backup data jika diperlukan sebelum melanjutkan proses ini.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter className="gap-2 mt-4">
                        <AlertDialogCancel className="font-bold border-slate-200 text-slate-600 rounded-xl px-8 hover:bg-slate-50">
                            Batal
                        </AlertDialogCancel>
                        <AlertDialogAction 
                            onClick={handleReset}
                            className="bg-red-600 hover:bg-red-700 font-black text-white rounded-xl px-10 shadow-lg shadow-red-100 transition-all"
                        >
                            IYA, RESET DATA
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </Card>
    )
}
