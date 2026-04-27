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
import { toast } from "sonner"
import { Plus, Loader2, Edit2 } from "lucide-react"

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
                            <FormItem>
                                <FormLabel className="font-bold">Mata Pelajaran</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value}>
                                    <FormControl>
                                        <SelectTrigger className="rounded-xl h-11">
                                            <SelectValue placeholder="Pilih Mata Pelajaran" />
                                        </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                        {subjects.map(s => (
                                            <SelectItem key={s.id} value={s.id}>{s.name} ({s.code})</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <FormField
                        control={form.control}
                        name="teacherId"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel className="font-bold">Guru Pengampu</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value || "none"}>
                                    <FormControl>
                                        <SelectTrigger className="rounded-xl h-11">
                                            <SelectValue placeholder="Pilih Guru (Opsional)" />
                                        </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                        <SelectItem value="none">Pilih Guru (Opsional)</SelectItem>
                                        {teachers.map(t => (
                                            <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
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
