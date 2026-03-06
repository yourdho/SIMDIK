import Link from "next/link";
import Image from "next/image";
import { LayoutDashboard, GraduationCap, ArrowRight, ShieldCheck, UserCircle } from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Decorative Background Elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/5 rounded-full blur-[120px]" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-indigo-500/5 rounded-full blur-[120px]" />

      <div className="w-full max-w-4xl z-10 space-y-12 animate-in fade-in zoom-in duration-700">
        {/* Header Section */}
        <div className="text-center space-y-4">
          <div className="flex justify-center mb-6">
            <div className="p-4 bg-white rounded-[32px] shadow-2xl shadow-primary/10 border border-primary/5">
              <Image
                src="/logo.jpg"
                alt="School Logo"
                width={80}
                height={80}
                className="rounded-2xl shrink-0"
              />
            </div>
          </div>
          <h1 className="text-4xl md:text-6xl font-black tracking-tight text-slate-900 leading-tight">
            Portal Digital <span className="text-primary">Sekolah</span>
          </h1>
          <p className="text-lg text-slate-500 max-w-xl mx-auto font-medium">
            Selamat datang di ekosistem digital sekolah. Silahkan pilih layanan yang ingin Anda akses hari ini.
          </p>
        </div>

        {/* Navigation Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-3xl mx-auto">
          {/* Dashboard Admin/Staff Card */}
          <Link href="/login" className="group block">
            <div className="h-full bg-white p-8 rounded-[48px] border border-slate-100 shadow-sm hover:shadow-2xl hover:border-primary/20 hover:-translate-y-2 transition-all duration-500 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-8 opacity-[0.03] group-hover:opacity-10 transition-opacity">
                <ShieldCheck size={140} />
              </div>
              
              <div className="relative z-10 space-y-6">
                <div className="w-16 h-16 rounded-[24px] bg-primary/10 text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-colors duration-500 shadow-inner">
                  <LayoutDashboard size={32} />
                </div>
                
                <div className="space-y-2">
                  <h3 className="text-2xl font-black text-slate-900 group-hover:text-primary transition-colors">Admin & Staff</h3>
                  <p className="text-slate-500 font-medium leading-relaxed">
                    Kelola data akademik, keuangan, dan pengaturan sistem sekolah secara terpusat.
                  </p>
                </div>

                <div className="flex items-center gap-2 text-primary font-black text-sm uppercase tracking-widest pt-2">
                  Masuk Sekarang
                  <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </div>
          </Link>

          {/* Ujian Portal Card */}
          <Link href="/ujian" className="group block">
            <div className="h-full bg-slate-900 p-8 rounded-[48px] shadow-2xl shadow-slate-900/20 hover:shadow-indigo-500/20 hover:-translate-y-2 transition-all duration-500 relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:opacity-20 transition-opacity text-white">
                <GraduationCap size={140} />
              </div>
              
              <div className="relative z-10 space-y-6">
                <div className="w-16 h-16 rounded-[24px] bg-white/10 text-white flex items-center justify-center group-hover:bg-indigo-500 transition-colors duration-500 backdrop-blur-md border border-white/10">
                  <GraduationCap size={32} />
                </div>
                
                <div className="space-y-2">
                  <h3 className="text-2xl font-black text-white">Portal Ujian</h3>
                  <p className="text-slate-400 font-medium leading-relaxed">
                    Akses pengerjaan ujian online, latihan soal, dan lihat hasil evaluasi belajar mandiri.
                  </p>
                </div>

                <div className="flex items-center gap-2 text-indigo-400 font-black text-sm uppercase tracking-widest pt-2 group-hover:text-indigo-300 transition-colors">
                  Mulai Ujian
                  <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </div>
          </Link>
        </div>

        {/* Extra Quick Links */}
        <div className="flex flex-wrap justify-center gap-4 text-sm font-bold text-slate-400 uppercase tracking-widest">
            <div className="flex items-center gap-2 hover:text-slate-600 cursor-pointer transition-colors">
                <UserCircle size={18} />
                Profil Sekolah
            </div>
            <div className="w-1.5 h-1.5 rounded-full bg-slate-200 self-center" />
            <div className="flex items-center gap-2 hover:text-slate-600 cursor-pointer transition-colors">
                Informasi & Bantuan
            </div>
        </div>
      </div>

      {/* Footer Branding */}
      <footer className="mt-12 text-slate-400 font-bold text-[10px] uppercase tracking-[0.3em]">
        &copy; 2026 School Management System • Premium Digital Experience
      </footer>
    </div>
  );
}
