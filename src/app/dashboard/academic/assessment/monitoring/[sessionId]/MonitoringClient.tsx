"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import {
    Users,
    Clock,
    Power,
    RotateCcw,
    AlertTriangle,
    CheckCircle2,
    Activity,
    LogOut,
    Eye,
    ShieldAlert,
    Lock,
    Unlock,
    Loader2,
    Search,
    Filter,
    CalendarDays,
    ArrowLeft
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { resetStudentExam, forceFinishExam, toggleBlockStudent, updateStudentAnswerScore, permitLateStudent, permitAllLateStudents } from "../../actions"
import { toast } from "sonner"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { useMemo } from "react"

import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog"

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from "@/components/ui/dialog"

import { useRouter } from "next/navigation"

export default function MonitoringClient({ sessionData }: { sessionData: any }) {
    const router = useRouter()
    const [timeLeft, setTimeLeft] = useState("")
    const [mounted, setMounted] = useState(false)
    const [confirmConfig, setConfirmConfig] = useState<{
        open: boolean;
        title: string;
        description: string;
        onConfirm: () => void;
        actionLabel: string;
        variant: 'default' | 'destructive' | 'amber';
        isLoading: boolean;
    }>({
        open: false,
        title: '',
        description: '',
        onConfirm: () => { },
        actionLabel: 'Lanjut',
        variant: 'default',
        isLoading: false
    })
    const [selectedStudent, setSelectedStudent] = useState<any>(null)
    const [gradingScores, setGradingScores] = useState<Record<string, number>>({})
    const [isSavingGrading, setIsSavingGrading] = useState(false)

    // Filters state
    const [searchTerm, setSearchTerm] = useState("")
    const [classFilter, setClassFilter] = useState("ALL")
    const [majorFilter, setMajorFilter] = useState("ALL")
    const [statusFilter, setStatusFilter] = useState("ALL")

    useEffect(() => {
        setMounted(true)
    }, [])

    useEffect(() => {
        const timer = setInterval(() => {
            const now = new Date().getTime()
            const end = new Date(sessionData.endTime).getTime()
            const diff = end - now
            if (diff <= 0) {
                setTimeLeft("00:00:00")
                clearInterval(timer)
            } else {
                const h = Math.floor(diff / 3600000)
                const m = Math.floor((diff % 3600000) / 60000)
                const s = Math.floor((diff % 60000) / 1000)
                setTimeLeft(`${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`)
            }
        }, 1000)
        return () => clearInterval(timer)
    }, [sessionData.endTime])

    async function handleReset(id: string) {
        setConfirmConfig({
            open: true,
            title: "Reset Ujian Siswa?",
            description: "Seluruh jawaban sebelumnya akan dihapus dan siswa bisa mengulang dari awal materi ujian ini.",
            actionLabel: "Reset Sekarang",
            variant: 'destructive',
            isLoading: false,
            onConfirm: async () => {
                setConfirmConfig(prev => ({ ...prev, isLoading: true }))
                const res = await resetStudentExam(id)
                if (res.success) {
                    toast.success("Siswa berhasil direset")
                    router.refresh()
                    setConfirmConfig(prev => ({ ...prev, open: false, isLoading: false }))
                } else {
                    toast.error(res.error)
                    setConfirmConfig(prev => ({ ...prev, open: false, isLoading: false }))
                }
            }
        })
    }

    async function handleForceFinish(id: string) {
        setConfirmConfig({
            open: true,
            title: "Selesaikan Paksa Ujian?",
            description: "Ujian siswa akan diakhiri sekarang juga. Jawaban yang sudah tersimpan akan langsung dikirim dan dinilai.",
            actionLabel: "Selesaikan Paksa",
            variant: 'default',
            isLoading: false,
            onConfirm: async () => {
                setConfirmConfig(prev => ({ ...prev, isLoading: true }))
                const res = await forceFinishExam(id)
                if (res.success) {
                    toast.success("Ujian siswa berhasil diselesaikan")
                    router.refresh()
                    setConfirmConfig(prev => ({ ...prev, open: false, isLoading: false }))
                } else {
                    toast.error(res.error)
                    setConfirmConfig(prev => ({ ...prev, open: false, isLoading: false }))
                }
            }
        })
    }

    async function handleToggleBlock(id: string, currentlyBlocked: boolean) {
        const action = currentlyBlocked ? "Buka Blokir" : "Blokir"
        setConfirmConfig({
            open: true,
            title: `${action} Siswa ini?`,
            description: currentlyBlocked
                ? "Siswa akan kembali bisa mengakses dan melanjutkan ujiannya."
                : "Siswa tidak akan bisa melanjutkan ujian sampai pengawas membuka kembali aksesnya.",
            actionLabel: action,
            variant: currentlyBlocked ? 'default' : 'destructive',
            isLoading: false,
            onConfirm: async () => {
                setConfirmConfig(prev => ({ ...prev, isLoading: true }))
                const res = await toggleBlockStudent(id, !currentlyBlocked)
                if (res.success) {
                    toast.success(`Siswa berhasil di${action.toLowerCase()}`)
                    router.refresh()
                    setConfirmConfig(prev => ({ ...prev, open: false, isLoading: false }))
                } else {
                    toast.error(res.error)
                    setConfirmConfig(prev => ({ ...prev, open: false, isLoading: false }))
                }
            }
        })
    }

    async function handlePermitLate(studentId: string, studentName: string) {
        setConfirmConfig({
            open: true,
            title: "Izinkan Siswa Terlambat?",
            description: `Siswa ${studentName} akan diizinkan untuk masuk dan mengerjakan ujian meskipun sudah melewati batas waktu terlambat.`,
            actionLabel: "Izinkan Masuk",
            variant: 'default',
            isLoading: false,
            onConfirm: async () => {
                setConfirmConfig(prev => ({ ...prev, isLoading: true }))
                const res = await permitLateStudent(sessionData.id, studentId)
                if (res.success) {
                    toast.success("Siswa berhasil diizinkan")
                    router.refresh()
                    setConfirmConfig(prev => ({ ...prev, open: false, isLoading: false }))
                } else {
                    toast.error(res.error)
                    setConfirmConfig(prev => ({ ...prev, open: false, isLoading: false }))
                }
            }
        })
    }

    async function handlePermitAllLate() {
        setConfirmConfig({
            open: true,
            title: "Izinkan SEMUA Siswa Terlambat?",
            description: "Aksi ini akan memberikan akses kepada SELURUH siswa yang belum mulai ujian di semua rombel yang terdaftar dalam sesi ini, melewati batas waktu keterlambatan.",
            actionLabel: "Ya, Izinkan Semua",
            variant: 'amber',
            isLoading: false,
            onConfirm: async () => {
                setConfirmConfig(prev => ({ ...prev, isLoading: true }))
                const res = await permitAllLateStudents(sessionData.id)
                if (res.success) {
                    toast.success(res.message || `Berhasil mengizinkan ${res.count} siswa`)
                    router.refresh()
                    setConfirmConfig(prev => ({ ...prev, open: false, isLoading: false }))
                } else {
                    toast.error(res.error)
                    setConfirmConfig(prev => ({ ...prev, open: false, isLoading: false }))
                }
            }
        })
    }

    // Combine participations with all students in the rombels
    const allStudentsRaw: any[] = useMemo(() => {
        return sessionData.rombels.flatMap((r: any) =>
            r.rombel.student.map((s: any) => ({
                ...s,
                rombel: r.rombel,
                participation: sessionData.participations.find((p: any) => p.studentId === s.id)
            }))
        )
    }, [sessionData])

    // Unique classes and majors in this session for filter dropdowns
    const uniqueClasses = useMemo(() => {
        const classes = sessionData.rombels.map((r: any) => ({
            id: r.rombel.id,
            name: r.rombel.name
        }))
        return Array.from(new Map(classes.map((c: any) => [c.id, c])).values())
    }, [sessionData.rombels])

    const uniqueMajors = useMemo(() => {
        const majors = sessionData.rombels
            .filter((r: any) => r.rombel.major)
            .map((r: any) => ({
                id: r.rombel.major.id,
                name: r.rombel.major.name
            }))
        return Array.from(new Map(majors.map((m: any) => [m.id, m])).values())
    }, [sessionData.rombels])

    const filteredStudents = useMemo(() => {
        return allStudentsRaw.filter((s: any) => {
            const matchesSearch = s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                s.nis.toLowerCase().includes(searchTerm.toLowerCase())
            const matchesClass = classFilter === "ALL" || s.rombel.id === classFilter
            const matchesMajor = majorFilter === "ALL" || s.rombel.majorId === majorFilter

            let matchesStatus = true
            if (statusFilter !== "ALL") {
                const p = s.participation
                switch (statusFilter) {
                    case "OFFLINE":
                        matchesStatus = !p
                        break
                    case "STARTED":
                        matchesStatus = p?.status === 'STARTED' && !p.isBlocked
                        break
                    case "SUBMITTED":
                        matchesStatus = p?.status === 'SUBMITTED'
                        break
                    case "BLOCKED":
                        matchesStatus = p?.isBlocked
                        break
                }
            }

            return matchesSearch && matchesClass && matchesMajor && matchesStatus
        })
    }, [allStudentsRaw, searchTerm, classFilter, majorFilter, statusFilter])


    async function handleStopSession() {
        setConfirmConfig({
            open: true,
            title: "Hentikan Seluruh Sesi Ujian?",
            description: "Aksi ini akan menyudahi ujian bagi seluruh peserta yang sedang aktif dan menyimpan semua progres terakhir mereka. Sesi ini juga akan ditandai sebagai Selesai.",
            actionLabel: "Ya, Hentikan Sesi",
            variant: 'destructive',
            isLoading: false,
            onConfirm: async () => {
                setConfirmConfig(prev => ({ ...prev, isLoading: true }))
                // We'll import stopSession and call it
                const { stopSession } = await import('../../actions')
                const res = await stopSession(sessionData.id)
                if (res.success) {
                    toast.success("Sesi ujian berhasil dihentikan")
                    router.refresh()
                    setConfirmConfig(prev => ({ ...prev, open: false, isLoading: false }))
                } else {
                    toast.error(res?.error || "Terjadi kesalahan")
                    setConfirmConfig(prev => ({ ...prev, open: false, isLoading: false }))
                }
            }
        })
    }

    const totalStudents = allStudentsRaw.length
    const participating = sessionData.participations.length
    const finished = sessionData.participations.filter((p: any) => p.status === 'SUBMITTED').length
    const online = sessionData.participations.filter((p: any) => p.status === 'STARTED').length

    // Global Essay Stats
    const essayQuestionsCount = sessionData.package.questions?.filter((q: any) => q.type !== 'PG').length || 0
    const studentsWithEssayStarted = sessionData.participations.filter((p: any) => 
        p.answers?.some((a: any) => a.question?.type !== 'PG')
    ).length

    return (
        <div className="space-y-8 max-w-7xl mx-auto">
            {/* Header / Stats */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                <div className="space-y-4">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => router.push('/dashboard/academic/assessment?tab=monitoring')}
                        className="rounded-xl gap-2 text-muted-foreground hover:text-primary transition-colors pl-0"
                    >
                        <ArrowLeft size={18} />
                        Kembali ke Monitoring
                    </Button>
                    <div>
                        <h1 className="text-3xl font-black flex items-center gap-3">
                            <Activity className="text-red-500 animate-pulse" size={32} />
                            Live Monitoring: {sessionData.name}
                        </h1>
                        <p className="text-muted-foreground mt-2">{sessionData.package.title} • {sessionData.package.subject.name}</p>
                    </div>
                </div>
                <div className="bg-primary/5 p-6 rounded-[32px] border border-primary/10 flex items-center gap-6 shadow-sm">
                    <div className="flex flex-col">
                        <span className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Sisa Waktu</span>
                        <span className="text-4xl font-black font-mono tracking-tighter text-primary">{mounted ? timeLeft : "--:--:--"}</span>
                    </div>
                    <div className="h-12 w-[2px] bg-primary/10" />
                    <div className="flex flex-col gap-2">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => router.refresh()}
                            className="rounded-xl gap-2 font-bold hover:bg-primary/10 h-9"
                        >
                            <RotateCcw size={16} /> Refresh Data
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={handlePermitAllLate}
                            className="rounded-xl gap-2 font-bold hover:bg-amber-50 hover:text-amber-600 h-9"
                        >
                            <Clock size={16} /> Izinkan Semua Terlambat
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={handleStopSession}
                            className="rounded-xl gap-2 font-bold hover:bg-red-50 hover:text-red-600 h-9"
                        >
                            <Power size={16} /> Stop Sesi
                        </Button>
                    </div>
                </div>
            </div>




            {/* Filters */}
            <Card className="rounded-[32px] border-none shadow-xl shadow-primary/5 bg-white p-6">
                <div className="flex flex-col md:flex-row gap-6 items-end">
                    <div className="flex-1 space-y-2">
                        <Label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-2">Cari Peserta</Label>
                        <div className="relative">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                            <Input
                                placeholder="Ketik nama atau NIS siswa..."
                                className="pl-12 h-14 rounded-2xl bg-slate-50 border-none font-medium focus-visible:ring-primary/20"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>
                    <div className="w-full md:w-64 space-y-2">
                        <Label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-2">Filter Kelas</Label>
                        <Select value={classFilter} onValueChange={setClassFilter}>
                            <SelectTrigger className="h-14 rounded-2xl bg-slate-50 border-none font-bold">
                                <SelectValue placeholder="Semua Kelas" />
                            </SelectTrigger>
                            <SelectContent className="rounded-2xl">
                                <SelectItem value="ALL">Semua Kelas</SelectItem>
                                {uniqueClasses.map((c: any) => (
                                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="w-full md:w-64 space-y-2">
                        <Label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-2">Filter Jurusan</Label>
                        <Select value={majorFilter} onValueChange={setMajorFilter}>
                            <SelectTrigger className="h-14 rounded-2xl bg-slate-50 border-none font-bold">
                                <SelectValue placeholder="Semua Jurusan" />
                            </SelectTrigger>
                            <SelectContent className="rounded-2xl">
                                <SelectItem value="ALL">Semua Jurusan</SelectItem>
                                {uniqueMajors.map((m: any) => (
                                    <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="w-full md:w-56 space-y-2">
                        <Label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-2">Status</Label>
                        <Select value={statusFilter} onValueChange={setStatusFilter}>
                            <SelectTrigger className="h-14 rounded-2xl bg-slate-50 border-none font-bold">
                                <SelectValue placeholder="Semua Status" />
                            </SelectTrigger>
                            <SelectContent className="rounded-2xl">
                                <SelectItem value="ALL">Semua Status</SelectItem>
                                <SelectItem value="OFFLINE">Belum Mulai</SelectItem>
                                <SelectItem value="STARTED">Sedang Mengerjakan</SelectItem>
                                <SelectItem value="SUBMITTED">Selesai</SelectItem>
                                <SelectItem value="BLOCKED">Diblokir</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="bg-primary/5 px-6 h-14 rounded-2xl flex flex-col justify-center border border-primary/10">
                        <span className="text-[10px] font-black uppercase text-primary/50 text-center tracking-widest">Smt</span>
                        <span className="text-sm font-black text-primary text-center leading-none">{sessionData.semester?.name || '-'}</span>
                    </div>
                </div>
            </Card>

            {/* Live Table */}
            <Card className="rounded-[40px] border-none shadow-2xl shadow-primary/5 overflow-hidden">
                <CardHeader className="bg-white p-8 border-b border-primary/5">
                    <div className="flex justify-between items-center mb-4">
                        <CardTitle className="text-xl font-black">Pantauan Real-time Siswa</CardTitle>
                        <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={() => router.refresh()}
                            className="rounded-full h-8 px-4 border-slate-200 hover:bg-slate-50 gap-2 font-bold text-[10px] uppercase tracking-widest"
                        >
                            <RotateCcw size={12} /> Refresh
                        </Button>
                    </div>
                    <div className="flex flex-wrap gap-4 items-center">
                        <div className="flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-700 rounded-2xl border border-indigo-100">
                            <Users size={14} />
                            <span className="text-xs font-bold uppercase tracking-wider">Total: {totalStudents}</span>
                        </div>
                        <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-700 rounded-2xl border border-emerald-100">
                            <CheckCircle2 size={14} />
                            <span className="text-xs font-bold uppercase tracking-wider">Selesai: {finished}</span>
                        </div>
                        <div className="flex items-center gap-2 px-4 py-2 bg-amber-50 text-amber-700 rounded-2xl border border-amber-100">
                            <Clock size={14} />
                            <span className="text-xs font-bold uppercase tracking-wider">Sedang Ujian: {online}</span>
                        </div>
                        <div className="flex items-center gap-2 px-4 py-2 bg-slate-50 text-slate-700 rounded-2xl border border-slate-100">
                            <ShieldAlert size={14} />
                            <span className="text-xs font-bold uppercase tracking-wider">Belum Mulai: {totalStudents - participating}</span>
                        </div>
                        {essayQuestionsCount > 0 && (
                            <div className="flex items-center gap-2 px-4 py-2 bg-purple-50 text-purple-700 rounded-2xl border border-purple-100">
                                <Activity size={14} className="animate-pulse" />
                                <span className="text-xs font-bold uppercase tracking-wider">Progres Essay: {studentsWithEssayStarted}/{participating} Siswa</span>
                            </div>
                        )}
                    </div>

                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader className="bg-muted/30">
                            <TableRow className="hover:bg-transparent">
                                <TableHead className="py-6 px-10">Siswa & Kelas</TableHead>
                                <TableHead className="text-center">Progres Ujian</TableHead>
                                <TableHead className="text-center">Aktivitas</TableHead>
                                <TableHead className="text-center">Anomali</TableHead>
                                <TableHead className="text-right px-10 min-w-[220px]">Aksi Pengawas</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredStudents.map(student => {
                                const p = student.participation
                                const questions = sessionData.package.questions || []
                                const pgTotal = questions.filter((q: any) => q.type === 'PG').length
                                const essayTotal = questions.filter((q: any) => q.type !== 'PG').length

                                const pgAnswered = p?.answers?.filter((a: any) => a.question.type === 'PG').length || 0
                                const essayAnswered = p?.answers?.filter((a: any) => a.question.type !== 'PG').length || 0

                                const pgCorrect = p?.answers?.filter((a: any) => a.question.type === 'PG' && a.isCorrect).length || 0

                                return (
                                    <TableRow key={student.id} className="group hover:bg-muted/5 transition-all">
                                        <TableCell className="py-6 px-10">
                                            <div className="flex items-center gap-4">
                                                <div className="h-12 w-12 rounded-full overflow-hidden border-2 border-primary/10 bg-slate-100 flex-shrink-0">
                                                    {p?.selfieUrl ? (
                                                        <img src={p.selfieUrl} alt={student.name} className="h-full w-full object-cover" />
                                                    ) : (
                                                        <div className="h-full w-full flex items-center justify-center text-slate-300">
                                                            <Users size={20} />
                                                        </div>
                                                    )}
                                                </div>
                                                <div>
                                                    <div className="font-bold text-lg">{student.name}</div>
                                                    <div className="text-xs text-muted-foreground font-medium uppercase tracking-widest">{student.rombel.name} • {student.nis}</div>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            {!p ? (
                                                <div className="flex flex-col items-center opacity-30">
                                                    <Badge variant="secondary" className="rounded-lg mb-1">Offline</Badge>
                                                    <span className="text-[10px] uppercase font-bold">Belum Mulai</span>
                                                </div>
                                            ) : (
                                                <div className="flex flex-col items-center gap-2">
                                                    <div className="flex items-center gap-2">
                                                        <Badge className={
                                                            p.isBlocked ? "bg-red-600" :
                                                                p.status === 'SUBMITTED' ? "bg-emerald-500" : "bg-amber-500 animate-pulse"
                                                        }>
                                                            {p.isBlocked ? "BLOCKED" : p.status}
                                                        </Badge>
                                                    </div>

                                                    {/* Progress Bars */}
                                                    <div className="w-44 space-y-2">
                                                        <div className="flex justify-between items-center text-[9px] font-black uppercase tracking-tighter">
                                                            <span className="text-indigo-600">PG: {pgAnswered}/{pgTotal}</span>
                                                            <span className="text-slate-400">{Math.round((pgAnswered / (pgTotal || 1)) * 100)}%</span>
                                                        </div>
                                                        <Progress 
                                                            value={(pgAnswered / (pgTotal || 1)) * 100} 
                                                            className="h-1.5 bg-indigo-50" 
                                                            indicatorClassName="bg-indigo-500"
                                                        />

                                                        {essayTotal > 0 && (
                                                            <>
                                                                <div className="flex justify-between items-center text-[9px] font-black uppercase tracking-tighter pt-1">
                                                                    <span className="text-purple-600">Essay: {essayAnswered}/{essayTotal}</span>
                                                                    <span className="text-slate-400">{Math.round((essayAnswered / (essayTotal || 1)) * 100)}%</span>
                                                                </div>
                                                                <Progress 
                                                                    value={(essayAnswered / (essayTotal || 1)) * 100} 
                                                                    className="h-1.5 bg-purple-50" 
                                                                    indicatorClassName="bg-purple-500" 
                                                                />
                                                            </>
                                                        )}
                                                    </div>
                                                </div>
                                            )}

                                        </TableCell>
                                        <TableCell className="text-center">
                                            {p ? (
                                                <div className="space-y-1">
                                                    <div className="text-xs font-bold">{mounted ? new Date(p.startedAt).toLocaleTimeString() : '...'}</div>
                                                    <div className="text-[10px] text-muted-foreground">Aktif: {mounted ? new Date(p.lastActive).toLocaleTimeString() : '...'}</div>
                                                </div>
                                            ) : '-'}
                                        </TableCell>
                                        <TableCell className="text-center">
                                            {p && (
                                                <div className="flex flex-col items-center gap-1">
                                                    {p.tabFocusCount > 0 && (
                                                        <Badge variant={p.tabFocusCount > 3 ? "destructive" : "outline"} className={`gap-1 ${p.tabFocusCount > 3 ? 'animate-bounce' : 'text-red-500 border-red-200 bg-red-50'}`}>
                                                            <AlertTriangle size={10} /> {p.tabFocusCount} Out
                                                        </Badge>
                                                    )}
                                                    {p.resetCount > 0 && (
                                                        <Badge variant="outline" className="border-amber-500 text-amber-500 bg-amber-50">
                                                            Reset: {p.resetCount}x
                                                        </Badge>
                                                    )}
                                                    {p.tabFocusCount === 0 && p.resetCount === 0 && (
                                                        <span className="text-xs text-muted-foreground italic">Normal</span>
                                                    )}
                                                </div>
                                            )}
                                            {!p && <span className="text-xs text-muted-foreground opacity-30 italic">N/A</span>}
                                        </TableCell>
                                        <TableCell className="text-right px-10 relative z-50">
                                            {p && (
                                                <div className="flex justify-end gap-2 relative z-50 pointer-events-auto">
                                                    <Button
                                                        variant="outline"
                                                        size="icon"
                                                        onClick={(e) => { e.stopPropagation(); setSelectedStudent(student); }}
                                                        className="rounded-xl border-dashed border-primary/20 text-primary hover:bg-primary/5 h-9 w-9"
                                                    >
                                                        <Eye size={16} />
                                                    </Button>

                                                    {p.status === 'STARTED' && (
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleForceFinish(p.id);
                                                            }}
                                                            className="rounded-xl border-dashed border-emerald-200 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 gap-2 font-bold h-9 cursor-pointer transition-transform hover:scale-105"
                                                        >
                                                            <CheckCircle2 size={14} /> Selesaikan
                                                        </Button>
                                                    )}
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            handleToggleBlock(p.id, !!p.isBlocked);
                                                        }}
                                                        className={`rounded-xl border-dashed gap-2 font-bold h-9 cursor-pointer transition-transform hover:scale-105 ${p.isBlocked ? 'border-amber-400 text-amber-600 bg-amber-50 hover:bg-amber-100' : 'border-slate-300 text-slate-500 hover:bg-slate-50'}`}
                                                    >
                                                        {p.isBlocked ? <Unlock size={14} /> : <Lock size={14} />}
                                                        {p.isBlocked ? 'Buka Blokir' : 'Blokir'}
                                                    </Button>
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            handleReset(p.id);
                                                        }}
                                                        className="rounded-xl border-dashed border-red-200 text-red-500 hover:text-red-600 hover:bg-red-50 gap-2 font-bold h-9 cursor-pointer transition-transform hover:scale-105"
                                                    >
                                                        <RotateCcw size={14} /> Reset
                                                    </Button>
                                                </div>
                                            )}
                                            {!p && sessionData.status === 'RUNNING' && (
                                                <div className="flex justify-end gap-2 relative z-50 pointer-events-auto">
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            handlePermitLate(student.id, student.name);
                                                        }}
                                                        className="rounded-xl border-dashed border-indigo-200 text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 gap-2 font-bold h-9 cursor-pointer transition-transform hover:scale-105"
                                                    >
                                                        <Clock size={14} /> Izinkan Terlambat
                                                    </Button>
                                                </div>
                                            )}
                                        </TableCell>

                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            <AlertDialog open={confirmConfig.open} onOpenChange={(open) => setConfirmConfig(prev => ({ ...prev, open }))}>
                <AlertDialogContent className="rounded-[32px] p-8 border-none shadow-2xl">
                    <AlertDialogHeader>
                        <AlertDialogTitle className="text-2xl font-black">{confirmConfig.title}</AlertDialogTitle>
                        <AlertDialogDescription className="text-base text-muted-foreground pt-2">
                            {confirmConfig.description}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter className="mt-8 gap-3">
                        <AlertDialogCancel className="rounded-2xl h-12 px-6 font-bold border-muted-foreground/20 hover:bg-muted/50">Batal</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={(e) => {
                                e.preventDefault();
                                confirmConfig.onConfirm();
                            }}
                            disabled={confirmConfig.isLoading}
                            className={`rounded-2xl h-12 px-8 font-bold shadow-lg transition-all hover:scale-[1.02] active:scale-[0.98] ${confirmConfig.variant === 'destructive' ? 'bg-red-500 hover:bg-red-600 shadow-red-200' : 'bg-primary hover:bg-primary/90 shadow-primary/20'}`}
                        >
                            {confirmConfig.isLoading ? (
                                <Loader2 className="animate-spin mr-2" size={18} />
                            ) : null}
                            {confirmConfig.actionLabel}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            {/* Student Detail Modal */}
            <Dialog open={!!selectedStudent} onOpenChange={(open) => !open && setSelectedStudent(null)}>
                <DialogContent className="max-w-3xl rounded-[40px] p-0 overflow-hidden border-none shadow-2xl">
                    <div className="bg-primary p-8 text-white relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-8 opacity-10"><Users size={120} /></div>
                        <div className="relative z-10 flex items-center gap-6">
                            <div className="h-24 w-24 rounded-3xl overflow-hidden border-4 border-white/20 bg-white/10 backdrop-blur-md flex-shrink-0">
                                {selectedStudent?.participation?.selfieUrl ? (
                                    <img src={selectedStudent.participation.selfieUrl} alt={selectedStudent.name} className="h-full w-full object-cover" />
                                ) : (
                                    <div className="h-full w-full flex items-center justify-center text-white/30">
                                        <Users size={40} />
                                    </div>
                                )}
                            </div>
                            <DialogHeader>
                                <DialogTitle className="text-3xl font-black">{selectedStudent?.name}</DialogTitle>
                                <DialogDescription className="opacity-70 font-bold uppercase tracking-widest text-sm mt-1 text-white">
                                    {selectedStudent?.rombel?.name} • {selectedStudent?.nis}
                                </DialogDescription>
                            </DialogHeader>

                            <div className="flex gap-4 mt-8">
                                <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 flex-1">
                                    <div className="text-[10px] uppercase font-black opacity-60 mb-1">Status</div>
                                    <div className="font-bold">{selectedStudent?.participation?.status || 'Offline'}</div>
                                </div>
                                <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 flex-1">
                                    <div className="text-[10px] uppercase font-black opacity-60 mb-1">Skor Akhir</div>
                                    <div className="text-2xl font-black">{selectedStudent?.participation?.score?.toFixed(1) || '-'}</div>
                                </div>
                                <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 flex-1 text-red-200">
                                    <div className="text-[10px] uppercase font-black opacity-60 mb-1">Fokus Keluar</div>
                                    <div className="text-2xl font-black">{selectedStudent?.participation?.tabFocusCount || 0}x</div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="p-8 max-h-[60vh] overflow-y-auto bg-slate-50/50">
                        <div className="space-y-6">
                            {/* PG Summary */}
                            <div>
                                <h3 className="text-sm font-black uppercase tracking-widest text-slate-400 mb-3 flex items-center gap-2">
                                    <div className="w-1.5 h-1.5 rounded-full bg-primary" /> Jawaban Pilihan Ganda
                                </h3>
                                <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                                    {selectedStudent?.participation?.answers?.filter((a: any) => a.question.type === 'PG').map((ans: any, idx: number) => (
                                        <div key={idx} className={`p-3 rounded-xl border flex items-center justify-between ${ans.isCorrect ? 'bg-emerald-50 border-emerald-100 text-emerald-700' : 'bg-red-50 border-red-100 text-red-700'}`}>
                                            <span className="text-xs font-bold text-slate-400">#{idx + 1}</span>
                                            <span className="font-black">{ans.answerText}</span>
                                            {ans.isCorrect ? <CheckCircle2 size={14} className="opacity-50" /> : <AlertTriangle size={14} className="opacity-50" />}
                                        </div>
                                    ))}
                                    {selectedStudent?.participation?.answers?.filter((a: any) => a.question.type === 'PG').length === 0 && (
                                        <div className="col-span-full py-4 text-center text-slate-400 text-sm italic">Belum ada jawaban PG.</div>
                                    )}
                                </div>
                            </div>

                            {/* Essay Answers */}
                            <div>
                                <h3 className="text-sm font-black uppercase tracking-widest text-slate-400 mb-3 flex items-center gap-2">
                                    <div className="w-1.5 h-1.5 rounded-full bg-purple-500" /> Jawaban Essay / Isian
                                </h3>
                                <div className="space-y-4">
                                    {selectedStudent?.participation?.answers?.filter((a: any) => a.question.type !== 'PG').map((ans: any, idx: number) => (
                                        <div key={idx} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
                                            <div className="flex justify-between items-start">
                                                <div className="text-[10px] uppercase font-black text-slate-400">Essay #{idx + 1}</div>
                                                <div className="flex items-center gap-2">
                                                    <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Poin (Max: {ans.question.weight})</Label>
                                                    <Input
                                                        type="number"
                                                        step="0.1"
                                                        max={ans.question.weight}
                                                        className="w-20 h-8 rounded-lg text-center font-bold"
                                                        value={gradingScores[ans.id] !== undefined ? (isNaN(gradingScores[ans.id]) ? "" : gradingScores[ans.id]) : (ans.score || 0)}
                                                        onChange={(e) => {
                                                            const val = parseFloat(e.target.value);
                                                            setGradingScores(prev => ({ ...prev, [ans.id]: isNaN(val) ? 0 : val }));
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 italic text-slate-400 text-[10px] mb-2">
                                                Pertanyaan: <div dangerouslySetInnerHTML={{ __html: ans.question.text }} className="inline" />
                                            </div>
                                            <p className="text-slate-700 text-sm font-medium leading-relaxed whitespace-pre-wrap bg-white p-4 rounded-2xl border">{ans.answerText || '(Belum dijawab)'}</p>
                                        </div>
                                    ))}
                                    {selectedStudent?.participation?.answers?.filter((a: any) => a.question.type !== 'PG').length === 0 && (
                                        <div className="py-4 text-center text-slate-400 text-sm italic">Belum ada jawaban essay.</div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="p-6 border-t bg-white flex justify-between items-center px-8">
                        <div className="text-[10px] font-bold text-slate-400">Total poin akan dikonversi ke skala 100 secara otomatis.</div>
                        <div className="flex gap-3">
                            <Button variant="outline" onClick={() => { setSelectedStudent(null); setGradingScores({}); }} className="rounded-2xl px-8 font-bold">Batal</Button>
                            {selectedStudent?.participation?.answers?.filter((a: any) => a.question.type !== 'PG').length > 0 && (
                                <Button
                                    disabled={isSavingGrading}
                                    onClick={async () => {
                                        setIsSavingGrading(true);
                                        const promises = Object.entries(gradingScores).map(([id, score]) => updateStudentAnswerScore(id, score));
                                        await Promise.all(promises);
                                        setIsSavingGrading(false);
                                        toast.success("Penilaian berhasil disimpan");
                                        router.refresh();
                                        // Update local score preview if needed, or just let fresh reload handle it
                                        setSelectedStudent(null);
                                        setGradingScores({});
                                    }}
                                    className="rounded-2xl px-8 font-bold bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-100"
                                >
                                    {isSavingGrading ? <Loader2 className="animate-spin mr-2" size={16} /> : null}
                                    Simpan Penilaian
                                </Button>
                            )}
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    )
}
