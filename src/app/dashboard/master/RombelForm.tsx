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
            semesterId: "",
            majorId: "",
            homeroomTeacherId: undefined, // undefined to fix controlled/uncontrolled warning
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
                semesterId: "",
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
        if (classId && semesterId) {
            const selectedClass = classes.find(c => c.id === classId)
            const selectedSemester = semesters.find(s => s.id === semesterId)
            const selectedMajor = majors.find(m => m.id === majorId)

            if (selectedClass && selectedSemester) {
                // If school level is not SMK, don't use major in name
                const isSMK = selectedClass.schoolLevel.name.toUpperCase().includes("SMK")

                let name = `${selectedClass.name}`
                if (isSMK && selectedMajor) {
                    name += ` ${selectedMajor.code}` // Use code for brevity like "X RPL 1"
                } else if (!isSMK) {
                    // For SMP usually "VII A" or just class name if it already includes it
                    // But here class.name might be "VII", "VIII", "IX"
                    // And user wants "IX A"
                }

                // If it's a new rombel and doesn't have a specific suffix, we can add one 
                // but usually the user wants to name it. 
                // In the screenshot it shows "IX A". 
                // Let's not overwrite the name if it's already set and we are in edit mode?
                // Actually, the user might want to manual edit.

                // For now, let's just make sure we don't ADD major if it's not SMK
                if (!isSMK) {
                    // Just use the class name
                }
            }
        }
    }, [classId, semesterId, majorId, classes, semesters, majors, form])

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
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                                name="semesterId"
                                render={({ field }) => (
                                    <FormItem className="col-span-1 md:col-span-2">
                                        <FormLabel>Pilih Semester</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value} value={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Pilih semester" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                {semesters.map(s => (
                                                    <SelectItem key={s.id} value={s.id}>
                                                        {s.name} - {s.academicYear.name}
                                                    </SelectItem>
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
                            name="name"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Nama Rombel</FormLabel>
                                    <FormControl>
                                        <Input {...field} className="font-medium" />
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
