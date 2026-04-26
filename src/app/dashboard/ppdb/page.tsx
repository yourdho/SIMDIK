import { UserPlus, ClipboardList, Settings, Users, GraduationCap } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { getRegistrations } from "./actions"
import { getRombels, getAcademicYears } from "../students/actions"
import PpdbClient from "./PpdbClient"

export default async function Page() {
    const [registrations, rombels, academicYears] = await Promise.all([
        getRegistrations(),
        getRombels(),
        getAcademicYears()
    ])

    return (
        <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-20">
            <div className="flex flex-col gap-1">
                <h1 className="text-4xl font-black tracking-tight text-slate-900">PPDB Online</h1>
                <p className="text-slate-500 font-medium">Sistem Penerimaan Peserta Didik Baru Terintegrasi</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="border-none shadow-xl shadow-slate-200/50 rounded-[2.5rem] overflow-hidden bg-white ring-1 ring-slate-200/60 group hover:ring-primary/20 transition-all">
                    <CardHeader className="bg-slate-50/50 border-b border-slate-100 py-6 px-8">
                        <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center border border-primary/20 shadow-sm mb-4 group-hover:scale-110 transition-transform">
                            <UserPlus className="h-6 w-6 text-primary" />
                        </div>
                        <CardTitle className="text-xl font-bold">Pendaftaran Baru</CardTitle>
                        <CardDescription>Kelola formulir dan entri pendaftaran siswa baru.</CardDescription>
                    </CardHeader>
                    <CardContent className="p-8">
                        <div className="flex items-center justify-between">
                            <span className="text-sm font-bold text-slate-500">Total Masuk</span>
                            <span className="text-2xl font-black text-primary">{registrations.length}</span>
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-none shadow-xl shadow-slate-200/50 rounded-[2.5rem] overflow-hidden bg-white ring-1 ring-slate-200/60 group hover:ring-amber-500/20 transition-all">
                    <CardHeader className="bg-slate-50/50 border-b border-slate-100 py-6 px-8">
                        <div className="h-12 w-12 rounded-2xl bg-amber-500/10 flex items-center justify-center border border-amber-500/20 shadow-sm mb-4 group-hover:scale-110 transition-transform">
                            <ClipboardList className="h-6 w-6 text-amber-500" />
                        </div>
                        <CardTitle className="text-xl font-bold">Verifikasi Berkas</CardTitle>
                        <CardDescription>Validasi kelengkapan dokumen calon siswa.</CardDescription>
                    </CardHeader>
                    <CardContent className="p-8">
                        <div className="flex items-center justify-between">
                            <span className="text-sm font-bold text-slate-500">Menunggu</span>
                            <span className="text-2xl font-black text-amber-500">
                                {registrations.filter((r: any) => r.status === 'PENDING').length}
                            </span>
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-none shadow-xl shadow-slate-200/50 rounded-[2.5rem] overflow-hidden bg-white ring-1 ring-slate-200/60 group hover:ring-emerald-500/20 transition-all">
                    <CardHeader className="bg-slate-50/50 border-b border-slate-100 py-6 px-8">
                        <div className="h-12 w-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20 shadow-sm mb-4 group-hover:scale-110 transition-transform">
                            <GraduationCap className="h-6 w-6 text-emerald-500" />
                        </div>
                        <CardTitle className="text-xl font-bold">Resmi Diterima</CardTitle>
                        <CardDescription>Calon siswa yang sudah masuk ke database utama.</CardDescription>
                    </CardHeader>
                    <CardContent className="p-8">
                        <div className="flex items-center justify-between">
                            <span className="text-sm font-bold text-slate-500">Berhasil</span>
                            <span className="text-2xl font-black text-emerald-500">
                                {registrations.filter((r: any) => r.status === 'ACCEPTED').length}
                            </span>
                        </div>
                    </CardContent>
                </Card>
            </div>

            <PpdbClient 
                initialData={registrations} 
                rombels={rombels} 
                academicYears={academicYears} 
            />
        </div>
    )
}
