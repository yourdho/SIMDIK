"use client"

import { useState, useEffect, useCallback } from "react"
import { Bell, Clock, UserCheck, BookOpen, User, ArrowRight, RefreshCw, AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Badge } from "@/components/ui/badge"
import { getRealtimeNotifications } from "./nav-actions"
import { cn } from "@/lib/utils"
import { format } from "date-fns"
import Link from "next/link"

interface NotificationData {
    activeSchedules: any[]
    recentAttendance: any[]
    recentLessonAttendance: any[]
}

export function NotificationBell() {
    const [data, setData] = useState<NotificationData | null>(null)
    const [loading, setLoading] = useState(false)
    const [unreadCount, setUnreadCount] = useState(0)
    const [lastUpdate, setLastUpdate] = useState<Date | null>(null)
    const [isMounted, setIsMounted] = useState(false)

    const fetchNotifications = useCallback(async (isAuto = false) => {
        try {
            if (!isAuto) setLoading(true)
            const res = await getRealtimeNotifications()
            if (res && res.success && res.data) {
                setData(res.data)
                setLastUpdate(new Date())
                setUnreadCount(prev => (isAuto ? prev + 1 : 0))
            }
        } catch (err: any) {
            console.error("Notification Fetch Error:", err?.message || err)
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        setIsMounted(true)
    }, [])

    return (
        <DropdownMenu onOpenChange={(open) => { if (open) { fetchNotifications(); setUnreadCount(0); } }}>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="relative group text-muted-foreground hover:text-primary rounded-full transition-all">
                    <Bell className={cn("h-5 w-5 transition-transform group-hover:rotate-12", loading && "animate-pulse")} />
                    {unreadCount > 0 && (
                        <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[8px] font-black text-white ring-2 ring-background animate-in zoom-in border border-white/20">
                            {unreadCount > 9 ? '9+' : unreadCount}
                        </span>
                    )}
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-[350px] mt-2 p-0 rounded-3xl border-primary/5 shadow-2xl overflow-hidden" align="end">
                <div className="bg-primary/5 p-4 border-b border-primary/5 flex items-center justify-between">
                    <div>
                        <h3 className="text-sm font-black tracking-tight text-primary">Informasi Sekolah</h3>
                        
                    </div>
                    <Button variant="ghost" size="icon" className="h-8 w-8 rounded-xl hover:bg-primary/10" onClick={() => fetchNotifications()} disabled={loading}>
                        <RefreshCw className={cn("h-4 w-4 text-primary/60", loading && "animate-spin")} />
                    </Button>
                </div>

                <div className="max-h-[450px] overflow-y-auto scrollbar-hide py-2">
                    {/* SECTION: JADWAL AKTIF */}
                    <div className="px-4 py-2">
                        <LabelGroup icon={BookOpen} label="Pelajaran Sedang Berlangsung" color="text-indigo-600 bg-indigo-50" />
                        <div className="space-y-2 mt-2">
                            {data?.activeSchedules.length === 0 ? (
                                <EmptyState message="Tidak ada jadwal pada jam ini" />
                            ) : (
                                data?.activeSchedules.map((item, idx) => (
                                    <div key={idx} className="p-3 rounded-2xl bg-slate-50 border border-slate-100/50 hover:bg-slate-100/80 transition-colors group">
                                        <div className="flex justify-between items-start mb-1">
                                            <span className="text-[10px] font-black text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-lg border border-indigo-100 uppercase">{item.subject?.name}</span>
                                            <span className="text-[9px] font-bold text-slate-400 bg-white px-2 py-0.5 rounded-lg border border-slate-100">{item.startTime} - {item.endTime}</span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <p className="text-xs font-black text-slate-800 tracking-tight group-hover:text-primary transition-colors">{item.teacher?.name}</p>
                                            <Badge variant="outline" className="text-[9px] font-black border-primary/20 text-primary bg-white">{item.rombel?.name}</Badge>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    <DropdownMenuSeparator className="my-2 bg-primary/5" />

                    {/* SECTION: ABSENSI KANTOR */}
                    <div className="px-4 py-2">
                        <LabelGroup icon={UserCheck} label="Log Kehadiran Pegawai Terbaru" color="text-emerald-600 bg-emerald-50" />
                        <div className="space-y-2 mt-2">
                            {data?.recentAttendance.length === 0 ? (
                                <EmptyState message="Belum ada riwayat tercatat" />
                            ) : (
                                data?.recentAttendance.map((item, idx) => (
                                    <div key={idx} className="flex items-center gap-3 p-2 rounded-2xl hover:bg-emerald-50/50 transition-colors cursor-default">
                                        <div className="w-8 h-8 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-600 shrink-0">
                                            <User className="w-4 h-4" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-[11px] font-black text-slate-800 truncate leading-none mb-1">{item.teacher?.name}</p>
                                            <div className="flex items-center gap-2">
                                                <Badge className={cn(
                                                    "text-[8px] font-black px-1.5 py-0 cursor-default",
                                                    item.status === 'LATE' ? 'bg-amber-500' : 
                                                    item.status === 'PRESENT' ? 'bg-emerald-500' : 'bg-slate-500'
                                                )}>
                                                    {item.status}
                                                </Badge>
                                                <span className="text-[9px] font-bold text-slate-400 uppercase">{format(new Date(item.updatedAt), "HH:mm")}</span>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    <DropdownMenuSeparator className="my-2 bg-primary/5" />

                    {/* SECTION: ABSENSI KBM (GURU MASUK KELAS) */}
                    <div className="px-4 py-2">
                        <LabelGroup icon={Clock} label="Guru Masuk Kelas (KBM)" color="text-blue-600 bg-blue-50" />
                        <div className="space-y-2 mt-2">
                            {data?.recentLessonAttendance.length === 0 ? (
                                <EmptyState message="Belum ada guru mengisi absen kelas" />
                            ) : (
                                data?.recentLessonAttendance.map((item, idx) => (
                                    <div key={idx} className="p-3 rounded-2xl bg-blue-50/30 border border-blue-100/50 hover:bg-blue-50/60 transition-colors group">
                                        <div className="flex items-center justify-between mb-1">
                                            <p className="text-[11px] font-black text-slate-800 truncate leading-none mb-1 group-hover:text-blue-700">{item.teacher?.name}</p>
                                            <span className="text-[9px] font-bold text-blue-400 bg-white px-2 py-0.5 rounded-lg border border-blue-100 uppercase">{format(new Date(item.createdAt), "HH:mm")}</span>
                                        </div>
                                        <div className="flex items-center gap-2 mt-2">
                                            <Badge variant="outline" className="text-[9px] font-black border-blue-200 text-blue-600 bg-white">{item.schedule?.rombel?.name}</Badge>
                                            <ArrowRight className="w-3 h-3 text-blue-300" />
                                            <span className="text-[10px] font-bold text-slate-500 italic truncate">{item.schedule?.subject?.name}</span>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>

                <div className="p-4 bg-slate-50/50 border-t border-primary/5 flex items-center justify-between">
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest italic">Update: {lastUpdate ? format(lastUpdate, "HH:mm:ss") : '--:--:--'}</p>
                    <Link href="/dashboard/system/logs" className="text-[10px] font-black text-primary hover:underline flex items-center gap-1 uppercase tracking-tighter">
                        Lihat Semua Log <ArrowRight className="w-3 h-3" />
                    </Link>
                </div>
            </DropdownMenuContent>
        </DropdownMenu>
    )
}

function LabelGroup({ icon: Icon, label, color }: { icon: any, label: string, color: string }) {
    return (
        <div className="flex items-center gap-2 px-1">
            <div className={cn("w-6 h-6 rounded-lg flex items-center justify-center", color)}>
                <Icon className="w-3.5 h-3.5 shadow-sm" />
            </div>
            <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-500">{label}</h4>
        </div>
    )
}

function EmptyState({ message }: { message: string }) {
    return (
        <div className="flex flex-col items-center justify-center py-6 px-4 bg-white/50 rounded-2xl border border-dashed border-slate-200">
            <AlertCircle className="w-6 h-6 text-slate-200 mb-2" />
            <p className="text-[10px] font-bold text-slate-400 uppercase text-center leading-relaxed tracking-widest">{message}</p>
        </div>
    )
}
