"use client"

import { useState, useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { ScheduleSchema } from "@/lib/schemas"
import { ScheduleInput, createSchedule, updateSchedule } from "./actions"
import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover"
import { ScrollArea } from "@/components/ui/scroll-area"
import { toast } from "sonner"
import { Plus, Loader2, Edit2, Search, Check, ChevronsUpDown } from "lucide-react"
import { cn } from "@/lib/utils"


interface ScheduleFormProps {
    rombels: any[]
    subjects: any[]
    teachers: any[]
    initialData?: any
    mode?: "create" | "edit"
    open?: boolean
    onOpenChange?: (open: boolean) => void
}

const DAYS = [
    { label: "Senin", value: 1 },
    { label: "Selasa", value: 2 },
    { label: "Rabu", value: 3 },
    { label: "Kamis", value: 4 },
    { label: "Jumat", value: 5 },
    { label: "Sabtu", value: 6 },
    { label: "Minggu", value: 7 },
]

export function ScheduleForm({ 
    rombels, 
    subjects, 
    teachers, 
    initialData, 
    mode = "create",
    open: externalOpen,
    onOpenChange: externalOnOpenChange
}: ScheduleFormProps) {
    const [internalOpen, setInternalOpen] = useState(false)
    const [loading, setLoading] = useState(false)
    const [searchSubject, setSearchSubject] = useState("")
    const [searchTeacher, setSearchTeacher] = useState("")
    const [activeIndexSubject, setActiveIndexSubject] = useState(0)
    const [activeIndexTeacher, setActiveIndexTeacher] = useState(0)



    const open = externalOpen !== undefined ? externalOpen : internalOpen
    const setOpen = (val: boolean) => {
        if (externalOnOpenChange) {
            externalOnOpenChange(val)
        } else {
            setInternalOpen(val)
        }
    }

    const form = useForm<ScheduleInput>({
        resolver: zodResolver(ScheduleSchema),
        defaultValues: {
            rombelId: initialData?.rombelId || "",
            subjectId: initialData?.subjectId || "",
            dayOfWeek: initialData?.dayOfWeek || 1,
            startTime: initialData?.startTime || "07:30",
            endTime: initialData?.endTime || "08:15",
            teacherId: initialData?.teacherId || ""
        },
    })

    useEffect(() => {
        if (open) {
            if (initialData) {
                form.reset({
                    rombelId: initialData.rombelId || "",
                    subjectId: initialData.subjectId || "",
                    dayOfWeek: initialData.dayOfWeek || 1,
                    startTime: initialData.startTime || "07:30",
                    endTime: initialData.endTime || "08:15",
                    teacherId: initialData.teacherId || ""
                })
            } else if (mode === "create") {
                form.reset({
                    rombelId: "",
                    subjectId: "",
                    dayOfWeek: 1,
                    startTime: "07:30",
                    endTime: "08:15",
                    teacherId: ""
                })
            }
        }
    }, [initialData, open, form, mode])

    async function onSubmit(values: ScheduleInput) {
        setLoading(true)
        try {
            const submissionData = {
                ...values,
                teacherId: values.teacherId === "none" || values.teacherId === "" ? null : values.teacherId
            }

            const result = mode === "create"
                ? await createSchedule(submissionData)
                : await updateSchedule(initialData?.id || "", submissionData)

            if (result.success) {
                toast.success(mode === "create" ? "Jadwal berhasil dibuat" : "Jadwal berhasil diupdate")
                setOpen(false)
            } else {
                toast.error(result.error || "Terjadi kesalahan")
            }
        } catch (error) {
            toast.error("Gagal menyimpan jadwal")
        } finally {
            setLoading(false)
        }
    }

    const dialogContent = (
        <DialogContent className="sm:max-w-[500px] rounded-[2rem] border-none shadow-2xl">
            <DialogHeader>
                <DialogTitle className="text-2xl font-black">{mode === "create" ? "Tambah Jadwal Baru" : "Edit Jadwal"}</DialogTitle>
            </DialogHeader>
            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 pt-4">
                    <div className="grid grid-cols-2 gap-4">
                        <FormField
                            control={form.control}
                            name="rombelId"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="font-bold">Rombel</FormLabel>
                                    <Select onValueChange={field.onChange} value={field.value}>
                                        <FormControl>
                                            <SelectTrigger className="rounded-xl h-11">
                                                <SelectValue placeholder="Pilih Rombel" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {rombels.map(r => (
                                                <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="dayOfWeek"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="font-bold">Hari</FormLabel>
                                    <Select onValueChange={(val) => field.onChange(parseInt(val))} value={field.value.toString()}>
                                        <FormControl>
                                            <SelectTrigger className="rounded-xl h-11">
                                                <SelectValue placeholder="Hari" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {DAYS.map(d => (
                                                <SelectItem key={d.value} value={d.value.toString()}>{d.label}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    </div>

                    <FormField
                        control={form.control}
                        name="subjectId"
                        render={({ field }) => (
                            <FormItem className="flex flex-col">
                                <FormLabel className="font-bold">Mata Pelajaran</FormLabel>
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <FormControl>
                                            <Button
                                                variant="outline"
                                                role="combobox"
                                                className={cn(
                                                    "w-full justify-between rounded-xl h-11 px-3 font-medium",
                                                    !field.value && "text-muted-foreground"
                                                )}
                                            >
                                                {field.value
                                                    ? subjects.find((s) => s.id === field.value)?.name + ` (${subjects.find((s) => s.id === field.value)?.code})`
                                                    : "Pilih Mata Pelajaran"}
                                                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                            </Button>
                                        </FormControl>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-[450px] p-0 rounded-2xl border-none shadow-2xl overflow-hidden" align="start">
                                        <div className="flex items-center border-b px-3 bg-slate-50/50">
                                            <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
                                            <input
                                                className="flex h-11 w-full rounded-md bg-transparent py-3 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
                                                placeholder="Cari mata pelajaran atau kode..."
                                                value={searchSubject}
                                                onChange={(e) => {
                                                    setSearchSubject(e.target.value)
                                                    setActiveIndexSubject(0)
                                                }}
                                                onKeyDown={(e) => {
                                                    const filtered = subjects.filter(s => 
                                                        s.name.toLowerCase().includes(searchSubject.toLowerCase()) || 
                                                        s.code.toLowerCase().includes(searchSubject.toLowerCase())
                                                    )
                                                    if (e.key === "ArrowDown") {
                                                        e.preventDefault()
                                                        setActiveIndexSubject(prev => (prev + 1) % filtered.length)
                                                    } else if (e.key === "ArrowUp") {
                                                        e.preventDefault()
                                                        setActiveIndexSubject(prev => (prev - 1 + filtered.length) % filtered.length)
                                                    } else if (e.key === "Enter") {
                                                        e.preventDefault()
                                                        if (filtered[activeIndexSubject]) {
                                                            form.setValue("subjectId", filtered[activeIndexSubject].id)
                                                            setSearchSubject("")
                                                        }
                                                    }
                                                }}
                                            />
                                        </div>
                                        <ScrollArea className="h-[300px]">
                                            <div className="p-1">
                                                {subjects
                                                    .filter(s => 
                                                        s.name.toLowerCase().includes(searchSubject.toLowerCase()) || 
                                                        s.code.toLowerCase().includes(searchSubject.toLowerCase())
                                                    )
                                                    .map((s, index) => (
                                                        <div
                                                            key={s.id}
                                                            className={cn(
                                                                "relative flex cursor-default select-none items-center rounded-lg px-2 py-2.5 text-sm outline-none transition-colors",
                                                                (field.value === s.id || activeIndexSubject === index) && "bg-primary/5 text-primary font-bold",
                                                                activeIndexSubject === index && "ring-1 ring-primary/20 bg-primary/10"
                                                            )}
                                                            onClick={() => {
                                                                form.setValue("subjectId", s.id)
                                                                setSearchSubject("")
                                                            }}
                                                            onMouseEnter={() => setActiveIndexSubject(index)}
                                                        >
                                                            <Check
                                                                className={cn(
                                                                    "mr-2 h-4 w-4",
                                                                    field.value === s.id ? "opacity-100" : "opacity-0"
                                                                )}
                                                            />
                                                            <div className="flex flex-col">
                                                                <span>{s.name}</span>
                                                                <span className="text-[10px] opacity-60 font-medium">Kode: {s.code}</span>
                                                            </div>
                                                        </div>
                                                    ))}
                                                {subjects.filter(s => 
                                                    s.name.toLowerCase().includes(searchSubject.toLowerCase()) || 
                                                    s.code.toLowerCase().includes(searchSubject.toLowerCase())
                                                ).length === 0 && (
                                                    <div className="py-6 text-center text-sm text-muted-foreground">
                                                        Mata pelajaran tidak ditemukan.
                                                    </div>
                                                )}
                                            </div>
                                        </ScrollArea>
                                    </PopoverContent>

                                </Popover>
                                <FormMessage />
                            </FormItem>
                        )}
                    />


                    <FormField
                        control={form.control}
                        name="teacherId"
                        render={({ field }) => (
                            <FormItem className="flex flex-col">
                                <FormLabel className="font-bold">Guru Pengampu</FormLabel>
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <FormControl>
                                            <Button
                                                variant="outline"
                                                role="combobox"
                                                className={cn(
                                                    "w-full justify-between rounded-xl h-11 px-3 font-medium",
                                                    !field.value && "text-muted-foreground"
                                                )}
                                            >
                                                {field.value && field.value !== "none"
                                                    ? teachers.find((t) => t.id === field.value)?.name
                                                    : "Pilih Guru (Opsional)"}
                                                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                            </Button>
                                        </FormControl>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-[450px] p-0 rounded-2xl border-none shadow-2xl overflow-hidden" align="start">
                                        <div className="flex items-center border-b px-3 bg-slate-50/50">
                                            <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
                                            <input
                                                className="flex h-11 w-full rounded-md bg-transparent py-3 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
                                                placeholder="Cari guru..."
                                                value={searchTeacher}
                                                onChange={(e) => {
                                                    setSearchTeacher(e.target.value)
                                                    setActiveIndexTeacher(0)
                                                }}
                                                onKeyDown={(e) => {
                                                    const filtered = teachers.filter(t => t.name.toLowerCase().includes(searchTeacher.toLowerCase()))
                                                    const allOptions = [{ id: "none", name: "Pilih Guru (Opsional)" }, ...filtered]
                                                    
                                                    if (e.key === "ArrowDown") {
                                                        e.preventDefault()
                                                        setActiveIndexTeacher(prev => (prev + 1) % allOptions.length)
                                                    } else if (e.key === "ArrowUp") {
                                                        e.preventDefault()
                                                        setActiveIndexTeacher(prev => (prev - 1 + allOptions.length) % allOptions.length)
                                                    } else if (e.key === "Enter") {
                                                        e.preventDefault()
                                                        if (allOptions[activeIndexTeacher]) {
                                                            form.setValue("teacherId", allOptions[activeIndexTeacher].id)
                                                            setSearchTeacher("")
                                                        }
                                                    }
                                                }}
                                            />
                                        </div>
                                        <ScrollArea className="h-[300px]">
                                            <div className="p-1">
                                                {(() => {
                                                    const filtered = teachers.filter(t => t.name.toLowerCase().includes(searchTeacher.toLowerCase()))
                                                    const allOptions = [{ id: "none", name: "Pilih Guru (Opsional)" }, ...filtered]
                                                    
                                                    return allOptions.map((t, index) => (
                                                        <div
                                                            key={t.id}
                                                            className={cn(
                                                                "relative flex cursor-default select-none items-center rounded-lg px-2 py-2.5 text-sm outline-none transition-colors",
                                                                ((field.value === t.id || (t.id === "none" && !field.value)) || activeIndexTeacher === index) && "bg-primary/5 text-primary font-bold",
                                                                activeIndexTeacher === index && "ring-1 ring-primary/20 bg-primary/10"
                                                            )}
                                                            onClick={() => {
                                                                form.setValue("teacherId", t.id)
                                                                setSearchTeacher("")
                                                            }}
                                                            onMouseEnter={() => setActiveIndexTeacher(index)}
                                                        >
                                                            <Check
                                                                className={cn(
                                                                    "mr-2 h-4 w-4",
                                                                    (field.value === t.id || (t.id === "none" && !field.value)) ? "opacity-100" : "opacity-0"
                                                                )}
                                                            />
                                                            {t.name}
                                                        </div>
                                                    ))
                                                })()}
                                                {teachers.filter(t => t.name.toLowerCase().includes(searchTeacher.toLowerCase())).length === 0 && searchTeacher !== "" && (
                                                    <div className="py-6 text-center text-sm text-muted-foreground">
                                                        Guru tidak ditemukan.
                                                    </div>
                                                )}
                                            </div>
                                        </ScrollArea>
                                    </PopoverContent>

                                </Popover>
                                <FormMessage />
                            </FormItem>
                        )}
                    />


                    <div className="grid grid-cols-2 gap-4">
                        <FormField
                            control={form.control}
                            name="startTime"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="font-bold">Jam Mulai</FormLabel>
                                    <FormControl>
                                        <Input type="time" {...field} className="rounded-xl h-11" />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="endTime"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="font-bold">Jam Selesai</FormLabel>
                                    <FormControl>
                                        <Input type="time" {...field} className="rounded-xl h-11" />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    </div>

                    <div className="flex justify-end gap-3 pt-2">
                        <Button type="button" variant="ghost" onClick={() => setOpen(false)} className="rounded-xl px-6">Batal</Button>
                        <Button type="submit" disabled={loading} className="rounded-xl px-8 font-bold">
                            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Simpan Jadwal
                        </Button>
                    </div>
                </form>
            </Form>
        </DialogContent>
    )

    if (externalOpen !== undefined) {
        return (
            <Dialog open={open} onOpenChange={setOpen}>
                {dialogContent}
            </Dialog>
        )
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {mode === "create" ? (
                    <Button className="rounded-xl px-6 font-bold shadow-lg shadow-primary/20">
                        <Plus className="mr-2 h-4 w-4" /> Tambah Jadwal
                    </Button>
                ) : (
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-primary hover:bg-primary/10">
                        <Edit2 size={14} />
                    </Button>
                )}
            </DialogTrigger>
            {dialogContent}
        </Dialog>
    )
}
