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
    ArrowRightCircle,
    Copy,
    Search,
    Users
} from "lucide-react"
import { ScheduleForm } from "./ScheduleForm"
import { deleteSchedule } from "./actions"
import { toast } from "sonner"
import { Input } from "@/components/ui/input"
import { useSession } from "next-auth/react"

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
    defaultTeacherId
}: {
    initialSchedules: any[]
    rombels: any[]
    subjects: any[]
    teachers: any[]
    defaultTeacherId?: string
}) {
    const { data: session, status } = useSession()
    const isGuru = session?.user?.role === 'GURU'

    // Tentukan ID awal dengan fallback berlapis agar tidak meleset
    const initialTeacherId = useMemo(() => {
        if (!isGuru) return "all"
        if (defaultTeacherId) return defaultTeacherId
        if (status === 'authenticated' && teachers?.length > 0) {
            // Coba ID dulu, kalau gagal coba NAMA
            const foundById = teachers.find(t => t.userId === session?.user?.id)
            if (foundById) return foundById.id
            
            const sessionName = session?.user?.name?.trim()
            if (sessionName) {
                const foundByName = teachers.find(t => t.name.includes(sessionName))
                if (foundByName) return foundByName.id
                
                const nameParts = sessionName.split(' ').slice(0, 2).join(' ')
                const foundByParts = teachers.find(t => t.name.includes(nameParts))
                if (foundByParts) return foundByParts.id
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

    // Paksa set jika initialTeacherId berubah (misal saat sesi baru terbaca)
    useEffect(() => {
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

    return (
        <div className="space-y-6">
            <Card className="rounded-[2rem] border-none shadow-sm overflow-hidden">
                <CardContent className="p-6">
                    <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
                        <div className="flex flex-wrap gap-4 items-center w-full md:w-auto">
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
                                <SelectTrigger className="w-full md:w-[150px] rounded-xl h-10">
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
                                <SelectTrigger className="w-full md:w-[220px] rounded-xl h-10">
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
                                <SelectTrigger className="w-full md:w-[150px] rounded-xl h-10">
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

            <div className="space-y-8 pb-10">
                {DAYS.map(day => {
                    const schedules = groupedByDay[day.value]
                    if (rombelId !== "all" && schedules.length === 0) return null
                    if (rombelId === "all" && schedules.length === 0) return null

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

                            <Card className="rounded-[2.5rem] border-none shadow-sm overflow-hidden bg-white">
                                <Table>
                                    <TableHeader className="bg-slate-50/50">
                                        <TableRow className="hover:bg-transparent border-none">
                                            <TableHead className="font-bold py-4 pl-8">Waktu</TableHead>
                                            <TableHead className="font-bold">Mata Pelajaran</TableHead>
                                            <TableHead className="font-bold">Guru Pengampu</TableHead>
                                            <TableHead className="font-bold">Rombel</TableHead>
                                            <TableHead className="font-bold text-right pr-8">Aksi</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {schedules.length === 0 ? (
                                            <TableRow>
                                                <TableCell colSpan={5} className="py-8 text-center text-muted-foreground italic">Tidak ada jadwal</TableCell>
                                            </TableRow>
                                        ) : (
                                            schedules.map((s, idx) => (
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
                                            ))
                                        )}
                                    </TableBody>
                                </Table>
                            </Card>
                        </div>
                    )
                })}
            </div>
        </div>
    )
}
