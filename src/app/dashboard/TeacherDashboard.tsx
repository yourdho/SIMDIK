"use client"

import { Card, CardContent } from "@/components/ui/card"
import { 
    Calendar, 
    Users, 
    BookOpen, 
    CheckCircle, 
    Clock, 
    AlertCircle,
    ChevronRight,
    GraduationCap,
    ArrowUpRight
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"

interface TeacherDashboardProps {
    data: any
}

export function TeacherDashboard({ data }: TeacherDashboardProps) {
    if (!data) return null

    const stats = [
        {
            title: "Total Siswa Diampu",
            value: data.stats.totalStudents.toString(),
            icon: Users,
            color: "text-blue-600",
            bg: "bg-blue-50"
        },
        {
            title: "Total Rombel",
            value: data.stats.totalRombel.toString(),
            icon: BookOpen,
            color: "text-emerald-600",
            bg: "bg-emerald-50"
        },
        {
            title: "Jadwal Hari Ini",
            value: data.stats.schedulesTodayCount.toString(),
            icon: Calendar,
            color: "text-indigo-600",
            bg: "bg-indigo-50"
        },
        {
            title: "Absensi Belum Terisi",
            value: data.stats.pendingAttendance.toString(),
            icon: AlertCircle,
            color: data.stats.pendingAttendance > 0 ? "text-rose-600" : "text-slate-400",
            bg: data.stats.pendingAttendance > 0 ? "bg-rose-50" : "bg-slate-50"
        }
    ]

    return (
        <div className="space-y-8">
            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {stats.map((stat, i) => (
                    <Card key={i} className="border-none shadow-sm rounded-2xl overflow-hidden card-hover transition-all duration-300 hover:shadow-md">
                        <CardContent className="p-6">
                            <div className="flex items-center justify-between">
                                <div className={`p-3 rounded-xl ${stat.bg} ${stat.color}`}>
                                    <stat.icon size={24} />
                                </div>
                                <div className="p-2 rounded-lg bg-slate-50">
                                    <ArrowUpRight size={14} className="text-slate-400" />
                                </div>
                            </div>
                            <div className="mt-4">
                                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                                    {stat.title}
                                </p>
                                <h3 className="text-2xl font-black mt-1 text-foreground">
                                    {stat.value}
                                </h3>
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Today's Schedule List */}
                <Card className="lg:col-span-2 border-none shadow-sm rounded-3xl p-8 bg-white">
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h3 className="text-xl font-black flex items-center gap-3">
                                <div className="w-1.5 h-6 bg-indigo-500 rounded-full"></div>
                                Jadwal Mengajar Hari Ini
                            </h3>
                            <p className="text-sm text-muted-foreground mt-1 ml-4 text-balance">Daftar sesi pengajaran yang harus Anda isi absensinya hari ini.</p>
                        </div>
                    </div>

                    <div className="space-y-4">
                        {data.todaySchedule.length > 0 ? (
                            data.todaySchedule.map((item: any, idx: number) => (
                                <div key={idx} className="flex items-center justify-between p-4 rounded-2xl border border-slate-100 hover:border-indigo-100 hover:bg-indigo-50/30 transition-all group">
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 rounded-xl bg-slate-50 flex flex-col items-center justify-center text-slate-400 group-hover:bg-white group-hover:shadow-sm transition-all">
                                            <Clock size={16} />
                                            <span className="text-[10px] font-bold mt-1 uppercase">{item.startTime.split(':')[0]}</span>
                                        </div>
                                        <div>
                                            <h4 className="font-bold text-foreground">{item.subject}</h4>
                                            <div className="flex items-center gap-2 mt-0.5">
                                                <Badge variant="outline" className="text-[10px] py-0 border-slate-200 text-slate-500 font-bold bg-white">
                                                    {item.rombel}
                                                </Badge>
                                                <span className="text-[10px] text-muted-foreground font-medium">• {item.studentCount} Siswa</span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        {item.hasAttended ? (
                                            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-100">
                                                <CheckCircle size={14} />
                                                <span className="text-xs font-black uppercase tracking-tight">Sudah Absen</span>
                                            </div>
                                        ) : (
                                            <Button size="sm" className="rounded-full bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-200">
                                                Isi Absen <ChevronRight size={14} className="ml-1" />
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="py-12 text-center bg-slate-50 rounded-3xl border border-dashed border-slate-200">
                                <Calendar className="mx-auto h-12 w-12 text-slate-300" />
                                <h3 className="mt-4 text-sm font-bold text-slate-900">Tidak ada jadwal hari ini</h3>
                                <p className="mt-1 text-xs text-slate-500">Anda tidak memiliki jadwal mengajar terdaftar untuk hari ini.</p>
                            </div>
                        )}
                    </div>
                </Card>

                {/* Quick Actions / Performance */}
                <Card className="border-none shadow-sm rounded-3xl p-8 bg-gradient-to-br from-indigo-900 to-indigo-950 text-white relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-8 text-white/5">
                        <GraduationCap size={150} />
                    </div>
                    
                    <div className="relative z-10 flex flex-col h-full">
                        <h3 className="text-xl font-black flex items-center gap-3 mb-8">
                            <div className="w-1.5 h-6 bg-cyan-400 rounded-full"></div>
                            Informasi Guru
                        </h3>

                        <div className="space-y-6 flex-1">
                            <div className="p-5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10">
                                <p className="text-[10px] font-black text-cyan-400 uppercase tracking-widest mb-1">Status Akademik</p>
                                <p className="text-lg font-bold text-white">Aktif Mengajar</p>
                                <p className="text-xs text-white/50 mt-1">Semester Ganjil 2025/2026</p>
                            </div>

                            <div className="p-5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10">
                                <p className="text-[10px] font-black text-cyan-400 uppercase tracking-widest mb-1">Bank Soal Anda</p>
                                <p className="text-2xl font-black text-white">{data.stats.totalPackages}</p>
                                <p className="text-xs text-white/50 mt-1">Paket soal ujian terbit</p>
                            </div>
                        </div>

                        <div className="mt-8 pt-6 border-t border-white/5">
                            <Button variant="outline" className="w-full rounded-2xl bg-transparent border-white/20 text-white hover:bg-white hover:text-indigo-900 transition-all font-bold">
                                Lihat Semua Jadwal
                            </Button>
                        </div>
                    </div>
                </Card>
            </div>
        </div>
    )
}
