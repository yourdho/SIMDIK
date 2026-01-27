"use client"

import { useState, useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { SchoolLevelSchema } from "@/lib/schemas"
import { createSchoolLevel, updateSchoolLevel } from "./actions"
import { Button } from "@/components/ui/button"
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"
import { Loader2, Plus, Pencil } from "lucide-react"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"

interface SchoolLevelFormProps {
    mode?: "create" | "edit"
    initialData?: any
    trigger?: React.ReactNode
    onSuccess?: () => void
    startOpen?: boolean
    onOpenChange?: (open: boolean) => void
}

export function SchoolLevelForm({
    mode = "create",
    initialData,
    trigger,
    onSuccess,
    startOpen = false,
    onOpenChange
}: SchoolLevelFormProps) {
    const [open, setOpen] = useState(startOpen)
    const [loading, setLoading] = useState(false)

    const form = useForm<z.infer<typeof SchoolLevelSchema>>({
        resolver: zodResolver(SchoolLevelSchema),
        defaultValues: {
            name: "",
            description: "",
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
                description: initialData.description || "",
            })
        } else if (!open) {
            form.reset({
                name: "",
                description: "",
            })
        }
    }, [mode, initialData, open, form])

    async function onSubmit(values: z.infer<typeof SchoolLevelSchema>) {
        setLoading(true)
        try {
            let res
            if (mode === "edit" && initialData?.id) {
                res = await updateSchoolLevel(initialData.id, values)
            } else {
                res = await createSchoolLevel(values)
            }

            if (res.success) {
                toast.success(mode === "edit" ? "Tingkatan berhasil diperbarui" : "Tingkatan berhasil dibuat")
                setOpen(false)
                if (onSuccess) onSuccess()
            } else {
                toast.error(res.error || "Gagal menyimpan tingkatan")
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
                    <Button size="sm"><Plus className="mr-2 h-4 w-4" /> Tambah Tingkatan</Button>
                )}
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{mode === "edit" ? "Edit Tingkatan" : "Tambah Tingkatan Baru"}</DialogTitle>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="name"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Nama Tingkatan</FormLabel>
                                    <FormControl>
                                        <Input placeholder="Contoh: X, XI, XII, VII, VIII, IX" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="description"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Deskripsi (Opsional)</FormLabel>
                                    <FormControl>
                                        <Textarea placeholder="Keterangan tambahan..." {...field} />
                                    </FormControl>
                                    <FormMessage />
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
