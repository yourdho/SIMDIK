"use client"

import { useState, useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { ClassSchema } from "@/lib/schemas"
import { createClass, updateClass } from "./actions"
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
import { Loader2, Plus, Pencil } from "lucide-react"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"

interface ClassFormProps {
    schoolLevels: any[]
    majors?: any[]
    mode?: "create" | "edit"
    initialData?: any
    trigger?: React.ReactNode
    onSuccess?: () => void
    startOpen?: boolean
    onOpenChange?: (open: boolean) => void
}

export function ClassForm({
    schoolLevels,
    majors = [],
    mode = "create",
    initialData,
    trigger,
    onSuccess,
    startOpen = false,
    onOpenChange
}: ClassFormProps) {
    const [open, setOpen] = useState(startOpen)
    const [loading, setLoading] = useState(false)

    const form = useForm<z.infer<typeof ClassSchema>>({
        resolver: zodResolver(ClassSchema),
        defaultValues: {
            name: "",
            schoolLevelId: "",
            majorId: null,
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
                schoolLevelId: initialData.schoolLevelId,
                majorId: initialData.majorId || null,
            })
        } else if (!open) {
            form.reset({
                name: "",
                schoolLevelId: "",
                majorId: null,
            })
        }
    }, [mode, initialData, open, form])

    async function onSubmit(values: z.infer<typeof ClassSchema>) {
        setLoading(true)
        try {
            let res
            if (mode === "edit" && initialData?.id) {
                res = await updateClass(initialData.id, values)
            } else {
                res = await createClass(values)
            }

            if (res.success) {
                toast.success(mode === "edit" ? "Kelas berhasil diperbarui" : "Kelas berhasil dibuat")
                setOpen(false)
                if (onSuccess) onSuccess()
            } else {
                toast.error(res.error || (mode === "edit" ? "Gagal update kelas" : "Gagal membuat kelas"))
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
                    <Button size="sm"><Plus className="mr-2 h-4 w-4" /> Tambah Kelas</Button>
                )}
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{mode === "edit" ? "Edit Kelas" : "Tambah Kelas Baru"}</DialogTitle>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="name"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Nama Kelas</FormLabel>
                                    <FormControl>
                                        <Input placeholder="Contoh: VII A, X RPL 1" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="schoolLevelId"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Tingkatan</FormLabel>
                                    <Select onValueChange={field.onChange} value={field.value}>
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Pilih tingkatan" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {schoolLevels.map(l => (
                                                <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="majorId"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Jurusan (Opsional)</FormLabel>
                                    <Select
                                        onValueChange={(val) => field.onChange(val === "_none" ? null : val)}
                                        value={field.value || "_none"}
                                        disabled={!majors || majors.length === 0}
                                    >
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder={majors && majors.length > 0 ? "Pilih jurusan" : "Tidak ada data jurusan"} />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            <SelectItem value="_none">-- Tidak Ada --</SelectItem>
                                            {majors && majors.map(m => (
                                                <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <Button type="submit" disabled={loading} className="w-full">
                            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            {mode === "edit" ? "Simpan Perubahan" : "Simpan Kelas"}
                        </Button>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
