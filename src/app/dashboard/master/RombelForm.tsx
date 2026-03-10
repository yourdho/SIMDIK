"use client"

import { useState, useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { RombelSchema } from "@/lib/schemas"
import { createRombel, updateRombel } from "./actions"
import { Button } from "@/components/ui/button"
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { toast } from "sonner"
import { Loader2, Plus, Edit } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"

interface RombelFormProps {
    classes: any[]
    semesters: any[]
    teachers: any[]
    majors: any[]
    mode?: "create" | "edit"
    initialData?: any
    trigger?: React.ReactNode
    onSuccess?: () => void
    startOpen?: boolean
    onOpenChange?: (open: boolean) => void
}

export function RombelForm({
    classes,
    semesters,
    teachers,
    majors,
    mode = "create",
    initialData,
    trigger,
    onSuccess,
    startOpen = false,
    onOpenChange
}: RombelFormProps) {
    const [open, setOpen] = useState(startOpen)
    const [loading, setLoading] = useState(false)

    const form = useForm<any>({
        resolver: zodResolver(RombelSchema),
        defaultValues: {
            name: "",
            classId: "",
            semesterId: semesters.find(s => s.isActive)?.id || "",
            majorId: "",
            homeroomTeacherId: undefined,
        },
    })

    const classId = form.watch("classId")
    const semesterId = form.watch("semesterId")
    const majorId = form.watch("majorId")

    useEffect(() => {
        if (startOpen) setOpen(true)
    }, [startOpen])

    useEffect(() => {
        if (onOpenChange) onOpenChange(open)
    }, [open, onOpenChange])

    useEffect(() => {
        if (mode === "edit" && initialData && open) {
            form.reset({
                name: initialData.name,
                classId: initialData.classId,
                semesterId: initialData.semesterId,
                majorId: initialData.majorId || "",
                homeroomTeacherId: initialData.homeroomTeacherId,
            })
        } else if (!open && mode === "create") {
            form.reset({
                name: "",
                classId: "",
                semesterId: semesters.find(s => s.isActive)?.id || "",
                majorId: "",
                homeroomTeacherId: undefined,
            })
        }
    }, [mode, initialData, open, form])

    // Otomatis men-generate nama Rombel ONLY in create mode or if explicitly wanted? 
    // Usually only on creation or if fields change significantly. 
    // Let's keep it but be careful not to overwrite user edits if we add manual override later.
    // For now, simple logic: if user changes class/major/semester, update name.

    useEffect(() => {
        if (classId && semesterId && mode === "create") {
            const selectedClass = classes.find(c => c.id === classId)
            const selectedSemester = semesters.find(s => s.id === semesterId)
            const selectedMajor = majors.find(m => m.id === majorId)

            if (selectedClass && selectedSemester) {
                const isSMK = selectedClass.schoolLevel?.name?.toUpperCase()?.includes("SMK")
                
                let nameArr = [selectedClass.name]
                
                // Add Semester 
                if (selectedSemester.name) nameArr.push(selectedSemester.name)
                
                // Add Major code if SMK
                if (isSMK && selectedMajor?.code) {
                    nameArr.push(selectedMajor.code)
                }
                
                // Add Academic Year 
                if (selectedSemester.academicYear?.name) {
                    nameArr.push(selectedSemester.academicYear.name)
                }

                form.setValue("name", nameArr.join(" "))
            }
        }
    }, [classId, semesterId, majorId, classes, semesters, majors, form, mode])

    const selectedClass = classes.find(c => c.id === classId)
    const isSMK = selectedClass?.schoolLevel?.name?.toUpperCase()?.includes("SMK")


    async function onSubmit(values: any) {
        setLoading(true)
        try {
            let res
            const payload = {
                ...values,
                majorId: isSMK ? (values.majorId || null) : null,
                homeroomTeacherId: values.homeroomTeacherId || null
            }
            if (mode === "edit" && initialData?.id) {
                res = await updateRombel(initialData.id, payload)
            } else {
                res = await createRombel(payload)
            }

            if (res.success) {
                toast.success(mode === "edit" ? "Rombel diperbarui" : "Rombel berhasil dibuat")
                setOpen(false)
                if (mode === "create") form.reset()
                if (onSuccess) onSuccess()
            } else {
                toast.error((res as any).error || "Gagal menyimpan Rombel")
            }
        } catch (error) {
            toast.error("Terjadi kesalahan sistem")
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {trigger ? trigger : (
                    mode === "create" ?
                        <Button><Plus className="mr-2 h-4 w-4" /> Buat Rombel</Button> :
                        null
                )}
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <DialogTitle>{mode === "edit" ? "Edit Rombel" : "Buat Rombel Baru"}</DialogTitle>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <div className="p-4 rounded-2xl bg-primary/5 border border-primary/10 flex justify-between items-center group transition-all hover:bg-primary/10">
                            <div className="space-y-0.5">
                                <p className="text-[10px] font-black uppercase text-primary/60 tracking-widest">Periode Akademik</p>
                                <p className="font-bold text-primary flex items-center gap-2 italic">
                                    Semester {semesters.find(s => s.id === form.watch("semesterId"))?.name || "---"}
                                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                    <span className="text-[10px] not-italic text-slate-500">
                                        ({semesters.find(s => s.id === form.watch("semesterId"))?.academicYear.name})
                                    </span>
                                </p>
                            </div>
                            <Badge className="bg-emerald-50 text-emerald-600 hover:bg-emerald-50 border-none px-3 font-black text-[10px] uppercase">
                                Otomatis Aktif
                            </Badge>
                            {/* Hidden field to keep RombelSchema happy */}
                            <input type="hidden" {...form.register("semesterId")} />
                        </div>

                        <FormField
                            control={form.control}
                            name="classId"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Pilih Kelas</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value} value={field.value}>
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Pilih kelas" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {classes.map(c => (
                                                <SelectItem key={c.id} value={c.id}>
                                                    {c.name} ({c.schoolLevel.name})
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        {isSMK && (
                            <FormField
                                control={form.control}
                                name="majorId"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Pilih Jurusan</FormLabel>
                                        <Select
                                            onValueChange={field.onChange}
                                            value={field.value || undefined}
                                        >
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Pilih jurusan" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                {majors?.map(m => (
                                                    <SelectItem key={m.id} value={m.id}>
                                                        {m.name} ({m.code})
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        )}

                        <FormField
                            control={form.control}
                            name="name"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Nama Rombel</FormLabel>
                                    <FormControl>
                                        <Input {...field} className="font-medium" placeholder="Auto-generate: Kelas + Semester + Jurusan + Tahun Ajaran" />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="homeroomTeacherId"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Wali Kelas (Opsional)</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value} value={field.value || undefined}>
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Pilih wali kelas" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {teachers.map(t => (
                                                <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <Button type="submit" disabled={loading} className="w-full">
                            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            {mode === "edit" ? "Simpan Perubahan" : "Simpan Rombel"}
                        </Button>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
