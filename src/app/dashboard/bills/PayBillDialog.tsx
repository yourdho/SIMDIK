"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { zodResolver } from "@hookform/resolvers/zod"
import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogDescription,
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
import { payBill } from "./actions"

const paymentSchema = z.object({
    amount: z.number().min(1, "Jumlah harus lebih dari 0"),
    method: z.string().min(1, "Pilih metode pembayaran")
})

type PaymentFormValues = z.infer<typeof paymentSchema>

interface PayBillDialogProps {
    bill: {
        id: string
        title: string
        amount: number
        paidAmount: number
        student: {
            name: string
        }
    }
    schoolProfile: any
    trigger?: React.ReactNode
}

export function PayBillDialog({ bill, schoolProfile, trigger }: PayBillDialogProps) {
    const [open, setOpen] = useState(false)
    const remaining = bill.amount - bill.paidAmount

    const form = useForm<PaymentFormValues>({
        resolver: zodResolver(paymentSchema),
        defaultValues: {
            amount: remaining,
            method: "CASH"
        }
    })

    async function onSubmit(values: PaymentFormValues) {
        try {
            const res = await payBill(bill.id, values.amount, values.method)
            if (res.success) {
                toast.success("Pembayaran berhasil dicatat")
                setOpen(false)
            } else {
                toast.error(res.error || "Gagal memproses pembayaran")
            }
        } catch (error) {
            toast.error("Terjadi kesalahan")
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {trigger || (
                    <Button size="sm" className="rounded-full">Bayar</Button>
                )}
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Pembayaran SPP</DialogTitle>
                    <DialogDescription>
                        {bill.student.name} - {bill.title}
                    </DialogDescription>
                </DialogHeader>

                <div className="bg-muted/30 p-4 rounded-xl space-y-2 mb-4">
                    <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Total Tagihan</span>
                        <span className="font-medium">Rp {bill.amount.toLocaleString("id-ID")}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Sudah Dibayar</span>
                        <span className="font-medium text-emerald-600">Rp {bill.paidAmount.toLocaleString("id-ID")}</span>
                    </div>
                    <div className="flex justify-between text-sm pt-2 border-t">
                        <span className="font-bold">Sisa Tagihan</span>
                        <span className="font-bold text-primary">Rp {remaining.toLocaleString("id-ID")}</span>
                    </div>
                </div>

                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="amount"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Jumlah Pembayaran</FormLabel>
                                    <FormControl>
                                        <div className="relative">
                                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-medium">Rp</span>
                                            <Input
                                                type="number"
                                                className="pl-9"
                                                {...field}
                                                onChange={(e) => field.onChange(Number(e.target.value))}
                                                max={remaining}
                                            />
                                        </div>
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="method"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Metode Pembayaran</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Pilih metode" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {schoolProfile?.enableCash && <SelectItem value="CASH">Tunai (Cash)</SelectItem>}
                                            {schoolProfile?.enableBankTransfer && <SelectItem value="TRANSFER">Transfer Bank</SelectItem>}
                                            {schoolProfile?.enableMidtrans && <SelectItem value="QRIS">QRIS / Online</SelectItem>}
                                            {schoolProfile?.enableSavings && <SelectItem value="DEPOSIT">Saldo Dompet Siswa</SelectItem>}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <div className="flex justify-end gap-2 pt-4">
                            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                                Batal
                            </Button>
                            <Button type="submit" disabled={form.formState.isSubmitting}>
                                {form.formState.isSubmitting ? "Memproses..." : "Bayar Sekarang"}
                            </Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
