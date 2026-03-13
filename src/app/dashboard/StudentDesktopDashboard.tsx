"use client"

import { Card, CardContent } from "@/components/ui/card"
import { 
    Calendar, 
    CreditCard, 
    Trophy, 
    Clock, 
    ChevronRight,
    Wallet,
    PiggyBank,
    BookOpen,
    GraduationCap,
    CheckCircle2
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { format } from "date-fns"
import { id } from "date-fns/locale"

interface StudentDesktopDashboardProps {
    data: any
}

export function StudentDesktopDashboard({ data }: StudentDesktopDashboardProps) {
    if (!data) return null

    const stats = [
        {
            title: "Saldo Tabungan",
            value: `Rp ${data.financials.savingsBalance.toLocaleString('id-ID')}`,
            icon: PiggyBank,
            color: "text-emerald-600",
            bg: "bg-emerald-50"
        },
        {
            title: "Tunggakan Tagihan",
            value: `Rp ${data.financials.unpaidAmount.toLocaleString('id-ID')}`,
            icon: CreditCard,
            color: data.financials.unpaidAmount > 0 ? "text-rose-600" : "text-slate-400",
            bg: data.financials.unpaidAmount > 0 ? "bg-rose-50" : "bg-slate-50"
        },
        {
            title: "Jadwal Hari Ini",
            value: data.todaySchedule.length.toString(),
            icon: Calendar,
            color: "text-blue-600",
            bg: "bg-blue-50"
        },
        {
            title: "Tagihan Pending",
            value: data.financials.pendingBillsCount.toString(),
            icon: Clock,
            color: data.financials.pendingBillsCount > 0 ? "text-orange-600" : "text-slate-400",
            bg: data.financials.pendingBillsCount > 0 ? "bg-orange-50" : "bg-slate-50"
        }
    ]

    return (
        <div className="space-y-8">
            {/* Student Persona Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {stats.map((stat, i) => (
                    <Card key={i} className="border-none shadow-sm rounded-3xl overflow-hidden card-hover transition-all duration-300 hover:shadow-md bg-white">
                        <CardContent className="p-6">
                            <div className="flex items-center justify-between">
                                <div className={`p-3 rounded-2xl ${stat.bg} ${stat.color}`}>
                                    <stat.icon size={22} />
                                </div>
                            </div>
                            <div className="mt-4">
                                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">
                                    {stat.title}
                                </p>
                                <h3 className="text-xl font-black mt-1 text-slate-900 truncate">
                                    {stat.value}
                                </h3>
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Personal Schedule */}
                <Card className="lg:col-span-2 border-none shadow-sm rounded-3xl p-8 bg-white">
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h3 className="text-xl font-black flex items-center gap-3">
                                <div className="w-1.5 h-6 bg-blue-500 rounded-full"></div>
                                Jadwal Pelajaran Anda
                            </h3>
                            <p className="text-sm text-muted-foreground mt-1 ml-4">{data.rombelName} • {format(new Date(), "EEEE, d MMMM yyyy", { locale: id })}</p>
                        </div>
                    </div>

                    <div className="space-y-4">
                        {data.todaySchedule.length > 0 ? (
                            data.todaySchedule.map((item: any, idx: number) => (
                                <div key={idx} className="flex items-center justify-between p-5 rounded-3xl bg-slate-50 border border-slate-100 hover:border-blue-200 hover:bg-blue-50/20 transition-all group">
                                    <div className="flex items-center gap-5">
                                        <div className="w-14 h-14 rounded-2xl bg-white shadow-sm flex flex-col items-center justify-center text-blue-600 transition-all group-hover:scale-105">
                                            <BookOpen size={20} />
                                            <span className="text-[10px] font-black mt-1 uppercase tracking-tighter">{item.time.split(' - ')[0]}</span>
                                        </div>
                                        <div>
                                            <h4 className="font-bold text-slate-900 group-hover:text-blue-700 transition-colors">{item.subject}</h4>
                                            <p className="text-xs text-slate-500 font-medium mt-1">Guru: {item.teacher}</p>
                                        </div>
                                    </div>
                                    <ChevronRight size={20} className="text-slate-300 group-hover:text-blue-400 transform group-hover:translate-x-1 transition-all" />
                                </div>
                            ))
                        ) : (
                            <div className="py-20 text-center bg-slate-50 rounded-[2.5rem] border border-dashed border-slate-200">
                                <Calendar className="mx-auto h-16 w-16 text-slate-200" />
                                <h3 className="mt-4 text-lg font-black text-slate-900">Libur!</h3>
                                <p className="mt-1 text-sm text-slate-500 font-medium">Tidak ada jadwal pelajaran untuk hari ini.</p>
                            </div>
                        )}
                    </div>
                </Card>

                {/* Recent Academic / Highlights */}
                <Card className="border-none shadow-sm rounded-3xl p-8 bg-[#1e293b] text-white relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-8 text-white/5">
                        <Trophy size={180} />
                    </div>
                    
                    <div className="relative z-10 flex flex-col h-full">
                        <h3 className="text-xl font-black flex items-center gap-3 mb-8">
                            <div className="w-1.5 h-6 bg-yellow-400 rounded-full"></div>
                            Riwayat Nilai Terbaru
                        </h3>

                        <div className="space-y-6 flex-1">
                            {data.recentGrades.length > 0 ? (
                                data.recentGrades.map((grade: any, idx: number) => (
                                    <div key={idx} className="p-4 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all">
                                        <div className="flex justify-between items-start mb-2">
                                            <div>
                                                <p className="font-bold text-white text-sm truncate max-w-[140px]">{grade.subject}</p>
                                                <p className="text-[10px] text-white/40 uppercase font-black tracking-widest">{format(new Date(grade.date), "d MMM yyyy")}</p>
                                            </div>
                                            <div className="px-3 py-1 rounded-xl bg-yellow-400 text-slate-900 font-black text-xs">
                                                {grade.score}
                                            </div>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="p-6 rounded-2xl bg-white/5 border border-white/10 text-center">
                                    <p className="text-sm text-white/50 font-medium">Belum ada nilai ujian terbaru.</p>
                                </div>
                            )}
                        </div>

                        <div className="mt-8 pt-6 border-t border-white/10">
                            <Button className="w-full rounded-2xl bg-indigo-500 hover:bg-indigo-600 font-bold text-white shadow-lg shadow-indigo-500/20">
                                Lihat Laporan Lengkap
                            </Button>
                        </div>
                    </div>
                </Card>
            </div>
            
            {/* Quick Financial Summary Bar */}
            <div className="bg-emerald-50 border border-emerald-100/50 rounded-[2.5rem] p-8 flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="flex items-center gap-5">
                    <div className="w-16 h-16 rounded-[1.5rem] bg-white shadow-sm flex items-center justify-center text-emerald-600">
                        <Wallet size={32} />
                    </div>
                    <div>
                        <h4 className="text-xl font-black text-slate-900">Saldo Tabungan Anda</h4>
                        <div className="flex items-center gap-2 text-emerald-600 mt-1">
                            <CheckCircle2 size={16} />
                            <p className="text-sm font-black uppercase tracking-widest">Tervalidasi Sistem</p>
                        </div>
                    </div>
                </div>
                <div className="text-right">
                    <p className="text-3xl font-black text-slate-900">Rp {data.financials.savingsBalance.toLocaleString('id-ID')}</p>
                    <p className="text-[11px] text-slate-400 font-bold uppercase tracking-widest mt-1">Saldo Tersedia Saat Ini</p>
                </div>
            </div>
        </div>
    )
}
