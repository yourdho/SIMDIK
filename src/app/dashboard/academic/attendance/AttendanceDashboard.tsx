"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import {
    Calendar as CalendarIcon,
    Users,
    Clock,
    CheckCircle2,
    XCircle,
    AlertCircle,
    MapPin,
    Camera,
    BookOpen,
    Search,
    Settings,
    MoreVertical,
    Printer
} from "lucide-react"
import { format } from "date-fns"
import { id } from "date-fns/locale"
import { getAttendanceData, getRombels, markDailyAttendance, markLessonAttendance, getStudentAttendanceRecap, getDailyAttendanceData, getLessonAttendanceData, getAttendanceSummary } from "./actions"
import { cn } from "@/lib/utils"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { signOut, useSession } from "next-auth/react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { toast } from "sonner"

export function AttendanceDashboard({
    initialData,
    initialRecap,
    rombels: initialRombels,
    teachers = [],
    isGuru,
    schoolProfile
}: {
    initialData: any,
    initialRecap: any[],
    rombels: any[],
    teachers?: any[],
    isGuru: boolean,
    schoolProfile?: any
}) {
    const { data: session } = useSession()
    const [data, setData] = useState(initialData)
    const [recapData, setRecapData] = useState(initialRecap)
    const [rombels, setRombels] = useState(initialRombels)
    const [rombelId, setRombelId] = useState<string>("all")
    const [teacherId, setTeacherId] = useState<string>("all")
    const currentDay = new Date().getDay() === 0 ? 7 : new Date().getDay()
    const [dayOfWeek, setDayOfWeek] = useState<string>(isGuru ? currentDay.toString() : "all")
    const [date, setDate] = useState(format(new Date(), "yyyy-MM-dd"))
    const [searchTerm, setSearchTerm] = useState("")
    const [loading, setLoading] = useState(false)

    const [pageDaily, setPageDaily] = useState(1)
    const [limitDaily, setLimitDaily] = useState<string>("10")

    const [pageLesson, setPageLesson] = useState(1)
    const [limitLesson, setLimitLesson] = useState<string>("10")

    const [pageRecap, setPageRecap] = useState(1)
    const [limitRecap, setLimitRecap] = useState<string>("10")
    const [activeTab, setActiveTab] = useState("daily")
    const [isMounted, setIsMounted] = useState(false)

    // Track which tabs have been loaded for current filter state
    const [lessonLoaded, setLessonLoaded] = useState(false)
    const [recapLoaded, setRecapLoaded] = useState(false)

    useEffect(() => {
        setIsMounted(true)
    }, [])

    const handlePrint = () => {
        window.print()
    }

    // Helper: build common args
    const getCommonArgs = () => ({
        date: new Date(date),
        rombelId: rombelId === "all" ? undefined : rombelId,
        userId: isGuru ? session?.user?.id : undefined,
        userName: isGuru ? (session?.user?.name || undefined) : undefined,
        dayOfWeek,
        selectedTeacherId: teacherId === "all" ? undefined : teacherId
    })

    // Reset page & lazy-load flags on filter change
    useEffect(() => {
        setPageDaily(1)
        setPageLesson(1)
        setPageRecap(1)
        setLessonLoaded(false)
        setRecapLoaded(false)
    }, [searchTerm, rombelId, date, dayOfWeek, teacherId])

    // Fetch only daily data + rombels when filters change (fast initial load)
    useEffect(() => {
        const refreshData = async () => {
            setLoading(true)
            const args = getCommonArgs()
            const [newData, newRombels] = await Promise.all([
                getDailyAttendanceData(args.date, args.rombelId, args.userId, args.userName, args.dayOfWeek, args.selectedTeacherId),
                getRombels(args.userId, args.userName, args.dayOfWeek, args.selectedTeacherId),
            ])
            setData({ summary: newData.summary, dailyRecords: newData.dailyRecords, lessonRecords: data.lessonRecords })
            setRombels(newRombels)
            setLessonLoaded(false)
            setRecapLoaded(false)
            setLoading(false)
        }
        refreshData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [date, rombelId, session, dayOfWeek, isGuru, teacherId])

    // Lazy-load lesson data when switching to that tab
    useEffect(() => {
        if (activeTab === 'lesson' && !lessonLoaded) {
            const loadLessons = async () => {
                setLoading(true)
                const args = getCommonArgs()
                const result = await getLessonAttendanceData(args.date, args.rombelId, args.userId, args.userName, args.dayOfWeek, args.selectedTeacherId)
                setData((prev: any) => ({ ...prev, lessonRecords: result.lessonRecords }))
                setLessonLoaded(true)
                setLoading(false)
            }
            loadLessons()
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeTab, lessonLoaded])

    // Lazy-load recap data when switching to that tab
    useEffect(() => {
        if (activeTab === 'recap' && !recapLoaded) {
            const loadRecap = async () => {
                setLoading(true)
                const args = getCommonArgs()
                const result = await getStudentAttendanceRecap(args.rombelId, args.userId, args.userName, args.selectedTeacherId, args.dayOfWeek)
                setRecapData(result)
                setRecapLoaded(true)
                setLoading(false)
            }
            loadRecap()
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeTab, recapLoaded])

    const handleMarkDaily = async (studentId: string, status: string) => {
        setLoading(true)
        try {
            await markDailyAttendance(studentId, new Date(date), status, "Manual update via dashboard")
            toast.success("Berhasil", {
                description: "Status absensi harian berhasil diubah."
            })
            // Refresh only daily data (not all tabs)
            const args = getCommonArgs()
            const newData = await getDailyAttendanceData(args.date, args.rombelId, args.userId, args.userName, args.dayOfWeek, args.selectedTeacherId)
            setData((prev: any) => ({ ...prev, summary: newData.summary, dailyRecords: newData.dailyRecords }))
            setRecapLoaded(false) // Invalidate recap cache
        } catch (error) {
            toast.error("Gagal", {
                description: "Terjadi kesalahan saat mengubah absensi.",
            })
        } finally {
            setLoading(false)
        }
    }

    const handleMarkLesson = async (studentId: string, scheduleId: string, status: string) => {
        setLoading(true)
        try {
            await markLessonAttendance(studentId, scheduleId, new Date(date), status, "Manual update via dashboard")
            toast.success("Berhasil", {
                description: "Status absensi KBM berhasil diubah."
            })
            // Refresh only lesson data
            const args = getCommonArgs()
            const result = await getLessonAttendanceData(args.date, args.rombelId, args.userId, args.userName, args.dayOfWeek, args.selectedTeacherId)
            setData((prev: any) => ({ ...prev, lessonRecords: result.lessonRecords }))
            setRecapLoaded(false) // Invalidate recap cache
        } catch (error) {
            toast.error("Gagal", {
                description: "Terjadi kesalahan saat mengubah absensi.",
            })
        } finally {
            setLoading(false)
        }
    }

    const filteredDaily = data.dailyRecords.filter((r: any) =>
        (r.student?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.student?.rombel?.name?.toLowerCase().includes(searchTerm.toLowerCase()))
    )

    const totalDailyPages = limitDaily === "all" ? 1 : Math.ceil(filteredDaily.length / parseInt(limitDaily))
    const paginatedDaily = limitDaily === "all" ? filteredDaily : filteredDaily.slice((pageDaily - 1) * parseInt(limitDaily), pageDaily * parseInt(limitDaily))

    const filteredLessons = (data.lessonRecords || []).filter((r: any) =>
        (r.student?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.schedule?.subject?.name?.toLowerCase().includes(searchTerm.toLowerCase()))
    )

    const totalLessonPages = limitLesson === "all" ? 1 : Math.ceil(filteredLessons.length / parseInt(limitLesson))
    const paginatedLessons = limitLesson === "all" ? filteredLessons : filteredLessons.slice((pageLesson - 1) * parseInt(limitLesson), pageLesson * parseInt(limitLesson))

    const filteredRecap = recapData.filter((r: any) =>
        r.student?.name?.toLowerCase().includes(searchTerm.toLowerCase())
    )

    const totalRecapPages = limitRecap === "all" ? 1 : Math.ceil(filteredRecap.length / parseInt(limitRecap))
    const paginatedRecap = limitRecap === "all" ? filteredRecap : filteredRecap.slice((pageRecap - 1) * parseInt(limitRecap), pageRecap * parseInt(limitRecap))

    return (
        <div className="space-y-8">
            {/* Stats Summary */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card className="rounded-[2rem] border-none shadow-sm bg-indigo-50/50">
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-4">
                            <div className="p-3 bg-indigo-500 text-white rounded-2xl">
                                <Users size={24} />
                            </div>
                            <div>
                                <p className="text-xs font-bold text-indigo-600/60 uppercase tracking-widest">Total Siswa</p>
                                <h3 className="text-2xl font-black text-indigo-900">{data.summary.total}</h3>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card className="rounded-[2rem] border-none shadow-sm bg-emerald-50/50">
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-4">
                            <div className="p-3 bg-emerald-500 text-white rounded-2xl">
                                <CheckCircle2 size={24} />
                            </div>
                            <div>
                                <p className="text-xs font-bold text-emerald-600/60 uppercase tracking-widest">Hadir</p>
                                <h3 className="text-2xl font-black text-emerald-900">{data.summary.present}</h3>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card className="rounded-[2rem] border-none shadow-sm bg-orange-50/50">
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-4">
                            <div className="p-3 bg-orange-500 text-white rounded-2xl">
                                <AlertCircle size={24} />
                            </div>
                            <div>
                                <p className="text-xs font-bold text-orange-600/60 uppercase tracking-widest">Terlambat</p>
                                <h3 className="text-2xl font-black text-orange-900">{data.summary.late}</h3>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card className="rounded-[2rem] border-none shadow-sm bg-rose-50/50">
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-4">
                            <div className="p-3 bg-rose-500 text-white rounded-2xl">
                                <XCircle size={24} />
                            </div>
                            <div>
                                <p className="text-xs font-bold text-rose-600/60 uppercase tracking-widest">Alpa</p>
                                <h3 className="text-2xl font-black text-rose-900">{data.summary.absent}</h3>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Filters */}
            <div className="bg-white p-5 rounded-2xl shadow-md border border-border/40">
                <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
                    <div className="flex flex-wrap gap-4 items-center w-full md:w-auto">
                        <div className="relative w-full md:w-64">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
                            <Input
                                placeholder="Cari nama atau rombel..."
                                className="pl-10 rounded-xl"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>

                        <Select value={dayOfWeek} onValueChange={setDayOfWeek}>
                            <SelectTrigger className="w-full md:w-[150px] rounded-xl">
                                <SelectValue placeholder="Pilih Hari" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Semua Hari</SelectItem>
                                <SelectItem value="1">Senin</SelectItem>
                                <SelectItem value="2">Selasa</SelectItem>
                                <SelectItem value="3">Rabu</SelectItem>
                                <SelectItem value="4">Kamis</SelectItem>
                                <SelectItem value="5">Jumat</SelectItem>
                                <SelectItem value="6">Sabtu</SelectItem>
                                <SelectItem value="7">Minggu</SelectItem>
                            </SelectContent>
                        </Select>

                        <Select value={rombelId} onValueChange={setRombelId}>
                            <SelectTrigger className="w-full md:w-[200px] rounded-xl">
                                <SelectValue placeholder="Pilih Rombel" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Semua Rombel</SelectItem>
                                {rombels.map((r) => (
                                    <SelectItem key={r?.id} value={r?.id || ""}>{r?.name || "-"}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        {!isGuru && (
                            <Select value={teacherId} onValueChange={setTeacherId}>
                                <SelectTrigger className="w-full md:w-[200px] rounded-xl">
                                    <SelectValue placeholder="Semua Guru" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Semua Guru</SelectItem>
                                    {teachers.map((teacher: any) => (
                                        <SelectItem key={teacher?.id} value={teacher?.id || ""}>{teacher?.name || "-"}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        )}

                        <div className="relative w-full md:w-auto">
                            <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4 z-10" />
                            <Input
                                type="date"
                                value={date}
                                onChange={(e) => setDate(e.target.value)}
                                className="pl-10 rounded-xl w-full md:w-auto"
                            />
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="text-sm font-bold text-muted-foreground bg-muted/30 px-4 py-2 rounded-xl">
                            {isMounted && date && !isNaN(new Date(date).getTime()) ? format(new Date(date), "EEEE, dd MMMM yyyy", { locale: id }) : "-"}
                        </div>
                        <Button 
                            onClick={handlePrint}
                            variant="outline" 
                            className="rounded-xl font-bold gap-2 border-primary/20 hover:bg-primary/5 text-primary no-print"
                        >
                            <Printer size={16} />
                            Cetak
                        </Button>
                    </div>
                </div>
            </div>

            {/* Main Content Tabs */}
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full space-y-8">
                <TabsList className="bg-white/50 border border-border/40 p-1 rounded-2xl h-14 shadow-sm w-fit no-print">
                    <TabsTrigger value="daily" className="rounded-xl px-6 h-11 font-bold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-lg data-[state=active]:shadow-primary/20 transition-all duration-300 gap-2">
                        <Users className="h-4 w-4" />
                        Absensi Harian
                    </TabsTrigger>
                    <TabsTrigger value="lesson" className="rounded-xl px-6 h-11 font-bold data-[state=active]:bg-indigo-500 data-[state=active]:text-white data-[state=active]:shadow-lg data-[state=active]:shadow-indigo-500/20 transition-all duration-300 gap-2">
                        <BookOpen className="h-4 w-4" />
                        Absensi KBM (Per Jam)
                    </TabsTrigger>
                    <TabsTrigger value="recap" className="rounded-xl px-6 h-11 font-bold data-[state=active]:bg-emerald-500 data-[state=active]:text-white data-[state=active]:shadow-lg data-[state=active]:shadow-emerald-500/20 transition-all duration-300 gap-2">
                        <CheckCircle2 className="h-4 w-4" />
                        Rekap Kehadiran
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="daily" className="space-y-8 focus-visible:outline-none">
                    <div className="bg-white rounded-2xl shadow-md border border-border/40 overflow-hidden">
                        <div className="overflow-x-auto">
                        <Table>
                            <TableHeader className="bg-slate-900 border-b-2 border-primary/20">
                                <TableRow className="hover:bg-transparent border-none">
                                    <TableHead className="w-[60px] py-4 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em] text-center">#</TableHead>
                                    <TableHead className="py-4 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em]">Siswa</TableHead>
                                    <TableHead className="py-4 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em]">Rombel</TableHead>
                                    <TableHead className="py-4 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em]">Jam Masuk</TableHead>
                                    <TableHead className="py-4 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em]">Jam Pulang</TableHead>
                                    <TableHead className="py-4 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em]">Status</TableHead>
                                    <TableHead className="py-4 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em] text-center">Bukti</TableHead>
                                    <TableHead className="py-4 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em] text-center">Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {loading ? (
                                    <TableRow><TableCell colSpan={7} className="text-center py-10 opacity-50">Memuat data...</TableCell></TableRow>
                                ) : filteredDaily.length === 0 ? (
                                    <TableRow><TableCell colSpan={7} className="text-center py-10 opacity-50">Tidak ada data absensi hari ini</TableCell></TableRow>
                                ) : (
                                    paginatedDaily.map((record: any, index: number) => (
                                        <TableRow key={record.id} className="group hover:bg-primary/[0.02] border-primary/5 transition-all duration-200">
                                            <TableCell className="text-center py-4 px-6 font-bold text-muted-foreground/60 text-xs">
                                                {(pageDaily - 1) * (limitDaily === "all" ? filteredDaily.length : parseInt(limitDaily)) + index + 1}
                                            </TableCell>
                                            <TableCell className="py-4 px-6 font-bold">{record.student?.name || "-"}</TableCell>
                                            <TableCell className="py-4 px-6">
                                                <Badge variant="secondary" className="w-fit rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border-indigo-100/50 px-2.5 py-1 text-[11px] font-black shadow-sm">
                                                    {record.student?.rombel?.name || "-"}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>
                                                {record.checkIn && !isNaN(new Date(record.checkIn).getTime()) ? (
                                                    <div className="flex items-center gap-2">
                                                        <Clock size={14} className="text-indigo-500" />
                                                        {format(new Date(record.checkIn), "HH:mm")}
                                                    </div>
                                                ) : "-"}
                                            </TableCell>
                                            <TableCell>
                                                {record.checkOut && !isNaN(new Date(record.checkOut).getTime()) ? (
                                                    <div className="flex items-center gap-2">
                                                        <Clock size={14} className="text-rose-500" />
                                                        {format(new Date(record.checkOut), "HH:mm")}
                                                    </div>
                                                ) : "-"}
                                            </TableCell>
                                            <TableCell>
                                                <Badge className={cn(
                                                    "rounded-full px-3 font-bold",
                                                    record.status === 'PRESENT' ? "bg-emerald-50 text-emerald-700" :
                                                    record.status === 'LATE' ? "bg-orange-50 text-orange-700" :
                                                    record.status === 'SAKIT' ? "bg-blue-50 text-blue-700" :
                                                    record.status === 'IZIN' ? "bg-yellow-50 text-yellow-700 text-yellow-800" :
                                                    "bg-rose-50 text-rose-700"
                                                )}>
                                                    {record.status}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-center">
                                                <div className="flex justify-center gap-2">
                                                    {record.photoUrl && (
                                                        <a href={record.photoUrl} target="_blank" className="p-2 bg-indigo-50 text-indigo-600 rounded-lg hover:bg-indigo-100 transition-colors">
                                                            <Camera size={16} />
                                                        </a>
                                                    )}
                                                    {(record.locationLat && record.locationLng) && (
                                                        <a
                                                            href={`https://www.google.com/maps?q=${record.locationLat},${record.locationLng}`}
                                                            target="_blank"
                                                            className="p-2 bg-emerald-50 text-emerald-600 rounded-lg hover:bg-emerald-100 transition-colors"
                                                        >
                                                            <MapPin size={16} />
                                                        </a>
                                                    )}
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-center">
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" className="h-8 w-8 p-0">
                                                            <span className="sr-only">Buka menu</span>
                                                            <MoreVertical className="h-4 w-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                        <DropdownMenuItem onClick={() => handleMarkDaily(record.studentId, 'PRESENT')}>Set Hadir</DropdownMenuItem>
                                                        <DropdownMenuItem onClick={() => handleMarkDaily(record.studentId, 'LATE')}>Set Terlambat</DropdownMenuItem>
                                                        <DropdownMenuItem onClick={() => handleMarkDaily(record.studentId, 'SAKIT')}>Set Sakit</DropdownMenuItem>
                                                        <DropdownMenuItem onClick={() => handleMarkDaily(record.studentId, 'IZIN')}>Set Izin</DropdownMenuItem>
                                                        <DropdownMenuItem onClick={() => handleMarkDaily(record.studentId, 'ALPA')} className="text-rose-600">Set Alpa</DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                        </div>
                    </div>

                    {filteredDaily.length > 0 && (
                        <div className="flex items-center justify-between mt-4">
                            <div className="flex items-center gap-2">
                                <p className="text-sm text-muted-foreground">Tampilkan</p>
                                <Select value={limitDaily} onValueChange={setLimitDaily}>
                                    <SelectTrigger className="w-[80px] h-8 rounded-lg text-sm">
                                        <SelectValue placeholder="10" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="10">10</SelectItem>
                                        <SelectItem value="20">20</SelectItem>
                                        <SelectItem value="50">50</SelectItem>
                                        <SelectItem value="100">100</SelectItem>
                                        <SelectItem value="all">Semua</SelectItem>
                                    </SelectContent>
                                </Select>
                                <p className="text-sm text-muted-foreground">data</p>
                            </div>

                            {limitDaily !== "all" && totalDailyPages > 1 && (
                                <div className="flex items-center gap-2">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="h-8 w-8 p-0 rounded-lg"
                                        disabled={pageDaily === 1}
                                        onClick={() => setPageDaily(prev => Math.max(1, prev - 1))}
                                    >
                                        &lt;
                                    </Button>
                                    <span className="text-sm font-medium mx-2">
                                        Halaman {pageDaily} dari {totalDailyPages}
                                    </span>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="h-8 w-8 p-0 rounded-lg"
                                        disabled={pageDaily === totalDailyPages}
                                        onClick={() => setPageDaily(prev => Math.min(totalDailyPages, prev + 1))}
                                    >
                                        &gt;
                                    </Button>
                                </div>
                            )}
                        </div>
                    )}
                </TabsContent>

                <TabsContent value="lesson" className="space-y-8 focus-visible:outline-none">
                    <div className="bg-white rounded-2xl shadow-md border border-border/40 overflow-hidden">
                        <div className="overflow-x-auto">
                        <Table>
                            <TableHeader className="bg-slate-900 border-b-2 border-primary/20">
                                <TableRow className="hover:bg-transparent border-none">
                                    <TableHead className="w-[60px] py-4 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em] text-center">#</TableHead>
                                    <TableHead className="py-4 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em]">Siswa</TableHead>
                                    <TableHead className="py-4 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em]">Kelas</TableHead>
                                    <TableHead className="py-4 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em]">Mata Pelajaran</TableHead>
                                    <TableHead className="py-4 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em]">Guru</TableHead>
                                    <TableHead className="py-4 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em]">Waktu Absen</TableHead>
                                    <TableHead className="py-4 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em]">Status</TableHead>
                                    <TableHead className="py-4 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em] text-center">Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {loading ? (
                                    <TableRow><TableCell colSpan={7} className="text-center py-10 opacity-50">Memuat data...</TableCell></TableRow>
                                ) : filteredLessons.length === 0 ? (
                                    <TableRow><TableCell colSpan={7} className="text-center py-10 opacity-50">Tidak ada data absensi KBM hari ini</TableCell></TableRow>
                                ) : (
                                    paginatedLessons.map((record: any, index: number) => (
                                        <TableRow key={record.id} className="group hover:bg-primary/[0.02] border-primary/5 transition-all duration-200">
                                            <TableCell className="text-center py-4 px-6 font-bold text-muted-foreground/60 text-xs">
                                                {(pageLesson - 1) * (limitLesson === "all" ? filteredLessons.length : parseInt(limitLesson)) + index + 1}
                                            </TableCell>
                                            <TableCell className="py-4 px-6 font-bold">{record.student?.name || "-"}</TableCell>
                                            <TableCell>
                                                <Badge variant="outline" className="rounded-lg bg-indigo-50 text-indigo-700 border-indigo-100 font-bold whitespace-nowrap">
                                                    {record.student?.rombel?.name || record.schedule?.rombel?.name || '-'}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-2">
                                                    <BookOpen size={14} className="text-primary" />
                                                    {record.schedule?.subject?.name || "-"}
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-xs">{record.schedule?.teacher?.name || "-"}</TableCell>
                                            <TableCell>
                                                {(record.status === 'PRESENT' || record.status === 'LATE' || record.status === 'SAKIT' || record.status === 'IZIN') && record.createdAt && !isNaN(new Date(record.createdAt).getTime()) ? (
                                                <div className="flex items-center gap-2 text-xs">
                                                    <Clock size={12} className="text-muted-foreground" />
                                                    {format(new Date(record.createdAt), "HH:mm")}
                                                </div>
                                                ) : "-"}
                                            </TableCell>
                                            <TableCell>
                                                <Badge className={cn(
                                                    "rounded-full px-3 font-bold",
                                                    record.status === 'PRESENT' ? "bg-emerald-50 text-emerald-700" :
                                                    record.status === 'LATE' ? "bg-orange-50 text-orange-700" :
                                                    record.status === 'SAKIT' ? "bg-blue-50 text-blue-700" :
                                                    record.status === 'IZIN' ? "bg-yellow-50 text-yellow-700 text-yellow-800" :
                                                    "bg-rose-50 text-rose-700"
                                                )}>
                                                    {record.status || 'ABSENT'}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-center">
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" className="h-8 w-8 p-0">
                                                            <span className="sr-only">Buka menu</span>
                                                            <MoreVertical className="h-4 w-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                        <DropdownMenuItem onClick={() => handleMarkLesson(record.studentId, record.scheduleId, 'PRESENT')}>Set Hadir</DropdownMenuItem>
                                                        <DropdownMenuItem onClick={() => handleMarkLesson(record.studentId, record.scheduleId, 'LATE')}>Set Terlambat</DropdownMenuItem>
                                                        <DropdownMenuItem onClick={() => handleMarkLesson(record.studentId, record.scheduleId, 'SAKIT')}>Set Sakit</DropdownMenuItem>
                                                        <DropdownMenuItem onClick={() => handleMarkLesson(record.studentId, record.scheduleId, 'IZIN')}>Set Izin</DropdownMenuItem>
                                                        <DropdownMenuItem onClick={() => handleMarkLesson(record.studentId, record.scheduleId, 'ALPA')} className="text-rose-600">Set Alpa</DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                        </div>
                    </div>

                    {filteredLessons.length > 0 && (
                        <div className="flex items-center justify-between mt-4">
                            <div className="flex items-center gap-2">
                                <p className="text-sm text-muted-foreground">Tampilkan</p>
                                <Select value={limitLesson} onValueChange={setLimitLesson}>
                                    <SelectTrigger className="w-[80px] h-8 rounded-lg text-sm">
                                        <SelectValue placeholder="10" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="10">10</SelectItem>
                                        <SelectItem value="20">20</SelectItem>
                                        <SelectItem value="50">50</SelectItem>
                                        <SelectItem value="100">100</SelectItem>
                                        <SelectItem value="all">Semua</SelectItem>
                                    </SelectContent>
                                </Select>
                                <p className="text-sm text-muted-foreground">data</p>
                            </div>

                            {limitLesson !== "all" && totalLessonPages > 1 && (
                                <div className="flex items-center gap-2">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="h-8 w-8 p-0 rounded-lg"
                                        disabled={pageLesson === 1}
                                        onClick={() => setPageLesson(prev => Math.max(1, prev - 1))}
                                    >
                                        &lt;
                                    </Button>
                                    <span className="text-sm font-medium mx-2">
                                        Halaman {pageLesson} dari {totalLessonPages}
                                    </span>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="h-8 w-8 p-0 rounded-lg"
                                        disabled={pageLesson === totalLessonPages}
                                        onClick={() => setPageLesson(prev => Math.min(totalLessonPages, prev + 1))}
                                    >
                                        &gt;
                                    </Button>
                                </div>
                            )}
                        </div>
                    )}
                </TabsContent>
                <TabsContent value="recap" className="space-y-8 focus-visible:outline-none">
                    <div className="bg-white rounded-2xl shadow-md border border-border/40 overflow-hidden">
                        <div className="overflow-x-auto">
                        <Table>
                            <TableHeader className="bg-slate-900 border-b-2 border-primary/20">
                                <TableRow className="hover:bg-transparent border-none">
                                    <TableHead className="w-[60px] py-4 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em] text-center">#</TableHead>
                                    <TableHead className="py-4 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em]">Siswa</TableHead>
                                    <TableHead className="py-4 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em]">Rombel</TableHead>
                                    <TableHead className="py-4 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em] text-center">Hadir (H)</TableHead>
                                    <TableHead className="py-4 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em] text-center">Telat (T)</TableHead>
                                    <TableHead className="py-4 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em] text-center">Sakit (S)</TableHead>
                                    <TableHead className="py-4 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em] text-center">Izin (I)</TableHead>
                                    <TableHead className="py-4 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em] text-center">Alpa (A)</TableHead>
                                    <TableHead className="py-4 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em] text-center">Persentase</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {loading ? (
                                    <TableRow><TableCell colSpan={9} className="text-center py-10 opacity-50">Memuat data...</TableCell></TableRow>
                                ) : filteredRecap.length === 0 ? (
                                    <TableRow><TableCell colSpan={9} className="text-center py-10 opacity-50">Tidak ada data rekap kehadiran</TableCell></TableRow>
                                ) : (
                                    paginatedRecap.map((record: any, index: number) => (
                                <TableRow key={record.student.id} className="group hover:bg-primary/[0.02] border-primary/5 transition-all duration-200">
                                            <TableCell className="text-center py-4 px-6 font-bold text-muted-foreground/60 text-xs">
                                                {(pageRecap - 1) * (limitRecap === "all" ? filteredRecap.length : parseInt(limitRecap)) + index + 1}
                                            </TableCell>
                                            <TableCell className="font-bold">{record.student?.name || "-"}</TableCell>
                                            <TableCell>{record.student?.rombel?.name || "-"}</TableCell>
                                            <TableCell className="text-center font-semibold text-emerald-600">{record.present}</TableCell>
                                            <TableCell className="text-center font-semibold text-orange-600">{record.late}</TableCell>
                                            <TableCell className="text-center font-semibold text-blue-600">{record.sakit}</TableCell>
                                            <TableCell className="text-center font-semibold text-yellow-600">{record.izin}</TableCell>
                                            <TableCell className="text-center font-semibold text-rose-600">{record.alpa}</TableCell>
                                            <TableCell className="text-center">
                                                <Badge className={cn(
                                                    "rounded-full px-3 font-bold",
                                                    record.percentage >= 80 ? "bg-emerald-50 text-emerald-700" :
                                                    record.percentage >= 60 ? "bg-yellow-50 text-yellow-700" :
                                                    "bg-rose-50 text-rose-700"
                                                )}>
                                                    {record.percentage.toFixed(1)}%
                                                </Badge>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                        </div>
                    </div>

                    {filteredRecap.length > 0 && (
                        <div className="flex items-center justify-between mt-4">
                            <div className="flex items-center gap-2">
                                <p className="text-sm text-muted-foreground">Tampilkan</p>
                                <Select value={limitRecap} onValueChange={setLimitRecap}>
                                    <SelectTrigger className="w-[80px] h-8 rounded-lg text-sm">
                                        <SelectValue placeholder="10" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="10">10</SelectItem>
                                        <SelectItem value="20">20</SelectItem>
                                        <SelectItem value="50">50</SelectItem>
                                        <SelectItem value="100">100</SelectItem>
                                        <SelectItem value="all">Semua</SelectItem>
                                    </SelectContent>
                                </Select>
                                <p className="text-sm text-muted-foreground">data</p>
                            </div>

                            {limitRecap !== "all" && totalRecapPages > 1 && (
                                <div className="flex items-center gap-2">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="h-8 w-8 p-0 rounded-lg"
                                        disabled={pageRecap === 1}
                                        onClick={() => setPageRecap(prev => Math.max(1, prev - 1))}
                                    >
                                        &lt;
                                    </Button>
                                    <span className="text-sm font-medium mx-2">
                                        Halaman {pageRecap} dari {totalRecapPages}
                                    </span>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="h-8 w-8 p-0 rounded-lg"
                                        disabled={pageRecap === totalRecapPages}
                                        onClick={() => setPageRecap(prev => Math.min(totalRecapPages, prev + 1))}
                                    >
                                        &gt;
                                    </Button>
                                </div>
                            )}
                        </div>
                    )}
                </TabsContent>
            </Tabs>
            {/* Print Template - Ultra Robust (Portrait) */}
            <div id="attendance-print-template" className="hidden print:block bg-white p-12 overflow-visible font-sans">
                {/* Header Sekolah - Simplified */}
                <div className="flex items-center gap-8 border-b-[4px] border-slate-900 pb-6 mb-8 relative">
                    {schoolProfile?.logo && (
                        <div className="p-1 bg-white">
                            <img src={schoolProfile.logo} alt="Logo" className="w-24 h-24 object-contain" />
                        </div>
                    )}
                    <div className="flex-1">
                        <h1 className="text-4xl font-black uppercase tracking-tighter text-slate-900 leading-none mb-3">{schoolProfile?.name || "NAMA SEKOLAH"}</h1>
                        <h2 className="text-2xl font-black uppercase tracking-[0.2em] text-slate-700 leading-none">
                            LAPORAN ABSENSI {activeTab === 'daily' ? 'HARIAN' : activeTab === 'lesson' ? 'KBM PER JAM' : 'REKAPITULASI'}
                        </h2>
                    </div>
                </div>

                <div className="flex justify-between items-end mb-8">
                    <div>
                        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Rombongan Belajar</p>
                        <p className="text-lg font-black text-slate-900 uppercase">
                            {rombelId === 'all' ? 'Seluruh Kelas' : rombels.find(r => r.id === rombelId)?.name}
                        </p>
                    </div>
                    <div className="text-right">
                        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Tanggal Laporan</p>
                        <p className="text-lg font-black text-slate-900">
                            {isMounted ? format(new Date(date), "EEEE, dd MMMM yyyy", { locale: id }) : "-"}
                        </p>
                    </div>
                </div>

                {/* Content Render Berdasarkan Tab Aktif */}
                <div className="mb-12 shadow-sm rounded-2xl overflow-hidden border-2 border-slate-900">
                    <div className="bg-slate-900 text-white p-4 flex justify-between items-center">
                        <h3 className="text-sm font-black uppercase tracking-widest">
                            {activeTab === 'daily' ? 'Data Absensi Harian' : activeTab === 'lesson' ? 'Data Absensi Per Jam Pelajaran' : 'Data Rekapitulasi Kehadiran'}
                        </h3>
                        <span className="text-[10px] font-bold opacity-70 uppercase">SI-AKADEMIK</span>
                    </div>
                    
                    <table className="w-full border-collapse">
                        {activeTab === 'daily' ? (
                            <>
                                <thead>
                                    <tr className="bg-slate-100">
                                        <th className="border-b-2 border-r-2 border-slate-900 p-3 text-[10px] font-black text-slate-900 w-12 text-center uppercase">#</th>
                                        <th className="border-b-2 border-r-2 border-slate-900 p-3 text-[10px] font-black text-slate-900 uppercase text-left">Nama Siswa</th>
                                        <th className="border-b-2 border-r-2 border-slate-900 p-3 text-[10px] font-black text-slate-900 uppercase text-center w-24">Rombel</th>
                                        <th className="border-b-2 border-r-2 border-slate-900 p-3 text-[10px] font-black text-slate-900 uppercase text-center w-20">Masuk</th>
                                        <th className="border-b-2 border-r-2 border-slate-900 p-3 text-[10px] font-black text-slate-900 uppercase text-center w-20">Pulang</th>
                                        <th className="border-b-2 border-slate-900 p-3 text-[10px] font-black text-slate-900 uppercase text-center w-24">Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredDaily.map((r: any, idx: number) => (
                                        <tr key={r.id} className={idx % 2 === 0 ? "bg-white" : "bg-slate-50/50"}>
                                            <td className="border-r-2 border-b border-slate-900 p-2 text-[10px] text-center font-bold">{idx + 1}</td>
                                            <td className="border-r-2 border-b border-slate-900 p-2 text-[10px] font-bold uppercase">{r.student?.name}</td>
                                            <td className="border-r-2 border-b border-slate-900 p-2 text-[10px] text-center font-black uppercase">{r.student?.rombel?.name}</td>
                                            <td className="border-r-2 border-b border-slate-900 p-2 text-[10px] text-center font-mono">
                                                {r.checkIn ? format(new Date(r.checkIn), "HH:mm") : "-"}
                                            </td>
                                            <td className="border-r-2 border-b border-slate-900 p-2 text-[10px] text-center font-mono">
                                                {r.checkOut ? format(new Date(r.checkOut), "HH:mm") : "-"}
                                            </td>
                                            <td className="border-b border-slate-900 p-2 text-center text-[10px] font-black uppercase">{r.status}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </>
                        ) : activeTab === 'lesson' ? (
                            <>
                                <thead>
                                    <tr className="bg-slate-100">
                                        <th className="border-b-2 border-r-2 border-slate-900 p-3 text-[10px] font-black text-slate-900 w-12 text-center uppercase">#</th>
                                        <th className="border-b-2 border-r-2 border-slate-900 p-3 text-[10px] font-black text-slate-900 uppercase text-left">Nama Siswa</th>
                                        <th className="border-b-2 border-r-2 border-slate-900 p-3 text-[10px] font-black text-slate-900 uppercase text-left">Mata Pelajaran</th>
                                        <th className="border-b-2 border-r-2 border-slate-900 p-3 text-[10px] font-black text-slate-900 uppercase text-center w-16">Jam</th>
                                        <th className="border-b-2 border-slate-900 p-3 text-[10px] font-black text-slate-900 uppercase text-center w-24">Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredLessons.map((r: any, idx: number) => (
                                        <tr key={r.id} className={idx % 2 === 0 ? "bg-white" : "bg-slate-50/50"}>
                                            <td className="border-r-2 border-b border-slate-900 p-2 text-[10px] text-center font-bold">{idx + 1}</td>
                                            <td className="border-r-2 border-b border-slate-900 p-2 text-[10px] font-bold uppercase">{r.student?.name}</td>
                                            <td className="border-r-2 border-b border-slate-900 p-2 text-[10px] font-bold uppercase">
                                                {r.schedule?.subject?.name} <br/>
                                                <span className="text-[8px] text-slate-500 font-normal italic">Guru: {r.schedule?.teacher?.name}</span>
                                            </td>
                                            <td className="border-r-2 border-b border-slate-900 p-2 text-[10px] text-center font-mono">
                                                {r.createdAt ? format(new Date(r.createdAt), "HH:mm") : "-"}
                                            </td>
                                            <td className="border-b border-slate-900 p-2 text-center text-[10px] font-black uppercase">{r.status || 'ABSENT'}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </>
                        ) : (
                            <>
                                <thead>
                                    <tr className="bg-slate-100">
                                        <th className="border-b-2 border-r-2 border-slate-900 p-3 text-[10px] font-black text-slate-900 w-12 text-center uppercase">#</th>
                                        <th className="border-b-2 border-r-2 border-slate-900 p-3 text-[10px] font-black text-slate-900 uppercase text-left">Nama Siswa</th>
                                        <th className="border-b-2 border-r-2 border-slate-900 p-3 text-[10px] font-black text-slate-900 uppercase text-center w-12">H</th>
                                        <th className="border-b-2 border-r-2 border-slate-900 p-3 text-[10px] font-black text-slate-900 uppercase text-center w-12">T</th>
                                        <th className="border-b-2 border-r-2 border-slate-900 p-3 text-[10px] font-black text-slate-900 uppercase text-center w-12">S</th>
                                        <th className="border-b-2 border-r-2 border-slate-900 p-3 text-[10px] font-black text-slate-900 uppercase text-center w-12">I</th>
                                        <th className="border-b-2 border-r-2 border-slate-900 p-3 text-[10px] font-black text-slate-900 uppercase text-center w-12">A</th>
                                        <th className="border-b-2 border-slate-900 p-3 text-[10px] font-black text-slate-900 uppercase text-center w-24">%</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredRecap.map((r: any, idx: number) => (
                                        <tr key={r.student.id} className={idx % 2 === 0 ? "bg-white" : "bg-slate-50/50"}>
                                            <td className="border-r-2 border-b border-slate-900 p-2 text-[10px] text-center font-bold">{idx + 1}</td>
                                            <td className="border-r-2 border-b border-slate-900 p-2 text-[10px] font-bold uppercase">{r.student?.name}</td>
                                            <td className="border-r-2 border-b border-slate-900 p-2 text-[10px] text-center font-black text-emerald-600">{r.present}</td>
                                            <td className="border-r-2 border-b border-slate-900 p-2 text-[10px] text-center font-black text-orange-600">{r.late}</td>
                                            <td className="border-r-2 border-b border-slate-900 p-2 text-[10px] text-center font-black text-blue-600">{r.sakit}</td>
                                            <td className="border-r-2 border-b border-slate-900 p-2 text-[10px] text-center font-black text-yellow-600">{r.izin}</td>
                                            <td className="border-r-2 border-b border-slate-900 p-2 text-[10px] text-center font-black text-rose-600">{r.alpa}</td>
                                            <td className="border-b border-slate-900 p-2 text-center text-[10px] font-black">{r.percentage.toFixed(1)}%</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </>
                        )}
                    </table>
                </div>

                {/* Footer TTD */}
                <div className="mt-24 grid grid-cols-2 gap-32">
                    <div className="text-center">
                        <p className="text-[12px] font-black text-slate-900 uppercase tracking-widest mb-24">Mengetahui,<br/>Kepala Sekolah</p>
                        <div className="w-64 border-b-2 border-slate-900 mx-auto mb-2"></div>
                        <p className="text-[11px] font-black text-slate-900 tracking-widest uppercase">NIP. ........................................</p>
                    </div>
                    <div className="text-center">
                        <p className="text-[12px] font-black text-slate-900 uppercase tracking-widest mb-24">
                            {schoolProfile?.city || "Kota"}, {isMounted ? format(new Date(), "dd MMMM yyyy", { locale: id }) : ""}<br/>
                            Bagian Kesiswaan
                        </p>
                        <div className="w-64 border-b-2 border-slate-900 mx-auto mb-2"></div>
                        <p className="text-[11px] font-black text-slate-900 tracking-widest uppercase">NIP. ........................................</p>
                    </div>
                </div>

                <div className="mt-20 pt-8 border-t border-slate-200 flex justify-between items-center text-[9px] text-slate-400 italic">
                    <span>Laporan absensi dicetak secara otomatis oleh {schoolProfile?.name}</span>
                    <span>{isMounted ? new Date().toLocaleString('id-ID') : ""}</span>
                </div>
            </div>

            <style jsx global>{`
                @media print {
                    html, body {
                        height: auto !important;
                        overflow: visible !important;
                        background: white !important;
                        margin: 0 !important;
                        padding: 0 !important;
                    }

                    nav, aside, header, footer, 
                    .sidebar, .topbar, .no-print, 
                    button, .tabs-list, [role="tablist"] {
                        display: none !important;
                        height: 0 !important;
                        overflow: hidden !important;
                    }

                    div, main, section, article {
                        background: transparent !important;
                        border: none !important;
                        box-shadow: none !important;
                        overflow: visible !important;
                    }

                    #attendance-print-template {
                        display: block !important;
                        visibility: visible !important;
                        position: absolute !important;
                        top: 0 !important;
                        left: 0 !important;
                        width: 100% !important;
                        z-index: 9999999 !important;
                        background: white !important;
                    }

                    #attendance-print-template * {
                        visibility: visible !important;
                    }

                    @page {
                        size: A4 portrait;
                        margin: 1cm;
                    }

                    table {
                        border-collapse: collapse !important;
                        width: 100% !important;
                    }
                    th, td {
                        border: 1px solid black !important;
                        color: black !important;
                    }
                }
            `}</style>
        </div>
    )
}
