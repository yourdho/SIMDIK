"use client"

import { useState, useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { AcademicYearSchema } from "@/lib/schemas"
import { createAcademicYear, updateAcademicYear } from "./actions"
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
import { toast } from "sonner"
import { Loader2, Plus } from "lucide-react"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"

interface AcademicYearFormProps {
    mode?: "create" | "edit"
    initialData?: any
    trigger?: React.ReactNode
    onSuccess?: () => void
    startOpen?: boolean
    onOpenChange?: (open: boolean) => void
}

export function AcademicYearForm({
    mode = "create",
    initialData,
    trigger,
    onSuccess,
    startOpen = false,
    onOpenChange
}: AcademicYearFormProps) {
    const [open, setOpen] = useState(startOpen)
    const [loading, setLoading] = useState(false)

    const form = useForm<z.infer<typeof AcademicYearSchema>>({
        resolver: zodResolver(AcademicYearSchema),
        defaultValues: {
            name: "",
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
                isActive: initialData.isActive,
            })
        } else if (!open) {
            form.reset({
                name: "",
                isActive: false,
            })
        }
    }, [mode, initialData, open, form])

    async function onSubmit(values: z.infer<typeof AcademicYearSchema>) {
        setLoading(true)
        try {
            let res
            if (mode === "edit" && initialData?.id) {
                res = await updateAcademicYear(initialData.id, values)
            } else {
                res = await createAcademicYear(values)
            }

            if (res.success) {
                toast.success(mode === "edit" ? "Tahun Ajaran diperbarui" : "Tahun Ajaran berhasil dibuat")
                setOpen(false)
                if (onSuccess) onSuccess()
            }
        } catch (error) {
            toast.error("Gagal menyimpan tahun ajaran")
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {trigger ? trigger : (
                    <Button size="sm"><Plus className="mr-2 h-4 w-4" /> Tambah Tahun Ajaran</Button>
                )}
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{mode === "edit" ? "Edit Tahun Ajaran" : "Tambah Tahun Ajaran"}</DialogTitle>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="name"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Tahun Ajaran</FormLabel>
                                    <FormControl>
                                        <Input placeholder="Contoh: 2025/2026" {...field} />
                                    </FormControl>
                                    <FormDescription>Format: YYYY/YYYY (Hanya periode)</FormDescription>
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
                                            Jadikan tahun ajaran ini sebagai yang aktif saat ini.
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
