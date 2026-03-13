"use client"

import { useState, useEffect } from "react"
import { 
    Table, 
    TableBody, 
    TableCell, 
    TableHead, 
    TableHeader, 
    TableRow 
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { 
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { 
    Search, 
    MonitorDot, 
    Clock, 
    Globe, 
    User, 
    RefreshCcw,
    CircleDot
} from "lucide-react"
import { formatDistanceToNow } from "date-fns"
import { id } from "date-fns/locale"
import { getUserActivities } from "./actions"
import { Button } from "@/components/ui/button"

export default function UserActivityClient({ initialData }: { initialData: any[] }) {
    const [activities, setActivities] = useState(initialData)
    const [searchTerm, setSearchTerm] = useState("")
    const [statusFilter, setStatusFilter] = useState("all")
    const [roleFilter, setRoleFilter] = useState("all")
    const [isLoading, setIsLoading] = useState(false)
    const [mounted, setMounted] = useState(false)

    const refreshData = async () => {
        setIsLoading(true)
        const data = await getUserActivities()
        setActivities(data)
        setIsLoading(false)
    }

    // Auto-refresh every 30 seconds
    useEffect(() => {
        setMounted(true)
        const interval = setInterval(refreshData, 30000)
        return () => clearInterval(interval)
    }, [])

    const filtered = activities.filter(a => {
        const matchesSearch = 
            a.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            a.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
            a.role.toLowerCase().includes(searchTerm.toLowerCase());
        
        const matchesStatus = 
            statusFilter === "all" || 
            (statusFilter === "online" && a.isOnline) ||
            (statusFilter === "offline" && !a.isOnline);

        const matchesRole = 
            roleFilter === "all" || 
            a.role === roleFilter;

        return matchesSearch && matchesStatus && matchesRole;
    })

    const onlineCount = activities.filter(a => a.isOnline).length

    return (
        <div className="space-y-4">
            {/* Compact Header with Stats */}
            <div className="flex flex-wrap items-center gap-3 py-2 border-y border-primary/5">
                <div className="flex items-center gap-2 px-3 py-1.5 bg-primary/5 rounded-full border border-primary/10">
                    <MonitorDot size={14} className="text-primary" />
                    <span className="text-xs font-bold text-muted-foreground uppercase tracking-tight">Total:</span>
                    <span className="text-xs font-black">{activities.length}</span>
                </div>

                <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-50 rounded-full border border-emerald-100">
                    <div className="relative">
                        <Globe size={14} className="text-emerald-600" />
                        <span className="absolute -top-1 -right-1 h-1.5 w-1.5 bg-emerald-500 rounded-full animate-ping" />
                    </div>
                    <span className="text-xs font-bold text-emerald-600/80 uppercase tracking-tight">Online:</span>
                    <span className="text-xs font-black text-emerald-700">{onlineCount}</span>
                </div>

                <div className="ml-auto flex items-center gap-2 text-[10px] font-bold text-muted-foreground uppercase tracking-widest opacity-60" suppressHydrationWarning>
                    <Clock size={12} />
                    Update: {mounted ? new Date().toLocaleTimeString() : "--:--"}
                </div>
            </div>

            {/* Table Area */}
            <Card className="border-none shadow-lg rounded-3xl overflow-hidden bg-white">
                <div className="p-4 border-b border-primary/5 bg-slate-50/50 flex flex-col lg:flex-row items-center justify-between gap-4">
                    <div className="flex flex-col md:flex-row items-center gap-4 w-full lg:w-auto">
                        <div className="relative w-full md:w-80">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <input
                                placeholder="Cari user atau aktivitas..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-11 pr-4 py-2.5 rounded-2xl bg-white border border-primary/10 shadow-sm text-sm focus:ring-2 focus:ring-primary/20 outline-none w-full transition-all"
                            />
                        </div>
                        
                        {/* Status Filter */}
                        <Select value={statusFilter} onValueChange={setStatusFilter}>
                            <SelectTrigger className="w-full md:w-40 rounded-2xl border-primary/10 shadow-sm">
                                <SelectValue placeholder="Semua Status" />
                            </SelectTrigger>
                            <SelectContent className="rounded-2xl">
                                <SelectItem value="all">Semua Status</SelectItem>
                                <SelectItem value="online">Online</SelectItem>
                                <SelectItem value="offline">Offline</SelectItem>
                            </SelectContent>
                        </Select>

                        {/* Role Filter */}
                        <Select value={roleFilter} onValueChange={setRoleFilter}>
                            <SelectTrigger className="w-full md:w-40 rounded-2xl border-primary/10 shadow-sm">
                                <SelectValue placeholder="Semua Role" />
                            </SelectTrigger>
                            <SelectContent className="rounded-2xl">
                                <SelectItem value="all">Semua Role</SelectItem>
                                <SelectItem value="SUPER_ADMIN">Super Admin</SelectItem>
                                <SelectItem value="ADMIN">Admin</SelectItem>
                                <SelectItem value="GURU">Guru</SelectItem>
                                <SelectItem value="SISWA">Siswa</SelectItem>
                                <SelectItem value="KANTIN">Kantin</SelectItem>
                                <SelectItem value="KEUANGAN">Keuangan</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={refreshData}
                        className="rounded-xl font-bold h-10 px-4 border-primary/20"
                    >
                        Refresh List
                    </Button>
                </div>

                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader className="bg-slate-50/30">
                            <TableRow className="hover:bg-transparent border-none">
                                <TableHead className="py-5 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Pengguna</TableHead>
                                <TableHead className="py-5 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-center">Status</TableHead>
                                <TableHead className="py-5 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-center">Menu Aktif</TableHead>
                                <TableHead className="py-5 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-right">Aksi Terakhir</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filtered.map((user) => (
                                <TableRow key={user.id} className="group hover:bg-muted/20 border-primary/5 transition-colors">
                                    <TableCell className="py-4 px-6">
                                        <div className="flex items-center gap-3">
                                            <div className={`h-10 w-10 rounded-xl flex items-center justify-center font-bold shadow-sm ${user.isOnline ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-400'}`}>
                                                {user.name.charAt(0)}
                                            </div>
                                            <div>
                                                <p className="font-bold text-sm text-foreground">{user.name}</p>
                                                <div className="flex items-center gap-2">
                                                    <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-tight">@{user.username}</span>
                                                    <Badge className={`h-4 text-[9px] border-none font-bold px-1.5 ${
                                                        user.role === 'SISWA' ? 'bg-blue-100 text-blue-700' :
                                                        user.role === 'GURU' ? 'bg-amber-100 text-amber-700' :
                                                        'bg-rose-100 text-rose-700'
                                                    }`}>
                                                        {user.role}
                                                    </Badge>
                                                </div>
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell className="py-4 px-6 text-center">
                                        <div className="flex flex-col items-center gap-1">
                                            {user.isOnline ? (
                                                <div className="flex items-center gap-1.5 text-emerald-600 font-black text-[10px] uppercase">
                                                    <CircleDot size={10} className="fill-emerald-600 animate-pulse" />
                                                    Online
                                                </div>
                                            ) : (
                                                <span className="text-muted-foreground text-[10px] font-bold uppercase">Offline</span>
                                            )}
                                            {user.lastActive && mounted && (
                                                <span className="text-[10px] text-muted-foreground opacity-70" suppressHydrationWarning>
                                                    {formatDistanceToNow(new Date(user.lastActive), { addSuffix: true, locale: id })}
                                                </span>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell className="py-4 px-6 text-center">
                                        <div className="flex flex-col items-center gap-1">
                                            <code className="bg-slate-100 px-2 py-0.5 rounded text-[10px] font-mono text-slate-600 max-w-[150px] truncate">
                                                {user.currentPath || "/dashboard"}
                                            </code>
                                            <span className="text-[10px] font-medium text-muted-foreground italic truncate max-w-[150px]">
                                                {user.details}
                                            </span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="py-4 px-6 text-right">
                                        <div className="flex flex-col items-end gap-1">
                                            <span className="text-[11px] font-bold text-foreground">
                                                {user.lastAction || "Browsing"}
                                            </span>
                                            <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                                                <Clock size={10} />
                                                {user.lastActive && mounted ? new Date(user.lastActive).toLocaleTimeString() : "-"}
                                            </div>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            </Card>
        </div>
    )
}
