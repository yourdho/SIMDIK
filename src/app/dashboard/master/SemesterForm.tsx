"use client"

import { useState, useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { SemesterSchema } from "@/lib/schemas"
import { createSemester, updateSemester } from "./actions"
import { Button } from "@/components/ui/button"
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
    FormDescription,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { toast } from "sonner"
import { Loader2, Plus } from "lucide-react"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"

interface SemesterFormProps {
    academicYears: any[]
    mode?: "create" | "edit"
    initialData?: any
    trigger?: React.ReactNode
    onSuccess?: () => void
    startOpen?: boolean
    onOpenChange?: (open: boolean) => void
}

export function SemesterForm({
    academicYears,
    mode = "create",
    initialData,
    trigger,
    onSuccess,
    startOpen = false,
    onOpenChange
}: SemesterFormProps) {
    const [open, setOpen] = useState(startOpen)
    const [loading, setLoading] = useState(false)

    const form = useForm<z.infer<typeof SemesterSchema>>({
        resolver: zodResolver(SemesterSchema),
        defaultValues: {
            name: "",
            academicYearId: academicYears.find(y => y.isActive)?.id || "",
            isActive: false,
        },
    })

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
                academicYearId: initialData.academicYearId,
                isActive: initialData.isActive,
            })
        } else if (!open && mode === "create") {
            form.reset({
                name: "",
                academicYearId: academicYears.find(y => y.isActive)?.id || "", // Reset to active academic year for create mode
                isActive: false,
            })
        }
    }, [mode, initialData, open, form, academicYears]) // Added academicYears to dependency array

    async function onSubmit(values: z.infer<typeof SemesterSchema>) {
        setLoading(true)
        try {
            let res
            if (mode === "edit" && initialData?.id) {
                res = await updateSemester(initialData.id, values)
            } else {
                res = await createSemester(values)
            }

            if (res.success) {
                toast.success(mode === "edit" ? "Semester diperbarui" : "Semester berhasil dibuat")
                setOpen(false)
                if (onSuccess) onSuccess()
            } else {
                toast.error(res.error || "Gagal menyimpan semester")
            }
        } catch (error) {
            toast.error("Terjadi kesalahan")
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {trigger ? trigger : (
                    <Button size="sm"><Plus className="mr-2 h-4 w-4" /> Tambah Semester</Button>
                )}
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{mode === "edit" ? "Edit Semester" : "Tambah Semester Baru"}</DialogTitle>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="name"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Nama Semester</FormLabel>
                                    <FormControl>
                                        <Input placeholder="Contoh: Ganjil, Genap" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="academicYearId"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Tahun Ajaran</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Pilih tahun ajaran" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {academicYears.map(y => (
                                                <SelectItem key={y.id} value={y.id}>
                                                    {y.name} {y.isActive && "(Aktif)"}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="isActive"
                            render={({ field }) => (
                                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                                    <div className="space-y-0.5">
                                        <FormLabel className="text-base">Aktif</FormLabel>
                                        <FormDescription>
                                            Jadikan semester ini sebagai yang aktif saat ini.
                                        </FormDescription>
                                    </div>
                                    <FormControl>
                                        <Switch
                                            checked={field.value}
                                            onCheckedChange={field.onChange}
                                        />
                                    </FormControl>
                                </FormItem>
                            )}
                        />
                        <Button type="submit" disabled={loading} className="w-full">
                            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            {mode === "edit" ? "Simpan Perubahan" : "Simpan"}
                        </Button>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
