"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { format, startOfMonth, endOfMonth } from "date-fns"
import { id as idLocale } from "date-fns/locale"
import { 
    Search, 
    Calendar as CalendarIcon, 
    UserCheck, 
    UserX, 
    Users,
    Clock, 
    MoreHorizontal, 
    MapPin, 
    Image as ImageIcon,
    RefreshCw,
    Filter,
    CheckCircle2,
    AlertCircle,
    XCircle,
    FileText,
    CalendarDays,
    Trash2,
    Barcode,
    BarChart3,
    TrendingUp,
    AlarmClock,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { 
    Table, 
    TableBody, 
    TableCell, 
    TableHead, 
    TableHeader, 
    TableRow 
} from "@/components/ui/table"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"
import { getTeacherAttendance, getAttendanceRekap, updateAttendanceStatus, deleteAttendance, createQuickLeave } from "./actions"

// Helper: hitung selisih menit antara checkIn dan teacherLateTime
function hitungLamaTelat(checkIn: string | null, teacherLateTime: string | null): string | null {
    if (!checkIn || !teacherLateTime) return null
    const checkInDate = new Date(checkIn)
    const [lh, lm] = teacherLateTime.split(":").map(Number)

    // Buat Date untuk jam batas telat pada hari yang sama (UTC, karena checkIn tersimpan UTC)
    const batas = new Date(checkInDate)
    batas.setUTCHours(lh - 7, lm, 0, 0) // WIB = UTC+7

    const diffMs = checkInDate.getTime() - batas.getTime()
    if (diffMs <= 0) return null

    const diffMins = Math.floor(diffMs / 60000)
    if (diffMins < 60) return `${diffMins} menit`
    const jam = Math.floor(diffMins / 60)
    const menit = diffMins % 60
    return menit > 0 ? `${jam} jam ${menit} mnt` : `${jam} jam`
}

// Helper: terjemahkan status ke Bahasa Indonesia
function labelStatus(status: string) {
    if (status === 'PRESENT') return 'HADIR'
    if (status === 'LATE') return 'TERLAMBAT'
    if (status === 'SAKIT') return 'SAKIT'
    if (status === 'IJIN') return 'IZIN'
    if (status === 'CUTI') return 'CUTI'
    if (status === 'ABSENT') return 'ALFA'
    return status
}

export function AttendanceManager({ initialData }: { initialData?: any }) {
    const [activeTab, setActiveTab] = useState<'harian' | 'wajib' | 'rekap'>('harian')
    const [selectedDate, setSelectedDate] = useState(format(new Date(), "yyyy-MM-dd"))
    const [attendanceData, setAttendanceData] = useState<any[]>(initialData?.list || [])
    const [teacherLateTime, setTeacherLateTime] = useState<string | null>(initialData?.teacherLateTime || null)
    const [loading, setLoading] = useState(false)
    const [searchQuery, setSearchQuery] = useState("")
    const [selectedDetail, setSelectedDetail] = useState<any>(null)
    const [quickLeaveStaff, setQuickLeaveStaff] = useState<{id: string, name: string} | null>(null)
    const [leaveForm, setLeaveForm] = useState({ startDate: format(new Date(), 'yyyy-MM-dd'), endDate: format(new Date(), 'yyyy-MM-dd'), reason: '', type: 'CUTI' })
    const [isSavingLeave, setIsSavingLeave] = useState(false)
    const [statsData, setStatsData] = useState<any>(initialData?.stats || { total: 0, totalScheduled: 0, presentScheduled: 0, attendancePercentage: 0 })

    // Pagination states
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)
    const [pagination, setPagination] = useState(initialData?.pagination || { total: 0, totalPages: 0, page: 1 })

    // Rekap state
    const [rekapData, setRekapData] = useState<any[]>([])
    const [rekapLoading, setRekapLoading] = useState(false)
    const [rekapStart, setRekapStart] = useState(format(startOfMonth(new Date()), 'yyyy-MM-dd'))
    const [rekapEnd, setRekapEnd] = useState(format(endOfMonth(new Date()), 'yyyy-MM-dd'))
    const [rekapSearch, setRekapSearch] = useState("")
    const [rekapPage, setRekapPage] = useState(1)
    const [rekapPagination, setRekapPagination] = useState({ total: 0, totalPages: 0, page: 1 })


    const fetchAttendance = async () => {
        setLoading(true)
        try {
            const response = await getTeacherAttendance(selectedDate, { 
                search: searchQuery, 
                page, 
                pageSize,
                scheduledOnly: activeTab === 'wajib'
            })
            setAttendanceData(response.list)
            setStatsData(response.stats)
            setTeacherLateTime(response.teacherLateTime)
            setPagination(response.pagination)
        } catch (error) {
            toast.error("Gagal mengambil data absensi")
        } finally {
            setLoading(false)
        }
    }

    const fetchRekap = async () => {
        setRekapLoading(true)
        try {
            const response = await getAttendanceRekap(rekapStart, rekapEnd, {
                search: rekapSearch,
                page: rekapPage,
                pageSize: 10
            })
            setRekapData(response.list)
            setRekapPagination(response.pagination)
        } catch (error) {
            toast.error("Gagal mengambil data rekap")
        } finally {
            setRekapLoading(false)
        }
    }

    // Debounced search for harian
    useEffect(() => {
        const timer = setTimeout(() => {
            if (activeTab === 'harian' || activeTab === 'wajib') {
                setPage(1)
                fetchAttendance()
            }
        }, 500)
        return () => clearTimeout(timer)
    }, [searchQuery, activeTab])

    // Debounced search for rekap
    useEffect(() => {
        const timer = setTimeout(() => {
            if (activeTab === 'rekap') {
                setRekapPage(1)
                fetchRekap()
            }
        }, 500)
        return () => clearTimeout(timer)
    }, [rekapSearch])

    useEffect(() => {
        if (activeTab === 'harian' || activeTab === 'wajib') fetchAttendance()
    }, [selectedDate, page, pageSize, activeTab])

    useEffect(() => {
        if (activeTab === 'rekap') fetchRekap()
    }, [activeTab, rekapStart, rekapEnd, rekapPage])

    const handleUpdateStatus = async (teacherId: string, status: string) => {
        try {
            const res = await updateAttendanceStatus(teacherId, selectedDate, status)
            if (res.success) {
                toast.success("Status absensi diperbarui")
                fetchAttendance()
            } else {
                toast.error(res.error || "Gagal memperbarui status")
            }
        } catch (error) {
            toast.error("Terjadi kesalahan sistem")
        }
    }

    const handleDelete = async (teacherId: string) => {
        if (!confirm("Hapus data absen hari ini? Pegawai harus absen ulang.")) return
        
        try {
            const res = await deleteAttendance(teacherId, selectedDate)
            if (res.success) {
                toast.success("Absensi berhasil direset")
                fetchAttendance()
            } else {
                toast.error(res.error || "Gagal mereset absensi")
            }
        } catch (error) {
            toast.error("Terjadi kesalahan sistem")
        }
    }

    const handleQuickLeaveSubmit = async () => {
        if (!quickLeaveStaff) return
        
        setIsSavingLeave(true)
        try {
            const res = await createQuickLeave({
                teacherId: quickLeaveStaff.id,
                ...leaveForm
            })
            if (res.success) {
                toast.success(`Cuti ${quickLeaveStaff.name} berhasil didaftarkan`)
                setQuickLeaveStaff(null)
                fetchAttendance()
            } else {
                toast.error(res.error || "Gagal mendaftarkan cuti")
            }
        } catch (error) {
            toast.error("Terjadi kesalahan sistem")
        } finally {
            setIsSavingLeave(false)
        }
    }

    const statusBadgeClass = (status: string) => {
        if (status === 'PRESENT') return 'bg-emerald-100 text-emerald-700'
        if (status === 'LATE') return 'bg-amber-100 text-amber-700'
        if (status === 'SAKIT') return 'bg-rose-100 text-rose-700'
        if (status === 'IJIN') return 'bg-blue-100 text-blue-700'
        if (status === 'CUTI') return 'bg-slate-100 text-slate-700'
        return 'bg-rose-100 text-rose-700'
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black tracking-tight flex items-center gap-3 text-foreground">
                        <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center">
                            <UserCheck className="w-7 h-7 text-primary" />
                        </div>
                        Absensi Pegawai
                    </h1>
                    <p className="text-muted-foreground font-medium mt-2 flex items-center gap-2">
                        <span className="flex h-2 w-2 rounded-full bg-primary" />
                        Kelola dan pantau kehadiran guru serta staff sekolah secara real-time.
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <Link href="/dashboard/staff/attendance/scan">
                        <Button className="h-12 px-6 rounded-2xl font-black uppercase tracking-widest bg-emerald-600 hover:bg-emerald-700 shadow-xl shadow-emerald-500/20 gap-2 border-none transition-all hover:scale-105 active:scale-95">
                            <Barcode className="w-5 h-5" />
                            Scan Kehadiran
                        </Button>
                    </Link>
                    {activeTab === 'harian' && (
                        <>
                            <div className="relative group">
                                <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none group-focus-within:text-primary transition-colors" />
                                <Input 
                                    type="date" 
                                    className="pl-10 h-11 rounded-2xl border-primary/10 bg-white font-bold w-[180px] shadow-sm focus:ring-2 focus:ring-primary/20 transition-all"
                                    value={selectedDate}
                                    onChange={(e) => setSelectedDate(e.target.value)}
                                />
                            </div>
                            <Button 
                                variant="outline" 
                                size="icon" 
                                className="h-11 w-11 rounded-2xl bg-white border-primary/10 hover:bg-primary/5 active:scale-95 transition-all shadow-sm"
                                onClick={fetchAttendance}
                                disabled={loading}
                            >
                                <RefreshCw className={`h-5 w-5 text-primary ${loading ? 'animate-spin' : ''}`} />
                            </Button>
                        </>
                    )}
                </div>
            </div>

            {/* Tab Navigation */}
            <div className="flex gap-2 bg-white p-1.5 rounded-2xl w-fit shadow-sm border border-primary/5 flex-wrap">
                <button
                    onClick={() => setActiveTab('harian')}
                    className={`px-6 py-2.5 rounded-xl font-black text-[11px] uppercase tracking-[0.15em] transition-all duration-300 flex items-center gap-2 ${
                        activeTab === 'harian' 
                            ? 'bg-primary text-white shadow-lg shadow-primary/20' 
                            : 'text-slate-500 hover:bg-primary/5 hover:text-primary'
                    }`}
                >
                    <CalendarDays className="w-4 h-4" />
                    Semua Pegawai
                </button>
                <button
                    onClick={() => { setActiveTab('wajib'); setPage(1); }}
                    className={`px-6 py-2.5 rounded-xl font-black text-[11px] uppercase tracking-[0.15em] transition-all duration-300 flex items-center gap-2 ${
                        activeTab === 'wajib' 
                            ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-500/20' 
                            : 'text-slate-500 hover:bg-emerald-500/5 hover:text-emerald-600'
                    }`}
                >
                    <CheckCircle2 className="w-4 h-4" />
                    Wajib Mengajar
                </button>
                <button
                    onClick={() => setActiveTab('rekap')}
                    className={`px-6 py-2.5 rounded-xl font-black text-[11px] uppercase tracking-[0.15em] transition-all duration-300 flex items-center gap-2 ${
                        activeTab === 'rekap' 
                            ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20' 
                            : 'text-slate-500 hover:bg-indigo-500/5 hover:text-indigo-600'
                    }`}
                >
                    <BarChart3 className="w-4 h-4" />
                    Rekap Absensi
                </button>
            </div>

            {/* ======== TAB: HARIAN / WAJIB ======== */}
            {(activeTab === 'harian' || activeTab === 'wajib') && (
                <>
                    {/* Stats Section */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        <Card className="border-none shadow-md rounded-[2rem] bg-white overflow-hidden relative group border border-border/40">
                            <div className="absolute -right-4 -top-4 p-8 bg-indigo-500/5 rounded-full group-hover:scale-110 transition-transform duration-500">
                                <Users className="w-12 h-12 text-indigo-500 opacity-20" />
                            </div>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Total Pegawai</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="text-3xl font-black text-slate-900">{statsData.total}</div>
                                <div className="flex items-center gap-1.5 mt-2">
                                    <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-pulse" />
                                    <p className="text-[10px] font-bold text-indigo-600/70 uppercase tracking-tighter">Aktif Database</p>
                                </div>
                            </CardContent>
                        </Card>
                        <Card className="border-none shadow-md rounded-[2rem] bg-white overflow-hidden relative group border border-border/40">
                            <div className="absolute -right-4 -top-4 p-8 bg-violet-500/5 rounded-full group-hover:scale-110 transition-transform duration-500">
                                <CalendarIcon className="w-12 h-12 text-violet-500 opacity-20" />
                            </div>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Wajib Mengajar</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="text-3xl font-black text-slate-900">{statsData.totalScheduled}</div>
                                <div className="flex items-center gap-1.5 mt-2">
                                    <span className="h-1.5 w-1.5 rounded-full bg-violet-500 animate-pulse" />
                                    <p className="text-[10px] font-bold text-violet-600/70 uppercase tracking-tighter">Jadwal Hari Ini</p>
                                </div>
                            </CardContent>
                        </Card>
                        <Card className="border-none shadow-md rounded-[2rem] bg-white overflow-hidden relative group border border-border/40">
                            <div className="absolute -right-4 -top-4 p-8 bg-emerald-500/5 rounded-full group-hover:scale-110 transition-transform duration-500">
                                <CheckCircle2 className="w-12 h-12 text-emerald-500 opacity-20" />
                            </div>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Hadir (Wajib)</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="text-3xl font-black text-emerald-600">{statsData.presentScheduled}</div>
                                <div className="flex items-center gap-1.5 mt-2">
                                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                    <p className="text-[10px] font-bold text-emerald-600/70 uppercase tracking-tighter">Presensi Terdata</p>
                                </div>
                            </CardContent>
                        </Card>
                        <Card className="border-none shadow-md rounded-[2rem] bg-white overflow-hidden relative group border border-border/40">
                            <div className="absolute -right-4 -top-4 p-8 bg-blue-500/5 rounded-full group-hover:scale-110 transition-transform duration-500">
                                <Clock className="w-12 h-12 text-blue-500 opacity-20" />
                            </div>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Persentase</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="text-3xl font-black text-blue-600">{statsData.attendancePercentage}%</div>
                                <div className="flex items-center gap-1.5 mt-2">
                                    <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                                    <p className="text-[10px] font-bold text-blue-600/70 uppercase tracking-tighter">Tingkat Kehadiran</p>
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    <Card className="border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-white border border-border/40">
                        <div className="p-6 border-b border-primary/5 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50/50">
                            <div className="relative w-full md:max-w-md group">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                                <Input 
                                    placeholder="Cari Nama atau NIP Guru..." 
                                    className="h-11 pl-10 rounded-2xl border-primary/10 bg-white shadow-sm focus:ring-2 focus:ring-primary/20 transition-all"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                            </div>
                            {teacherLateTime && (
                                <div className="flex items-center gap-3 text-xs font-black text-amber-700 bg-amber-50 border border-amber-200 rounded-2xl px-5 py-2.5 shadow-sm">
                                    <div className="h-2 w-2 rounded-full bg-amber-500 animate-ping" />
                                    BATAS TELAT: <span className="font-black text-sm">{teacherLateTime} WIB</span>
                                </div>
                            )}
                        </div>
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader className="bg-slate-900 border-none">
                                    <TableRow className="hover:bg-transparent border-none">
                                        <TableHead className="py-5 px-8 font-black text-white uppercase text-[10px] tracking-[0.2em]">Pegawai</TableHead>
                                        <TableHead className="py-5 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em]">Status Kehadiran</TableHead>
                                        <TableHead className="py-5 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em] text-center">Masuk</TableHead>
                                        <TableHead className="py-5 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em] text-center">Keluar</TableHead>
                                        <TableHead className="py-5 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em] text-right">Opsi</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {loading ? (
                                        <TableRow>
                                            <TableCell colSpan={5} className="py-32 text-center">
                                                <div className="flex flex-col items-center gap-4">
                                                    <div className="h-16 w-16 rounded-full border-4 border-primary/10 border-t-primary animate-spin" />
                                                    <p className="text-muted-foreground font-black uppercase tracking-widest text-xs">Menyinkronkan Data Absensi...</p>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ) : attendanceData.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={5} className="py-32 text-center">
                                                <div className="flex flex-col items-center gap-4 opacity-40">
                                                    <UserX className="w-16 h-16 text-muted-foreground" />
                                                    <div className="space-y-1">
                                                        <p className="text-lg font-black text-slate-800">Tidak Ada Data</p>
                                                        <p className="text-xs font-bold uppercase tracking-widest">Coba sesuaikan filter pencarian Anda</p>
                                                    </div>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        attendanceData.map((item) => {
                                            const lamaTelat = item.attendance?.status === 'LATE'
                                                ? hitungLamaTelat(item.attendance.checkIn, teacherLateTime)
                                                : null
                                            return (
                                                <TableRow key={item.id} className="group hover:bg-primary/[0.03] transition-all duration-300 border-primary/5">
                                                    <TableCell className="py-6 px-8">
                                                        <div className="flex items-center gap-4">
                                                            <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center font-black text-primary text-lg border border-primary/10 shadow-sm group-hover:scale-105 transition-transform">
                                                                {item.name[0]}
                                                            </div>
                                                            <div>
                                                                <div className="font-black text-slate-800 text-sm flex items-center gap-2">
                                                                    {item.name}
                                                                    {item.isScheduled && (
                                                                        <Badge variant="outline" className="text-[9px] h-4 px-2 border-amber-200 bg-amber-50 text-amber-700 font-black uppercase tracking-[0.1em] rounded-full">WAJIB</Badge>
                                                                    )}
                                                                </div>
                                                                <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.2em] mt-1">{item.nip || "NIP KOSONG"}</div>
                                                            </div>
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="py-6 px-6">
                                                        {item.attendance ? (
                                                            <div className="flex flex-col gap-1.5">
                                                                <Badge className={`rounded-xl px-4 py-1.5 font-black text-[10px] tracking-[0.15em] uppercase border-none w-fit shadow-sm ${statusBadgeClass(item.attendance.status)}`}>
                                                                    {labelStatus(item.attendance.status)}
                                                                </Badge>
                                                                {lamaTelat && (
                                                                    <div className="flex items-center gap-1.5 text-[10px] font-black text-amber-600 bg-amber-50 w-fit px-2 py-0.5 rounded-lg">
                                                                        <AlarmClock className="w-3 h-3" />
                                                                        TELAT {lamaTelat.toUpperCase()}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        ) : (
                                                            <Badge variant="outline" className="rounded-xl px-4 py-1.5 font-black text-[10px] tracking-[0.15em] uppercase text-muted-foreground border-slate-200 bg-slate-50 shadow-none">
                                                                BELUM ABSEN
                                                            </Badge>
                                                        )}
                                                    </TableCell>
                                                    <TableCell className="py-6 px-6 text-center">
                                                        {item.attendance?.checkIn ? (
                                                            <div className="flex flex-col items-center gap-1">
                                                                <div className="flex items-center gap-2 text-sm font-black text-slate-800">
                                                                    <Clock className="w-4 h-4 text-emerald-500" />
                                                                    {format(new Date(item.attendance.checkIn), "HH:mm")}
                                                                </div>
                                                                <span className="text-[9px] font-black text-muted-foreground/60 tracking-widest uppercase">Pukul WIB</span>
                                                            </div>
                                                        ) : (
                                                            <span className="text-xs text-muted-foreground font-black tracking-widest opacity-20">--:--</span>
                                                        )}
                                                    </TableCell>
                                                    <TableCell className="py-6 px-6 text-center">
                                                        {item.attendance?.checkOut ? (
                                                            <div className="flex flex-col items-center gap-1">
                                                                <div className="flex items-center gap-2 text-sm font-black text-slate-800">
                                                                    <Clock className="w-4 h-4 text-rose-500" />
                                                                    {format(new Date(item.attendance.checkOut), "HH:mm")}
                                                                </div>
                                                                <span className="text-[9px] font-black text-muted-foreground/60 tracking-widest uppercase">Pukul WIB</span>
                                                            </div>
                                                        ) : (
                                                            <span className="text-xs text-muted-foreground font-black tracking-widest opacity-20">--:--</span>
                                                        )}
                                                    </TableCell>
                                                    <TableCell className="py-6 px-6 text-right">
                                                        <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                                            {item.attendance && (
                                                                <Button 
                                                                    variant="outline" 
                                                                    size="icon" 
                                                                    className="h-10 w-10 rounded-2xl border-primary/20 text-primary hover:bg-primary/5 transition-all shadow-sm"
                                                                    onClick={() => setSelectedDetail(item.attendance)}
                                                                >
                                                                    <Search className="w-4.5 h-4.5" />
                                                                </Button>
                                                            )}
                                                            <DropdownMenu>
                                                                <DropdownMenuTrigger asChild>
                                                                    <Button variant="outline" size="icon" className="h-10 w-10 rounded-2xl border-slate-200 hover:bg-slate-50 transition-all shadow-sm">
                                                                        <MoreHorizontal className="w-4.5 h-4.5" />
                                                                    </Button>
                                                                </DropdownMenuTrigger>
                                                                <DropdownMenuContent align="end" className="rounded-[1.5rem] border-primary/5 shadow-2xl p-2 w-[200px]">
                                                                    <DropdownMenuLabel className="font-black text-[10px] uppercase tracking-[0.2em] text-muted-foreground px-4 py-3">Update Kehadiran</DropdownMenuLabel>
                                                                    <DropdownMenuItem onClick={() => handleUpdateStatus(item.id, 'SAKIT')} className="rounded-xl font-bold cursor-pointer focus:bg-rose-50 focus:text-rose-700 gap-3 px-4 py-2.5 text-sm">
                                                                        <AlertCircle className="w-4 h-4" /> Sakit
                                                                    </DropdownMenuItem>
                                                                    <DropdownMenuItem onClick={() => handleUpdateStatus(item.id, 'IJIN')} className="rounded-xl font-bold cursor-pointer focus:bg-blue-50 focus:text-blue-700 gap-3 px-4 py-2.5 text-sm">
                                                                        <FileText className="w-4 h-4" /> Izin
                                                                    </DropdownMenuItem>
                                                                    <DropdownMenuItem onClick={() => {
                                                                        setQuickLeaveStaff({ id: item.id, name: item.name })
                                                                        setLeaveForm(prev => ({ ...prev, startDate: selectedDate, endDate: selectedDate }))
                                                                    }} className="rounded-xl font-bold cursor-pointer focus:bg-indigo-50 focus:text-indigo-700 gap-3 px-4 py-2.5 text-sm">
                                                                        <CalendarIcon className="w-4 h-4" /> Cuti Pegawai
                                                                    </DropdownMenuItem>
                                                                    <DropdownMenuSeparator className="my-2 bg-primary/5" />
                                                                    <DropdownMenuItem onClick={() => handleDelete(item.id)} className="rounded-xl font-bold cursor-pointer text-rose-600 focus:bg-rose-50 focus:text-rose-700 gap-3 px-4 py-2.5 text-sm">
                                                                        <Trash2 className="w-4 h-4" /> Reset Absen
                                                                    </DropdownMenuItem>
                                                                </DropdownMenuContent>
                                                            </DropdownMenu>
                                                        </div>
                                                    </TableCell>
                                                </TableRow>
                                            )
                                        })
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                        
                        {/* Pagination Section */}
                        {!loading && attendanceData.length > 0 && (
                            <div className="flex flex-col md:flex-row items-center justify-between px-8 py-6 border-t border-primary/5 bg-slate-50/50 gap-4">
                                <div className="text-[11px] font-black uppercase tracking-widest text-muted-foreground">
                                    MENAMPILKAN <span className="text-primary">{(pagination.page - 1) * pageSize + 1} - {Math.min(pagination.page * pageSize, pagination.total)}</span> DARI <span className="text-slate-900">{pagination.total}</span> PEGAWAI
                                </div>
                                <div className="flex items-center gap-2">
                                    <Button
                                        variant="outline"
                                        size="icon"
                                        className="h-10 w-10 rounded-2xl border-primary/10 bg-white hover:bg-primary/5 disabled:opacity-30"
                                        disabled={page <= 1}
                                        onClick={() => setPage(1)}
                                    >
                                        <ChevronsLeft className="h-4 w-4" />
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="icon"
                                        className="h-10 w-10 rounded-2xl border-primary/10 bg-white hover:bg-primary/5 disabled:opacity-30"
                                        disabled={page <= 1}
                                        onClick={() => setPage(page - 1)}
                                    >
                                        <ChevronLeft className="h-4 w-4" />
                                    </Button>
                                    
                                    <div className="flex items-center gap-1.5 mx-2">
                                        <span className="text-[11px] font-black uppercase tracking-widest text-muted-foreground mr-1">HALAMAN</span>
                                        <div className="h-10 w-12 rounded-2xl bg-primary text-white flex items-center justify-center font-black shadow-lg shadow-primary/20">
                                            {page}
                                        </div>
                                        <span className="text-[11px] font-black uppercase tracking-widest text-muted-foreground mx-1">DARI</span>
                                        <span className="text-sm font-black text-slate-800">{pagination.totalPages}</span>
                                    </div>

                                    <Button
                                        variant="outline"
                                        size="icon"
                                        className="h-10 w-10 rounded-2xl border-primary/10 bg-white hover:bg-primary/5 disabled:opacity-30"
                                        disabled={page >= pagination.totalPages}
                                        onClick={() => setPage(page + 1)}
                                    >
                                        <ChevronRight className="h-4 w-4" />
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="icon"
                                        className="h-10 w-10 rounded-2xl border-primary/10 bg-white hover:bg-primary/5 disabled:opacity-30"
                                        disabled={page >= pagination.totalPages}
                                        onClick={() => setPage(pagination.totalPages)}
                                    >
                                        <ChevronsRight className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                        )}
                    </Card>
                </>
            )}

            {/* ======== TAB: REKAP ======== */}
            {activeTab === 'rekap' && (
                <>
                    <Card className="border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-white border border-border/40">
                        <div className="p-6 border-b border-primary/5 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50/50">
                            <div className="flex items-center gap-4 flex-wrap">
                                <div className="relative group">
                                    <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none group-focus-within:text-indigo-600 transition-colors" />
                                    <Input 
                                        type="date" 
                                        className="pl-10 h-11 rounded-2xl border-primary/10 bg-white font-bold w-[170px] shadow-sm focus:ring-2 focus:ring-indigo-600/20"
                                        value={rekapStart}
                                        onChange={(e) => setRekapStart(e.target.value)}
                                    />
                                </div>
                                <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">S/D</span>
                                <div className="relative group">
                                    <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none group-focus-within:text-indigo-600 transition-colors" />
                                    <Input 
                                        type="date" 
                                        className="pl-10 h-11 rounded-2xl border-primary/10 bg-white font-bold w-[170px] shadow-sm focus:ring-2 focus:ring-indigo-600/20"
                                        value={rekapEnd}
                                        onChange={(e) => setRekapEnd(e.target.value)}
                                    />
                                </div>
                                <Button 
                                    variant="outline" 
                                    size="icon" 
                                    className="h-11 w-11 rounded-2xl bg-white border-primary/10 hover:bg-indigo-50 active:scale-95 transition-all shadow-sm group"
                                    onClick={fetchRekap}
                                    disabled={rekapLoading}
                                >
                                    <RefreshCw className={`h-5 w-5 text-indigo-600 ${rekapLoading ? 'animate-spin' : ''}`} />
                                </Button>
                            </div>
                            <div className="relative w-full md:max-w-xs group">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-indigo-600 transition-colors" />
                                <Input 
                                    placeholder="Cari pegawai..." 
                                    className="h-11 pl-10 rounded-2xl border-primary/10 bg-white shadow-sm focus:ring-2 focus:ring-indigo-600/20"
                                    value={rekapSearch}
                                    onChange={(e) => setRekapSearch(e.target.value)}
                                />
                            </div>
                        </div>
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader className="bg-slate-900 border-none">
                                    <TableRow className="hover:bg-transparent border-none">
                                        <TableHead className="py-5 px-8 font-black text-white uppercase text-[10px] tracking-[0.2em]">Pegawai</TableHead>
                                        <TableHead className="py-5 px-4 font-black text-emerald-400 uppercase text-[10px] tracking-[0.2em] text-center">Hadir</TableHead>
                                        <TableHead className="py-5 px-4 font-black text-amber-400 uppercase text-[10px] tracking-[0.2em] text-center">Terlambat</TableHead>
                                        <TableHead className="py-5 px-4 font-black text-rose-400 uppercase text-[10px] tracking-[0.2em] text-center">Sakit</TableHead>
                                        <TableHead className="py-5 px-4 font-black text-blue-400 uppercase text-[10px] tracking-[0.2em] text-center">Izin</TableHead>
                                        <TableHead className="py-5 px-4 font-black text-slate-400 uppercase text-[10px] tracking-[0.2em] text-center">Cuti</TableHead>
                                        <TableHead className="py-5 px-4 font-black text-indigo-400 uppercase text-[10px] tracking-[0.2em] text-center">Efektif</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {rekapLoading ? (
                                        <TableRow>
                                            <TableCell colSpan={7} className="py-32 text-center">
                                                <div className="flex flex-col items-center gap-4">
                                                    <div className="h-16 w-16 rounded-full border-4 border-indigo-100 border-t-indigo-600 animate-spin" />
                                                    <p className="mt-4 text-muted-foreground font-black uppercase tracking-widest text-xs">Menganalisis Data Rekap...</p>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ) : rekapData.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={7} className="py-32 text-center">
                                                <div className="flex flex-col items-center gap-4 opacity-40">
                                                    <BarChart3 className="w-16 h-16 text-muted-foreground" />
                                                    <p className="mt-4 text-muted-foreground font-black uppercase tracking-widest">Data rekap kosong untuk periode ini</p>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        rekapData.map((item) => (
                                            <TableRow key={item.id} className="hover:bg-indigo-500/[0.03] transition-all duration-300 border-primary/5">
                                                <TableCell className="py-5 px-8">
                                                    <div className="flex items-center gap-3">
                                                        <div className="h-10 w-10 rounded-2xl bg-indigo-500/10 flex items-center justify-center font-black text-indigo-600 text-sm border border-indigo-500/10 shadow-sm">
                                                            {item.name[0]}
                                                        </div>
                                                        <div>
                                                            <div className="font-black text-slate-800 text-sm leading-tight">{item.name}</div>
                                                            <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mt-1">{item.nip || "NIP KOSONG"}</div>
                                                        </div>
                                                    </div>
                                                </TableCell>
                                                <TableCell className="py-5 px-4 text-center">
                                                    <span className="text-emerald-700 font-black text-sm bg-emerald-50 rounded-xl px-4 py-1.5 shadow-sm">{item.hadir}</span>
                                                </TableCell>
                                                <TableCell className="py-5 px-4 text-center">
                                                    <span className={`font-black text-sm rounded-xl px-4 py-1.5 shadow-sm ${item.terlambat > 0 ? 'text-amber-700 bg-amber-50' : 'text-slate-300 bg-slate-50 opacity-40'}`}>
                                                        {item.terlambat}
                                                    </span>
                                                </TableCell>
                                                <TableCell className="py-5 px-4 text-center">
                                                    <span className={`font-black text-sm rounded-xl px-4 py-1.5 shadow-sm ${item.sakit > 0 ? 'text-rose-700 bg-rose-50' : 'text-slate-300 bg-slate-50 opacity-40'}`}>
                                                        {item.sakit}
                                                    </span>
                                                </TableCell>
                                                <TableCell className="py-5 px-4 text-center">
                                                    <span className={`font-black text-sm rounded-xl px-4 py-1.5 shadow-sm ${item.izin > 0 ? 'text-blue-700 bg-blue-50' : 'text-slate-300 bg-slate-50 opacity-40'}`}>
                                                        {item.izin}
                                                    </span>
                                                </TableCell>
                                                <TableCell className="py-5 px-4 text-center">
                                                    <span className={`font-black text-sm rounded-xl px-4 py-1.5 shadow-sm ${item.cuti > 0 ? 'text-indigo-700 bg-indigo-50' : 'text-slate-300 bg-slate-50 opacity-40'}`}>
                                                        {item.cuti}
                                                    </span>
                                                </TableCell>
                                                <TableCell className="py-5 px-4 text-center">
                                                    <div className="flex flex-col items-center">
                                                        <span className="text-indigo-700 font-black text-base bg-indigo-100 rounded-xl px-4 py-1.5 shadow-md shadow-indigo-500/10 border border-indigo-200">{item.totalHadir}</span>
                                                        <span className="text-[8px] font-black uppercase tracking-widest text-indigo-400 mt-1.5">HARI KERJA</span>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                        
                        {/* Rekap Pagination */}
                        {!rekapLoading && rekapData.length > 0 && (
                            <div className="flex flex-col md:flex-row items-center justify-between px-8 py-6 border-t border-primary/5 bg-slate-50/50 gap-4">
                                <div className="text-[11px] font-black uppercase tracking-widest text-muted-foreground">
                                    MENAMPILKAN <span className="text-indigo-600">{ (rekapPage - 1) * 10 + 1 } - { Math.min(rekapPage * 10, rekapPagination.total) }</span> DARI <span className="text-slate-900">{rekapPagination.total}</span> PEGAWAI
                                </div>
                                <div className="flex items-center gap-2">
                                    <Button
                                        variant="outline"
                                        size="icon"
                                        className="h-10 w-10 rounded-2xl border-indigo-100 bg-white hover:bg-indigo-50"
                                        disabled={rekapPage <= 1}
                                        onClick={() => setRekapPage(1)}
                                    >
                                        <ChevronsLeft className="h-4 w-4" />
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="icon"
                                        className="h-10 w-10 rounded-2xl border-indigo-100 bg-white hover:bg-indigo-50"
                                        disabled={rekapPage <= 1}
                                        onClick={() => setRekapPage(rekapPage - 1)}
                                    >
                                        <ChevronLeft className="h-4 w-4" />
                                    </Button>
                                    
                                    <div className="flex items-center gap-2 mx-3">
                                        <div className="h-10 w-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center font-black shadow-lg shadow-indigo-500/20">
                                            {rekapPage}
                                        </div>
                                        <span className="text-[11px] font-black text-slate-300 uppercase tracking-widest">/</span>
                                        <span className="text-[11px] font-black text-slate-500 uppercase tracking-widest">{rekapPagination.totalPages}</span>
                                    </div>

                                    <Button
                                        variant="outline"
                                        size="icon"
                                        className="h-10 w-10 rounded-2xl border-indigo-100 bg-white hover:bg-indigo-50"
                                        disabled={rekapPage >= rekapPagination.totalPages}
                                        onClick={() => setRekapPage(rekapPage + 1)}
                                    >
                                        <ChevronRight className="h-4 w-4" />
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="icon"
                                        className="h-10 w-10 rounded-2xl border-indigo-100 bg-white hover:bg-indigo-50"
                                        disabled={rekapPage >= rekapPagination.totalPages}
                                        onClick={() => setRekapPage(rekapPagination.totalPages)}
                                    >
                                        <ChevronsRight className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                        )}
                    </Card>
                </>
            )}

            {/* Detail Dialog */}
            <Dialog open={!!selectedDetail} onOpenChange={() => setSelectedDetail(null)}>
                <DialogContent className="sm:max-w-md rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
                    <div className="bg-gradient-to-br from-primary to-primary-foreground/90 p-8 text-white relative">
                         <div className="absolute top-0 right-0 p-8 opacity-10">
                            <Clock className="w-24 h-24" />
                        </div>
                        <DialogTitle className="text-3xl font-black uppercase tracking-tight">Detail Presensi</DialogTitle>
                        <p className="text-white/70 font-bold uppercase tracking-widest text-[10px] mt-2 flex items-center gap-2">
                             <CalendarIcon className="w-3.5 h-3.5" />
                             {format(new Date(selectedDate), "EEEE, dd MMMM yyyy", { locale: idLocale })}
                        </p>
                    </div>
                    {selectedDetail && (
                        <div className="p-8 space-y-8 bg-white">
                            <div className="grid grid-cols-2 gap-6">
                                <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100 shadow-inner">
                                     <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-2">STATUS KEHADIRAN</p>
                                     <Badge className={`rounded-xl px-3 py-1 font-black text-[10px] tracking-[0.1em] uppercase border-none shadow-sm ${
                                        selectedDetail.status === 'PRESENT' ? 'bg-emerald-500 text-white' :
                                        selectedDetail.status === 'LATE' ? 'bg-amber-500 text-white' :
                                        selectedDetail.status === 'SAKIT' ? 'bg-rose-500 text-white' :
                                        selectedDetail.status === 'IJIN' ? 'bg-blue-500 text-white' :
                                        selectedDetail.status === 'CUTI' ? 'bg-slate-500 text-white' :
                                        'bg-rose-500 text-white'
                                    }`}>
                                        {labelStatus(selectedDetail.status)}
                                    </Badge>
                                    {selectedDetail.status === 'LATE' && teacherLateTime && (
                                        <div className="flex items-center gap-2 mt-4 text-[10px] font-black text-amber-700 bg-amber-100/50 rounded-xl px-3 py-2">
                                            <AlarmClock className="w-4 h-4" />
                                            TELAT {hitungLamaTelat(selectedDetail.checkIn, teacherLateTime)?.toUpperCase() || "-"}
                                        </div>
                                    )}
                                </div>
                                <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100 shadow-inner text-center">
                                     <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-2">WAKTU MASUK</p>
                                     <div className="text-4xl font-black text-slate-900 leading-none">
                                         {selectedDetail.checkIn ? format(new Date(selectedDetail.checkIn), "HH:mm") : "--:--"}
                                     </div>
                                     <p className="text-[9px] font-black text-slate-400 mt-2 tracking-[0.2em]">WIB</p>
                                </div>
                            </div>

                            <div className="space-y-6">
                                <div className="flex items-start gap-4">
                                    <div className="h-12 w-12 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600 border border-emerald-100 shadow-sm shrink-0">
                                        <MapPin className="w-6 h-6" />
                                    </div>
                                    <div className="flex-1">
                                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Titik Koordinat</p>
                                        <p className="font-black text-slate-800 mt-1">
                                            {selectedDetail.locationLat ? `${selectedDetail.locationLat.toFixed(6)}, ${selectedDetail.locationLng?.toFixed(6)}` : "TIDAK ADA DATA GPS"}
                                        </p>
                                        {selectedDetail.locationLat && (
                                            <a 
                                                href={`https://www.google.com/maps?q=${selectedDetail.locationLat},${selectedDetail.locationLng}`} 
                                                target="_blank" 
                                                className="inline-flex items-center gap-2 text-[10px] font-black uppercase text-primary bg-primary/5 px-3 py-1.5 rounded-lg mt-3 hover:bg-primary/10 transition-colors border border-primary/10"
                                            >
                                                Buka Google Maps
                                                <TrendingUp className="w-3 h-3 rotate-45" />
                                            </a>
                                        )}
                                    </div>
                                </div>
                                
                                <div className="flex items-start gap-4">
                                    <div className="h-12 w-12 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600 border border-indigo-100 shadow-sm shrink-0">
                                        <ImageIcon className="w-6 h-6" />
                                    </div>
                                    <div className="flex-1">
                                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Dokumentasi Selfie</p>
                                        {selectedDetail.photoUrl ? (
                                            <div className="mt-4 rounded-3xl overflow-hidden border-4 border-slate-50 shadow-xl aspect-square w-full bg-slate-100 group relative">
                                                <img src={selectedDetail.photoUrl} alt="Selfie" className="w-full h-full object-cover" />
                                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                                     <Button variant="outline" className="rounded-2xl border-white text-white hover:bg-white hover:text-black font-black uppercase text-xs tracking-widest" asChild>
                                                         <a href={selectedDetail.photoUrl} target="_blank">Lihat Full</a>
                                                     </Button>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="mt-3 p-8 border-2 border-dashed border-slate-100 rounded-3xl flex flex-col items-center gap-3 bg-slate-50/50">
                                                 <UserX className="w-8 h-8 text-slate-200" />
                                                 <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Foto tidak terunggah</p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                            
                            <Button 
                                onClick={() => setSelectedDetail(null)}
                                className="w-full h-14 rounded-2xl font-black uppercase tracking-widest bg-slate-900 text-white hover:bg-slate-800 shadow-xl shadow-slate-200"
                            >
                                Tutup Laporan
                            </Button>
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            {/* Quick Leave Dialog */}
            <Dialog open={!!quickLeaveStaff} onOpenChange={() => setQuickLeaveStaff(null)}>
                <DialogContent className="sm:max-w-md rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
                     <div className="bg-indigo-600 p-8 text-white">
                        <DialogTitle className="text-2xl font-black uppercase tracking-tight">Input Cuti Pegawai</DialogTitle>
                        <div className="flex items-center gap-2 mt-2">
                             <div className="h-6 w-6 rounded-lg bg-white/20 flex items-center justify-center font-black text-xs">
                                 {quickLeaveStaff?.name[0]}
                             </div>
                             <p className="text-white/80 font-bold uppercase tracking-widest text-[10px]">
                                 {quickLeaveStaff?.name}
                             </p>
                        </div>
                    </div>

                    <div className="p-8 space-y-6">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label className="text-[10px] font-black uppercase tracking-[0.2em] ml-1 text-muted-foreground">TANGGAL MULAI</Label>
                                <Input 
                                    type="date" 
                                    className="rounded-2xl h-12 bg-slate-50 border-none font-bold shadow-inner"
                                    value={leaveForm.startDate}
                                    onChange={(e) => setLeaveForm(prev => ({ ...prev, startDate: e.target.value }))}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-[10px] font-black uppercase tracking-[0.2em] ml-1 text-muted-foreground">TANGGAL SELESAI</Label>
                                <Input 
                                    type="date" 
                                    className="rounded-2xl h-12 bg-slate-50 border-none font-bold shadow-inner"
                                    value={leaveForm.endDate}
                                    onChange={(e) => setLeaveForm(prev => ({ ...prev, endDate: e.target.value }))}
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase tracking-[0.2em] ml-1 text-muted-foreground">JENIS KETIDAKHADIRAN</Label>
                            <select 
                                className="w-full h-12 rounded-2xl bg-slate-50 border-none font-black px-5 text-sm outline-none shadow-inner"
                                value={leaveForm.type}
                                onChange={(e) => setLeaveForm(prev => ({ ...prev, type: e.target.value }))}
                            >
                                <option value="CUTI">CUTI TAHUNAN</option>
                                <option value="IJIN">IZIN / PERMOHONAN</option>
                                <option value="SAKIT">SAKIT (IJIN)</option>
                            </select>
                        </div>

                        <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase tracking-[0.2em] ml-1 text-muted-foreground">ALASAN / KETERANGAN</Label>
                            <Textarea 
                                placeholder="Tuliskan keterangan ketidakhadiran di sini..."
                                className="rounded-[1.5rem] min-h-[120px] bg-slate-50 border-none font-medium text-sm p-5 shadow-inner"
                                value={leaveForm.reason}
                                onChange={(e) => setLeaveForm(prev => ({ ...prev, reason: e.target.value }))}
                            />
                        </div>

                        <div className="flex gap-3 pt-2">
                            <Button
                                variant="outline"
                                onClick={() => setQuickLeaveStaff(null)}
                                className="flex-1 h-14 rounded-2xl font-black uppercase tracking-widest border-slate-200"
                            >
                                Batal
                            </Button>
                            <Button 
                                onClick={handleQuickLeaveSubmit}
                                disabled={isSavingLeave}
                                className="flex-[2] h-14 rounded-2xl font-black uppercase tracking-widest bg-indigo-600 hover:bg-indigo-700 shadow-xl shadow-indigo-100 gap-3"
                            >
                                {isSavingLeave ? <RefreshCw className="w-5 h-5 animate-spin" /> : <CheckCircle2 className="w-5 h-5" />}
                                Konfirmasi Cuti
                            </Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    )
}

