import Link from "next/link";
import Image from "next/image";
import {
    LayoutDashboard,
    GraduationCap,
    ArrowRight,
    ShieldCheck,
    MonitorPlay,
    Smartphone,
    FileText,
    Rocket,
    UserPlus
} from "lucide-react";

import { prisma } from "@/lib/prisma";

export default async function Home() {
    const profile = await (prisma as any).schoolprofile.findFirst();

    return (
        <div className="min-h-screen bg-gradient-to-br from-[#0f172a] via-[#1e1b4b] to-[#0f172a] flex flex-col items-center justify-center p-6 relative overflow-hidden font-sans text-white">
            {/* Ambient Background Elements */}
            <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-indigo-500/10 rounded-full blur-[120px] pointer-events-none" />
            <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-purple-500/10 rounded-full blur-[120px] pointer-events-none" />
            <div className="absolute top-[20%] left-[30%] w-64 h-64 bg-primary/5 rounded-full blur-[100px] pointer-events-none" />

            <div className="w-full max-w-4xl z-10 space-y-16 animate-in fade-in zoom-in duration-1000">
                {/* Header Section */}
                <div className="text-center space-y-6">
                    <div className="flex justify-center mb-8">
                        <div className="p-1 bg-gradient-to-tr from-white/20 to-transparent rounded-[2.5rem] shadow-2xl">
                            <div className="bg-slate-900/80 backdrop-blur-2xl p-5 rounded-[2.3rem] border border-white/10">
                                <Image
                                    src={profile?.logo || "/logo.png"}
                                    alt="School Logo"
                                    width={70}
                                    height={70}
                                    className="rounded-[1.5rem] object-contain"
                                />
                            </div>
                        </div>
                    </div>
                    <div className="space-y-4">
                        <BadgeGeneric text="Premium Digital Gateway" />
                        <h1 className="text-5xl md:text-7xl font-black tracking-tighter leading-tight bg-clip-text text-transparent bg-gradient-to-b from-white via-white to-white/40 uppercase">
                            PORTAL DIGITAL <br /><span className="text-indigo-400">{profile?.name || "Sistem Informasi Sekolah"}</span>
                        </h1>
                        <p className="text-lg text-slate-400 max-w-lg mx-auto font-medium leading-relaxed">
                            Akses layanan pendidikan modern dalam satu genggaman. Pilih portal Anda di bawah ini.
                        </p>
                    </div>
                </div>

                {/* Main Options Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 w-full">
                    {/* Student Portal Card */}
                    <Link href="/mobile-siswa" className="group">
                        <div className="relative h-72 bg-white/5 backdrop-blur-xl border border-white/10 p-8 rounded-[3rem] shadow-2xl transition-all duration-500 hover:bg-white/10 hover:-translate-y-2 hover:border-indigo-500/50 overflow-hidden">
                            <div className="absolute -top-10 -right-10 p-10 opacity-5 group-hover:opacity-10 transition-opacity text-white rotate-12">
                                <FileText size={200} />
                            </div>

                            <div className="relative z-10 h-full flex flex-col justify-between">
                                <div className="w-16 h-16 rounded-[1.5rem] bg-indigo-500/20 text-indigo-400 flex items-center justify-center group-hover:bg-indigo-500 group-hover:text-white transition-all duration-500 border border-indigo-500/30">
                                    <Smartphone size={32} />
                                </div>

                                <div className="space-y-2">
                                    <h3 className="text-3xl font-black text-white group-hover:text-indigo-300 transition-colors">Portal Siswa</h3>
                                    <p className="text-slate-400 font-medium leading-snug">
                                        Absensi mandiri, Ujian online, dan monitoring hasil belajar.
                                    </p>
                                </div>

                                <div className="flex items-center gap-2 text-indigo-400 font-black text-xs uppercase tracking-widest pt-2">
                                    Masuk Portal →
                                </div>
                            </div>
                        </div>
                    </Link>

                    {/* Management Portal Card */}
                    <Link href="/login" className="group">
                        <div className="relative h-72 bg-white/5 backdrop-blur-xl border border-white/10 p-8 rounded-[3rem] shadow-2xl transition-all duration-500 hover:bg-white/10 hover:-translate-y-2 hover:border-purple-500/50 overflow-hidden">
                            <div className="absolute -top-10 -right-10 p-10 opacity-5 group-hover:opacity-10 transition-opacity text-white rotate-12">
                                <ShieldCheck size={200} />
                            </div>

                            <div className="relative z-10 h-full flex flex-col justify-between">
                                <div className="w-16 h-16 rounded-[1.5rem] bg-purple-500/20 text-purple-400 flex items-center justify-center group-hover:bg-purple-500 group-hover:text-white transition-all duration-500 border border-purple-500/30">
                                    <LayoutDashboard size={32} />
                                </div>

                                <div className="space-y-2">
                                    <h3 className="text-3xl font-black text-white group-hover:text-purple-300 transition-colors">Management</h3>
                                    <p className="text-slate-400 font-medium leading-snug">
                                        Admin, Guru, dan Staff operasional sekolah.
                                    </p>
                                </div>

                                <div className="flex items-center gap-2 text-purple-400 font-black text-xs uppercase tracking-widest pt-2">
                                    Dashboard Staff →
                                </div>
                            </div>
                        </div>
                    </Link>

                    {/* PPDB Portal Card */}
                    <Link href="/ppdb/info" className="group">
                        <div className="relative h-72 bg-white/5 backdrop-blur-xl border border-white/10 p-8 rounded-[3rem] shadow-2xl transition-all duration-500 hover:bg-white/10 hover:-translate-y-2 hover:border-emerald-500/50 overflow-hidden">
                            <div className="absolute -top-10 -right-10 p-10 opacity-5 group-hover:opacity-10 transition-opacity text-white rotate-12">
                                <GraduationCap size={200} />
                            </div>

                            <div className="relative z-10 h-full flex flex-col justify-between">
                                <div className="w-16 h-16 rounded-[1.5rem] bg-emerald-500/20 text-emerald-400 flex items-center justify-center group-hover:bg-emerald-500 group-hover:text-white transition-all duration-500 border border-emerald-500/30">
                                    <UserPlus size={32} />
                                </div>

                                <div className="space-y-2">
                                    <h3 className="text-3xl font-black text-white group-hover:text-emerald-300 transition-colors">PPDB Online</h3>
                                    <p className="text-slate-400 font-medium leading-snug">
                                        Pendaftaran siswa baru, informasi syarat, dan hasil seleksi.
                                    </p>
                                </div>

                                <div className="flex items-center gap-2 text-emerald-400 font-black text-xs uppercase tracking-widest pt-2">
                                    Info Pendaftaran →
                                </div>
                            </div>
                        </div>
                    </Link>
                </div>

                {/* Bottom Stats/Links */}
                <div className="pt-8 flex flex-col items-center gap-8">
                    <div className="flex items-center gap-10 text-[10px] font-black text-white/30 uppercase tracking-[0.3em]">
                        <span className="hover:text-white/60 transition-colors cursor-pointer">Panduan Pengguna</span>
                        <div className="w-1 h-1 rounded-full bg-white/20" />
                        <span className="hover:text-white/60 transition-colors cursor-pointer">Bantuan Teknis</span>
                    </div>

                    <div className="px-6 py-2.5 rounded-full bg-white/5 border border-white/10 backdrop-blur-md flex items-center gap-3">
                        <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)] animate-pulse" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Sistem Berjalan Normal • v1.0.4</span>
                    </div>
                </div>
            </div>

            {/* Footer Branding */}
            <footer className="absolute bottom-8 left-0 right-0 text-center text-white/10 font-black text-[9px] uppercase tracking-[0.5em]">
                &copy; 2026 SCHOOL MANAGEMENT SYSTEM • ADVANCED ARCHITECTURE
            </footer>
        </div>
    );
}

function BadgeGeneric({ text }: { text: string }) {
    return (
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 text-[10px] font-black uppercase tracking-[0.2em] shadow-lg shadow-indigo-500/10">
            <Rocket size={12} fill="currentColor" />
            {text}
        </div>
    )
}
