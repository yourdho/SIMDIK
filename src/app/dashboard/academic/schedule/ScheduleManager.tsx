"use client"

import { useState, useMemo, useEffect, Fragment } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"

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
    Edit2,
    Loader2,
    UserPlus
} from "lucide-react"

import { Checkbox } from "@/components/ui/checkbox"
import { ScheduleForm } from "./ScheduleForm"
import { deleteSchedule, getScheduleDetails, bulkDeleteSchedules, bulkCopySchedules, updateSubstituteRequestStatusAdmin, assignSubstituteAdmin } from "./actions"
import { toast } from "sonner"
import { Copy } from "lucide-react"


import { useSession } from "next-auth/react"
import { useRouter, usePathname, useSearchParams } from "next/navigation"
import { Input } from "@/components/ui/input"

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from "@/components/ui/dialog"
import { Progress } from "@/components/ui/progress"
import { 
    Info, UserCheck, UserMinus, AlertCircle, 
    Check, ChevronsUpDown 
} from "lucide-react"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover"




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
    schoolProfile,
    searchParams,
    substituteRequests
}: {
    initialSchedules: any[]
    rombels: any[]
    subjects: any[]
    teachers: any[]
    defaultTeacherId?: string
    schoolProfile?: any
    searchParams: any
    substituteRequests?: any[]
}) {
    const router = useRouter()
    const pathname = usePathname()
    const currentParams = useSearchParams()

    const { data: session, status: sessionStatus } = useSession()
    const isGuru = (session?.user as any)?.role === 'GURU'



    const initialTeacherId = useMemo(() => {
        if (!isGuru) return "all"
        if (defaultTeacherId) return defaultTeacherId
        if (sessionStatus === 'authenticated' && teachers?.length > 0) {
            const foundById = teachers.find(t => t.userId === session?.user?.id)
            if (foundById) return foundById.id
            
            const sessionName = session?.user?.name?.trim()
            if (sessionName) {
                const foundByName = teachers.find(t => t.name.includes(sessionName))
                if (foundByName) return foundByName.id
            }
        }
        return "all"
    }, [isGuru, defaultTeacherId, sessionStatus, session, teachers])


    const dayOfWeek = currentParams.get('day') || (new Date().getDay() === 0 ? 7 : new Date().getDay()).toString()
    const rombelId = currentParams.get('rombelId') || "all"
    const teacherId = currentParams.get('teacherId') || initialTeacherId
    const [searchTerm, setSearchTerm] = useState("")
    const [searchFilterRombel, setSearchFilterRombel] = useState("")
    const [searchFilterTeacher, setSearchFilterTeacher] = useState("")
    const [activeIndexFilterRombel, setActiveIndexFilterRombel] = useState(0)
    const [activeIndexFilterTeacher, setActiveIndexFilterTeacher] = useState(0)



    function updateParams(newParams: Record<string, string | null>) {
        const params = new URLSearchParams(currentParams.toString())
        Object.entries(newParams).forEach(([key, value]) => {
            if (value === null || value === 'all') params.delete(key)
            else params.set(key, value)
        })
        router.push(`${pathname}?${params.toString()}`)
    }

    const [loading, setLoading] = useState(false)

    const [selectedScheduleId, setSelectedScheduleId] = useState<string | null>(null)
    const [details, setDetails] = useState<any>(null)
    const [detailsLoading, setDetailsLoading] = useState(false)
    const [isDialogOpen, setIsDialogOpen] = useState(false)
    const [isMounted, setIsMounted] = useState(false)
    const [editDialogOpen, setEditDialogOpen] = useState(false)
    const [selectedSchedule, setSelectedSchedule] = useState<any>(null)
    const [selectedIds, setSelectedIds] = useState<string[]>([])
    const [isBulkDeleting, setIsBulkDeleting] = useState(false)
    const [copyDialogOpen, setCopyDialogOpen] = useState(false)
    const [targetRombelIds, setTargetRombelIds] = useState<string[]>([])
    const [targetDays, setTargetDays] = useState<number[]>([])
    const [includeTeacher, setIncludeTeacher] = useState(true)
    const [isCopying, setIsCopying] = useState(false)
    const [overrideSubstitute, setOverrideSubstitute] = useState<Record<string, string>>({})
    const [assignSubstituteDialogOpen, setAssignSubstituteDialogOpen] = useState(false)
    const [assigningSchedule, setAssigningSchedule] = useState<any>(null)
    const [selectedSubTeacher, setSelectedSubTeacher] = useState("")
    const [isAssigningSub, setIsAssigningSub] = useState(false)

    const handleAssignSubstitute = async () => {
        if (!assigningSchedule || !selectedSubTeacher) {
            toast.error("Pilih guru pengganti terlebih dahulu")
            return
        }
        setIsAssigningSub(true)
        try {
            const res = await assignSubstituteAdmin({
                scheduleId: assigningSchedule.id,
                substituteTeacherId: selectedSubTeacher
            })
            if (res.success) {
                toast.success(res.message)
                setAssignSubstituteDialogOpen(false)
                setSelectedSubTeacher("")
            } else {
                toast.error(res.error)
            }
        } catch (e) {
            toast.error("Terjadi kesalahan sistem")
        } finally {
            setIsAssigningSub(false)
        }
    }
    
    const handleBulkCopy = async () => {
        if (selectedIds.length === 0) return
        if (targetRombelIds.length === 0 && targetDays.length === 0) {
            toast.error("Pilih setidaknya satu target Kelas atau Hari")
            return
        }

        setIsCopying(true)
        try {
            const result = await bulkCopySchedules({
                ids: selectedIds,
                targetRombelIds,
                targetDays,
                includeTeacher
            })
            if (result.success) {
                toast.success(result.message)
                setCopyDialogOpen(false)
                setSelectedIds([])
                setTargetRombelIds([])
                setTargetDays([])
                setIncludeTeacher(true)
            } else {
                toast.error(result.error)
            }
        } catch (error) {
            toast.error("Gagal menyalin jadwal")
        } finally {
            setIsCopying(false)
        }
    }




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
            updateParams({ teacherId: initialTeacherId })
        }

    }, [initialTeacherId, isGuru, teacherId])

    const filteredSchedules = useMemo(() => {
        return initialSchedules.filter(s => {
            const matchesSearch = s.subject.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                s.teacher?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                s.rombel.name.toLowerCase().includes(searchTerm.toLowerCase())
            return matchesSearch
        })
    }, [initialSchedules, searchTerm])


    const groupedByDay = useMemo(() => {
        const groups: Record<number, any[]> = {}
        DAYS.forEach(d => groups[d.value] = [])
        filteredSchedules.forEach(s => {
            if (groups[s.dayOfWeek]) groups[s.dayOfWeek].push(s)
        })
        
        const finalGroups: Record<number, { levelName: string, rombelName: string, schedules: any[] }[]> = {}
        Object.keys(groups).forEach(dayKey => {
            const day = parseInt(dayKey)
            const daySchedules = groups[day]
            
            // Map to hold groups
            const groupsList: { levelName: string, rombelName: string, schedules: any[] }[] = []
            
            // Temporary map to group by rombel
            const rombelMap: Record<string, { levelName: string, schedules: any[] }> = {}
            
            daySchedules.forEach(s => {
                const rName = s.rombel.name
                const lName = (s.rombel as any).Renamedclass?.schoolLevel?.name || "Lainnya"
                if (!rombelMap[rName]) {
                    rombelMap[rName] = { levelName: lName, schedules: [] }
                }
                rombelMap[rName].schedules.push(s)
            })

            Object.keys(rombelMap).forEach(rName => {
                groupsList.push({
                    rombelName: rName,
                    levelName: rombelMap[rName].levelName,
                    schedules: rombelMap[rName].schedules.sort((a, b) => a.startTime.localeCompare(b.startTime))
                })
            })

            // Sort: Level first (SMP then SMK), then Rombel naturally
            finalGroups[day] = groupsList.sort((a, b) => {
                // Priority for SMP
                const aIsSMP = a.levelName.toLowerCase().includes('smp')
                const bIsSMP = b.levelName.toLowerCase().includes('smp')
                
                if (aIsSMP && !bIsSMP) return -1
                if (!aIsSMP && bIsSMP) return 1
                
                // If same level group, sort by level name then rombel name
                const levelCmp = a.levelName.localeCompare(b.levelName)
                if (levelCmp !== 0) return levelCmp
                
                return a.rombelName.localeCompare(b.rombelName, undefined, { numeric: true, sensitivity: 'base' })
            })
        })

        
        return finalGroups
    }, [filteredSchedules])

    const handleDelete = async (id: string) => {
        if (!confirm("Hapus jadwal ini?")) return
        setLoading(true)
        try {
            const result = await deleteSchedule(id)
            if (result.success) {
                toast.success("Jadwal dihapus")
                setSelectedIds(prev => prev.filter(selectedId => selectedId !== id))
            } else {
                toast.error(result.error)
            }
        } catch (error) {
            toast.error("Gagal menghapus")
        } finally {
            setLoading(false)
        }
    }

    const handleBulkDelete = async () => {
        if (selectedIds.length === 0) return
        if (!confirm(`Hapus ${selectedIds.length} jadwal yang terpilih?`)) return
        
        setIsBulkDeleting(true)
        try {
            const result = await bulkDeleteSchedules(selectedIds)
            if (result.success) {
                toast.success(`${selectedIds.length} jadwal berhasil dihapus`)
                setSelectedIds([])
            } else {
                toast.error(result.error)
            }
        } catch (error) {
            toast.error("Gagal menghapus jadwal")
        } finally {
            setIsBulkDeleting(false)
        }
    }

    const toggleSelect = (id: string) => {
        setSelectedIds(prev => 
            prev.includes(id) 
                ? prev.filter(i => i !== id) 
                : [...prev, id]
        )
    }

    const toggleSelectDay = (daySchedules: any[]) => {
        const dayIds = daySchedules.flatMap(g => g.schedules.map((s: any) => s.id))
        const allSelected = dayIds.every(id => selectedIds.includes(id))
        
        if (allSelected) {
            setSelectedIds(prev => prev.filter(id => !dayIds.includes(id)))
        } else {
            setSelectedIds(prev => [...new Set([...prev, ...dayIds])])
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

    const handleUpdateSubstituteStatus = async (id: string, status: 'ACCEPTED' | 'REJECTED') => {
        const newTeacherId = overrideSubstitute[id];
        const res = await updateSubstituteRequestStatusAdmin(id, status, newTeacherId);
        if (res.success) {
            toast.success(res.message);
        } else {
            toast.error(res.error);
        }
    }

    return (
        <Tabs defaultValue="schedule" className="w-full space-y-6">
            {!isGuru && (
                <TabsList className="bg-white/50 backdrop-blur-md p-1 border rounded-2xl shadow-sm h-auto inline-flex">
                    <TabsTrigger value="schedule" className="rounded-xl px-6 py-2.5 font-bold data-[state=active]:bg-primary data-[state=active]:text-white">
                        <CalendarDays className="w-4 h-4 mr-2" />
                        Jadwal Pelajaran
                    </TabsTrigger>
                    <TabsTrigger value="substitute" className="rounded-xl px-6 py-2.5 font-bold data-[state=active]:bg-primary data-[state=active]:text-white relative">
                        <Users className="w-4 h-4 mr-2" />
                        Permintaan Pengganti
                        {substituteRequests?.filter(r => r.status === 'PENDING').length ? (
                            <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white">
                                {substituteRequests.filter(r => r.status === 'PENDING').length}
                            </span>
                        ) : null}
                    </TabsTrigger>
                </TabsList>
            )}

            <TabsContent value="schedule" className="space-y-8 mt-0 outline-none">
                {/* Header & Main Filters */}
                <div className="flex flex-col md:flex-row md:items-center gap-4">
                <div className="flex flex-1 items-center gap-2 bg-white/80 backdrop-blur-md p-1.5 rounded-[1.5rem] border border-slate-200 shadow-sm w-full">
                    <div className="flex flex-1 items-center gap-2 px-3 border-r border-slate-200">
                        <Search size={16} className="text-slate-400" />
                        <Input 
                            placeholder="Cari mata pelajaran, guru, atau rombel..." 
                            className="border-none bg-transparent shadow-none w-full focus-visible:ring-0 text-sm font-bold"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    
                    <Select value={dayOfWeek} onValueChange={(v) => updateParams({ day: v })}>
                        <SelectTrigger className="w-[120px] rounded-xl border-none bg-slate-50 font-bold text-xs h-9 shrink-0">
                            <CalendarDays size={14} className="mr-1.5 text-primary" />
                            <SelectValue placeholder="Hari" />
                        </SelectTrigger>
                        <SelectContent className="rounded-2xl border-none shadow-2xl">
                            <SelectItem value="all">Semua Hari</SelectItem>
                            {DAYS.map(d => (
                                <SelectItem key={d.value} value={d.value.toString()}>{d.label}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    {!isGuru && (
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button
                                    variant="outline"
                                    role="combobox"
                                    className="w-[140px] rounded-xl border-none bg-slate-50 font-bold text-xs h-9 px-3 justify-between"
                                >
                                    <div className="flex items-center gap-1.5 overflow-hidden">
                                        <Users size={14} className="text-primary shrink-0" />
                                        <span className="truncate">
                                            {rombelId === "all" ? "Semua Rombel" : rombels.find(r => r.id === rombelId)?.name || "Rombel"}
                                        </span>
                                    </div>
                                    <ChevronsUpDown className="h-3 w-3 shrink-0 opacity-50" />
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-[200px] p-0 rounded-2xl border-none shadow-2xl overflow-hidden" align="start">
                                <div className="flex items-center border-b px-3 bg-slate-50/50">
                                    <Search className="mr-2 h-3.5 w-3.5 shrink-0 opacity-50" />
                                    <input
                                        className="flex h-9 w-full rounded-md bg-transparent py-2 text-xs outline-none placeholder:text-muted-foreground"
                                        placeholder="Cari rombel..."
                                        value={searchFilterRombel}
                                        onChange={(e) => {
                                            setSearchFilterRombel(e.target.value)
                                            setActiveIndexFilterRombel(0)
                                        }}
                                        onKeyDown={(e) => {
                                            const filtered = rombels.filter(r => r.name.toLowerCase().includes(searchFilterRombel.toLowerCase()))
                                            const allOptions = [{ id: "all", name: "Semua Rombel" }, ...[...filtered].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))]
                                            
                                            if (e.key === "ArrowDown") {
                                                e.preventDefault()
                                                setActiveIndexFilterRombel(prev => (prev + 1) % allOptions.length)
                                            } else if (e.key === "ArrowUp") {
                                                e.preventDefault()
                                                setActiveIndexFilterRombel(prev => (prev - 1 + allOptions.length) % allOptions.length)
                                            } else if (e.key === "Enter") {
                                                e.preventDefault()
                                                if (allOptions[activeIndexFilterRombel]) {
                                                    updateParams({ rombelId: allOptions[activeIndexFilterRombel].id })
                                                    setSearchFilterRombel("")
                                                }
                                            }
                                        }}
                                    />
                                </div>
                                <ScrollArea className="h-[250px]">
                                    <div className="p-1">
                                        {(() => {
                                            const filtered = rombels.filter(r => r.name.toLowerCase().includes(searchFilterRombel.toLowerCase()))
                                            const allOptions = [{ id: "all", name: "Semua Rombel" }, ...[...filtered].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))]
                                            
                                            return allOptions.map((r, index) => (
                                                <div
                                                    key={r.id}
                                                    className={cn(
                                                        "relative flex cursor-default select-none items-center rounded-lg px-2 py-2 text-xs outline-none transition-colors",
                                                        (rombelId === r.id || activeIndexFilterRombel === index) && "bg-primary/5 text-primary font-bold",
                                                        activeIndexFilterRombel === index && "ring-1 ring-primary/20 bg-primary/10"
                                                    )}
                                                    onClick={() => {
                                                        updateParams({ rombelId: r.id })
                                                        setSearchFilterRombel("")
                                                    }}
                                                    onMouseEnter={() => setActiveIndexFilterRombel(index)}
                                                >
                                                    <Check className={cn("mr-2 h-3 w-3", rombelId === r.id ? "opacity-100" : "opacity-0")} />
                                                    {r.name}
                                                </div>
                                            ))
                                        })()}
                                    </div>
                                </ScrollArea>

                            </PopoverContent>
                        </Popover>
                    )}

                    {!isGuru && (
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button
                                    variant="outline"
                                    role="combobox"
                                    className="w-[170px] rounded-xl border-none bg-slate-50 font-bold text-xs h-9 px-3 justify-between"
                                >
                                    <div className="flex items-center gap-1.5 overflow-hidden">
                                        <BookOpen size={14} className="text-primary shrink-0" />
                                        <span className="truncate">
                                            {teacherId === "all" ? "Semua Guru" : teachers.find(t => t.id === teacherId)?.name || "Guru"}
                                        </span>
                                    </div>
                                    <ChevronsUpDown className="h-3 w-3 shrink-0 opacity-50" />
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-[250px] p-0 rounded-2xl border-none shadow-2xl overflow-hidden" align="start">
                                <div className="flex items-center border-b px-3 bg-slate-50/50">
                                    <Search className="mr-2 h-3.5 w-3.5 shrink-0 opacity-50" />
                                    <input
                                        className="flex h-9 w-full rounded-md bg-transparent py-2 text-xs outline-none placeholder:text-muted-foreground"
                                        placeholder="Cari guru..."
                                        value={searchFilterTeacher}
                                        onChange={(e) => {
                                            setSearchFilterTeacher(e.target.value)
                                            setActiveIndexFilterTeacher(0)
                                        }}
                                        onKeyDown={(e) => {
                                            const filtered = teachers.filter(t => t.name.toLowerCase().includes(searchFilterTeacher.toLowerCase()))
                                            const allOptions = [{ id: "all", name: "Semua Guru" }, ...[...filtered].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))]
                                            
                                            if (e.key === "ArrowDown") {
                                                e.preventDefault()
                                                setActiveIndexFilterTeacher(prev => (prev + 1) % allOptions.length)
                                            } else if (e.key === "ArrowUp") {
                                                e.preventDefault()
                                                setActiveIndexFilterTeacher(prev => (prev - 1 + allOptions.length) % allOptions.length)
                                            } else if (e.key === "Enter") {
                                                e.preventDefault()
                                                if (allOptions[activeIndexFilterTeacher]) {
                                                    updateParams({ teacherId: allOptions[activeIndexFilterTeacher].id })
                                                    setSearchFilterTeacher("")
                                                }
                                            }
                                        }}
                                    />
                                </div>
                                <ScrollArea className="h-[250px]">
                                    <div className="p-1">
                                        {(() => {
                                            const filtered = teachers.filter(t => t.name.toLowerCase().includes(searchFilterTeacher.toLowerCase()))
                                            const allOptions = [{ id: "all", name: "Semua Guru" }, ...[...filtered].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))]
                                            
                                            return allOptions.map((t, index) => (
                                                <div
                                                    key={t.id}
                                                    className={cn(
                                                        "relative flex cursor-default select-none items-center rounded-lg px-2 py-2 text-xs outline-none transition-colors",
                                                        (teacherId === t.id || activeIndexFilterTeacher === index) && "bg-primary/5 text-primary font-bold",
                                                        activeIndexFilterTeacher === index && "ring-1 ring-primary/20 bg-primary/10"
                                                    )}
                                                    onClick={() => {
                                                        updateParams({ teacherId: t.id })
                                                        setSearchFilterTeacher("")
                                                    }}
                                                    onMouseEnter={() => setActiveIndexFilterTeacher(index)}
                                                >
                                                    <Check className={cn("mr-2 h-3 w-3", teacherId === t.id ? "opacity-100" : "opacity-0")} />
                                                    {t.name}
                                                </div>
                                            ))
                                        })()}
                                    </div>
                                </ScrollArea>

                            </PopoverContent>
                        </Popover>
                    )}


                    <div className="h-6 w-[1px] bg-slate-200 mx-1 shrink-0" />

                    <Button 
                        variant="ghost" 
                        size="icon" 
                        onClick={handlePrint}
                        className="rounded-xl h-9 w-9 text-slate-600 hover:bg-slate-100 shrink-0"
                    >
                        <Printer size={18} />
                    </Button>

                    {selectedIds.length > 0 && (
                        <>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setCopyDialogOpen(true)}
                                className="rounded-xl px-4 font-bold border-primary text-primary hover:bg-primary/5 animate-in zoom-in duration-300 shrink-0"
                            >
                                <Copy size={14} className="mr-2" />
                                Salin {selectedIds.length}
                            </Button>
                            <Button
                                variant="destructive"
                                size="sm"
                                onClick={handleBulkDelete}
                                disabled={isBulkDeleting}
                                className="rounded-xl px-4 font-bold animate-in zoom-in duration-300 shrink-0"
                            >
                                <Trash2 size={14} className="mr-2" />
                                Hapus {selectedIds.length}
                            </Button>
                        </>
                    )}

                    {!isGuru && (
                        <div className="shrink-0">
                            <ScheduleForm
                                mode="create"
                                rombels={rombels}
                                subjects={subjects}
                                teachers={teachers}
                            />
                        </div>
                    )}
                </div>
            </div>


            {/* List View Render */}
            <div className="space-y-10 pb-10">
                {DAYS.map(day => {
                    const dayGroups = groupedByDay[day.value]
                    if (!dayGroups || dayGroups.length === 0) return null
                    if (rombelId === "all" && dayOfWeek !== "all" && day.value.toString() !== dayOfWeek) return null
                    
                    const totalSchedules = dayGroups.reduce((acc, g) => acc + g.schedules.length, 0)

                    return (
                        <div key={day.value} className="animate-in fade-in slide-in-from-top-4 duration-500">
                            <div className="flex items-center gap-3 mb-4 px-2">
                                <div className="p-2.5 bg-primary/10 text-primary rounded-xl">
                                    <CalendarDays size={20} />
                                </div>
                                <h2 className="text-xl font-black text-slate-900">{day.label}</h2>
                                <Badge variant="secondary" className="rounded-full bg-slate-100 text-slate-500 border-none font-black px-3 py-1">
                                    {totalSchedules} Sesi
                                </Badge>
                            </div>

                            <Card className="rounded-[2rem] border-none shadow-xl shadow-slate-200/50 overflow-hidden bg-white">
                                <Table>
                                    <TableHeader className="bg-slate-50/50">
                                        <TableRow className="hover:bg-transparent border-none">
                                            <TableHead className="w-12 pl-8">
                                                {!isGuru && (
                                                    <Checkbox 
                                                        checked={dayGroups.flatMap(g => g.schedules.map((s: any) => s.id)).every(id => selectedIds.includes(id))}
                                                        onCheckedChange={() => toggleSelectDay(dayGroups)}
                                                        className="border-slate-300 data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                                                    />
                                                )}
                                            </TableHead>
                                            <TableHead className="font-bold py-4">Waktu</TableHead>
                                            <TableHead className="font-bold">Mata Pelajaran</TableHead>
                                            <TableHead className="font-bold">Guru Pengampu</TableHead>
                                            <TableHead className="font-bold">Status</TableHead>
                                            <TableHead className="font-bold">Kehadiran Guru</TableHead>
                                            <TableHead className="font-bold text-right pr-8">Aksi</TableHead>
                                        </TableRow>
                                    </TableHeader>

                                    <TableBody>
                                        {dayGroups.map((group) => (
                                            <Fragment key={group.rombelName}>
                                                <TableRow className="bg-slate-900 hover:bg-slate-800 border-none group">
                                                    <TableCell colSpan={7} className="py-4 pl-8">
                                                        <div className="flex items-center justify-between">
                                                            <div className="flex items-center gap-4">
                                                                {!isGuru && (
                                                                    <Checkbox 
                                                                        checked={group.schedules.every((s: any) => selectedIds.includes(s.id))}
                                                                        onCheckedChange={() => {
                                                                            const classIds = group.schedules.map((s: any) => s.id)
                                                                            const allSelected = classIds.every(id => selectedIds.includes(id))
                                                                            if (allSelected) {
                                                                                setSelectedIds(prev => prev.filter(id => !classIds.includes(id)))
                                                                            } else {
                                                                                setSelectedIds(prev => [...new Set([...prev, ...classIds])])
                                                                            }
                                                                        }}
                                                                        className="border-slate-500 data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                                                                    />
                                                                )}
                                                                <div className="w-1.5 h-10 bg-primary rounded-full shadow-lg shadow-primary/40" />
                                                                <div>
                                                                    <span className="font-black text-lg text-white uppercase tracking-widest block leading-none">KELAS: {group.rombelName}</span>
                                                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.3em] mt-1 block">Rombongan Belajar Terdaftar</span>
                                                                </div>
                                                            </div>
                                                            <div className="flex items-center gap-2 mr-4">
                                                                <Badge className="bg-white/10 text-white border-none font-bold px-3 py-1">
                                                                    {group.schedules.length} Sesi Aktif
                                                                </Badge>
                                                            </div>
                                                        </div>
                                                    </TableCell>
                                                </TableRow>
                                                {group.schedules.map((s) => {
                                                    const status = getStatus(s.startTime, s.endTime, day.value)
                                                    const isSpecial = ["upacara", "shalat", "duha", "zuhur", "dhuhur", "istirahat", "pramuka", "senam"].some(kw => 
                                                        s.subject.name.toLowerCase().includes(kw) || 
                                                        (s.subject.code && s.subject.code.toLowerCase().includes(kw))
                                                    )
                                                    return (
                                                        <TableRow 
                                                            key={s.id} 
                                                            className={cn(
                                                                "group transition-all duration-300 cursor-pointer",
                                                                isSpecial ? "bg-slate-50/80 hover:bg-slate-100/80 border-l-4 border-l-indigo-400" : "hover:bg-primary/5 border-primary/5",
                                                                selectedIds.includes(s.id) && "bg-primary/10 hover:bg-primary/15"
                                                            )}
                                                            onClick={() => handleCellClick(s.id)}
                                                        >

                                                            <TableCell className="pl-8" onClick={(e) => e.stopPropagation()}>
                                                                {!isGuru && (
                                                                    <Checkbox 
                                                                        checked={selectedIds.includes(s.id)}
                                                                        onCheckedChange={() => toggleSelect(s.id)}
                                                                        className="border-slate-300 data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                                                                    />
                                                                )}
                                                            </TableCell>
                                                            <TableCell className="py-5">
                                                                <div className="flex items-center gap-2 font-mono font-bold text-primary">
                                                                    <Clock size={14} />
                                                                    {s.startTime} - {s.endTime}
                                                                </div>
                                                            </TableCell>
                                                            <TableCell>
                                                                <div className="flex flex-col">
                                                                    <span className="font-black text-slate-900 group-hover:text-primary transition-colors">{s.subject.name}</span>
                                                                    <span className="text-[10px] font-bold text-muted-foreground uppercase">{s.subject.code}</span>
                                                                </div>
                                                            </TableCell>
                                                            <TableCell>
                                                                {s.teacher ? (
                                                                    <div className="flex items-center gap-2">
                                                                        <div className="w-8 h-8 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 font-bold text-[10px] border border-indigo-100">
                                                                            {s.teacher.name.split(' ').map((n: string) => n[0]).join('')}
                                                                        </div>
                                                                        <span className="text-sm font-medium">{s.teacher.name}</span>
                                                                    </div>
                                                                ) : <span className="text-xs text-muted-foreground italic">Belum diatur</span>}
                                                            </TableCell>
                                                            <TableCell>
                                                                {status === "ongoing" && <Badge className="bg-emerald-500 text-white border-none text-[9px] font-bold animate-pulse px-3">BERLANGSUNG</Badge>}
                                                                {status === "upcoming" && <Badge variant="secondary" className="bg-slate-100 text-slate-500 border-none text-[9px] font-bold px-3">AKAN DATANG</Badge>}
                                                                {status === "finished" && <Badge variant="outline" className="text-slate-400 border-slate-200 text-[9px] font-bold px-3">SELESAI</Badge>}
                                                            </TableCell>
                                                            <TableCell>
                                                                {s.teacher_lesson_attendance?.length > 0 ? (
                                                                    <div className="flex flex-col gap-1">
                                                                        {s.teacher_lesson_attendance[0].teacherId !== s.teacherId ? (
                                                                            <>
                                                                                <Badge className="bg-orange-500 text-white border-none text-[9px] font-bold px-3 w-fit">GURU PENGGANTI</Badge>
                                                                                <span className="text-[10px] font-bold text-orange-600 italic">
                                                                                    {s.teacher_lesson_attendance[0].teacher.name}
                                                                                </span>
                                                                            </>
                                                                        ) : (
                                                                            <Badge className="bg-blue-500 text-white border-none text-[9px] font-bold px-3 w-fit">GURU MASUK</Badge>
                                                                        )}
                                                                    </div>
                                                                ) : (
                                                                    status === "ongoing" ? (
                                                                        <Badge className="bg-rose-500 text-white border-none text-[9px] font-bold animate-bounce px-3">BELUM MASUK</Badge>
                                                                    ) : (
                                                                        <span className="text-[10px] text-muted-foreground">-</span>
                                                                    )
                                                                )}
                                                            </TableCell>
                                                            <TableCell className="text-right pr-8" onClick={(e) => e.stopPropagation()}>
                                                                {!isGuru && (
                                                                    <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                                        <Button 
                                                                            variant="ghost" 
                                                                            size="icon" 
                                                                            title="Tugaskan Guru Pengganti"
                                                                            className="h-8 w-8 text-amber-500 hover:bg-amber-50 rounded-lg"
                                                                            onClick={() => {
                                                                                setAssigningSchedule(s)
                                                                                setAssignSubstituteDialogOpen(true)
                                                                            }}
                                                                        >
                                                                            <UserPlus size={14} />
                                                                        </Button>
                                                                        <Button 
                                                                            variant="ghost" 
                                                                            size="icon" 
                                                                            className="h-8 w-8 text-primary hover:bg-primary/10 rounded-lg"
                                                                            onClick={() => {
                                                                                setSelectedSchedule(s)
                                                                                setEditDialogOpen(true)
                                                                            }}
                                                                        >
                                                                            <Edit2 size={14} />
                                                                        </Button>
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
                                            </Fragment>
                                        ))}
                                    </TableBody>
                                </Table>
                            </Card>
                        </div>
                    )
                })}
            </div>

            <Dialog open={assignSubstituteDialogOpen} onOpenChange={setAssignSubstituteDialogOpen}>
                <DialogContent className="rounded-[1.5rem] p-6 max-w-sm">
                    <DialogHeader>
                        <DialogTitle className="text-xl font-black text-slate-800">Tugaskan Pengganti</DialogTitle>
                        <DialogDescription className="text-xs text-slate-500">
                            Pilih guru pengganti untuk jadwal ini.
                        </DialogDescription>
                    </DialogHeader>
                    {assigningSchedule && (
                        <div className="space-y-4 py-4">
                            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs font-medium text-slate-600">
                                <div><span className="font-bold text-slate-800">Mapel:</span> {assigningSchedule.subject.name}</div>
                                <div><span className="font-bold text-slate-800">Kelas:</span> {assigningSchedule.rombel.name}</div>
                                <div><span className="font-bold text-slate-800">Guru Utama:</span> {assigningSchedule.teacher?.name}</div>
                                <div><span className="font-bold text-slate-800">Waktu:</span> {assigningSchedule.startTime} - {assigningSchedule.endTime}</div>
                            </div>
                            <div className="space-y-2">
                                <Label className="text-xs font-bold text-slate-700">Pilih Guru Pengganti</Label>
                                <Select value={selectedSubTeacher} onValueChange={setSelectedSubTeacher}>
                                    <SelectTrigger className="w-full h-10 rounded-xl bg-slate-50 border-slate-200">
                                        <SelectValue placeholder="Pilih guru..." />
                                    </SelectTrigger>
                                    <SelectContent className="max-h-[200px]">
                                        {teachers.filter(t => t.id !== assigningSchedule.teacherId).map(t => (
                                            <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                    )}
                    <div className="flex justify-end gap-2 pt-2">
                        <Button variant="ghost" className="rounded-xl h-10" onClick={() => setAssignSubstituteDialogOpen(false)}>Batal</Button>
                        <Button 
                            onClick={handleAssignSubstitute}
                            disabled={!selectedSubTeacher || isAssigningSub}
                            className="rounded-xl h-10 bg-primary hover:bg-primary/90 text-white shadow-md"
                        >
                            {isAssigningSub && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                            Tugaskan
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>

            <ScheduleForm 
                mode="edit"
                open={editDialogOpen}
                onOpenChange={setEditDialogOpen}
                initialData={selectedSchedule}
                rombels={rombels}
                subjects={subjects}
                teachers={teachers}
            />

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
                                                <p className="text-sm font-black text-slate-900">
                                                    {details.schedule.teacher_lesson_attendance.length > 0 
                                                        ? details.schedule.teacher_lesson_attendance[0].teacher.name
                                                        : (details.schedule.teacher?.name || "Belum diatur")}
                                                </p>
                                                <p className="text-[10px] font-bold text-slate-500">
                                                    {details.schedule.teacher_lesson_attendance.length > 0 
                                                        ? `Masuk pada ${new Date(details.schedule.teacher_lesson_attendance[0].checkIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                                                        : "Belum melakukan absen kelas"}
                                                </p>
                                            </div>
                                        </div>
                                        {details.schedule.teacher_lesson_attendance.length > 0 ? (
                                            details.schedule.teacher_lesson_attendance[0].teacherId !== details.schedule.teacherId ? (
                                                <Badge className="bg-orange-500 text-white border-none text-[8px] font-bold">PENGGANTI</Badge>
                                            ) : (
                                                <Badge className="bg-blue-500 text-white border-none text-[8px] font-bold">MASUK</Badge>
                                            )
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
            
            <Dialog open={copyDialogOpen} onOpenChange={setCopyDialogOpen}>
                <DialogContent className="sm:max-w-[600px] rounded-[2rem] border-none shadow-2xl p-0 overflow-hidden">
                    <DialogHeader className="p-8 bg-primary text-white">
                        <DialogTitle className="text-2xl font-black">Salin Jadwal</DialogTitle>
                        <DialogDescription className="text-primary-foreground/70 font-medium">
                            Gandakan {selectedIds.length} jadwal yang dipilih ke hari atau kelas lain
                        </DialogDescription>
                    </DialogHeader>
                    
                    <div className="p-8 space-y-8">
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <h4 className="font-black text-slate-900 uppercase tracking-widest text-xs">Pilih Hari Target</h4>
                                <Button 
                                    variant="ghost" 
                                    size="sm" 
                                    onClick={() => setTargetDays(targetDays.length === DAYS.length ? [] : DAYS.map(d => d.value))}
                                    className="text-[10px] font-bold h-7"
                                >
                                    {targetDays.length === DAYS.length ? "Hapus Semua" : "Pilih Semua"}
                                </Button>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {DAYS.map(day => (
                                    <Badge
                                        key={day.value}
                                        onClick={() => setTargetDays(prev => prev.includes(day.value) ? prev.filter(v => v !== day.value) : [...prev, day.value])}
                                        className={cn(
                                            "cursor-pointer px-4 py-2 rounded-xl border-2 transition-all",
                                            targetDays.includes(day.value) 
                                                ? "bg-primary text-white border-primary" 
                                                : "bg-white text-slate-400 border-slate-100 hover:border-primary/30"
                                        )}
                                    >
                                        {day.label}
                                    </Badge>
                                ))}
                            </div>
                        </div>

                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <h4 className="font-black text-slate-900 uppercase tracking-widest text-xs">Pilih Rombel Target</h4>
                                <Button 
                                    variant="ghost" 
                                    size="sm" 
                                    onClick={() => setTargetRombelIds(targetRombelIds.length === rombels.length ? [] : rombels.map(r => r.id))}
                                    className="text-[10px] font-bold h-7"
                                >
                                    {targetRombelIds.length === rombels.length ? "Hapus Semua" : "Pilih Semua"}
                                </Button>
                            </div>
                            <ScrollArea className="h-[200px] pr-4">
                                <div className="grid grid-cols-2 gap-2">
                                    {rombels.map(rombel => (
                                        <div 
                                            key={rombel.id}
                                            onClick={() => setTargetRombelIds(prev => prev.includes(rombel.id) ? prev.filter(id => id !== rombel.id) : [...prev, rombel.id])}
                                            className={cn(
                                                "flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all",
                                                targetRombelIds.includes(rombel.id)
                                                    ? "border-primary bg-primary/5"
                                                    : "border-slate-50 hover:border-slate-200"
                                            )}
                                        >
                                            <Checkbox checked={targetRombelIds.includes(rombel.id)} />
                                            <span className={cn("text-sm font-bold", targetRombelIds.includes(rombel.id) ? "text-primary" : "text-slate-600")}>
                                                {rombel.name}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </ScrollArea>
                        </div>

                        <div className="p-4 bg-slate-50 rounded-3xl flex items-center justify-between">
                            <div className="space-y-0.5">
                                <Label className="text-sm font-black text-slate-900">Sertakan Guru Pengampu</Label>
                                <p className="text-[10px] text-slate-500 font-medium">Salin pengajar asli ke target baru</p>
                            </div>
                            <Switch 
                                checked={includeTeacher} 
                                onCheckedChange={setIncludeTeacher}
                                className="data-[state=checked]:bg-primary"
                            />
                        </div>

                        <div className="pt-4 flex justify-end gap-3">
                            <Button variant="ghost" onClick={() => setCopyDialogOpen(false)} className="rounded-xl">Batal</Button>
                            <Button 
                                onClick={handleBulkCopy} 
                                disabled={isCopying || (targetRombelIds.length === 0 && targetDays.length === 0)}
                                className="rounded-xl px-8 font-black shadow-lg shadow-primary/20"
                            >
                                {isCopying && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Salin Sekarang
                            </Button>
                        </div>

                    </div>
                </DialogContent>
            </Dialog>


            {/* Print Template (Hidden by default) */}
            <div id="schedule-print-template" className="hidden print:block bg-white p-4 overflow-visible font-sans">
                {/* Header Sekolah */}
                <div className="flex items-center gap-4 border-b-[3px] border-slate-900 pb-2 mb-4 relative">
                    {schoolProfile?.logo && (
                        <div className="p-0.5 bg-white">
                            <img src={schoolProfile.logo} alt="Logo" className="w-14 h-14 object-contain" />
                        </div>
                    )}
                    <div className="flex-1">
                        <h1 className="text-xl font-black uppercase tracking-tighter text-slate-900 leading-tight">{schoolProfile?.name || "NAMA SEKOLAH"}</h1>
                        <h2 className="text-sm font-bold uppercase tracking-[0.2em] text-slate-700 leading-none">JADWAL PELAJARAN</h2>
                    </div>
                </div>


                <div className="text-center mb-4">
                    <div className="inline-block px-4 py-1.5 bg-slate-900 text-white rounded-lg">
                        <p className="text-xs font-black uppercase tracking-widest">
                            {rombelId !== "all" ? `ROMBEL: ${rombels.find(r => r.id === rombelId)?.name}` : "SELURUH ROMBONGAN BELAJAR"}
                        </p>
                    </div>
                </div>

                {/* Content Render - Daftar Jadwal */}
                {DAYS.map(day => {
                    const daySchedules = groupedByDay[day.value]
                    if (!daySchedules || daySchedules.length === 0) return null

                    return (
                        <div key={day.value} className="mb-6 break-inside-avoid border-2 border-slate-900">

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
                                        <th className="border-b-2 border-slate-900 p-4 text-[10px] font-black text-slate-900 uppercase tracking-tighter text-center">STATUS</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {daySchedules.map((group) => (
                                        <Fragment key={group.rombelName}>
                                            <tr className="bg-slate-200/50">
                                                <td colSpan={4} className="border-b border-slate-900 p-2 text-[10px] font-black text-slate-900 uppercase tracking-[0.2em] text-center">
                                                    ROMBEL: {group.rombelName}
                                                </td>
                                            </tr>
                                            {group.schedules.map((s, idx) => (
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
                                        </Fragment>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )
                })}


                {/* Footer TTD */}
                <div className="mt-12 grid grid-cols-2 gap-16">
                    <div className="text-center">
                        <p className="text-[11px] font-black text-slate-900 uppercase tracking-widest mb-12">Mengetahui,<br/>Kepala Sekolah</p>
                        <div className="w-48 border-b-2 border-slate-900 mx-auto mb-2"></div>
                        <p className="text-[10px] font-black text-slate-900 tracking-widest uppercase">NIP. ........................................</p>
                    </div>
                    <div className="text-center">
                        <p className="text-[11px] font-black text-slate-900 uppercase tracking-widest mb-12">
                            {schoolProfile?.city || "Kota"}, {isMounted ? new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : ""}<br/>
                            Petugas Kurikulum
                        </p>
                        <div className="w-48 border-b-2 border-slate-900 mx-auto mb-2"></div>
                        <p className="text-[10px] font-black text-slate-900 tracking-widest uppercase">NIP. ........................................</p>
                    </div>
                </div>


                <div className="mt-20 pt-8 border-t border-slate-200 flex justify-between items-center text-[9px] text-slate-400 italic">
                    <span>Dicetak secara otomatis oleh Sistem Informasi Akademik {schoolProfile?.name}</span>
                    <span>Halaman 1 dari 1 | {isMounted ? new Date().toLocaleString('id-ID') : ""}</span>
                </div>
            </div>

            </TabsContent>

            {!isGuru && (
                <TabsContent value="substitute" className="mt-0 outline-none animate-in fade-in zoom-in-95 duration-500">
                    <Card className="rounded-[2rem] border-none shadow-xl shadow-slate-200/50 overflow-hidden bg-white/60 backdrop-blur-xl">
                        <div className="p-8 border-b border-slate-100 bg-white/50">
                            <h2 className="text-xl font-black text-slate-800 flex items-center gap-2">
                                <Users className="text-primary h-6 w-6" />
                                Kelola Permintaan Guru Pengganti
                            </h2>
                            <p className="text-xs text-slate-500 font-medium mt-1">
                                Setujui atau batalkan permintaan guru pengganti untuk jadwal kelas hari ini.
                            </p>
                        </div>
                        <CardContent className="p-0">
                            {substituteRequests && substituteRequests.length > 0 ? (
                                <div className="divide-y divide-slate-100">
                                    {substituteRequests.map((req, i) => (
                                        <div key={req.id} className={cn("p-6 flex flex-col md:flex-row gap-6 hover:bg-slate-50/50 transition-colors", i % 2 === 0 ? "bg-transparent" : "bg-slate-50/30")}>
                                            <div className="flex-1 space-y-3">
                                                <div className="flex items-center gap-2">
                                                    <Badge variant={req.status === 'ACCEPTED' ? 'default' : req.status === 'REJECTED' ? 'destructive' : 'secondary'} className="rounded-md font-black text-[10px] tracking-widest uppercase">
                                                        {req.status === 'PENDING' ? 'MENUNGGU' : req.status === 'ACCEPTED' ? 'DISETUJUI' : 'DITOLAK'}
                                                    </Badge>
                                                    <span className="text-xs font-bold text-slate-400">
                                                        {new Date(req.date).toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                                                    </span>
                                                </div>
                                                
                                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-white rounded-xl p-4 border border-slate-100 shadow-sm">
                                                    <div>
                                                        <p className="text-[10px] uppercase font-bold text-slate-400 mb-1">Guru Utama</p>
                                                        <p className="text-sm font-black text-slate-700">{req.originalTeacher?.name}</p>
                                                    </div>
                                                    <div>
                                                        <p className="text-[10px] uppercase font-bold text-slate-400 mb-1">Guru Pengganti</p>
                                                        {req.status === 'PENDING' ? (
                                                            <Select 
                                                                defaultValue={req.substituteTeacherId} 
                                                                onValueChange={(val) => {
                                                                    setOverrideSubstitute(prev => ({...prev, [req.id]: val}))
                                                                }}
                                                            >
                                                                <SelectTrigger className="h-8 w-full text-xs font-black text-primary border-primary/20 bg-primary/5 rounded-lg truncate px-2">
                                                                    <div className="truncate text-left w-[120px]"><SelectValue /></div>
                                                                </SelectTrigger>
                                                                <SelectContent className="max-h-[200px]">
                                                                    {teachers.map(t => (
                                                                        <SelectItem key={t.id} value={t.id} className="text-xs">{t.name}</SelectItem>
                                                                    ))}
                                                                </SelectContent>
                                                            </Select>
                                                        ) : (
                                                            <p className="text-sm font-black text-primary truncate">{req.substituteTeacher?.name}</p>
                                                        )}
                                                    </div>
                                                    <div>
                                                        <p className="text-[10px] uppercase font-bold text-slate-400 mb-1">Mapel</p>
                                                        <p className="text-sm font-bold text-slate-600">{req.schedule?.subject?.name}</p>
                                                    </div>
                                                    <div>
                                                        <p className="text-[10px] uppercase font-bold text-slate-400 mb-1">Kelas / Waktu</p>
                                                        <p className="text-sm font-bold text-slate-600">{req.schedule?.rombel?.name} ({req.schedule?.startTime} - {req.schedule?.endTime})</p>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex items-center justify-end gap-2 md:border-l md:pl-6 md:ml-2">
                                                {req.status === 'PENDING' ? (
                                                    <>
                                                        <Button 
                                                            variant="outline" 
                                                            onClick={() => handleUpdateSubstituteStatus(req.id, 'REJECTED')}
                                                            className="rounded-xl h-10 border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 font-bold"
                                                        >
                                                            <X className="w-4 h-4 mr-1.5" /> Batalkan
                                                        </Button>
                                                        <Button 
                                                            onClick={() => handleUpdateSubstituteStatus(req.id, 'ACCEPTED')}
                                                            className="rounded-xl h-10 bg-green-500 hover:bg-green-600 text-white font-bold shadow-md shadow-green-500/20"
                                                        >
                                                            <Check className="w-4 h-4 mr-1.5" /> Setujui
                                                        </Button>
                                                    </>
                                                ) : (
                                                    <div className="text-xs font-bold text-slate-400 bg-slate-100 px-4 py-2 rounded-xl">
                                                        Telah diproses
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="p-12 text-center flex flex-col items-center">
                                    <div className="h-16 w-16 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mb-4">
                                        <Users className="w-8 h-8" />
                                    </div>
                                    <h3 className="text-lg font-bold text-slate-700 mb-1">Belum Ada Permintaan</h3>
                                    <p className="text-sm text-slate-500">Saat ini tidak ada permintaan guru pengganti yang perlu dikelola.</p>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>
            )}

            <style dangerouslySetInnerHTML={{ __html: `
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
                        padding: 1cm !important;
                    }

                    #schedule-print-template * {
                        visibility: visible !important;
                        -webkit-print-color-adjust: exact !important;
                        print-color-adjust: exact !important;
                    }
                    
                    /* Khusus untuk elemen Flex/Grid di dalam template agar tetap berfungsi */
                    #schedule-print-template .flex { display: flex !important; }
                    #schedule-print-template .grid { display: grid !important; }
                    #schedule-print-template .inline-block { display: inline-block !important; }
                    #schedule-print-template table { display: table !important; }
                    #schedule-print-template thead { display: table-header-group !important; }
                    #schedule-print-template tbody { display: table-row-group !important; }
                    #schedule-print-template tr { display: table-row !important; }
                    #schedule-print-template td, #schedule-print-template th { display: table-cell !important; }

                    @page {
                        size: 330mm 215mm;
                        margin: 0.5cm;
                    }

                    /* Border Tabel Wajib Muncul */
                    table {
                        border-collapse: collapse !important;
                        width: 100% !important;
                        border: 2px solid black !important;
                    }
                    th, td {
                        border: 1px solid black !important;
                        padding: 6px 8px !important;
                        color: black !important;
                    }
                    th {
                        background-color: #f1f5f9 !important;
                    }
                }
            ` }} />

        </Tabs>
    )
}
