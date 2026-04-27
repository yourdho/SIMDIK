import Link from "next/link";
import { 
    CheckCircle2, 
    Info, 
    MapPin, 
    Users, 
    GraduationCap, 
    FileText, 
    AlertCircle, 
    Lightbulb,
    ArrowRight,
    ArrowLeft,
    Stethoscope,
    Briefcase
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function PpdbInfoPage() {
    return (
        <div className="min-h-screen bg-slate-50 text-slate-900 selection:bg-emerald-500/30">
            {/* Ambient Background */}
            <div className="fixed inset-0 overflow-hidden pointer-events-none">
                <div className="absolute -top-1/4 -left-1/4 w-1/2 h-1/2 bg-indigo-500/10 rounded-full blur-[120px]" />
                <div className="absolute -bottom-1/4 -right-1/4 w-1/2 h-1/2 bg-emerald-500/10 rounded-full blur-[120px]" />
            </div>

            <div className="relative z-10 max-w-5xl mx-auto px-6 py-12 space-y-16">
                {/* Navigation */}
                <div className="flex items-center justify-between">
                    <Link href="/" className="flex items-center gap-2 text-slate-500 hover:text-emerald-600 transition-colors group">
                        <ArrowLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform" />
                        <span className="text-xs font-black uppercase tracking-widest">Kembali ke Portal</span>
                    </Link>
                    <Badge variant="outline" className="border-emerald-200 text-emerald-600 bg-emerald-50 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-[0.2em]">
                        Tahun Ajaran 2026/2027
                    </Badge>
                </div>

                {/* Hero Section */}
                <div className="text-center space-y-6">
                    <h1 className="text-5xl md:text-7xl font-black tracking-tighter leading-none text-slate-800">
                        INFORMASI <br /> <span className="text-emerald-600">PPDB ONLINE</span>
                    </h1>
                    <p className="text-slate-600 max-w-2xl mx-auto text-lg font-medium leading-relaxed">
                        Selamat datang di sistem Penerimaan Peserta Didik Baru. 
                        Silakan pelajari informasi syarat dan jalur pendaftaran di bawah ini sebelum memulai proses pendaftaran.
                    </p>
                </div>

                {/* Main Content Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* Syarat Umum */}
                    <Card className="bg-white border-0 shadow-xl shadow-slate-200/50 rounded-[2.5rem] overflow-hidden border-t-emerald-500 border-t-4">
                        <CardHeader className="p-8 pb-4">
                            <div className="h-12 w-12 rounded-2xl bg-emerald-100 flex items-center justify-center mb-4">
                                <FileText className="h-6 w-6 text-emerald-600" />
                            </div>
                            <CardTitle className="text-2xl font-black text-slate-800">1. Syarat Umum</CardTitle>
                            <CardDescription className="text-slate-500">Dokumen dan batasan usia pendaftar</CardDescription>
                        </CardHeader>
                        <CardContent className="p-8 pt-0 space-y-6">
                            <div className="space-y-3">
                                <h4 className="font-bold text-emerald-600 text-sm uppercase tracking-wider flex items-center gap-2">
                                    <GraduationCap className="h-4 w-4" /> Untuk SMP (dari SD)
                                </h4>
                                <ul className="space-y-2 text-sm text-slate-700">
                                    <li className="flex gap-3"><CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" /> Usia maks. 15 tahun pada 1 Juli berjalan</li>
                                    <li className="flex gap-3"><CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" /> Lulus SD/MI atau sederajat</li>
                                    <li className="flex gap-3"><CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" /> Ijazah / Surat Keterangan Lulus (SKL)</li>
                                    <li className="flex gap-3"><CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" /> Kartu Keluarga (KK) & Akta Kelahiran</li>
                                    <li className="flex gap-3"><CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" /> NISN (Nomor Induk Siswa Nasional)</li>
                                </ul>
                            </div>
                            <div className="space-y-3">
                                <h4 className="font-bold text-blue-600 text-sm uppercase tracking-wider flex items-center gap-2">
                                    <Briefcase className="h-4 w-4" /> Untuk SMK (dari SMP)
                                </h4>
                                <ul className="space-y-2 text-sm text-slate-700">
                                    <li className="flex gap-3"><CheckCircle2 className="h-4 w-4 text-blue-500 shrink-0 mt-0.5" /> Usia maksimal 21 tahun</li>
                                    <li className="flex gap-3"><CheckCircle2 className="h-4 w-4 text-blue-500 shrink-0 mt-0.5" /> Lulus SMP/MTs atau sederajat</li>
                                    <li className="flex gap-3"><CheckCircle2 className="h-4 w-4 text-blue-500 shrink-0 mt-0.5" /> Ijazah / SKL, KK, dan Akta Lahir</li>
                                    <li className="flex gap-3"><CheckCircle2 className="h-4 w-4 text-blue-500 shrink-0 mt-0.5" /> <span className="font-bold">Khusus Jurusan Tertentu:</span> Tes kesehatan & tidak buta warna</li>
                                </ul>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Jalur Pendaftaran */}
                    <Card className="bg-white border-0 shadow-xl shadow-slate-200/50 rounded-[2.5rem] overflow-hidden border-t-indigo-500 border-t-4">
                        <CardHeader className="p-8 pb-4">
                            <div className="h-12 w-12 rounded-2xl bg-indigo-100 flex items-center justify-center mb-4">
                                <MapPin className="h-6 w-6 text-indigo-600" />
                            </div>
                            <CardTitle className="text-2xl font-black text-slate-800">2. Jalur Pendaftaran</CardTitle>
                            <CardDescription className="text-slate-500">Pilih jalur yang sesuai dengan kondisi Anda</CardDescription>
                        </CardHeader>
                        <CardContent className="p-8 pt-0 space-y-4">
                            {[
                                { title: "Zonasi", desc: "Berdasarkan jarak rumah ke sekolah (Kuota ±50%)", color: "indigo" },
                                { title: "Afirmasi", desc: "Keluarga kurang mampu (KIP/PKH) & Disabilitas", color: "rose" },
                                { title: "Prestasi", desc: "Berdasarkan Nilai Rapor atau Piagam Lomba", color: "amber" },
                                { title: "Perpindahan", desc: "Anak ASN / TNI / POLRI / Pindah Tugas Ortu", color: "emerald" },
                            ].map((jalur, i) => (
                                <div key={i} className="group p-4 rounded-2xl bg-slate-50 border border-slate-100 hover:bg-slate-100 transition-colors">
                                    <div className="flex justify-between items-start mb-1">
                                        <h5 className="font-black text-slate-800">{jalur.title}</h5>
                                    </div>
                                    <p className="text-xs text-slate-600 font-medium leading-relaxed">{jalur.desc}</p>
                                </div>
                            ))}
                        </CardContent>
                    </Card>

                    {/* Aturan & Khusus SMK */}
                    <div className="space-y-8">
                        <Card className="bg-white border border-slate-200 rounded-[2.5rem] shadow-sm">
                            <CardHeader className="p-8 pb-4">
                                <CardTitle className="text-xl font-black flex items-center gap-3 text-slate-800">
                                    <AlertCircle className="h-5 w-5 text-rose-500" />
                                    Aturan Penting
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="p-8 pt-0">
                                <ul className="space-y-3 text-sm text-slate-600 font-medium">
                                    <li className="flex gap-2"><span>❌</span> Tidak diperbolehkan adanya pungutan liar.</li>
                                    <li className="flex gap-2"><span>✔️</span> Satu KK minimal berdomisili 1 tahun.</li>
                                    <li className="flex gap-2"><span>✔️</span> Data harus sesuai dengan Dapodik asal.</li>
                                    <li className="flex gap-2"><span>✔️</span> Seleksi transparan secara online.</li>
                                </ul>
                            </CardContent>
                        </Card>

                        <Card className="bg-white border border-slate-200 rounded-[2.5rem] border-l-4 border-l-blue-500 shadow-sm">
                            <CardHeader className="p-8 pb-4">
                                <CardTitle className="text-xl font-black flex items-center gap-3 text-slate-800">
                                    <Info className="h-5 w-5 text-blue-500" />
                                    Khusus SMK
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="p-8 pt-0 text-sm text-slate-600 font-medium space-y-2">
                                <p>Seleksi berbasis jurusan dapat menyertakan:</p>
                                <ul className="list-disc list-inside space-y-1 pl-2">
                                    <li>Tes minat & bakat</li>
                                    <li>Tes fisik ringan / Wawancara</li>
                                    <li>Penjurusan langsung saat pendaftaran</li>
                                </ul>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Tips & Masalah */}
                    <div className="space-y-8">
                        <Card className="bg-indigo-50 border-indigo-100 rounded-[2.5rem]">
                            <CardHeader className="p-8 pb-4">
                                <CardTitle className="text-xl font-black flex items-center gap-3 text-indigo-900">
                                    <Lightbulb className="h-5 w-5 text-amber-500" />
                                    Tips Lolos
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="p-8 pt-0">
                                <ul className="space-y-3 text-sm text-indigo-800 font-medium">
                                    <li className="flex gap-3"><ArrowRight className="h-4 w-4 text-amber-500 shrink-0" /> Daftar lebih dari 1 sekolah pilihan.</li>
                                    <li className="flex gap-3"><ArrowRight className="h-4 w-4 text-amber-500 shrink-0" /> Cek radius zonasi sebelum submit.</li>
                                    <li className="flex gap-3"><ArrowRight className="h-4 w-4 text-amber-500 shrink-0" /> Siapkan scan dokumen jauh-jauh hari.</li>
                                </ul>
                            </CardContent>
                        </Card>

                        <div className="p-8 rounded-[2.5rem] bg-rose-50 border border-rose-100">
                            <h4 className="font-black text-rose-600 mb-4 flex items-center gap-2 uppercase tracking-widest text-xs">
                                <AlertCircle className="h-4 w-4" /> Masalah yang Sering Terjadi
                            </h4>
                            <div className="grid grid-cols-1 gap-3">
                                <div className="text-xs text-rose-800 bg-white p-3 rounded-xl border border-rose-100">KK baru kurang dari 1 tahun sering ditolak sistem zonasi.</div>
                                <div className="text-xs text-rose-800 bg-white p-3 rounded-xl border border-rose-100">Salah pilih jalur pendaftaran (tidak bisa diubah setelah submit).</div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Call to Action */}
                <div className="pt-12 text-center space-y-8">
                    <div className="h-px w-full bg-slate-200" />
                    <div className="space-y-4">
                        <h3 className="text-2xl font-black text-slate-800">Siap Menjadi Bagian Dari Kami?</h3>
                        <p className="text-slate-600 font-medium">Klik tombol di bawah untuk masuk ke formulir pendaftaran.</p>
                    </div>
                    <div className="flex flex-col md:flex-row items-center justify-center gap-4">
                        <Button asChild size="lg" className="h-16 px-12 rounded-2xl text-lg font-black bg-emerald-600 hover:bg-emerald-700 text-white shadow-xl shadow-emerald-600/30 group">
                            <Link href="/ppdb/register">
                                Mulai Pendaftaran
                                <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                            </Link>
                        </Button>
                        <Button asChild variant="outline" size="lg" className="h-16 px-12 rounded-2xl text-lg font-black border-slate-300 text-slate-700 bg-white hover:bg-slate-50 shadow-sm">
                            <Link href="/login">
                                Login Akun PPDB
                            </Link>
                        </Button>
                    </div>
                </div>
            </div>

            {/* Footer */}
            <footer className="py-12 border-t border-slate-200 text-center text-[10px] font-black text-slate-400 uppercase tracking-[0.5em]">
                &copy; 2026 PPDB ONLINE SYSTEM • POWERED BY DIGITAL GATEWAY
            </footer>
        </div>
    );
}
