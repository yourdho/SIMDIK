"use client"

import { useState, useEffect } from "react"
import { format } from "date-fns"
import { id } from "date-fns/locale"
import { 
    Calendar as CalendarIcon, 
    CheckCircle2, 
    XCircle, 
    Clock, 
    Search,
    Filter,
    MoreHorizontal,
    FileText,
    ExternalLink,
    AlertCircle,
    RefreshCw,
    UserCircle,
    ChevronDown,
    ChevronUp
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
} from "@/components/ui/dialog"
import { toast } from "sonner"
import { getLeaveRequests, updateLeaveStatus, deleteLeaveRequest } from "./actions"
import { cn } from "@/lib/utils"

export function LeaveManager() {
    const [requests, setRequests] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [searchQuery, setSearchQuery] = useState("")
    const [statusFilter, setStatusFilter] = useState("PENDING")
    const [selectedDoc, setSelectedDoc] = useState<string | null>(null)
    const [isRefreshing, setIsRefreshing] = useState(false)

    const fetchRequests = async () => {
        setIsRefreshing(true)
        try {
            const data = await getLeaveRequests(statusFilter)
            setRequests(data)
        } catch (error) {
            toast.error("Gagal mengambil data pengajuan")
        } finally {
            setLoading(false)
            setIsRefreshing(false)
        }
    }

    useEffect(() => {
        fetchRequests()
    }, [statusFilter])

    const handleAction = async (requestId: string, status: 'APPROVED' | 'REJECTED') => {
        const actionLabel = status === 'APPROVED' ? "Menyetujui" : "Menolak"
        toast.promise(updateLeaveStatus(requestId, status), {
            loading: `${actionLabel} pengajuan...`,
            success: () => {
                fetchRequests()
                return `Berhasil ${actionLabel} pengajuan`
            },
            error: "Terjadi kesalahan sistem"
        })
    }

    const handleCancel = async (requestId: string) => {
        if (!confirm("Apakah Anda yakin ingin membatalkan (menghapus) pengajuan ini?")) return

        toast.promise(deleteLeaveRequest(requestId), {
            loading: "Membatalkan pengajuan...",
            success: () => {
                fetchRequests()
                return "Berhasil membatalkan pengajuan"
            },
            error: "Gagal membatalkan pengajuan"
        })
    }

    const filteredRequests = requests.filter(req => 
        req.teacher?.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        req.reason?.toLowerCase().includes(searchQuery.toLowerCase())
    )

    const statusCounts = {
        PENDING: requests.filter(r => r.status === 'PENDING').length,
        APPROVED: requests.filter(r => r.status === 'APPROVED').length,
        REJECTED: requests.filter(r => r.status === 'REJECTED').length,
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black tracking-tight flex items-center gap-3">
                        <CalendarIcon className="w-8 h-8 text-indigo-600" />
                        Persetujuan Cuti & Izin
                    </h1>
                    <p className="text-muted-foreground font-medium mt-1">Kelola permohonan ketidakhadiran staff dan guru.</p>
                </div>
                <Button 
                    onClick={fetchRequests} 
                    disabled={isRefreshing}
                    variant="outline"
                    className="h-11 rounded-2xl gap-2 font-bold bg-white text-indigo-600 border-indigo-100 px-6 active:scale-95 transition-all"
                >
                    <RefreshCw className={cn("w-4 h-4", isRefreshing && "animate-spin")} />
                    Refresh Data
                </Button>
            </div>

            {/* Quick Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                    { label: 'Menunggu', count: requests.filter(r => r.status === 'PENDING').length, color: 'text-amber-500', bg: 'bg-amber-50', icon: Clock },
                    { label: 'Disetujui', count: requests.filter(r => r.status === 'APPROVED').length, color: 'text-emerald-500', bg: 'bg-emerald-50', icon: CheckCircle2 },
                    { label: 'Ditolak', count: requests.filter(r => r.status === 'REJECTED').length, color: 'text-rose-500', bg: 'bg-rose-50', icon: XCircle }
                ].map((stat, i) => (
                    <Card key={i} className="border-none shadow-sm rounded-[2rem] overflow-hidden group">
                        <CardContent className="p-0">
                            <div className={cn("flex items-center gap-6 p-6", stat.bg)}>
                                <div className={cn("p-4 rounded-2xl bg-white shadow-sm transition-transform group-hover:scale-110 duration-300", stat.color)}>
                                    <stat.icon className="w-8 h-8" />
                                </div>
                                <div>
                                    <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">{stat.label}</h4>
                                    <div className="text-3xl font-black text-slate-800">{stat.count}</div>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            <Card className="border-none shadow-sm rounded-[2.5rem] overflow-hidden bg-white/50 backdrop-blur-md">
                <div className="p-8 border-b border-slate-50 flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white/50">
                    <div className="flex flex-col gap-4 w-full md:max-w-md">
                         <div className="relative">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                            <Input 
                                placeholder="Cari Nama Staff atau Alasan..." 
                                className="h-12 pl-12 rounded-2xl border-transparent bg-slate-100 shadow-inner font-medium text-sm focus:bg-white transition-all outline-none"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="flex items-center gap-2 p-1 bg-slate-100 rounded-2xl">
                        {['PENDING', 'APPROVED', 'REJECTED', 'ALL'].map((status) => (
                            <button
                                key={status}
                                onClick={() => setStatusFilter(status)}
                                className={cn(
                                    "px-5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                                    statusFilter === status 
                                        ? "bg-white text-indigo-600 shadow-sm" 
                                        : "text-slate-500 hover:text-slate-800"
                                )}
                            >
                                {status === 'ALL' ? 'Semua' : status}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="overflow-x-auto min-h-[300px]">
                    <Table>
                        <TableHeader className="bg-slate-50/50">
                            <TableRow className="border-none hover:bg-transparent">
                                <TableHead className="py-6 px-8 font-black text-slate-400 uppercase text-[10px] tracking-widest">Pegawai</TableHead>
                                <TableHead className="py-6 px-6 font-black text-slate-400 uppercase text-[10px] tracking-widest">Jenis & Tanggal</TableHead>
                                <TableHead className="py-6 px-6 font-black text-slate-400 uppercase text-[10px] tracking-widest">Alasan</TableHead>
                                <TableHead className="py-6 px-6 font-black text-slate-400 uppercase text-[10px] tracking-widest">Dokumen</TableHead>
                                <TableHead className="py-6 px-6 font-black text-slate-400 uppercase text-[10px] tracking-widest">Status</TableHead>
                                <TableHead className="py-6 px-8 font-black text-slate-400 uppercase text-[10px] tracking-widest text-right">Aksi</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loading ? (
                                <TableRow>
                                    <TableCell colSpan={6} className="py-32 text-center">
                                        <RefreshCw className="w-12 h-12 mx-auto text-indigo-200 animate-spin" />
                                        <p className="mt-6 font-black text-slate-400 uppercase tracking-widest text-[10px]">Menyinkronkan data...</p>
                                    </TableCell>
                                </TableRow>
                            ) : filteredRequests.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={6} className="py-32 text-center">
                                        <div className="w-20 h-20 rounded-3xl bg-slate-50 flex items-center justify-center mx-auto mb-6">
                                            <FileText className="w-10 h-10 text-slate-200" />
                                        </div>
                                        <h3 className="text-xl font-black text-slate-300">Tidak ada pengajuan</h3>
                                        <p className="mt-2 text-slate-400 font-medium text-sm italic">Coba ganti filter status atau kata kunci pencarian.</p>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredRequests.map((req) => (
                                    <TableRow key={req.id} className="group border-slate-50 hover:bg-indigo-50/30 transition-all">
                                        <TableCell className="py-5 px-8">
                                            <div className="flex items-center gap-4">
                                                <div className="h-12 w-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-black text-lg overflow-hidden border border-indigo-100">
                                                    {req.teacher?.photo ? <img src={req.teacher.photo} className="w-full h-full object-cover" alt="Profile" /> : req.teacher?.name?.[0]}
                                                </div>
                                                <div>
                                                    <div className="font-black text-slate-800 text-sm whitespace-nowrap">{req.teacher?.name}</div>
                                                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">NIP: {req.teacher?.nip || "-"}</div>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell className="py-5 px-6">
                                            <div className="space-y-1.5">
                                                <Badge variant="outline" className={cn(
                                                    "text-[9px] font-black uppercase tracking-tighter h-5 border-none",
                                                    req.type === 'CUTI' ? 'bg-indigo-50 text-indigo-600' :
                                                    req.type === 'SAKIT' ? 'bg-rose-50 text-rose-600' : 'bg-amber-50 text-amber-600'
                                                )}>
                                                    {req.type}
                                                </Badge>
                                                <div className="text-xs font-black text-slate-700 mt-1 flex items-center gap-2">
                                                    <CalendarIcon className="w-3 h-3 text-slate-400" />
                                                    {format(new Date(req.startDate), 'dd MMM')} - {format(new Date(req.endDate), 'dd MMM yyyy')}
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell className="py-5 px-6">
                                            <p className="text-xs text-slate-500 font-medium leading-relaxed max-w-[200px] line-clamp-2 italic">{req.reason || "Tanpa alasan deskriptif"}</p>
                                        </TableCell>
                                        <TableCell className="py-5 px-6">
                                            {req.documentUrl ? (
                                                <Button 
                                                    variant="ghost" 
                                                    className="h-9 px-3 rounded-xl gap-2 font-black text-[10px] uppercase text-indigo-600 hover:bg-indigo-50"
                                                    onClick={() => setSelectedDoc(req.documentUrl)}
                                                >
                                                    <ExternalLink className="w-3.5 h-3.5" />
                                                    Lihat Bukti
                                                </Button>
                                            ) : (
                                                <span className="text-[10px] font-black text-slate-300 uppercase italic">Tanpa Lampiran</span>
                                            )}
                                        </TableCell>
                                        <TableCell className="py-5 px-6">
                                            <Badge className={cn(
                                                "rounded-xl px-4 py-1 font-black text-[10px] tracking-[0.2em] uppercase border-none text-white",
                                                req.status === 'PENDING' ? 'bg-amber-500 shadow-md shadow-amber-200' :
                                                req.status === 'APPROVED' ? 'bg-emerald-500 shadow-md shadow-emerald-200' : 'bg-rose-500 shadow-md shadow-rose-200'
                                            )}>
                                                {req.status}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="py-5 px-8 text-right">
                                            {req.status === 'PENDING' ? (
                                                <div className="flex items-center justify-end gap-2.5">
                                                    <Button 
                                                        onClick={() => handleAction(req.id, 'APPROVED')}
                                                        className="bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl h-10 px-4 font-black text-[10px] uppercase shadow-lg shadow-emerald-100 flex items-center gap-2 transition-all active:scale-95"
                                                    >
                                                        <CheckCircle2 className="w-4 h-4" />
                                                        Setujui
                                                    </Button>
                                                    <Button 
                                                        onClick={() => handleAction(req.id, 'REJECTED')}
                                                        variant="ghost"
                                                        className="text-rose-600 hover:bg-rose-50 rounded-xl h-10 px-4 font-black text-[10px] uppercase transition-all"
                                                    >
                                                        Tolak
                                                    </Button>
                                                </div>
                                            ) : (
                                                <div className="flex items-center justify-end gap-3 px-4">
                                                    <div className="text-[9px] font-black text-slate-300 uppercase tracking-widest italic opacity-50">
                                                        Sudah Diproses
                                                    </div>
                                                    <Button 
                                                        onClick={() => handleCancel(req.id)}
                                                        variant="ghost"
                                                        className="text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl h-9 px-4 font-black text-[10px] uppercase transition-all gap-2"
                                                    >
                                                        <XCircle className="w-3.5 h-3.5" />
                                                        Batalkan
                                                    </Button>
                                                </div>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </div>
            </Card>

            {/* Document Preview Dialog */}
            <Dialog open={!!selectedDoc} onOpenChange={() => setSelectedDoc(null)}>
                <DialogContent className="sm:max-w-xl rounded-[2.5rem] p-8 border-none bg-slate-100 shadow-2xl">
                    <DialogHeader className="mb-4">
                        <DialogTitle className="text-2xl font-black tracking-tight flex items-center gap-3 text-slate-800">
                             Lampiran Dokumen
                        </DialogTitle>
                        <DialogDescription className="font-bold text-slate-400 uppercase tracking-widest text-[10px]">
                            Gunakan bukti ini sebagai bahan pertimbangan persetujuan.
                        </DialogDescription>
                    </DialogHeader>
                    {selectedDoc && (
                        <div className="space-y-6">
                            <div className="rounded-[2rem] overflow-hidden border-[8px] border-white shadow-xl bg-white aspect-[3/4] md:aspect-auto">
                                <img src={selectedDoc} alt="Document Proof" className="w-full h-full object-contain" />
                            </div>
                            <Button 
                                onClick={() => setSelectedDoc(null)}
                                className="w-full h-14 bg-indigo-600 hover:bg-indigo-700 text-white font-black rounded-2xl shadow-xl shadow-indigo-100 uppercase tracking-widest gap-3"
                            >
                                <RefreshCw className="w-5 h-5 rotate-45" /> Selesai Memeriksa
                            </Button>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    )
}
