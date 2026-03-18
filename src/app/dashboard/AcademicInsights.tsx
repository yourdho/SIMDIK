"use client"

import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { 
    Users, 
    BookOpen, 
    MessageCircle, 
    Share2, 
    ThumbsUp, 
    UserCheck, 
    Award,
    TrendingUp,
    Calendar,
    Clock,
    School
} from 'lucide-react'
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    BarChart,
    Bar,
    Cell,
    PieChart,
    Pie
} from 'recharts'
import { useState, useEffect } from 'react'
import { cn } from "@/lib/utils"

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6']

export function AcademicInsights({ data }: { data: any }) {
    const [mounted, setMounted] = useState(false)
    useEffect(() => {
        setMounted(true)
    }, [])

    if (!data) return <div>Gagal memuat insight akademik</div>
    if (!mounted) return <div className="h-[400px] w-full bg-white animate-pulse rounded-[2.5rem]" />

    return (
        <div className="space-y-6 animate-in fade-in duration-700">
            {/* Main Trend Chart Section */}
            <Card className="border-none shadow-[0_8px_30px_rgb(0,0,0,0.04)] rounded-[2.5rem] bg-white overflow-hidden">
                <CardHeader className="p-8 pb-0">
                    <div className="flex items-center gap-3 text-slate-400 font-bold text-[10px] uppercase tracking-[0.2em] mb-2">
                        <Calendar className="w-4 h-4" /> Periode: Semester Aktif
                    </div>
                    <div className="flex items-baseline gap-4">
                        <h2 className="text-3xl font-black text-slate-800">
                            {data.summary.attendanceToday} Kehadiran
                        </h2>
                        <div className="text-emerald-500 font-bold text-sm flex items-center gap-1">
                            <TrendingUp className="w-4 h-4" /> +166% dari periode sebelumnya
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-8">
                    <div className="h-[300px] w-full min-w-0">
                        <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                            <AreaChart data={data.attendanceTrends} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="colorAttendance" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.1} />
                                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                <XAxis 
                                    dataKey="date" 
                                    axisLine={false} 
                                    tickLine={false} 
                                    tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 700 }}
                                    dy={10}
                                />
                                <YAxis 
                                    axisLine={false} 
                                    tickLine={false} 
                                    tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 700 }}
                                    tickFormatter={(val) => `${val}%`}
                                />
                                <Tooltip 
                                    contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                                    cursor={{ stroke: '#6366f1', strokeWidth: 2, strokeDasharray: '5 5' }}
                                />
                                <Area 
                                    type="monotone" 
                                    dataKey="present" 
                                    stroke="#6366f1" 
                                    strokeWidth={3} 
                                    fillOpacity={1} 
                                    fill="url(#colorAttendance)" 
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-12 pt-8 border-t border-slate-50">
                        <div className="space-y-2">
                            <div className="flex items-center gap-2 text-slate-400 mb-1">
                                <UserCheck className="w-4 h-4" />
                                <span className="text-[10px] font-black uppercase tracking-widest">Hadir Hari Ini</span>
                            </div>
                            <div className="flex items-baseline gap-2">
                                <span className="text-2xl font-black text-slate-800">{data.summary.attendanceToday}</span>
                                <span className="text-xs font-bold text-slate-400">Siswa</span>
                            </div>
                        </div>
                        <div className="space-y-2">
                            <div className="flex items-center gap-2 text-slate-400 mb-1">
                                <Award className="w-4 h-4" />
                                <span className="text-[10px] font-black uppercase tracking-widest">Rata-rata Nilai</span>
                            </div>
                            <div className="flex items-baseline gap-2">
                                <span className="text-2xl font-black text-slate-800">{data.summary.avgScore}</span>
                                <span className="text-xs font-bold text-slate-400">/ 100</span>
                            </div>
                        </div>
                        <div className="space-y-2">
                            <div className="flex items-center gap-2 text-slate-400 mb-1">
                                <School className="w-4 h-4" />
                                <span className="text-[10px] font-black uppercase tracking-widest">Total Guru</span>
                            </div>
                            <div className="flex items-baseline gap-2">
                                <span className="text-2xl font-black text-slate-800">{data.summary.totalTeachers}</span>
                                <span className="text-xs font-bold text-slate-400">Aktif</span>
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Breakdown Area */}
                <Card className="lg:col-span-2 border-none shadow-sm rounded-[2rem] p-8 space-y-8 bg-white">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                        {/* Popular Subjects */}
                        <div className="space-y-6">
                            <div>
                                <h3 className="text-sm font-black text-slate-800 uppercase tracking-tight flex items-center gap-2">
                                    <BookOpen className="w-4 h-4 text-indigo-500" />
                                    Pelajaran Terpopuler
                                </h3>
                                <p className="text-[10px] font-bold text-slate-400 uppercase mt-1">Berdasarkan partisipasi ujian</p>
                            </div>
                            <div className="space-y-4">
                                {data.popularSubjects.map((item: any, idx: number) => (
                                    <div key={idx} className="space-y-1.5">
                                        <div className="flex justify-between text-xs font-bold">
                                            <span className="text-slate-600">{item.name}</span>
                                            <span className="text-slate-400">{item.count} Ujian</span>
                                        </div>
                                        <div className="h-1.5 w-full bg-slate-50 rounded-full overflow-hidden">
                                            <div 
                                                className="h-full bg-indigo-500 rounded-full transition-all duration-1000" 
                                                style={{ width: `${(item.count / data.popularSubjects[0].count) * 100}%` }}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Top Students */}
                        <div className="space-y-6">
                            <div>
                                <h3 className="text-sm font-black text-slate-800 uppercase tracking-tight flex items-center gap-2">
                                    <Award className="w-4 h-4 text-emerald-500" />
                                    Juara Umum
                                </h3>
                                <p className="text-[10px] font-bold text-slate-400 uppercase mt-1">Nilai rata-rata tertinggi</p>
                            </div>
                            <div className="space-y-4">
                                {data.topStudents.map((item: any, idx: number) => (
                                    <div key={idx} className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-100/50">
                                        <div className="flex items-center gap-3 overflow-hidden">
                                            <div className={cn(
                                                "w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs shrink-0",
                                                idx === 0 ? "bg-amber-100 text-amber-600" : "bg-white text-slate-400"
                                            )}>
                                                {idx + 1}
                                            </div>
                                            <div className="truncate">
                                                <p className="font-black text-slate-700 text-xs truncate leading-tight">{item.name}</p>
                                                <p className="text-[9px] text-slate-400 font-black uppercase tracking-tighter mt-0.5">{item.rombel}</p>
                                            </div>
                                        </div>
                                        <div className="text-right shrink-0">
                                            <p className="text-xs font-black text-indigo-600 leading-none">{item.avg.toFixed(1)}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="h-px bg-slate-50 w-full" />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                        {/* Most Punctual Teachers */}
                        <div className="space-y-6">
                            <div>
                                <h3 className="text-sm font-black text-slate-800 uppercase tracking-tight flex items-center gap-2">
                                    <Clock className="w-4 h-4 text-orange-500" />
                                    Guru Paling Tepat Waktu
                                </h3>
                                <p className="text-[10px] font-bold text-slate-400 uppercase mt-1">Berdasarkan presensi kelas</p>
                            </div>
                            <div className="space-y-4">
                                {data.punctualTeachers.map((item: any, idx: number) => (
                                    <div key={idx} className="flex items-center gap-4">
                                        <div className="w-6 h-6 rounded-lg bg-indigo-50 flex items-center justify-center text-[10px] font-black text-indigo-500">
                                            {idx + 1}
                                        </div>
                                        <div className="flex-1 space-y-1">
                                            <div className="flex justify-between text-xs font-bold">
                                                <div className="flex flex-col">
                                                    <span className="text-slate-600 truncate max-w-[120px]">{item.name}</span>
                                                    <span className="text-[9px] text-slate-400 capitalize font-medium">Presensi: {item.count} Sesi</span>
                                                </div>
                                                <span className="text-emerald-500">{((item.ratio || 0) * 100).toFixed(0)}% Tepat</span>
                                            </div>
                                            <div className="h-1 w-full bg-slate-50 rounded-full overflow-hidden">
                                                <div 
                                                    className="h-full bg-emerald-400 rounded-full transition-all duration-1000" 
                                                    style={{ width: `${(item.ratio || 0) * 100}%` }}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Popular Teachers */}
                        <div className="space-y-6">
                            <div>
                                <h3 className="text-sm font-black text-slate-800 uppercase tracking-tight flex items-center gap-2">
                                    <ThumbsUp className="w-4 h-4 text-rose-500" />
                                    Interaksi Guru Tertinggi
                                </h3>
                                <p className="text-[10px] font-bold text-slate-400 uppercase mt-1">Berdasarkan interaksi akademik</p>
                            </div>
                            <div className="space-y-4">
                                {data.popularTeachers.map((item: any, idx: number) => (
                                    <div key={idx} className="flex items-center gap-4">
                                        <div className="w-6 h-6 rounded-lg bg-indigo-50 flex items-center justify-center text-[10px] font-black text-indigo-500">
                                            {idx + 1}
                                        </div>
                                        <div className="flex-1 space-y-1">
                                            <div className="flex justify-between text-xs font-bold">
                                                <span className="text-slate-600 truncate max-w-[120px]">{item.name}</span>
                                                <span className="text-indigo-500">{item.count}</span>
                                            </div>
                                            <div className="h-1 w-full bg-slate-50 rounded-full overflow-hidden">
                                                <div 
                                                    className="h-full bg-indigo-400 rounded-full" 
                                                    style={{ width: `${(item.count || 0) / (data.popularTeachers[0]?.count || 1) * 100}%` }}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="h-px bg-slate-50 w-full" />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                        {/* Diligent Students */}
                        <div className="space-y-6">
                            <div>
                                <h3 className="text-sm font-black text-slate-800 uppercase tracking-tight flex items-center gap-2">
                                    <UserCheck className="w-4 h-4 text-emerald-500" />
                                    Siswa Paling Rajin
                                </h3>
                                <p className="text-[10px] font-bold text-slate-400 uppercase mt-1">Kehadiran terbanyak di kelas</p>
                            </div>
                            <div className="space-y-4">
                                {data.diligentStudents.map((item: any, idx: number) => (
                                    <div key={idx} className="flex items-center justify-between p-3 rounded-2xl bg-emerald-50/30 border border-emerald-100/50">
                                        <div className="flex items-center gap-3 overflow-hidden">
                                            <div className="w-8 h-8 rounded-xl bg-white text-emerald-600 flex items-center justify-center font-black text-xs shrink-0 border border-emerald-100 shadow-sm">
                                                {idx + 1}
                                            </div>
                                            <div className="truncate">
                                                <p className="font-black text-slate-700 text-xs truncate leading-tight">{item.name}</p>
                                                <p className="text-[9px] text-slate-400 font-black uppercase tracking-tighter mt-0.5">{item.rombel}</p>
                                            </div>
                                        </div>
                                        <div className="text-right shrink-0">
                                            <p className="text-xs font-black text-emerald-600 leading-none">{item.present} Sesi</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Truant Students */}
                        <div className="space-y-6">
                            <div>
                                <h3 className="text-sm font-black text-slate-800 uppercase tracking-tight flex items-center gap-2">
                                    <Users className="w-4 h-4 text-rose-500" />
                                    Siswa Sering Bolos
                                </h3>
                                <p className="text-[10px] font-bold text-slate-400 uppercase mt-1">Ketidakhadiran (Alpa/Absen) tertinggi</p>
                            </div>
                            <div className="space-y-4">
                                {data.truantStudents.map((item: any, idx: number) => (
                                    <div key={idx} className="flex items-center justify-between p-3 rounded-2xl bg-rose-50/30 border border-rose-100/50">
                                        <div className="flex items-center gap-3 overflow-hidden">
                                            <div className="w-8 h-8 rounded-xl bg-white text-rose-600 flex items-center justify-center font-black text-xs shrink-0 border border-rose-100 shadow-sm">
                                                {idx + 1}
                                            </div>
                                            <div className="truncate">
                                                <p className="font-black text-slate-700 text-xs truncate leading-tight">{item.name}</p>
                                                <p className="text-[9px] text-slate-400 font-black uppercase tracking-tighter mt-0.5">{item.rombel}</p>
                                            </div>
                                        </div>
                                        <div className="text-right shrink-0">
                                            <p className="text-xs font-black text-rose-600 leading-none">{item.absent} Bolos</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </Card>

                {/* Right Column - Distribution */}
                <Card className="border-none shadow-sm rounded-[2rem] p-8 flex flex-col items-center bg-white">
                    <div className="w-full mb-8 text-center">
                        <h3 className="text-sm font-black text-slate-800 uppercase tracking-tight">Sebaran Siswa</h3>
                        <p className="text-[10px] font-bold text-slate-400 uppercase mt-1">Berdasarkan Tingkatan Kelas</p>
                    </div>
                    
                    <div className="h-[250px] w-full relative min-w-0">
                        <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                            <PieChart>
                                <Pie
                                    data={data.studentDistribution}
                                    innerRadius={70}
                                    outerRadius={90}
                                    paddingAngle={8}
                                    cornerRadius={10}
                                    dataKey="value"
                                >
                                    {data.studentDistribution.map((entry: any, index: number) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                            </PieChart>
                        </ResponsiveContainer>
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
                            <p className="text-2xl font-black text-slate-800 leading-none">{data.summary.activeStudents}</p>
                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-[0.2em] mt-1">Total Siswa</p>
                        </div>
                    </div>

                    <div className="w-full mt-8 space-y-3">
                        {data.studentDistribution.map((item: any, idx: number) => (
                            <div key={idx} className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                                    <span className="text-xs font-bold text-slate-600 uppercase tracking-tighter">{item.name}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="text-xs font-black text-slate-800">{((item.value / data.summary.activeStudents) * 100).toFixed(1)}%</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </Card>
            </div>

            {/* Top Students Per Class Section */}
            <div className="space-y-6 pt-6 border-t border-slate-100">
                <div className="flex items-center gap-3">
                    <div className="w-1.5 h-6 bg-amber-500 rounded-full"></div>
                    <h3 className="text-xl font-black text-slate-800">Siswa Terbaik Per Kelas</h3>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {data.bestPerClass?.map((item: any, idx: number) => (
                        <Card key={idx} className="border-none shadow-sm rounded-3xl p-6 bg-white overflow-hidden relative group hover:shadow-md transition-all">
                            <div className="absolute -top-4 -right-4 p-4 text-slate-50 group-hover:text-amber-500/10 transition-colors">
                                <Award size={120} />
                            </div>
                            <div className="relative z-10">
                                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 text-white font-black text-[10px] uppercase tracking-widest mb-6">
                                    {item.rombelName}
                                </div>
                                
                                <div className="space-y-6">
                                    {item.bestScore && (
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0 border border-amber-200/50 shadow-sm">
                                                <Award size={24} />
                                            </div>
                                            <div className="overflow-hidden">
                                                <p className="text-[10px] font-black text-amber-600 uppercase tracking-widest leading-none mb-1">Akademik Terbaik</p>
                                                <p className="font-bold text-slate-800 text-sm truncate">{item.bestScore.name}</p>
                                                <div className="flex items-center gap-1 mt-0.5">
                                                    <div className="px-1.5 py-0.5 rounded text-[9px] font-black bg-amber-50 text-amber-600 border border-amber-100">
                                                        Rata-rata {item.bestScore.value}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {item.bestAttendance && (
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-200/50 shadow-sm">
                                                <UserCheck size={24} />
                                            </div>
                                            <div className="overflow-hidden">
                                                <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest leading-none mb-1">Absensi Teraktif</p>
                                                <p className="font-bold text-slate-800 text-sm truncate">{item.bestAttendance.name}</p>
                                                <div className="flex items-center gap-1 mt-0.5">
                                                    <div className="px-1.5 py-0.5 rounded text-[9px] font-black bg-emerald-50 text-emerald-600 border border-emerald-100">
                                                        {item.bestAttendance.value} Sesi Hadir
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </Card>
                    ))}
                </div>
            </div>
        </div>
    )
}
