"use client"

import { useState, useTransition } from "react"
import { Activity, Bell, Fingerprint, LayoutDashboard, Camera, MessageSquare, MoreVertical, CheckCircle, Settings, Trash2, BellOff, ShieldAlert, Activity as ActivityIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { formatDistanceToNowStrict, isToday } from "date-fns"
import { id } from "date-fns/locale"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { markActivityAsRead, markAllActivitiesAsRead, deleteActivityEntry } from "./actions"
import { toast } from "sonner"

export default function ActivityFeed({ initialActivities }: { initialActivities: any[] }) {
    const [activities, setActivities] = useState(initialActivities)
    const [filter, setFilter] = useState<'all' | 'unread'>('all')
    const [isPending, startTransition] = useTransition()

    const filteredActivities = filter === 'unread' 
        ? activities.filter(a => !a.isRead) 
        : activities

    const newActivities = filteredActivities.filter((act: any) => isToday(new Date(act.createdAt)))
    const olderActivities = filteredActivities.filter((act: any) => !isToday(new Date(act.createdAt)))

    const handleMarkAsRead = async (id: string) => {
        const res = await markActivityAsRead(id)
        if (res.success) {
            setActivities(prev => prev.map(a => a.id === id ? { ...a, isRead: true } : a))
            toast.success("Tanda sudah dibaca")
        }
    }

    const handleMarkAllAsRead = async () => {
        const res = await markAllActivitiesAsRead()
        if (res.success) {
            setActivities(prev => prev.map(a => ({ ...a, isRead: true })))
            toast.success("Semua ditandai sudah dibaca")
        }
    }

    const handleDelete = async (id: string) => {
        const res = await deleteActivityEntry(id)
        if (res.success) {
            setActivities(prev => prev.filter(a => a.id !== id))
            toast.success("Notifikasi dihapus")
        }
    }

    const renderActivity = (act: any) => {
        const isTeacher = !act.student && !!act.teacher
        const author = act.student ?? act.teacher
        if (!author) return null
        const isUnread = !act.isRead

        const getActivityIcon = () => {
            switch (act.type) {
                case 'LOGIN': return <Fingerprint className="h-3 w-3" />
                case 'MENU_ACCESS': return <LayoutDashboard className="h-3 w-3" />
                case 'ATTENDANCE': return <Fingerprint className="h-3 w-3" />
                case 'POST': return <MessageSquare className="h-3 w-3" />
                case 'STORY': return <Camera className="h-3 w-3" />
                default: return <ActivityIcon className="h-3 w-3" />
            }
        }

        const getIconBg = () => {
            switch (act.type) {
                case 'LOGIN': return 'bg-emerald-500'
                case 'MENU_ACCESS': return 'bg-blue-500'
                case 'ATTENDANCE': return 'bg-emerald-500'
                case 'POST': return 'bg-indigo-500'
                case 'STORY': return 'bg-rose-500'
                default: return 'bg-slate-500'
            }
        }

        return (
            <div 
                key={act.id} 
                className={cn(
                    "p-2 mx-1 transition-all cursor-pointer group rounded-xl hover:bg-slate-50 relative mb-0.5",
                    isUnread && "bg-blue-50/30"
                )}
                onClick={() => !act.isRead && handleMarkAsRead(act.id)}
            >
                <div className="flex items-start gap-4 p-2">
                    <div className="relative shrink-0 mt-1">
                        {isTeacher ? (
                            <div className="h-14 w-14 rounded-full overflow-hidden border-2 border-white shadow-sm ring-1 ring-slate-100 bg-blue-50 flex items-center justify-center text-blue-600 font-black text-xl">
                                {author.name?.[0]}
                            </div>
                        ) : (
                            <div className="h-14 w-14 rounded-full overflow-hidden border-2 border-white shadow-sm ring-1 ring-slate-200">
                                {author.photo ? (
                                    <img src={author.photo} className="w-full h-full object-cover" alt="" />
                                ) : (
                                    <div className="w-full h-full bg-slate-100 flex items-center justify-center text-slate-400 font-black text-xl">
                                        {author.name?.[0]}
                                    </div>
                                )}
                            </div>
                        )}
                        <div className={cn(
                            "absolute -bottom-1 -right-1 h-6 w-6 rounded-full border-2 border-white flex items-center justify-center text-white shadow-sm",
                            getIconBg()
                        )}>
                            {getActivityIcon()}
                        </div>
                    </div>

                    <div className="flex-1 pt-1.5 pr-8">
                        <div className="text-[14px] leading-[1.3] text-slate-800">
                            <span className="font-extrabold text-slate-900">{author.name}</span>
                            {" "}
                            <span className="font-medium text-slate-700">
                                {act.type === 'LOGIN' ? 'telah masuk ke aplikasi' : 
                                 act.type === 'MENU_ACCESS' ? act.caption : 
                                 act.type === 'STORY' ? 'membagikan cerita baru' :
                                 act.type === 'POST' ? (act.caption || 'membagikan kiriman baru') :
                                 act.caption || 'melakukan aktivitas baru'}
                            </span>
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                            <p className={cn(
                                "text-[12px] font-bold",
                                isUnread ? "text-primary font-black" : "text-slate-500"
                            )}>
                                {formatDistanceToNowStrict(new Date(act.createdAt), { addSuffix: true, locale: id })}
                            </p>
                        </div>
                    </div>

                    {isUnread && (
                        <div className="absolute right-6 top-1/2 -translate-y-1/2 w-2.5 h-2.5 bg-blue-600 rounded-full ring-4 ring-blue-600/5"></div>
                    )}

                    <div className="absolute right-4 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-all flex items-center" onClick={(e) => e.stopPropagation()}>
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full bg-white shadow-sm border border-slate-100 hover:bg-slate-50">
                                    <MoreVertical className="h-4 w-4 text-slate-500" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-64 rounded-xl shadow-2xl border-slate-100 p-1.5">
                                <DropdownMenuItem className="rounded-lg py-2.5 font-semibold text-slate-700 hover:bg-slate-50" onClick={() => handleMarkAsRead(act.id)}>
                                    <CheckCircle className="mr-2.5 h-4 w-4" /> Tandai sudah dibaca
                                </DropdownMenuItem>
                                <DropdownMenuItem className="rounded-lg py-2.5 font-semibold text-slate-700 hover:bg-slate-50" onClick={() => handleDelete(act.id)}>
                                    <Trash2 className="mr-2.5 h-4 w-4" /> Hapus notifikasi ini
                                </DropdownMenuItem>
                                <DropdownMenuItem className="rounded-lg py-2.5 font-semibold text-slate-700 hover:bg-slate-50">
                                    <BellOff className="mr-2.5 h-4 w-4" /> Nonaktifkan notifikasi ini
                                </DropdownMenuItem>
                                <DropdownMenuItem className="rounded-lg py-2.5 font-semibold text-slate-700 hover:bg-slate-50">
                                    <ShieldAlert className="mr-2.5 h-4 w-4" /> Laporkan masalah ke Tim
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className="bg-white rounded-3xl border border-border/40 shadow-xl overflow-hidden min-h-[600px] flex flex-col">
            <div className="p-6 border-b border-slate-50">
                <div className="flex items-center justify-between mb-6">
                    <h3 className="text-2xl font-black text-foreground">Notifikasi</h3>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full hover:bg-slate-100">
                                <MoreVertical className="h-5 w-5 text-slate-600" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-56 rounded-xl shadow-2xl border-slate-100 p-2">
                            <DropdownMenuItem className="rounded-lg py-2.5 font-semibold text-slate-700" onClick={handleMarkAllAsRead}>
                                <CheckCircle className="mr-2 h-4 w-4" /> Tandai semua sebagai telah dibaca
                            </DropdownMenuItem>
                            <DropdownMenuItem className="rounded-lg py-2.5 font-semibold text-slate-700">
                                <Settings className="mr-2 h-4 w-4" /> Pengaturan notifikasi
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
                <div className="flex items-center gap-2">
                    <button 
                        onClick={() => setFilter('all')}
                        className={cn(
                            "px-5 py-2.5 rounded-full text-sm font-bold transition-all",
                            filter === 'all' 
                                ? "bg-primary/10 text-primary border border-primary/20" 
                                : "text-slate-600 hover:bg-slate-50"
                        )}
                    >
                        Semua
                    </button>
                    <button 
                        onClick={() => setFilter('unread')}
                        className={cn(
                            "px-5 py-2.5 rounded-full text-sm font-bold transition-all",
                            filter === 'unread' 
                                ? "bg-primary/10 text-primary border border-primary/20" 
                                : "text-slate-600 hover:bg-slate-50"
                        )}
                    >
                        Belum Dibaca
                    </button>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto pt-2">
                {newActivities.length > 0 && (
                    <div className="mb-4">
                        <div className="px-6 py-2">
                            <h4 className="text-base font-black text-slate-900">Baru</h4>
                        </div>
                        {newActivities.map(act => renderActivity(act))}
                    </div>
                )}

                {olderActivities.length > 0 && (
                    <div className="mb-4">
                        <div className="px-6 py-2">
                            <h4 className="text-base font-black text-slate-900">Terdahulu</h4>
                        </div>
                        {olderActivities.map(act => renderActivity(act))}
                    </div>
                )}

                {filteredActivities.length === 0 && (
                    <div className="py-32 flex flex-col items-center justify-center text-center">
                        <div className="h-24 w-24 rounded-full bg-slate-50 flex items-center justify-center mb-6 border-2 border-dashed border-slate-200">
                            <Bell className="h-10 w-10 text-slate-300" />
                        </div>
                        <h4 className="text-xl font-black text-slate-400 uppercase tracking-widest">Tidak ada notifikasi</h4>
                        <p className="text-sm text-slate-400 font-medium max-w-xs mt-2 px-4">
                            {filter === 'unread' ? "Semua notifikasi sudah Anda baca." : "Belum ada aktivitas baru dari siswa."}
                        </p>
                    </div>
                )}
            </div>
        </div>
    )
}
