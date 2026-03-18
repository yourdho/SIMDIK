"use client"

import React, { useState, useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { BillSchema } from "@/lib/schemas"
import { updateBill } from "./actions"
import { toast } from "sonner"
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
import { Button } from "@/components/ui/button"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Loader2, Pencil } from "lucide-react"

interface Bill {
    id: string
    title: string
    amount: number
    type: string
    dueDate: string | Date
    status?: "UNPAID" | "PAID" | "PARTIAL"
}

export function BillForm({
    bill,
    categories = [],
    children
}: {
    bill: Bill,
    categories?: any[],
    children?: React.ReactNode
}) {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)

    const form = useForm<z.infer<typeof BillSchema>>({
        resolver: zodResolver(BillSchema),
        defaultValues: {
            title: bill?.title || "",
            amount: Number(bill?.amount) || 0,
            type: bill?.type || "SPP",
            dueDate: bill?.dueDate ? new Date(bill.dueDate) : new Date(),
            status: bill?.status || "UNPAID",
        }
    })

    // Update form when bill prop changes
    useEffect(() => {
        if (bill) {
            form.reset({
                title: bill.title || "",
                amount: bill.amount || 0,
                type: bill.type || "SPP",
                dueDate: bill.dueDate ? new Date(bill.dueDate) : new Date(),
                status: bill.status || "UNPAID",
            })
        }
    }, [bill, form])

    async function onSubmit(values: z.infer<typeof BillSchema>) {
        if (!bill?.id) return
        setLoading(true)
        try {
            const res = await updateBill(bill.id, values)
            if (res.error) throw new Error(res.error)
            toast.success("Tagihan diperbarui")
            setOpen(false)
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : "Gagal memperbarui tagihan"
            toast.error(message)
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {children || (
                    <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full">
                        <Pencil size={16} />
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px] rounded-3xl">
                <DialogHeader>
                    <DialogTitle>Edit Tagihan</DialogTitle>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="type"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Kategori</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                            <SelectTrigger className="rounded-xl">
                                                <SelectValue placeholder="Pilih Kategori" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent className="rounded-xl">
                                            <SelectItem value="SPP">SPP</SelectItem>
                                            <SelectItem value="TAGIHAN">Tagihan Lainnya</SelectItem>
                                            {categories.filter(c => c.name !== 'SPP').map(c => (
                                                <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="title"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Judul Tagihan</FormLabel>
                                    <FormControl>
                                        <Input {...field} placeholder="Contoh: SPP Januari" className="rounded-xl" />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="amount"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Jumlah (Rp)</FormLabel>
                                    <FormControl>
                                        <Input 
                                            type="number" 
                                            {...field} 
                                            value={field.value ?? ""}
                                            onChange={(e) => field.onChange(e.target.valueAsNumber || 0)}
                                            className="rounded-xl" 
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="dueDate"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Jatuh Tempo</FormLabel>
                                    <FormControl>
                                        <Input 
                                            type="date" 
                                            {...field} 
                                            value={field.value instanceof Date && !isNaN(field.value.getTime()) 
                                                ? field.value.toISOString().split('T')[0] 
                                                : typeof field.value === 'string' ? field.value : ""
                                            }
                                            onChange={(e) => {
                                                const date = e.target.value ? new Date(e.target.value) : new Date();
                                                field.onChange(date);
                                            }}
                                            className="rounded-xl" 
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <Button type="submit" disabled={loading} className="w-full rounded-xl py-6">
                            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Update Tagihan
                        </Button>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
