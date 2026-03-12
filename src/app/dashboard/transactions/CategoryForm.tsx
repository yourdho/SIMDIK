"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { TransactionCategorySchema } from "@/lib/schemas"
import { createTransactionCategory, updateTransactionCategory } from "./actions"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Plus, Pencil, Loader2 } from "lucide-react"
import { toast } from "sonner"

interface CategoryFormProps {
    mode?: "create" | "edit"
    initialData?: any
    trigger?: React.ReactNode
}

export function CategoryForm({ mode = "create", initialData, trigger }: CategoryFormProps) {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)

    const form = useForm<z.infer<typeof TransactionCategorySchema>>({
        resolver: zodResolver(TransactionCategorySchema),
        defaultValues: {
            name: initialData?.name || "",
        },
    })

    async function onSubmit(values: z.infer<typeof TransactionCategorySchema>) {
        setLoading(true)
        try {
            const res = mode === "create"
                ? await createTransactionCategory(values)
                : await updateTransactionCategory(initialData.id, values)

            if (res.success) {
                toast.success(mode === "create" ? "Kategori berhasil dibuat" : "Kategori berhasil diupdate")
                setOpen(false)
                if (mode === "create") form.reset()
            } else {
                toast.error(res.error)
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
                {trigger || (
                    <Button className="gap-2 rounded-xl">
                        <Plus className="h-4 w-4" /> Tambah Kategori
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px] rounded-2xl">
                <DialogHeader>
                    <DialogTitle>{mode === "create" ? "Tambah Kategori Transaksi" : "Edit Kategori Transaksi"}</DialogTitle>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
                        <FormField
                            control={form.control}
                            name="name"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Nama Kategori</FormLabel>
                                    <FormControl>
                                        <Input placeholder="Contoh: Kantin, SPP, Seragam" {...field} className="rounded-xl" />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <div className="pt-4 flex justify-end">
                            <Button type="submit" disabled={loading} className="rounded-xl px-8">
                                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Simpan
                            </Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
