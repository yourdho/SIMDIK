"use client"

import { useState, useEffect, useCallback } from "react"
import { 
    Activity, 
    Calendar as CalendarIcon, 
    Clock, 
    UserCheck, 
    BookOpen, 
    Search, 
    RefreshCw, 
    Filter,
    Terminal,
    User,
    ArrowRight,
    SearchX
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { 
    Table, 
    TableBody, 
    TableCell, 
    TableHead, 
    TableHeader, 
    TableRow 
} from "@/components/ui/table"
import {
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from "@/components/ui/tabs"
import { getSystemLogs } from "./actions"
import { format } from "date-fns"
import { id } from "date-fns/locale"
import { cn } from "@/lib/utils"

export function LogViewer() {
    const [selectedDate, setSelectedDate] = useState(format(new Date(), "yyyy-MM-dd"))
    const [data, setData] = useState<any>(null)
    const [loading, setLoading] = useState(true)
    const [searchQuery, setSearchQuery] = useState("")
    const [isMounted, setIsMounted] = useState(false)

    useEffect(() => {
        setIsMounted(true)
    }, [])

    const loadData = useCallback(async () => {
        try {
            setLoading(true)
            const res = await getSystemLogs(selectedDate)
            if (res && res.success) {
                setData(res.data)
            }
        } catch (err) {
            console.error("Failed to load logs:", err)
        } finally {
            setLoading(false)
        }
    }, [selectedDate])

    useEffect(() => {
        loadData()
    }, [loadData])

    const filteredStaff = data?.staffAttendance?.filter((log: any) => 
        log.teacher?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        log.status?.toLowerCase().includes(searchQuery.toLowerCase())
    ) || []

    const filteredLessons = data?.lessonAttendance?.filter((log: any) =>
        log.teacher?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        log.schedule?.rombel?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        log.schedule?.subject?.name?.toLowerCase().includes(searchQuery.toLowerCase())
    ) || []

    return (
        <div className="flex flex-col gap-8 pb-10">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div className="space-y-1">
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-slate-950 flex items-center justify-center text-white shadow-2xl">
                            <Terminal className="w-6 h-6" />
                        </div>
                        <div>
                            <h1 className="text-3xl font-black tracking-tight text-slate-900 uppercase">System Intelligence Logs</h1>
                            <p className="text-muted-foreground font-medium flex items-center gap-2">
                                Monitoring aktivitas operasional sekolah secara real-time
                                <Badge variant="secondary" className="bg-emerald-50 text-emerald-600 border-emerald-100 uppercase tracking-widest text-[9px] px-2 py-0.5 ml-2">Live Logs</Badge>
                            </p>
                        </div>
                    </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-3">
                    <div className="relative w-full sm:w-auto">
                        <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                        <Input 
                            type="date"
                            value={selectedDate}
                            onChange={(e) => setSelectedDate(e.target.value)}
                            className="pl-10 h-12 w-full sm:w-[220px] rounded-2xl border-slate-200 bg-white shadow-sm focus:ring-2 focus:ring-slate-950 transition-all font-bold"
                        />
                    </div>
                    <Button 
                        onClick={() => loadData()} 
                        disabled={loading}
                        className="h-12 w-full sm:w-auto px-6 rounded-2xl bg-slate-950 hover:bg-slate-800 text-white shadow-xl shadow-slate-200 transition-all gap-2"
                    >
                        <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
                        Refresh Data
                    </Button>
                </div>
            </div>

            {/* Filter Hub */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                <div className="md:col-span-8 relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input 
                        placeholder="Cari logs berdasarkan Nama Guru, Kelas, atau Mata Pelajaran.." 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-12 h-14 w-full rounded-[2rem] border-slate-200 bg-white shadow-md focus:ring-2 focus:ring-primary/20 transition-all font-medium text-slate-600"
                    />
                </div>
                <div className="md:col-span-4 flex justify-end">
                    <div className="flex items-center gap-2 text-xs font-black text-slate-400 uppercase tracking-widest bg-slate-50 px-5 py-3 rounded-2xl border border-slate-200/50">
                        <Clock className="w-4 h-4" />
                        Waktu Server: {isMounted ? format(new Date(), "HH:mm:ss", { locale: id }) : '--:--:--'} WIB
                    </div>
                </div>
            </div>

            {/* Content Tabs */}
            <Tabs defaultValue="staff" className="w-full">
                <TabsList className="h-16 p-1.5 bg-slate-100 rounded-[2.5rem] w-full md:w-auto grid grid-cols-3 md:flex gap-2">
                    <TabsTrigger value="staff" className="rounded-[2rem] px-8 h-full font-black uppercase text-[10px] tracking-[0.15em] data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-xl transition-all">
                        <UserCheck className="w-4 h-4 mr-2" />
                        Staff Attendance
                    </TabsTrigger>
                    <TabsTrigger value="lesson" className="rounded-[2rem] px-8 h-full font-black uppercase text-[10px] tracking-[0.15em] data-[state=active]:bg-white data-[state=active]:text-indigo-600 data-[state=active]:shadow-xl transition-all">
                        <BookOpen className="w-4 h-4 mr-2" />
                        Class Activity
                    </TabsTrigger>
                    <TabsTrigger value="system" className="rounded-[2rem] px-8 h-full font-black uppercase text-[10px] tracking-[0.15em] data-[state=active]:bg-white data-[state=active]:text-rose-600 data-[state=active]:shadow-xl transition-all">
                        <Activity className="w-4 h-4 mr-2" />
                        System Logs
                    </TabsTrigger>
                </TabsList>

                <div className="mt-8">
                    {/* STAFF ATTENDANCE TABLE */}
                    <TabsContent value="staff">
                        <Card className="rounded-[3rem] border-slate-200/60 shadow-2xl shadow-slate-200/50 overflow-hidden bg-white/70 backdrop-blur-3xl">
                            <CardHeader className="bg-emerald-50/30 px-8 py-6 border-b border-emerald-100/50">
                                <CardTitle className="text-lg font-black text-emerald-900 uppercase tracking-tight flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-700">
                                        <UserCheck className="w-5 h-5" />
                                    </div>
                                    Riwayat Kehadiran Kantor
                                </CardTitle>
                                <CardDescription className="text-emerald-600/70 font-medium">Log harian guru & staff melalui scanner maupun absen mandiri.</CardDescription>
                            </CardHeader>
                            <CardContent className="p-0">
                                <Table>
                                    <TableHeader className="bg-slate-50/50">
                                        <TableRow className="hover:bg-transparent border-none">
                                            <TableHead className="pl-8 font-black text-[10px] uppercase tracking-widest text-slate-500 h-14">Guru / Staff</TableHead>
                                            <TableHead className="font-black text-[10px] uppercase tracking-widest text-slate-500 h-14">Jabatan</TableHead>
                                            <TableHead className="font-black text-[10px] uppercase tracking-widest text-slate-500 h-14">Status</TableHead>
                                            <TableHead className="font-black text-[10px] uppercase tracking-widest text-slate-500 h-14">Check In</TableHead>
                                            <TableHead className="font-black text-[10px] uppercase tracking-widest text-slate-500 h-14 text-right pr-8">Waktu Record</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {loading ? (
                                            <TableLoadingRows cols={5} />
                                        ) : filteredStaff.length === 0 ? (
                                            <TableEmptyState cols={5} />
                                        ) : (
                                            filteredStaff.map((log: any) => (
                                                <TableRow key={log.id} className="group hover:bg-slate-50/80 transition-all border-slate-100 h-16">
                                                    <TableCell className="pl-8">
                                                        <div className="flex items-center gap-3">
                                                            <Avatar className="h-10 w-10 border-2 border-primary/10 shadow-sm group-hover:scale-110 transition-transform">
                                                                <AvatarImage src={log.teacher?.photo || ""} />
                                                                <AvatarFallback className="font-black text-xs bg-slate-100 text-slate-500">
                                                                    {log.teacher?.name?.[0]}
                                                                </AvatarFallback>
                                                            </Avatar>
                                                            <div>
                                                                <p className="font-black text-sm text-slate-800 tracking-tight group-hover:text-primary transition-colors">{log.teacher?.name}</p>
                                                                <p className="text-[10px] font-bold text-muted-foreground uppercase opacity-70 tracking-widest">NIP: {log.teacher?.nip || '-'}</p>
                                                            </div>
                                                        </div>
                                                    </TableCell>
                                                    <TableCell>
                                                        <Badge variant="outline" className="text-[9px] font-black tracking-widest border-slate-200 text-slate-500 bg-slate-50">
                                                            {log.teacher?.jabatan?.name || 'Staff'}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell>
                                                        <Badge className={cn(
                                                            "text-[9px] font-black px-2 py-1 rounded-lg uppercase tracking-[0.1em]",
                                                            log.status === 'PRESENT' ? 'bg-emerald-500' :
                                                            log.status === 'LATE' ? 'bg-amber-500' :
                                                            log.status === 'SICK' ? 'bg-blue-500' : 'bg-slate-500'
                                                        )}>
                                                            {log.status === 'PRESENT' ? 'Hadir' : 
                                                             log.status === 'LATE' ? 'Terlambat' : log.status}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell className="font-mono text-xs font-bold text-slate-600">
                                                        {log.checkIn ? format(new Date(log.checkIn), "HH:mm:ss") : '-'}
                                                    </TableCell>
                                                    <TableCell className="text-right pr-8">
                                                        <span className="text-[10px] font-bold text-slate-400 italic">
                                                            {format(new Date(log.updatedAt), "HH:mm", { locale: id })} WIB
                                                        </span>
                                                    </TableCell>
                                                </TableRow>
                                            ))
                                        )}
                                    </TableBody>
                                </Table>
                            </CardContent>
                        </Card>
                    </TabsContent>

                    {/* CLASS ACTIVITY LOGS */}
                    <TabsContent value="lesson">
                        <Card className="rounded-[3rem] border-slate-200/60 shadow-2xl shadow-slate-200/50 overflow-hidden bg-white/70 backdrop-blur-3xl">
                            <CardHeader className="bg-indigo-50/30 px-8 py-6 border-b border-indigo-100/50">
                                <CardTitle className="text-lg font-black text-indigo-900 uppercase tracking-tight flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-xl bg-indigo-100 flex items-center justify-center text-indigo-700">
                                        <BookOpen className="w-5 h-5" />
                                    </div>
                                    Aktivitas Belajar Mengajar (KBM)
                                </CardTitle>
                                <CardDescription className="text-indigo-600/70 font-medium">Log guru memasuki kelas dan melakukan absensi jam pelajaran.</CardDescription>
                            </CardHeader>
                            <CardContent className="p-0">
                                <Table>
                                    <TableHeader className="bg-slate-50/50">
                                        <TableRow className="hover:bg-transparent border-none">
                                            <TableHead className="pl-8 font-black text-[10px] uppercase tracking-widest text-slate-500 h-14">Guru Pengajar</TableHead>
                                            <TableHead className="font-black text-[10px] uppercase tracking-widest text-slate-500 h-14">Kelas</TableHead>
                                            <TableHead className="font-black text-[10px] uppercase tracking-widest text-slate-500 h-14">Mata Pelajaran</TableHead>
                                            <TableHead className="font-black text-[10px] uppercase tracking-widest text-slate-500 h-14 text-right pr-8">Waktu Input</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {loading ? (
                                            <TableLoadingRows cols={4} />
                                        ) : filteredLessons.length === 0 ? (
                                            <TableEmptyState cols={4} />
                                        ) : (
                                            filteredLessons.map((log: any) => (
                                                <TableRow key={log.id} className="group hover:bg-indigo-50/20 transition-all border-slate-100 h-16">
                                                    <TableCell className="pl-8">
                                                        <div className="flex items-center gap-3">
                                                            <Avatar className="h-10 w-10 border-2 border-indigo-100 bg-indigo-50 flex items-center justify-center">
                                                                <AvatarImage src={log.teacher?.photo || ""} />
                                                                <User className="w-5 h-5 text-indigo-300" />
                                                            </Avatar>
                                                            <p className="font-black text-sm text-slate-800 tracking-tight group-hover:text-indigo-600 transition-colors">{log.teacher?.name}</p>
                                                        </div>
                                                    </TableCell>
                                                    <TableCell>
                                                        <Badge variant="outline" className="text-[10px] font-black border-indigo-200 text-indigo-600 bg-white px-3 py-1 rounded-xl">
                                                            {log.schedule?.rombel?.name}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell className="font-bold text-slate-500 text-sm italic">
                                                        {log.schedule?.subject?.name}
                                                    </TableCell>
                                                    <TableCell className="text-right pr-8">
                                                        <div className="flex items-center justify-end gap-2">
                                                            <Clock className="w-3.5 h-3.5 text-slate-300" />
                                                            <span className="text-[10px] font-bold text-slate-400 italic">
                                                                {format(new Date(log.createdAt), "HH:mm:ss", { locale: id })} WIB
                                                            </span>
                                                        </div>
                                                    </TableCell>
                                                </TableRow>
                                            ))
                                        )}
                                    </TableBody>
                                </Table>
                            </CardContent>
                        </Card>
                    </TabsContent>

                    {/* GENERAL SYSTEM LOGS */}
                    <TabsContent value="system">
                        <Card className="rounded-[3rem] border-slate-200/60 shadow-2xl shadow-slate-200/50 overflow-hidden bg-white/70 backdrop-blur-3xl">
                             <CardHeader className="bg-rose-50/30 px-8 py-6 border-b border-rose-100/50">
                                <CardTitle className="text-lg font-black text-rose-900 uppercase tracking-tight flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-xl bg-rose-100 flex items-center justify-center text-rose-700">
                                        <Activity className="w-5 h-5" />
                                    </div>
                                    System Security & Operation Logs
                                </CardTitle>
                                <CardDescription className="text-rose-600/70 font-medium">Rekaman tindakan administratif dan perubahan konfigurasi sistem.</CardDescription>
                            </CardHeader>
                            <CardContent className="min-h-[300px] flex items-center justify-center">
                                <div className="text-center space-y-4">
                                    <div className="w-20 h-20 rounded-full bg-rose-50 flex items-center justify-center mx-auto border-2 border-dashed border-rose-200">
                                        <Terminal className="w-10 h-10 text-rose-200" />
                                    </div>
                                    <p className="text-sm font-black text-rose-900/40 uppercase tracking-[0.3em]">Fitur sedang disiapkan untuk audit log lengkap</p>
                                </div>
                            </CardContent>
                        </Card>
                    </TabsContent>
                </div>
            </Tabs>
        </div>
    )
}

function TableLoadingRows({ cols }: { cols: number }) {
    return Array.from({ length: 5 }).map((_, idx) => (
        <TableRow key={idx}>
            {Array.from({ length: cols }).map((_, cidx) => (
                <TableCell key={cidx} className={cn(cidx === 0 ? "pl-8" : "", "h-16")}>
                    <div className="h-4 bg-slate-100 rounded-full animate-pulse w-full max-w-[100px]" />
                </TableCell>
            ))}
        </TableRow>
    ))
}

function TableEmptyState({ cols }: { cols: number }) {
    return (
        <TableRow>
            <TableCell colSpan={cols} className="h-64 text-center">
                <div className="flex flex-col items-center justify-center text-slate-400">
                    <SearchX className="w-12 h-12 mb-4 opacity-10" />
                    <p className="text-sm font-black uppercase tracking-widest">Tidak ada data ditemukan</p>
                    <p className="text-xs font-bold opacity-60 mt-2">Coba ganti filter atau pilih tanggal yang berbeda.</p>
                </div>
            </TableCell>
        </TableRow>
    )
}
