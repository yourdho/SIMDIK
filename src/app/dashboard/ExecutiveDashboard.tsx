"use client"

import { Card, CardContent } from "@/components/ui/card"
import { 
    TrendingUp, 
    GraduationCap, 
    Users, 
    ArrowUpRight, 
    CreditCard, 
    CheckCircle2,
    Briefcase,
    Zap,
    BarChart3,
    Activity
} from "lucide-react"
import { DashboardChart } from "./DashboardChart"
import { 
    LineChart, 
    Line, 
    XAxis, 
    YAxis, 
    CartesianGrid, 
    Tooltip, 
    ResponsiveContainer,
    AreaChart,
    Area
} from 'recharts'

interface ExecutiveDashboardProps {
    data: any
}

import { useState, useEffect } from "react"

export function ExecutiveDashboard({ data }: ExecutiveDashboardProps) {
    const [mounted, setMounted] = useState(false);
    useEffect(() => {
        setMounted(true);
    }, []);

    if (!data || !mounted) return null

    const stats = [
        {
            title: "Omzet Sekolah (Bulan Ini)",
            value: `Rp ${data.finance?.incomeThisMonth.toLocaleString('id-ID')}`,
            icon: TrendingUp,
            color: "text-emerald-600",
            bg: "bg-emerald-50"
        },
        {
            title: "Total Tunggakan",
            value: `Rp ${data.finance?.totalArrears.toLocaleString('id-ID')}`,
            icon: CreditCard,
            color: "text-rose-600",
            bg: "bg-rose-50"
        },
        {
            title: "Rata-rata Nilai Siswa",
            value: data.academic?.avgScore || "0",
            icon: GraduationCap,
            color: "text-blue-600",
            bg: "bg-blue-50"
        },
        {
            title: "Total Guru Aktif",
            value: data.academic?.totalTeachers.toString() || "0",
            icon: Briefcase,
            color: "text-indigo-600",
            bg: "bg-indigo-50"
        }
    ]

    return (
        <div className="space-y-8">
            {/* Executive KPI Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {stats.map((stat, i) => (
                    <Card key={i} className="border-none shadow-sm rounded-3xl overflow-hidden card-hover transition-all duration-300 hover:shadow-md bg-white border border-slate-100">
                        <CardContent className="p-6">
                            <div className="flex items-center justify-between">
                                <div className={`p-3 rounded-2xl ${stat.bg} ${stat.color}`}>
                                    <stat.icon size={22} />
                                </div>
                                <Activity size={16} className="text-slate-200" />
                            </div>
                            <div className="mt-4">
                                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em]">
                                    {stat.title}
                                </p>
                                <h3 className="text-xl font-black mt-1 text-slate-900 tracking-tight">
                                    {stat.value}
                                </h3>
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Financial Health Summary */}
                <Card className="lg:col-span-2 border-none shadow-sm rounded-3xl p-8 bg-white overflow-hidden border border-slate-100">
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h3 className="text-xl font-black flex items-center gap-3">
                                <div className="w-1.5 h-6 bg-emerald-500 rounded-full"></div>
                                Kesehatan Keuangan & Academic
                            </h3>
                            <p className="text-sm text-muted-foreground mt-1 ml-4">Ringkasan arus kas harian sekolah.</p>
                        </div>
                        <div className="flex gap-2">
                             <div className="w-3 h-3 rounded-full bg-indigo-500"></div>
                             <span className="text-[10px] font-bold text-slate-400 uppercase">Cash Flow</span>
                        </div>
                    </div>

                    <div className="w-full h-[350px]">
                        <DashboardChart data={data.chartData || []} />
                    </div>
                </Card>

                {/* Academic Pulse */}
                <Card className="border-none shadow-sm rounded-3xl p-8 bg-indigo-600 text-white relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-8 text-white/5">
                        <Zap size={150} />
                    </div>
                    
                    <div className="relative z-10 flex flex-col h-full">
                        <h3 className="text-xl font-black flex items-center gap-3 mb-8">
                            <div className="w-1.5 h-6 bg-white rounded-full"></div>
                            Academic Pulse
                        </h3>

                        <div className="space-y-6 flex-1">
                            <div className="p-5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10">
                                <p className="text-[10px] font-black text-indigo-300 uppercase tracking-widest mb-1">Kehadiran Hari Ini</p>
                                <div className="flex items-end gap-2">
                                    <p className="text-3xl font-black text-white">{data.academic?.attendanceToday}</p>
                                    <p className="text-xs text-indigo-200 mb-1.5 font-bold">Siswa Hadir</p>
                                </div>
                            </div>

                            <div className="p-5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10">
                                <p className="text-[10px] font-black text-indigo-300 uppercase tracking-widest mb-1">Tren Kehadiran (28 Hari)</p>
                                <div className="h-20 w-full mt-2 min-w-0">
                                    <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                                        <AreaChart data={data.academicTrends || []}>
                                            <defs>
                                                <linearGradient id="colorTrend" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#818cf8" stopOpacity={0.8}/>
                                                <stop offset="95%" stopColor="#818cf8" stopOpacity={0}/>
                                                </linearGradient>
                                            </defs>
                                            <Area type="monotone" dataKey="present" stroke="#fff" fillOpacity={1} fill="url(#colorTrend)" strokeWidth={2} />
                                        </AreaChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                        </div>

                        <div className="mt-8 pt-6 border-t border-white/10">
                            <div className="flex items-center justify-between">
                                <div className="text-center">
                                    <p className="text-lg font-black">{data.academic?.activeStudents}</p>
                                    <p className="text-[9px] font-black text-indigo-200 uppercase tracking-widest">Siswa</p>
                                </div>
                                <div className="w-px h-8 bg-white/10"></div>
                                <div className="text-center">
                                    <p className="text-lg font-black">{data.academic?.totalTeachers}</p>
                                    <p className="text-[9px] font-black text-indigo-200 uppercase tracking-widest">Guru</p>
                                </div>
                                <div className="w-px h-8 bg-white/10"></div>
                                <div className="text-center">
                                    <p className="text-lg font-black">{data.finance?.totalStudents || 0}</p>
                                    <p className="text-[9px] font-black text-indigo-200 uppercase tracking-widest">Akun</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </Card>
            </div>
            
            {/* Quick Action Box */}
            <div className="bg-slate-50 border border-slate-100 rounded-[2rem] p-8 flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-white shadow-sm flex items-center justify-center text-indigo-600">
                        <BarChart3 size={28} />
                    </div>
                    <div>
                        <h4 className="text-lg font-black text-slate-900">Butuh Laporan Lengkap?</h4>
                        <p className="text-sm text-slate-500 font-medium">Download data keuangan dan akademik dalam format Excel atau PDF.</p>
                    </div>
                </div>
                <div className="flex gap-3">
                    <button className="px-6 py-3 rounded-2xl bg-white border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 transition-all shadow-sm">
                        Laporan Akademik
                    </button>
                    <button className="px-6 py-3 rounded-2xl bg-indigo-600 text-white font-bold hover:bg-indigo-700 transition-all shadow-md shadow-indigo-100">
                        Laporan Keuangan
                    </button>
                </div>
            </div>
        </div>
    )
}
