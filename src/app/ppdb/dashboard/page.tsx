import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { CheckCircle2, Clock, AlertCircle, LogOut, FileText, User as UserIcon } from "lucide-react"
import Link from "next/link"

export default async function PpdbDashboardPage() {
    const session = await auth()
    if (!session?.user?.id) redirect("/login")

    // Fetch user to get username (which is the NIK)
    const userRow = await prisma.user.findUnique({ where: { id: session.user.id } })
    if (!userRow) redirect("/login")

    // Fetch candidate data
    const results: any[] = await prisma.$queryRaw`
        SELECT 
            s.id, s.fullName, s.registrationNumber, s.studentPhone,
            r.registrationStatus, r.registrationPath, r.schoolLevelId,
            d.kkUrl
        FROM ppdb_student s
        LEFT JOIN ppdb_registration_detail r ON s.id = r.studentId
        LEFT JOIN ppdb_document d ON s.id = d.studentId
        WHERE s.nik = ${userRow.username}
    `
    const student = results[0]

    if (!student) {
        return (
            <div className="min-h-screen bg-slate-50 text-slate-900 p-6 flex flex-col items-center justify-center">
                <Card className="bg-red-50 border-red-200 max-w-md w-full">
                    <CardHeader>
                        <CardTitle className="text-red-600">Data Tidak Ditemukan</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-slate-600">Gagal memuat data pendaftaran. Silakan hubungi panitia PPDB.</p>
                        <Link href="/api/auth/signout" className="mt-4 inline-block text-red-600 font-bold hover:underline">Keluar</Link>
                    </CardContent>
                </Card>
            </div>
        )
    }

    // Dynamic Progress Calculation
    let progress = 25; // Registered
    let nextStepUrl = "/ppdb/dashboard/form";
    let nextStepText = "Lengkapi Data Sekarang";

    if (student.schoolLevelId) {
        progress = 60; // Form filled
        nextStepUrl = "/ppdb/dashboard/documents";
        nextStepText = "Lengkapi Berkas Anda";
    }
    
    if (student.kkUrl) {
        progress = 100; // Documents uploaded
        nextStepUrl = "/ppdb/dashboard/documents";
        nextStepText = "Lihat Berkas Saya";
    }

    const statusColors: any = {
        'PENDING': 'bg-amber-500/20 text-amber-500 border-amber-500/30',
        'VERIFIED': 'bg-blue-500/20 text-blue-500 border-blue-500/30',
        'ACCEPTED': 'bg-emerald-500/20 text-emerald-500 border-emerald-500/30',
        'REJECTED': 'bg-red-500/20 text-red-500 border-red-500/30',
    }

    const statusText: any = {
        'PENDING': 'Menunggu Verifikasi',
        'VERIFIED': 'Berkas Diverifikasi',
        'ACCEPTED': 'Lulus Seleksi',
        'REJECTED': 'Tidak Lulus',
    }

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900 selection:bg-emerald-500/30">
            {/* Header */}
            <header className="bg-white border-b border-slate-200 sticky top-0 z-50 shadow-sm">
                <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center border border-emerald-200">
                            <UserIcon className="h-4 w-4 text-emerald-600" />
                        </div>
                        <span className="font-black tracking-tight text-lg text-slate-800">PPDB <span className="text-emerald-600">Portal</span></span>
                    </div>
                    <Link href="/api/auth/signout" className="flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-red-500 transition-colors">
                        <LogOut className="h-4 w-4" />
                        KELUAR
                    </Link>
                </div>
            </header>

            <main className="max-w-5xl mx-auto px-6 py-12 space-y-8">
                {/* Greeting */}
                <div className="space-y-2">
                    <h1 className="text-3xl font-black text-slate-900">Halo, {student.fullName}! 👋</h1>
                    <p className="text-slate-600">Selamat datang di Dashboard Calon Siswa Baru.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Status Card */}
                    <Card className="bg-white border-0 shadow-xl shadow-slate-200/50 md:col-span-2 rounded-[2rem] overflow-hidden">
                        <CardHeader className="border-b border-slate-100 bg-slate-50/50 pb-4">
                            <div className="flex justify-between items-center">
                                <CardTitle className="text-lg text-slate-800">Status Pendaftaran</CardTitle>
                                <Badge className={statusColors[student.registrationStatus] + " px-4 py-1 rounded-full font-black tracking-wider text-xs uppercase"}>
                                    {statusText[student.registrationStatus]}
                                </Badge>
                            </div>
                        </CardHeader>
                        <CardContent className="p-8 space-y-6">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1">
                                    <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Nomor Registrasi</p>
                                    <p className="font-mono text-lg font-bold text-emerald-600">{student.registrationNumber}</p>
                                </div>
                                <div className="space-y-1">
                                    <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Jalur Pilihan</p>
                                    <p className="font-bold text-slate-800">{student.registrationPath || "UMUM"}</p>
                                </div>
                            </div>

                            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex gap-4">
                                <Clock className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                                <div className="space-y-1">
                                    <p className="text-sm font-bold text-amber-700">Lengkapi Berkas Anda</p>
                                    <p className="text-xs text-amber-600/90 leading-relaxed">
                                        Akun Anda telah berhasil dibuat. Langkah selanjutnya adalah melengkapi formulir data diri (Alamat, Orang Tua, Sekolah Asal) dan mengunggah dokumen yang diperlukan.
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Quick Actions */}
                    <div className="space-y-6">
                        <Card className="bg-emerald-50 border-emerald-100 shadow-lg shadow-emerald-100/50 rounded-[2rem]">
                            <CardHeader>
                                <CardTitle className="text-emerald-700 flex items-center gap-2">
                                    <FileText className="h-5 w-5" />
                                    Kelengkapan Data
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-2">
                                    <div className="flex justify-between text-xs font-bold">
                                        <span className="text-emerald-800">Progress</span>
                                        <span className="text-emerald-600">{progress}%</span>
                                    </div>
                                    <div className="h-2 w-full bg-emerald-200/50 rounded-full overflow-hidden">
                                        <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${progress}%` }} />
                                    </div>
                                </div>
                                
                                <Link href={nextStepUrl} className="w-full block">
                                    <button className="w-full h-12 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-black text-sm transition-colors shadow-lg shadow-emerald-500/30">
                                        {nextStepText}
                                    </button>
                                </Link>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </main>
        </div>
    )
}
