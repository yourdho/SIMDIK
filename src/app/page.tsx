import Link from "next/link";
import Image from "next/image";
import { 
    LayoutDashboard, 
    GraduationCap, 
    ArrowRight, 
    ShieldCheck, 
    UserCircle,
    MonitorPlay
} from "lucide-react";

export default function Home() {
    return (
        <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-6 relative overflow-hidden font-sans">
            {/* Decorative Background Elements */}
            <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/5 rounded-full blur-[120px]" />
            <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-indigo-500/5 rounded-full blur-[120px]" />

            <div className="w-full max-w-2xl z-10 space-y-12 animate-in fade-in zoom-in duration-700">
                {/* Header Section */}
                <div className="text-center space-y-4">
                    <div className="flex justify-center mb-6">
                        <div className="p-4 bg-white rounded-[32px] shadow-2xl shadow-primary/10 border border-primary/5">
                            <Image
                                src="/logo.jpg"
                                alt="School Logo"
                                width={80}
                                height={80}
                                className="rounded-2xl"
                            />
                        </div>
                    </div>
                    <h1 className="text-4xl md:text-5xl font-black tracking-tight text-slate-900 leading-tight">
                        PORTAL DIGITAL <span className="text-primary">SEKOLAH</span>
                    </h1>
                    <p className="text-lg text-slate-500 max-w-md mx-auto font-medium">
                        Selamat datang! Pilih layanan yang ingin Anda akses hari ini.
                    </p>
                </div>

                {/* Primary Card - Student Portal */}
                <div className="max-w-md mx-auto w-full">
                    <Link href="/mobile-siswa/ujian" className="group block">
                        <div className="relative h-64 bg-slate-900 p-8 rounded-[48px] shadow-2xl shadow-slate-900/20 hover:shadow-primary/30 hover:-translate-y-2 transition-all duration-500 overflow-hidden">
                            {/* Decorative Icon Background */}
                            <div className="absolute -top-4 -right-4 p-8 opacity-10 group-hover:opacity-20 transition-opacity text-white rotate-12">
                                <GraduationCap size={180} />
                            </div>
                            
                            <div className="relative z-10 h-full flex flex-col justify-between">
                                <div className="w-16 h-16 rounded-[24px] bg-white/10 text-white flex items-center justify-center group-hover:bg-primary transition-colors duration-500 backdrop-blur-md border border-white/10">
                                    <MonitorPlay size={32} />
                                </div>
                                
                                <div className="space-y-2">
                                    <h3 className="text-3xl font-black text-white">Portal Siswa</h3>
                                    <p className="text-slate-400 font-medium leading-tight">
                                        Masuk untuk mulai ujian, latihan soal, dan lihat hasil belajar.
                                    </p>
                                </div>

                                <div className="flex items-center gap-2 text-primary font-black text-sm uppercase tracking-widest pt-2">
                                    Mulai Sekarang
                                    <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                                </div>
                            </div>
                        </div>
                    </Link>
                </div>

                {/* Secondary Section - Admin/Staff Link */}
                <div className="pt-4 flex flex-col items-center gap-6">
                    <Link href="/login" className="group flex items-center gap-4 py-3 px-6 rounded-2xl hover:bg-white border border-transparent hover:border-slate-100 hover:shadow-xl transition-all duration-300">
                        <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-400 group-hover:bg-primary/10 group-hover:text-primary flex items-center justify-center transition-colors">
                            <ShieldCheck size={20} />
                        </div>
                        <div className="text-left">
                            <p className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] group-hover:text-primary transition-colors">Management Portal</p>
                            <p className="text-sm font-bold text-slate-600">Admin & Staff Dashboard</p>
                        </div>
                        <ArrowRight size={16} className="text-slate-300 group-hover:text-primary group-hover:translate-x-1 transition-all opacity-0 group-hover:opacity-100" />
                    </Link>

                    {/* Quick Info Dots */}
                    <div className="flex items-center gap-6 text-[10px] font-bold text-slate-300 uppercase tracking-[0.3em]">
                        <span className="hover:text-slate-500 cursor-pointer transition-colors">Bantuan</span>
                        <div className="w-1.5 h-1.5 rounded-full bg-slate-200" />
                        <span className="hover:text-slate-500 cursor-pointer transition-colors">Tentang Aplikasi</span>
                        <div className="w-1.5 h-1.5 rounded-full bg-slate-200" />
                        <span className="hover:text-slate-500 cursor-pointer transition-colors">Lisensi</span>
                    </div>
                </div>
            </div>

            {/* Footer Branding */}
            <footer className="mt-12 text-slate-400 font-bold text-[9px] uppercase tracking-[0.4em] opacity-60">
                &copy; 2026 SCHOOL MANAGEMENT SYSTEM • PREMIUM DIGITAL GATEWAY
            </footer>
        </div>
    );
}


