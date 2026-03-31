"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { format } from "date-fns"
import { id } from "date-fns/locale"
import { 
    Search, 
    Calendar as CalendarIcon, 
    UserCheck, 
    UserX, 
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
    Barcode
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
import { getTeacherAttendance, updateAttendanceStatus, deleteAttendance, createQuickLeave } from "./actions"

export function AttendanceManager() {
    const [selectedDate, setSelectedDate] = useState(format(new Date(), "yyyy-MM-dd"))
    const [attendanceData, setAttendanceData] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [searchQuery, setSearchQuery] = useState("")
    const [selectedDetail, setSelectedDetail] = useState<any>(null)
    const [quickLeaveStaff, setQuickLeaveStaff] = useState<{id: string, name: string} | null>(null)
    const [leaveForm, setLeaveForm] = useState({ startDate: format(new Date(), 'yyyy-MM-dd'), endDate: format(new Date(), 'yyyy-MM-dd'), reason: '', type: 'CUTI' })
    const [isSavingLeave, setIsSavingLeave] = useState(false)
    const [statsData, setStatsData] = useState<any>({ total: 0, totalScheduled: 0, presentScheduled: 0, attendancePercentage: 0 })

    const fetchAttendance = async () => {
        setLoading(true)
        try {
            const response = await getTeacherAttendance(selectedDate)
            setAttendanceData(response.list)
            setStatsData(response.stats)
        } catch (error) {
            toast.error("Gagal mengambil data absensi")
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchAttendance()
    }, [selectedDate])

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

    const filteredData = attendanceData.filter(item => 
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.nip && item.nip.includes(searchQuery))
    )

    const stats = {
        total: attendanceData.length,
        present: attendanceData.filter(a => a.attendance?.status === 'PRESENT' || a.attendance?.status === 'LATE').length,
        absent: attendanceData.filter(a => a.attendance?.status === 'ABSENT').length,
        notSet: attendanceData.filter(a => !a.attendance).length
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black tracking-tight flex items-center gap-3">
                        <UserCheck className="w-8 h-8 text-primary" />
                        Absensi Pegawai
                    </h1>
                    <p className="text-muted-foreground font-medium mt-1">Kelola dan pantau kehadiran guru serta staff sekolah.</p>
                </div>
                <div className="flex items-center gap-3">
                    <Link href="/dashboard/staff/attendance/scan">
                        <Button className="h-12 px-6 rounded-2xl font-black uppercase tracking-widest bg-emerald-600 hover:bg-emerald-700 shadow-xl shadow-emerald-100 gap-2 border-none">
                            <Barcode className="w-5 h-5" />
                            Scan Kehadiran
                        </Button>
                    </Link>
                    <div className="relative">
                        <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                        <Input 
                            type="date" 
                            className="pl-10 h-11 rounded-2xl border-primary/10 bg-white font-bold w-[180px]"
                            value={selectedDate}
                            onChange={(e) => setSelectedDate(e.target.value)}
                        />
                    </div>
                    <Button 
                        variant="outline" 
                        size="icon" 
                        className="h-11 w-11 rounded-2xl bg-white border-primary/10 hover:bg-primary/5 active:scale-95 transition-all"
                        onClick={fetchAttendance}
                        disabled={loading}
                    >
                        <RefreshCw className={`h-5 w-5 ${loading ? 'animate-spin' : ''}`} />
                    </Button>
                </div>
            </div>

            {/* Stats Section */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card className="border-none shadow-sm rounded-[2rem] bg-gradient-to-br from-indigo-500 to-indigo-700 text-white overflow-hidden relative group">
                    <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-110 transition-transform">
                        <Search className="w-16 h-16" />
                    </div>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-xs font-black uppercase tracking-widest opacity-80 mt-1">Total Pegawai</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-black">{statsData.total}</div>
                        <p className="text-[10px] mt-1 font-bold opacity-70 italic">Terdaftar di database</p>
                    </CardContent>
                </Card>
                <Card className="border-none shadow-sm rounded-[2rem] bg-gradient-to-br from-violet-500 to-violet-700 text-white overflow-hidden relative group">
                    <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-110 transition-transform">
                        <CalendarIcon className="w-16 h-16" />
                    </div>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-xs font-black uppercase tracking-widest opacity-80 mt-1">Wajib Mengajar</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-black">{statsData.totalScheduled}</div>
                        <p className="text-[10px] mt-1 font-bold opacity-70 italic">Pegawai yang ada jadwal hari ini</p>
                    </CardContent>
                </Card>
                <Card className="border-none shadow-sm rounded-[2rem] bg-gradient-to-br from-emerald-500 to-emerald-700 text-white overflow-hidden relative group">
                    <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-110 transition-transform">
                        <CheckCircle2 className="w-16 h-16" />
                    </div>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-xs font-black uppercase tracking-widest opacity-80 mt-1">Hadir (Wajib)</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-black">{statsData.presentScheduled}</div>
                        <p className="text-[10px] mt-1 font-bold opacity-70 italic">Pembagi dari jadwal pelajaran</p>
                    </CardContent>
                </Card>
                <Card className="border-none shadow-sm rounded-[2rem] bg-gradient-to-br from-blue-500 to-blue-700 text-white overflow-hidden relative group">
                    <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-110 transition-transform">
                        <Clock className="w-16 h-16" />
                    </div>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-xs font-black uppercase tracking-widest opacity-80 mt-1">Prosentase Kehadiran</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-black">{statsData.attendancePercentage}%</div>
                        <p className="text-[10px] mt-1 font-bold opacity-70 italic">Presensi vs Jadwal Mengajar</p>
                    </CardContent>
                </Card>
            </div>

            <Card className="border-none shadow-sm rounded-[2.5rem] overflow-hidden bg-white/50 backdrop-blur-md">
                <div className="p-6 border-b border-primary/5 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white/50">
                    <div className="relative w-full md:max-w-md">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input 
                            placeholder="Cari Nama atau NIP Guru..." 
                            className="h-11 pl-10 rounded-2xl border-primary/5 bg-white/80 shadow-inner"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <Button variant="outline" className="h-11 rounded-2xl px-5 gap-2 border-primary/5 font-bold bg-white active:scale-95 transition-all text-sm">
                            <Filter className="w-4 h-4" /> Filter Status
                        </Button>
                    </div>
                </div>
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader className="bg-primary/5 border-none">
                            <TableRow className="hover:bg-transparent border-none">
                                <TableHead className="py-5 px-8 font-black text-primary/60 uppercase text-[10px] tracking-widest">Pegawai</TableHead>
                                <TableHead className="py-5 px-6 font-black text-primary/60 uppercase text-[10px] tracking-widest">Status</TableHead>
                                <TableHead className="py-5 px-6 font-black text-primary/60 uppercase text-[10px] tracking-widest">Check-In</TableHead>
                                <TableHead className="py-5 px-6 font-black text-primary/60 uppercase text-[10px] tracking-widest">Check-Out</TableHead>
                                <TableHead className="py-5 px-6 font-black text-primary/60 uppercase text-[10px] tracking-widest text-right">Aksi</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loading ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="py-20 text-center">
                                        <RefreshCw className="w-10 h-10 mx-auto text-primary animate-spin opacity-20" />
                                        <p className="mt-4 text-muted-foreground font-black uppercase tracking-widest text-xs">Memuat Data Absensi...</p>
                                    </TableCell>
                                </TableRow>
                            ) : filteredData.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="py-20 text-center">
                                        <UserX className="w-10 h-10 mx-auto text-muted-foreground opacity-20" />
                                        <p className="mt-4 text-muted-foreground font-bold">Pegawai tidak ditemukan</p>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredData.map((item) => (
                                    <TableRow key={item.id} className="group hover:bg-primary/5 transition-colors border-primary/5">
                                        <TableCell className="py-5 px-8">
                                            <div className="flex items-center gap-4">
                                                <div className="h-11 w-11 rounded-2xl bg-primary/10 flex items-center justify-center font-black text-primary">
                                                    {item.name[0]}
                                                </div>
                                                <div>
                                                    <div className="font-black text-slate-800 text-sm flex items-center gap-2">
                                                        {item.name}
                                                        {item.isScheduled && (
                                                            <Badge variant="outline" className="text-[9px] h-4 px-1.5 border-amber-200 bg-amber-50 text-amber-700 font-black uppercase tracking-tighter">Ada Jadwal</Badge>
                                                        )}
                                                    </div>
                                                    <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mt-0.5">{item.nip || "NIP Kosong"}</div>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell className="py-5 px-6">
                                            {item.attendance ? (
                                                <Badge className={`rounded-xl px-3 py-1 font-black text-[10px] tracking-widest uppercase border-none ${
                                                    item.attendance.status === 'PRESENT' ? 'bg-emerald-100 text-emerald-700' :
                                                    item.attendance.status === 'LATE' ? 'bg-amber-100 text-amber-700' :
                                                    item.attendance.status === 'SAKIT' ? 'bg-rose-100 text-rose-700' :
                                                    item.attendance.status === 'IJIN' ? 'bg-blue-100 text-blue-700' :
                                                    item.attendance.status === 'CUTI' ? 'bg-slate-100 text-slate-700' :
                                                    'bg-rose-100 text-rose-700'
                                                }`}>
                                                    {item.attendance.status}
                                                </Badge>
                                            ) : (
                                                <Badge variant="outline" className="rounded-xl px-3 py-1 font-black text-[10px] tracking-widest uppercase text-muted-foreground border-slate-200">
                                                    Belum Absen
                                                </Badge>
                                            )}
                                        </TableCell>
                                        <TableCell className="py-5 px-6">
                                            {item.attendance?.checkIn ? (
                                                <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                                                    <Clock className="w-3.5 h-3.5 text-primary/40" />
                                                    {format(new Date(item.attendance.checkIn), "HH:mm")}
                                                </div>
                                            ) : (
                                                <span className="text-xs text-muted-foreground font-medium italic">--:--</span>
                                            )}
                                        </TableCell>
                                        <TableCell className="py-5 px-6">
                                            {item.attendance?.checkOut ? (
                                                <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                                                    <Clock className="w-3.5 h-3.5 text-primary/40" />
                                                    {format(new Date(item.attendance.checkOut), "HH:mm")}
                                                </div>
                                            ) : (
                                                <span className="text-xs text-muted-foreground font-medium italic">--:--</span>
                                            )}
                                        </TableCell>
                                        <TableCell className="py-5 px-6 text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                {item.attendance && (
                                                    <Button 
                                                        variant="ghost" 
                                                        size="icon" 
                                                        className="h-9 w-9 rounded-xl text-primary hover:bg-primary/10 active:scale-90 transition-all"
                                                        onClick={() => setSelectedDetail(item.attendance)}
                                                    >
                                                        <Search className="w-4 h-4" />
                                                    </Button>
                                                )}
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="h-9 w-9 rounded-xl hover:bg-primary/10 active:scale-90 transition-all">
                                                            <MoreHorizontal className="w-4 h-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end" className="rounded-2xl border-primary/5 shadow-xl p-2 w-[180px]">
                                                        <DropdownMenuLabel className="font-black text-[10px] uppercase tracking-widest text-muted-foreground px-3 py-2">Ubah Status</DropdownMenuLabel>
                                                        <DropdownMenuItem onClick={() => handleUpdateStatus(item.id, 'SAKIT')} className="rounded-xl font-bold cursor-pointer focus:bg-rose-50 focus:text-rose-700 gap-2 px-3 py-2 text-sm">
                                                            <AlertCircle className="w-4 h-4" /> Sakit
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem onClick={() => handleUpdateStatus(item.id, 'IJIN')} className="rounded-xl font-bold cursor-pointer focus:bg-blue-50 focus:text-blue-700 gap-2 px-3 py-2 text-sm">
                                                            <FileText className="w-4 h-4" /> Izin
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem onClick={() => {
                                                            setQuickLeaveStaff({ id: item.id, name: item.name })
                                                            setLeaveForm(prev => ({ ...prev, startDate: selectedDate, endDate: selectedDate }))
                                                        }} className="rounded-xl font-bold cursor-pointer focus:bg-slate-50 focus:text-slate-700 gap-2 px-3 py-2 text-sm">
                                                            <CalendarIcon className="w-4 h-4" /> Cuti / Izin Bertajuk
                                                        </DropdownMenuItem>
                                                        <DropdownMenuSeparator className="my-1 bg-primary/5" />
                                                        <DropdownMenuItem onClick={() => handleDelete(item.id)} className="rounded-xl font-bold cursor-pointer text-rose-600 focus:bg-rose-50 focus:text-rose-700 gap-2 px-3 py-2 text-sm">
                                                            <Trash2 className="w-4 h-4" /> Hapus / Reset Absen
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </div>
            </Card>

            {/* Detail Dialog */}
            <Dialog open={!!selectedDetail} onOpenChange={() => setSelectedDetail(null)}>
                <DialogContent className="sm:max-w-md rounded-[2.5rem]">
                    <DialogHeader>
                        <DialogTitle className="text-2xl font-black flex items-center gap-3">
                            Detail Kehadiran
                        </DialogTitle>
                    </DialogHeader>
                    {selectedDetail && (
                        <div className="space-y-6 py-4">
                            <Card className="border-none bg-primary/5 rounded-3xl p-6 flex items-center justify-between">
                                <div>
                                    <p className="text-[10px] font-black uppercase tracking-widest text-primary/60 mb-1">Status Hari Ini</p>
                                    <Badge className={`rounded-xl px-3 py-1 font-black text-xs tracking-widest uppercase border-none ${
                                        selectedDetail.status === 'PRESENT' ? 'bg-emerald-500 text-white' :
                                        selectedDetail.status === 'LATE' ? 'bg-amber-500 text-white' :
                                        selectedDetail.status === 'SAKIT' ? 'bg-rose-500 text-white' :
                                        selectedDetail.status === 'IJIN' ? 'bg-blue-500 text-white' :
                                        selectedDetail.status === 'CUTI' ? 'bg-slate-500 text-white' :
                                        'bg-rose-500 text-white'
                                    }`}>
                                        {selectedDetail.status}
                                    </Badge>
                                </div>
                                <div className="text-right">
                                    <p className="text-[10px] font-black uppercase tracking-widest text-primary/60 mb-1">Waktu Check-In</p>
                                    <p className="text-2xl font-black text-slate-800">{selectedDetail.checkIn ? format(new Date(selectedDetail.checkIn), "HH:mm") : "--:--"}</p>
                                </div>
                            </Card>

                            <div className="space-y-3 px-1">
                                <div className="flex items-center gap-3 text-sm">
                                    <div className="w-10 h-10 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-500">
                                        <MapPin className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <p className="font-bold text-slate-800">Koordinat Lokasi</p>
                                        <p className="text-xs text-muted-foreground font-medium">
                                            {selectedDetail.locationLat ? `${selectedDetail.locationLat.toFixed(4)}, ${selectedDetail.locationLng?.toFixed(4)}` : "Tidak ada data koordinat"}
                                        </p>
                                        {selectedDetail.locationLat && (
                                            <a 
                                                href={`https://www.google.com/maps?q=${selectedDetail.locationLat},${selectedDetail.locationLng}`} 
                                                target="_blank" 
                                                className="text-[10px] font-black uppercase text-primary hover:underline mt-1 block"
                                            >
                                                Lihat di Google Maps
                                            </a>
                                        )}
                                    </div>
                                </div>
                                <div className="flex items-center gap-3 text-sm">
                                    <div className="w-10 h-10 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-500">
                                        <ImageIcon className="w-5 h-5" />
                                    </div>
                                    <div className="flex-1">
                                        <p className="font-bold text-slate-800">Foto Selfie</p>
                                        {selectedDetail.photoUrl ? (
                                            <div className="mt-3 rounded-2xl overflow-hidden border border-slate-100 aspect-square max-w-[200px] mx-auto bg-slate-100 flex items-center justify-center">
                                                <img src={selectedDetail.photoUrl} alt="Selfie" className="w-full h-full object-cover" />
                                            </div>
                                        ) : (
                                            <p className="text-xs text-muted-foreground font-medium italic mt-1 uppercase tracking-widest text-[10px]">Foto tidak tersedia</p>
                                        )}
                                    </div>
                                </div>
                            </div>
                            
                            <Button 
                                onClick={() => setSelectedDetail(null)}
                                className="w-full h-12 rounded-2xl font-bold mt-2"
                            >
                                Tutup Detail
                            </Button>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
            {/* Quick Leave Dialog */}
            <Dialog open={!!quickLeaveStaff} onOpenChange={() => setQuickLeaveStaff(null)}>
                <DialogContent className="sm:max-w-md rounded-[2.5rem]">
                    <DialogHeader>
                        <DialogTitle className="text-2xl font-black">Input Cuti / Izin</DialogTitle>
                        <DialogDescription className="font-bold text-[10px] uppercase tracking-widest text-muted-foreground mt-1">
                            {quickLeaveStaff?.name} - Tentukan rentang tanggal ketidakhadiran.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-5 py-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label className="text-[10px] font-black uppercase tracking-widest ml-1">Tgl Mulai</Label>
                                <Input 
                                    type="date" 
                                    className="rounded-2xl h-12 bg-slate-50 border-none font-bold"
                                    value={leaveForm.startDate}
                                    onChange={(e) => setLeaveForm(prev => ({ ...prev, startDate: e.target.value }))}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-[10px] font-black uppercase tracking-widest ml-1">Tgl Selesai</Label>
                                <Input 
                                    type="date" 
                                    className="rounded-2xl h-12 bg-slate-50 border-none font-bold"
                                    value={leaveForm.endDate}
                                    onChange={(e) => setLeaveForm(prev => ({ ...prev, endDate: e.target.value }))}
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase tracking-widest ml-1">Jenis Ketidakhadiran</Label>
                            <select 
                                className="w-full h-12 rounded-2xl bg-slate-50 border-none font-bold px-4 text-sm outline-none"
                                value={leaveForm.type}
                                onChange={(e) => setLeaveForm(prev => ({ ...prev, type: e.target.value }))}
                            >
                                <option value="CUTI">CUTI TAHUNAN</option>
                                <option value="IJIN">IZIN / PERMOHONAN</option>
                                <option value="SAKIT">SAKIT (IJIN)</option>
                            </select>
                        </div>

                        <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase tracking-widest ml-1">Alasan / Keterangan</Label>
                            <Textarea 
                                placeholder="Tuliskan keterangan di sini..."
                                className="rounded-2xl min-h-[100px] bg-slate-50 border-none font-medium text-sm p-4"
                                value={leaveForm.reason}
                                onChange={(e) => setLeaveForm(prev => ({ ...prev, reason: e.target.value }))}
                            />
                        </div>
                    </div>

                    <DialogFooter>
                        <Button 
                            onClick={handleQuickLeaveSubmit}
                            disabled={isSavingLeave}
                            className="w-full h-14 rounded-2xl font-black uppercase tracking-widest bg-indigo-600 hover:bg-indigo-700 shadow-xl shadow-indigo-100 gap-3"
                        >
                            {isSavingLeave ? <RefreshCw className="w-5 h-5 animate-spin" /> : <CheckCircle2 className="w-5 h-5" />}
                            Simpan Data Cuti
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
