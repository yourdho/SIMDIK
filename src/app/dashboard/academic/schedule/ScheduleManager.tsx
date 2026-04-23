"use client"

import { useState, useMemo, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import {
    Clock,
    Calendar,
    BookOpen,
    Trash2,
    CalendarDays,
    Search,
    Users,
    X,
    Printer,
    Copy
} from "lucide-react"
import { ScheduleForm } from "./ScheduleForm"
import { deleteSchedule, getScheduleDetails } from "./actions"
import { toast } from "sonner"
import { useSession } from "next-auth/react"
import { Input } from "@/components/ui/input"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from "@/components/ui/dialog"
import { Progress } from "@/components/ui/progress"
import { Info, UserCheck, UserMinus, AlertCircle } from "lucide-react"

import {
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from "@/components/ui/tabs"

const DAYS = [
    { label: "Senin", value: 1 },
    { label: "Selasa", value: 2 },
    { label: "Rabu", value: 3 },
    { label: "Kamis", value: 4 },
    { label: "Jumat", value: 5 },
    { label: "Sabtu", value: 6 },
    { label: "Minggu", value: 7 },
]

export function ScheduleManager({
    initialSchedules,
    rombels,
    subjects,
    teachers,
    defaultTeacherId,
    schoolProfile
}: {
    initialSchedules: any[]
    rombels: any[]
    subjects: any[]
    teachers: any[]
    defaultTeacherId?: string
    schoolProfile?: any
}) {
    const { data: session, status } = useSession()
    const isGuru = session?.user?.role === 'GURU'

    const initialTeacherId = useMemo(() => {
        if (!isGuru) return "all"
        if (defaultTeacherId) return defaultTeacherId
        if (status === 'authenticated' && teachers?.length > 0) {
            const foundById = teachers.find(t => t.userId === session?.user?.id)
            if (foundById) return foundById.id
            
            const sessionName = session?.user?.name?.trim()
            if (sessionName) {
                const foundByName = teachers.find(t => t.name.includes(sessionName))
                if (foundByName) return foundByName.id
            }
        }
        return "all"
    }, [isGuru, defaultTeacherId, status, session, teachers])

    const [dayOfWeek, setDayOfWeek] = useState<string>(
        (new Date().getDay() === 0 ? 7 : new Date().getDay()).toString()
    )
    const [rombelId, setRombelId] = useState<string>("all")
    const [teacherId, setTeacherId] = useState<string>(initialTeacherId)
    const [searchTerm, setSearchTerm] = useState("")
    const [loading, setLoading] = useState(false)
    const [selectedScheduleId, setSelectedScheduleId] = useState<string | null>(null)
    const [details, setDetails] = useState<any>(null)
    const [detailsLoading, setDetailsLoading] = useState(false)
    const [isDialogOpen, setIsDialogOpen] = useState(false)
    const [isMounted, setIsMounted] = useState(false)
    const [activeTab, setActiveTab] = useState("matrix")

    const handlePrint = () => {
        window.print()
    }

    const handleCellClick = async (id: string) => {
        setSelectedScheduleId(id)
        setIsDialogOpen(true)
        setDetailsLoading(true)
        try {
            const data = await getScheduleDetails(id)
            setDetails(data)
        } catch (error) {
            toast.error("Gagal mengambil detail")
        } finally {
            setDetailsLoading(false)
        }
    }

    useEffect(() => {
        setIsMounted(true)
        if (isGuru && teacherId === "all" && initialTeacherId !== "all") {
            setTeacherId(initialTeacherId)
        }
    }, [initialTeacherId, isGuru, teacherId])

    const filteredSchedules = useMemo(() => {
        return initialSchedules.filter(s => {
            const matchesDay = dayOfWeek === "all" || s.dayOfWeek.toString() === dayOfWeek
            const matchesRombel = rombelId === "all" || s.rombelId === rombelId
            const matchesTeacher = teacherId === "all" || s.teacherId === teacherId
            const matchesSearch = s.subject.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                s.teacher?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                s.rombel.name.toLowerCase().includes(searchTerm.toLowerCase())
            return matchesDay && matchesRombel && matchesTeacher && matchesSearch
        })
    }, [initialSchedules, dayOfWeek, rombelId, teacherId, searchTerm])

    const groupedByDay = useMemo(() => {
        const groups: Record<number, any[]> = {}
        DAYS.forEach(d => groups[d.value] = [])
        filteredSchedules.forEach(s => {
            if (groups[s.dayOfWeek]) groups[s.dayOfWeek].push(s)
        })
        return groups
    }, [filteredSchedules])

    const handleDelete = async (id: string) => {
        if (!confirm("Hapus jadwal ini?")) return
        setLoading(true)
        try {
            const result = await deleteSchedule(id)
            if (result.success) {
                toast.success("Jadwal dihapus")
            } else {
                toast.error(result.error)
            }
        } catch (error) {
            toast.error("Gagal menghapus")
        } finally {
            setLoading(false)
        }
    }

    const getStatus = (startTime: string, endTime: string, dayVal: number) => {
        const now = new Date();
        const currentDay = now.getDay() === 0 ? 7 : now.getDay();
        if (currentDay !== dayVal) return null;

        const [hStart, mStart] = startTime.split(':').map(Number);
        const [hEnd, mEnd] = endTime.split(':').map(Number);
        const nowMinutes = now.getHours() * 60 + now.getMinutes();
        const startMinutes = hStart * 60 + mStart;
        const endMinutes = hEnd * 60 + mEnd;

        if (nowMinutes >= startMinutes && nowMinutes <= endMinutes) return "ongoing";
        if (nowMinutes < startMinutes) return "upcoming";
        return "finished";
    }

    return (
        <div className="space-y-6">
            <Card className="rounded-[1.5rem] border-none shadow-sm overflow-hidden">
                <CardContent className="p-6">
                    <div className="flex flex-col lg:flex-row gap-4 items-center justify-between">
                        <div className="flex flex-wrap gap-3 items-center w-full lg:w-auto">
                            <div className="relative w-full md:w-64">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
                                <Input
                                    placeholder="Cari mapel atau guru..."
                                    className="pl-10 rounded-xl"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>

                            <Select value={dayOfWeek} onValueChange={setDayOfWeek}>
                                <SelectTrigger className="w-full md:w-[140px] rounded-xl h-10">
                                    <Calendar className="mr-2 h-4 w-4 text-muted-foreground" />
                                    <SelectValue placeholder="Pilih Hari" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Semua Hari</SelectItem>
                                    {DAYS.map(d => (
                                        <SelectItem key={d.value} value={d.value.toString()}>{d.label}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>

                            <Select value={teacherId} onValueChange={setTeacherId} disabled={isGuru}>
                                <SelectTrigger className="w-full md:w-[200px] rounded-xl h-10">
                                    <Users className="mr-2 h-4 w-4 text-muted-foreground" />
                                    <SelectValue placeholder="Pilih Guru" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Semua Guru</SelectItem>
                                    {teachers.map(t => (
                                        <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>

                            <Select value={rombelId} onValueChange={setRombelId}>
                                <SelectTrigger className="w-full md:w-[140px] rounded-xl h-10">
                                    <SelectValue placeholder="Pilih Rombel" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Semua Rombel</SelectItem>
                                    {rombels.map(r => (
                                        <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {!isGuru && (
                            <div className="flex items-center gap-2">
                                <Button 
                                    variant="outline" 
                                    onClick={handlePrint}
                                    className="rounded-xl h-10 border-indigo-200 hover:bg-indigo-50 text-indigo-600 text-xs font-bold px-4"
                                >
                                    <Printer size={14} className="mr-2" /> Cetak Jadwal
                                </Button>
                                <Button variant="outline" className="rounded-xl h-10 border-primary/20 hover:bg-primary/5 text-primary text-xs font-bold px-4">
                                    <Copy size={14} className="mr-2" /> Salin Jadwal
                                </Button>
                                <ScheduleForm
                                    rombels={rombels}
                                    subjects={subjects}
                                    teachers={teachers}
                                    mode="create"
                                />
                            </div>
                        )}
                    </div>
                </CardContent>
            </Card>

            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <div className="flex justify-between items-center mb-6 px-2">
                    <TabsList className="bg-white p-1 rounded-2xl h-12 shadow-sm border border-slate-100">
                        <TabsTrigger value="list" className="rounded-xl px-6 font-bold data-[state=active]:bg-primary data-[state=active]:text-white">
                            Daftar Jadwal
                        </TabsTrigger>
                        <TabsTrigger value="matrix" className="rounded-xl px-6 font-bold data-[state=active]:bg-primary data-[state=active]:text-white">
                            Tampilan Matriks
                        </TabsTrigger>
                    </TabsList>
                </div>

                <TabsContent value="list">
                    <div className="space-y-8 pb-10">
                        {DAYS.map(day => {
                            const schedules = groupedByDay[day.value]
                            if (rombelId !== "all" && schedules.length === 0) return null
                            if (rombelId === "all" && dayOfWeek !== "all" && day.value.toString() !== dayOfWeek) return null
                            if (schedules.length === 0) return null

                            return (
                                <div key={day.value} className="animate-in fade-in slide-in-from-top-4 duration-500">
                                    <div className="flex items-center gap-3 mb-4 px-2">
                                        <div className="p-2 bg-primary/10 text-primary rounded-xl">
                                            <CalendarDays size={20} />
                                        </div>
                                        <h2 className="text-xl font-black">{day.label}</h2>
                                        <Badge variant="secondary" className="rounded-full bg-slate-100 text-slate-500 border-none font-bold px-3">
                                            {schedules.length} Sesi
                                        </Badge>
                                    </div>

                                    <Card className="rounded-[1.5rem] border-none shadow-sm overflow-hidden bg-white">
                                        <Table>
                                            <TableHeader className="bg-slate-50/50">
                                                <TableRow className="hover:bg-transparent border-none">
                                                    <TableHead className="font-bold py-4 pl-8">Waktu</TableHead>
                                                    <TableHead className="font-bold">Mata Pelajaran</TableHead>
                                                    <TableHead className="font-bold">Guru Pengampu</TableHead>
                                                    <TableHead className="font-bold">Status</TableHead>
                                                    <TableHead className="font-bold">Kehadiran Guru</TableHead>
                                                    <TableHead className="font-bold text-right pr-8">Aksi</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {schedules.map((s) => {
                                                    const status = getStatus(s.startTime, s.endTime, day.value)
                                                    return (
                                                        <TableRow key={s.id} className="group hover:bg-primary/5 border-primary/5 transition-colors">
                                                            <TableCell className="py-4 pl-8">
                                                                <div className="flex items-center gap-2 font-mono font-bold text-primary">
                                                                    <Clock size={14} />
                                                                    {s.startTime} - {s.endTime}
                                                                </div>
                                                            </TableCell>
                                                            <TableCell>
                                                                <div className="flex flex-col">
                                                                    <span className="font-black text-slate-900">{s.subject.name}</span>
                                                                    <span className="text-[10px] font-bold text-muted-foreground uppercase">{s.subject.code}</span>
                                                                </div>
                                                            </TableCell>
                                                            <TableCell>
                                                                {s.teacher ? (
                                                                    <div className="flex items-center gap-2">
                                                                        <div className="w-8 h-8 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 font-bold text-[10px]">
                                                                            {s.teacher.name.split(' ').map((n: string) => n[0]).join('')}
                                                                        </div>
                                                                        <span className="text-sm font-medium">{s.teacher.name}</span>
                                                                    </div>
                                                                ) : <span className="text-xs text-muted-foreground italic">Belum diatur</span>}
                                                            </TableCell>
                                                            <TableCell>
                                                                <Badge variant="outline" className="rounded-full border-primary/20 text-primary font-black text-[10px] px-3">
                                                                    {s.rombel.name}
                                                                </Badge>
                                                            </TableCell>
                                                            <TableCell>
                                                                {status === "ongoing" && <Badge className="bg-emerald-500 text-white border-none text-[9px] font-bold animate-pulse">BERLANGSUNG</Badge>}
                                                                {status === "upcoming" && <Badge variant="secondary" className="bg-slate-100 text-slate-500 border-none text-[9px] font-bold">AKAN DATANG</Badge>}
                                                                {status === "finished" && <Badge variant="outline" className="text-slate-400 border-slate-200 text-[9px] font-bold">SELESAI</Badge>}
                                                            </TableCell>
                                                            <TableCell>
                                                                {s.teacher_lesson_attendance?.length > 0 ? (
                                                                    <Badge className="bg-blue-500 text-white border-none text-[9px] font-bold">GURU MASUK</Badge>
                                                                ) : (
                                                                    status === "ongoing" ? (
                                                                        <Badge className="bg-rose-500 text-white border-none text-[9px] font-bold animate-bounce">BELUM MASUK</Badge>
                                                                    ) : (
                                                                        <span className="text-[10px] text-muted-foreground">-</span>
                                                                    )
                                                                )}
                                                            </TableCell>
                                                            <TableCell className="text-right pr-8">
                                                                {!isGuru && (
                                                                    <div className="flex justify-end gap-1">
                                                                        <ScheduleForm
                                                                            mode="edit"
                                                                            initialData={s}
                                                                            rombels={rombels}
                                                                            subjects={subjects}
                                                                            teachers={teachers}
                                                                        />
                                                                        <Button
                                                                            variant="ghost"
                                                                            size="icon"
                                                                            onClick={() => handleDelete(s.id)}
                                                                            disabled={loading}
                                                                            className="h-8 w-8 text-rose-500 hover:bg-rose-50 rounded-lg"
                                                                        >
                                                                            <Trash2 size={14} />
                                                                        </Button>
                                                                    </div>
                                                                )}
                                                            </TableCell>
                                                        </TableRow>
                                                    )
                                                })}
                                            </TableBody>
                                        </Table>
                                    </Card>
                                </div>
                            )
                        })}
                    </div>
                </TabsContent>

                <TabsContent value="matrix">
                    <div className="space-y-12 pb-20">
                        {DAYS.map(day => {
                            const daySchedules = initialSchedules.filter(s => s.dayOfWeek === day.value)
                            if (daySchedules.length === 0) return null
                            if (dayOfWeek !== "all" && day.value.toString() !== dayOfWeek) return null

                            // Get unique sorted time slots for this day
                            const slots = Array.from(new Set(daySchedules.map(s => `${s.startTime}-${s.endTime}`)))
                                .sort((a, b) => a.localeCompare(b))

                            // Get active rombels for this day
                            const activeRombels = rombels.filter(r => 
                                daySchedules.some(s => s.rombelId === r.id) &&
                                (rombelId === "all" || r.id === rombelId)
                            )

                            if (activeRombels.length === 0) return null

                            return (
                                <div key={day.value} className="space-y-4 animate-in fade-in slide-in-from-left-4 duration-500">
                                    <div className="flex items-center gap-3 px-2">
                                        <div className="p-2 bg-indigo-100 text-indigo-600 rounded-xl">
                                            <CalendarDays size={20} />
                                        </div>
                                        <h2 className="text-xl font-black">Matriks Jadwal: {day.label}</h2>
                                    </div>

                                    <Card className="rounded-[1.5rem] border-none shadow-md overflow-hidden bg-white">
                                        <div className="overflow-x-auto">
                                            <Table className="border-collapse">
                                                <TableHeader className="bg-slate-900 text-white">
                                                    <TableRow className="hover:bg-transparent border-none">
                                                        <TableHead className="w-32 font-bold py-5 pl-8 text-white border-r border-white/10">WAKTU</TableHead>
                                                        {activeRombels.map(r => (
                                                            <TableHead key={r.id} className="min-w-[120px] text-center font-black text-[11px] text-white uppercase tracking-wider border-r border-white/10">
                                                                {r.name}
                                                            </TableHead>
                                                        ))}
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {slots.map((slot) => {
                                                        const [startTime, endTime] = slot.split('-')
                                                        const status = getStatus(startTime, endTime, day.value)
                                                        
                                                        return (
                                                            <TableRow key={slot} className="hover:bg-slate-50 transition-colors border-b border-slate-100">
                                                                <TableCell className="py-4 pl-8 border-r border-slate-100 bg-slate-50/50">
                                                                    <div className={`flex flex-col gap-1 font-mono text-xs font-bold ${status === 'ongoing' ? 'text-emerald-600' : 'text-slate-500'}`}>
                                                                        <span>{startTime}</span>
                                                                        <div className="h-[1px] w-4 bg-slate-300" />
                                                                        <span>{endTime}</span>
                                                                        {status === 'ongoing' && <span className="text-[8px] animate-pulse text-emerald-500 uppercase">Live</span>}
                                                                    </div>
                                                                </TableCell>
                                                                {activeRombels.map(r => {
                                                                    const match = daySchedules.find(s => s.rombelId === r.id && `${s.startTime}-${s.endTime}` === slot)
                                                                    return (
                                                                        <TableCell 
                                                                            key={r.id} 
                                                                            onClick={() => match && handleCellClick(match.id)}
                                                                            className={`text-center border-r border-slate-100 p-2 cursor-pointer transition-all hover:bg-slate-200/50 ${status === 'ongoing' ? 'bg-emerald-50/20' : ''} ${match ? 'relative' : ''}`}
                                                                        >
                                                                            {match ? (
                                                                                <div className="flex flex-col items-center justify-center gap-1 group">
                                                                                    <Badge variant="secondary" className="bg-primary/5 text-primary hover:bg-primary/10 border-none font-black text-[10px] py-0.5 px-2 rounded-lg">
                                                                                        {match.subject.code || match.subject.name.substring(0, 3).toUpperCase()}
                                                                                    </Badge>
                                                                                    <div className="flex items-center gap-1">
                                                                                        <div className={`w-5 h-5 rounded-md flex items-center justify-center font-bold text-[8px] ${match.teacher_lesson_attendance?.length > 0 ? 'bg-blue-500 text-white' : 'bg-indigo-50 text-indigo-600'}`}>
                                                                                            {match.teacher?.id?.substring(match.teacher.id.length - 2).toUpperCase() || "??"}
                                                                                        </div>
                                                                                        <span className="text-[9px] font-bold text-slate-600 truncate max-w-[80px]">
                                                                                            {match.teacher?.name.split(' ')[0]}
                                                                                        </span>
                                                                                    </div>
                                                                                    {status === 'ongoing' && match.teacher_lesson_attendance?.length === 0 && (
                                                                                        <span className="text-[7px] text-rose-500 font-black animate-pulse uppercase leading-none mt-1">BELUM MASUK</span>
                                                                                    )}
                                                                                    {match.teacher_lesson_attendance?.length > 0 && (
                                                                                        <span className="text-[7px] text-blue-500 font-black uppercase leading-none mt-1">GURU MASUK</span>
                                                                                    )}
                                                                                </div>
                                                                            ) : (
                                                                                <span className="text-slate-200">-</span>
                                                                            )}
                                                                        </TableCell>
                                                                    )
                                                                })}
                                                            </TableRow>
                                                        )
                                                    })}
                                                </TableBody>
                                            </Table>
                                        </div>
                                    </Card>
                                </div>
                            )
                        })}
                    </div>
                </TabsContent>
            </Tabs>

            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="rounded-[1.5rem] border-none shadow-2xl p-0 overflow-hidden max-w-md">
                    <DialogHeader className="p-8 bg-slate-900 text-white relative">
                        <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={() => setIsDialogOpen(false)}
                            className="absolute right-4 top-4 text-slate-400 hover:text-white hover:bg-white/10 rounded-full h-8 w-8"
                        >
                            <X size={18} />
                        </Button>
                        <div className="flex items-center gap-4 mb-2">
                            <div className="p-3 bg-white/10 rounded-2xl">
                                <Info className="w-6 h-6 text-indigo-300" />
                            </div>
                            <div>
                                <DialogTitle className="text-xl font-black">Informasi KBM</DialogTitle>
                                <DialogDescription className="text-slate-400 font-medium">
                                    Detail pelaksanaan kegiatan belajar mengajar
                                </DialogDescription>
                            </div>
                        </div>
                    </DialogHeader>

                    <div className="p-8 space-y-6">
                        {detailsLoading ? (
                            <div className="space-y-4 animate-pulse">
                                <div className="h-4 bg-slate-100 rounded w-3/4"></div>
                                <div className="h-4 bg-slate-100 rounded w-1/2"></div>
                                <div className="h-20 bg-slate-50 rounded-2xl"></div>
                            </div>
                        ) : details ? (
                            <>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="p-4 bg-slate-50 rounded-3xl">
                                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Mata Pelajaran</p>
                                        <p className="font-black text-slate-900 leading-tight">{details.schedule.subject.name}</p>
                                        <p className="text-[10px] font-bold text-primary mt-1">{details.schedule.subject.code}</p>
                                    </div>
                                    <div className="p-4 bg-slate-50 rounded-3xl">
                                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Rombel</p>
                                        <p className="font-black text-slate-900 leading-tight">{details.schedule.rombel.name}</p>
                                        <p className="text-[10px] font-bold text-primary mt-1">Sesi KBM</p>
                                    </div>
                                </div>

                                <div className="space-y-3">
                                    <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">Kehadiran Guru</h4>
                                    <div className={`p-4 rounded-3xl border flex items-center justify-between ${details.schedule.teacher_lesson_attendance.length > 0 ? 'bg-blue-50 border-blue-100' : 'bg-rose-50 border-rose-100'}`}>
                                        <div className="flex items-center gap-3">
                                            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${details.schedule.teacher_lesson_attendance.length > 0 ? 'bg-blue-500 text-white' : 'bg-rose-500 text-white'}`}>
                                                {details.schedule.teacher_lesson_attendance.length > 0 ? <UserCheck /> : <UserMinus />}
                                            </div>
                                            <div>
                                                <p className="text-sm font-black text-slate-900">{details.schedule.teacher?.name || "Belum diatur"}</p>
                                                <p className="text-[10px] font-bold text-slate-500">
                                                    {details.schedule.teacher_lesson_attendance.length > 0 
                                                        ? `Masuk pada ${new Date(details.schedule.teacher_lesson_attendance[0].checkIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                                                        : "Belum melakukan absen kelas"}
                                                </p>
                                            </div>
                                        </div>
                                        {details.schedule.teacher_lesson_attendance.length > 0 ? (
                                            <Badge className="bg-blue-500 text-white border-none text-[8px] font-bold">MASUK</Badge>
                                        ) : (
                                            <Badge className="bg-rose-500 text-white border-none text-[8px] font-bold">BELUM</Badge>
                                        )}
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">Absensi Siswa</h4>
                                        <p className="text-xs font-black text-primary">
                                            {details.attendanceSummary.present + details.attendanceSummary.late} / {details.attendanceSummary.total} Siswa
                                        </p>
                                    </div>
                                    <Progress value={((details.attendanceSummary.present + details.attendanceSummary.late) / details.attendanceSummary.total) * 100} className="h-2 rounded-full bg-slate-100" />
                                    
                                    <div className="grid grid-cols-4 gap-2">
                                        <div className="text-center p-2 rounded-2xl bg-emerald-50">
                                            <p className="text-[14px] font-black text-emerald-600">{details.attendanceSummary.present}</p>
                                            <p className="text-[8px] font-bold text-emerald-400 uppercase">Hadir</p>
                                        </div>
                                        <div className="text-center p-2 rounded-2xl bg-amber-50">
                                            <p className="text-[14px] font-black text-amber-600">{details.attendanceSummary.late}</p>
                                            <p className="text-[8px] font-bold text-amber-400 uppercase">Telat</p>
                                        </div>
                                        <div className="text-center p-2 rounded-2xl bg-indigo-50">
                                            <p className="text-[14px] font-black text-indigo-600">{details.attendanceSummary.illness + details.attendanceSummary.permission}</p>
                                            <p className="text-[8px] font-bold text-indigo-400 uppercase">S/I</p>
                                        </div>
                                        <div className="text-center p-2 rounded-2xl bg-rose-50">
                                            <p className="text-[14px] font-black text-rose-600">{details.attendanceSummary.absent}</p>
                                            <p className="text-[8px] font-bold text-rose-400 uppercase">Alpa</p>
                                        </div>
                                    </div>
                                </div>

                                <div className="pt-4 flex items-start gap-3 p-4 bg-amber-50 rounded-3xl border border-amber-100">
                                    <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                                    <p className="text-[10px] font-medium text-amber-700 leading-relaxed">
                                        Informasi absensi siswa dihitung berdasarkan data kehadiran KBM pada hari ini. Pastikan guru pengampu sudah melakukan update absensi.
                                    </p>
                                </div>
                            </>
                        ) : (
                            <div className="text-center py-8">
                                <p className="text-slate-400 italic">Data tidak ditemukan</p>
                            </div>
                        )}
                    </div>
                </DialogContent>
            </Dialog>

            {/* Print Template (Hidden by default) */}
            <div id="schedule-print-template" className="hidden print:block bg-white p-12 overflow-visible font-sans">
                {/* Header Sekolah - Premium Official Look */}
                <div className="flex items-center gap-8 border-b-[3px] border-slate-900 pb-6 mb-1 relative">
                    {schoolProfile?.logo && (
                        <div className="p-1 bg-white border border-slate-100 rounded-xl">
                            <img src={schoolProfile.logo} alt="Logo" className="w-28 h-28 object-contain" />
                        </div>
                    )}
                    <div className="flex-1">
                        <h1 className="text-4xl font-black uppercase tracking-tighter text-slate-900 leading-none mb-2">{schoolProfile?.name || "NAMA SEKOLAH"}</h1>
                        <div className="space-y-1">
                            <p className="text-xs font-bold text-slate-500 uppercase tracking-widest leading-none">
                                {schoolProfile?.address}, {schoolProfile?.village}, {schoolProfile?.district}
                            </p>
                            <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                                {schoolProfile?.city}, {schoolProfile?.province} | Telp: {schoolProfile?.phone}
                            </p>
                            <div className="flex items-center gap-4 mt-2">
                                <span className="text-[10px] font-black text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md">{schoolProfile?.email}</span>
                                <span className="text-[10px] font-black text-slate-400">{schoolProfile?.website}</span>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="border-b-[1px] border-slate-900 mb-8"></div>

                <div className="text-center mb-10">
                    <h2 className="text-3xl font-black uppercase tracking-tight text-slate-900">Jadwal Pelajaran ({activeTab === 'matrix' ? 'Matriks' : 'Daftar'})</h2>
                    <div className="inline-block px-4 py-1 bg-slate-900 text-white rounded-lg mt-2">
                        <p className="text-xs font-black uppercase tracking-widest">
                            {rombelId !== "all" ? `ROMBEL: ${rombels.find(r => r.id === rombelId)?.name}` : "SELURUH ROMBONGAN BELAJAR"}
                        </p>
                    </div>
                </div>

                {/* Content Render Berdasarkan Tab Aktif */}
                {activeTab === 'matrix' ? (
                    DAYS.map(day => {
                        const daySchedules = filteredSchedules.filter(s => s.dayOfWeek === day.value)
                        if (daySchedules.length === 0) return null

                        const slots = Array.from(new Set(daySchedules.map(s => `${s.startTime}-${s.endTime}`)))
                            .sort((a, b) => a.localeCompare(b))

                        const activeRombelsInDay = rombels.filter(r => 
                            daySchedules.some(s => s.rombelId === r.id)
                        )

                        if (activeRombelsInDay.length === 0) return null

                        return (
                            <div key={day.value} className="mb-12 break-inside-avoid shadow-sm rounded-2xl overflow-hidden border-2 border-slate-900">
                                <div className="bg-slate-900 text-white p-4 flex justify-between items-center">
                                    <h3 className="text-xl font-black uppercase tracking-widest">{day.label}</h3>
                                    <span className="text-[10px] font-bold opacity-70 uppercase">Jadwal Matriks</span>
                                </div>
                                <table className="w-full border-collapse table-auto">
                                    <thead>
                                        <tr className="bg-slate-100">
                                            <th className="border-b-2 border-r-2 border-slate-900 p-2 text-[10px] font-black text-slate-900 w-24 uppercase tracking-tighter text-center">WAKTU</th>
                                            {activeRombelsInDay.map(r => (
                                                <th key={r.id} className="border-b-2 border-r border-slate-900 p-2 text-[9px] font-black uppercase text-slate-900 tracking-tighter leading-tight min-w-[70px] text-center">
                                                    {r.name}
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {slots.map((slot, idx) => {
                                            const [startTime, endTime] = slot.split('-')
                                            return (
                                                <tr key={slot} className={idx % 2 === 0 ? "bg-white" : "bg-slate-50/50"}>
                                                    <td className="border-r-2 border-b border-slate-900 p-2 text-[10px] font-black text-center text-slate-900 font-mono">
                                                        {startTime} - {endTime}
                                                    </td>
                                                    {activeRombelsInDay.map(r => {
                                                        const match = daySchedules.find(s => s.rombelId === r.id && `${s.startTime}-${s.endTime}` === slot)
                                                        return (
                                                            <td key={r.id} className="border-r border-b border-slate-900 p-2 text-center align-middle">
                                                                {match ? (
                                                                    <div className="flex flex-col gap-1">
                                                                        <span className="text-[10px] font-black text-slate-900 leading-tight uppercase tracking-tighter">{match.subject.name}</span>
                                                                        <div className="h-[1px] w-4 bg-indigo-200 mx-auto my-0.5"></div>
                                                                        <span className="text-[8px] font-bold text-indigo-600 italic uppercase">
                                                                            {match.teacher?.name.split(' ')[0]}
                                                                        </span>
                                                                    </div>
                                                                ) : <span className="text-slate-100 text-[8px]">-</span>}
                                                            </td>
                                                        )
                                                    })}
                                                </tr>
                                            )
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )
                    })
                ) : (
                    // Print Mode: LIST View
                    DAYS.map(day => {
                        const daySchedules = groupedByDay[day.value]
                        if (daySchedules.length === 0) return null

                        return (
                            <div key={day.value} className="mb-12 break-inside-avoid shadow-sm rounded-2xl overflow-hidden border-2 border-slate-900">
                                <div className="bg-slate-900 text-white p-4 flex justify-between items-center">
                                    <h3 className="text-xl font-black uppercase tracking-widest">{day.label}</h3>
                                    <span className="text-[10px] font-bold opacity-70 uppercase">Daftar Jadwal</span>
                                </div>
                                <table className="w-full border-collapse">
                                    <thead>
                                        <tr className="bg-slate-100">
                                            <th className="border-b-2 border-r-2 border-slate-900 p-4 text-[10px] font-black text-slate-900 w-32 uppercase tracking-tighter text-center">WAKTU</th>
                                            <th className="border-b-2 border-r-2 border-slate-900 p-4 text-[10px] font-black text-slate-900 uppercase tracking-tighter">MATA PELAJARAN</th>
                                            <th className="border-b-2 border-r-2 border-slate-900 p-4 text-[10px] font-black text-slate-900 uppercase tracking-tighter">GURU PENGAMPU</th>
                                            <th className="border-b-2 border-slate-900 p-4 text-[10px] font-black text-slate-900 uppercase tracking-tighter text-center">ROMBEL</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {daySchedules.map((s, idx) => (
                                            <tr key={s.id} className={idx % 2 === 0 ? "bg-white" : "bg-slate-50/50"}>
                                                <td className="border-r-2 border-b border-slate-900 p-4 text-[11px] font-black text-center text-slate-900 font-mono">
                                                    {s.startTime} - {s.endTime}
                                                </td>
                                                <td className="border-r-2 border-b border-slate-900 p-4">
                                                    <div className="flex flex-col">
                                                        <span className="text-[11px] font-black text-slate-900 uppercase">{s.subject.name}</span>
                                                        <span className="text-[9px] font-bold text-slate-500">{s.subject.code}</span>
                                                    </div>
                                                </td>
                                                <td className="border-r-2 border-b border-slate-900 p-4">
                                                    <span className="text-[11px] font-bold text-indigo-600 uppercase italic">{s.teacher?.name || "-"}</span>
                                                </td>
                                                <td className="border-b border-slate-900 p-4 text-center">
                                                    <span className="text-[10px] font-black bg-slate-900 text-white px-3 py-1 rounded-full uppercase">{s.rombel.name}</span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )
                    })
                )}

                {/* Footer TTD - More Spaced and Formal */}
                <div className="mt-24 grid grid-cols-2 gap-32">
                    <div className="text-center">
                        <p className="text-[12px] font-black text-slate-900 uppercase tracking-widest mb-24">Mengetahui,<br/>Kepala Sekolah</p>
                        <div className="w-64 border-b-2 border-slate-900 mx-auto mb-2"></div>
                        <p className="text-[11px] font-black text-slate-900 tracking-widest uppercase">NIP. ........................................</p>
                    </div>
                    <div className="text-center">
                        <p className="text-[12px] font-black text-slate-900 uppercase tracking-widest mb-24">
                            {schoolProfile?.city || "Kota"}, {isMounted ? new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : ""}<br/>
                            Petugas Kurikulum
                        </p>
                        <div className="w-64 border-b-2 border-slate-900 mx-auto mb-2"></div>
                        <p className="text-[11px] font-black text-slate-900 tracking-widest uppercase">NIP. ........................................</p>
                    </div>
                </div>

                <div className="mt-20 pt-8 border-t border-slate-200 flex justify-between items-center text-[9px] text-slate-400 italic">
                    <span>Dicetak secara otomatis oleh Sistem Informasi Akademik {schoolProfile?.name}</span>
                    <span>Halaman 1 dari 1 | {isMounted ? new Date().toLocaleString('id-ID') : ""}</span>
                </div>
            </div>

            <style jsx global>{`
                @media print {
                    /* Reset Dasar */
                    html, body {
                        height: auto !important;
                        overflow: visible !important;
                        background: white !important;
                        margin: 0 !important;
                        padding: 0 !important;
                    }

                    /* Sembunyikan secara brutal semua elemen UI Dashboard */
                    nav, aside, header, footer, 
                    .sidebar, .topbar, .no-print, 
                    button, .tabs-list, [role="tablist"],
                    .Card_root, .CardHeader, .CardContent {
                        display: none !important;
                        height: 0 !important;
                        margin: 0 !important;
                        padding: 0 !important;
                        overflow: hidden !important;
                    }

                    /* Paksa semua parent dari template untuk tetap 'visible' dan 'display block' */
                    div, main, section, article {
                        background: transparent !important;
                        border: none !important;
                        box-shadow: none !important;
                        margin: 0 !important;
                        padding: 0 !important;
                        overflow: visible !important;
                        display: block !important;
                    }

                    /* Tampilkan Area Cetak */
                    #schedule-print-template {
                        display: block !important;
                        visibility: visible !important;
                        position: absolute !important;
                        top: 0 !important;
                        left: 0 !important;
                        width: 100% !important;
                        z-index: 9999999 !important;
                        background: white !important;
                        opacity: 1 !important;
                    }

                    #schedule-print-template * {
                        visibility: visible !important;
                        display: initial !important;
                    }
                    
                    /* Khusus untuk elemen Flex/Grid di dalam template */
                    #schedule-print-template .flex { display: flex !important; }
                    #schedule-print-template .grid { display: grid !important; }
                    #schedule-print-template table { display: table !important; }
                    #schedule-print-template thead { display: table-header-group !important; }
                    #schedule-print-template tbody { display: table-row-group !important; }
                    #schedule-print-template tr { display: table-row !important; }
                    #schedule-print-template td, #schedule-print-template th { display: table-cell !important; }

                    @page {
                        size: A4 landscape;
                        margin: 0.5cm;
                    }

                    /* Border Tabel Wajib Muncul */
                    table {
                        border-collapse: collapse !important;
                        width: 100% !important;
                    }
                    th, td {
                        border: 1px solid black !important;
                        padding: 4px !important;
                        color: black !important;
                    }
                }
            `}</style>
        </div>
    )
}
