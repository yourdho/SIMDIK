"use client"

import { useState } from "react"
import { useForm, useFieldArray } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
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
import { createSale, updateSale } from "./actions"
import { SaleSchema } from "@/lib/schemas"
import { Trash2, Plus, ShoppingCart, User, UserPlus } from "lucide-react"
import { toast } from "sonner"
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

export function SaleForm({ students, products, sale, onSuccess, onOpenChange }: { 
    students: any[], 
    products: any[], 
    sale?: any,
    onSuccess?: () => void,
    onOpenChange?: (open: boolean) => void 
}) {
    const [loading, setLoading] = useState(false)
    const [isGeneral, setIsGeneral] = useState(sale ? !sale.studentId : true)

    const form = useForm<z.infer<typeof SaleSchema>>({
        resolver: zodResolver(SaleSchema) as any,
        defaultValues: {
            studentId: sale?.studentId || null,
            customerName: sale?.customerName || (sale?.studentId ? null : "Umum"),
            paymentMethod: sale?.paymentMethod || "CASH",
            items: sale?.saledetail?.map((d: any) => ({
                productId: d.productId,
                quantity: d.quantity,
                price: d.price
            })) || [{ productId: "", quantity: 1, price: 0 }]
        },
    })

    const { fields, append, remove } = useFieldArray({
        control: form.control,
        name: "items"
    })

    const watchItems = form.watch("items")
    const total = watchItems.reduce((acc, item) => acc + (item.quantity * item.price), 0)

    async function onSubmit(values: z.infer<typeof SaleSchema>) {
        setLoading(true)
        try {
            const res = sale 
                ? await updateSale(sale.id, values)
                : await createSale(values)

            if (res.error) {
                toast.error(res.error)
            } else {
                toast.success(sale ? "Data penjualan diperbarui" : "Transaksi penjualan berhasil")
                if (!sale) {
                    form.reset({
                        studentId: null,
                        customerName: "Umum",
                        paymentMethod: "CASH",
                        items: [{ productId: "", quantity: 1, price: 0 }]
                    })
                    setIsGeneral(true)
                }
                if (onSuccess) onSuccess()
                if (onOpenChange) onOpenChange(false)
            }
        } catch (error) {
            toast.error("Terjadi kesalahan")
        } finally {
            setLoading(false)
        }
    }

    return (
        <Form {...form}>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2">
                    <Card className="border-none shadow-sm rounded-3xl overflow-hidden bg-white">
                        <CardHeader className="bg-muted/30 border-b border-primary/5 pb-4">
                            <CardTitle className="text-xl flex items-center gap-2">
                                <ShoppingCart className="h-5 w-5 text-primary" />
                                Pilih Produk
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-6">
                            <form className="space-y-6">
                                {fields.map((field, index) => (
                                    <div key={field.id} className="flex flex-col md:flex-row gap-4 items-end p-4 rounded-2xl bg-muted/20 border border-primary/5">
                                        <div className="flex-1 w-full space-y-1.5">
                                            <label className="text-xs font-bold text-muted-foreground ml-1">Nama Produk</label>
                                            <FormField
                                                control={form.control as any}
                                                name={`items.${index}.productId`}
                                                render={({ field }) => (
                                                    <FormItem className="space-y-0">
                                                        <Select
                                                            onValueChange={(val) => {
                                                                field.onChange(val)
                                                                const prod = products.find(p => p.id === val)
                                                                if (prod) {
                                                                    form.setValue(`items.${index}.price`, prod.price)
                                                                }
                                                            }}
                                                            defaultValue={field.value}
                                                        >
                                                            <FormControl>
                                                                <SelectTrigger className="rounded-xl h-11 bg-white border-primary/10">
                                                                    <SelectValue placeholder="Pilih Produk" />
                                                                </SelectTrigger>
                                                            </FormControl>
                                                            <SelectContent className="rounded-xl">
                                                                {products.map(p => (
                                                                    <SelectItem key={p.id} value={p.id} disabled={p.stock <= 0}>
                                                                        {p.name} (Stok: {p.stock} | Rp {p.price.toLocaleString()})
                                                                    </SelectItem>
                                                                ))}
                                                            </SelectContent>
                                                        </Select>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />
                                        </div>

                                        <div className="w-full md:w-32 space-y-1.5">
                                            <label className="text-xs font-bold text-muted-foreground ml-1">Jumlah</label>
                                            <FormField
                                                control={form.control as any}
                                                name={`items.${index}.quantity`}
                                                render={({ field }) => (
                                                    <FormItem className="space-y-0">
                                                        <FormControl>
                                                            <Input
                                                                type="number"
                                                                className="rounded-xl h-11 bg-white border-primary/10"
                                                                {...field}
                                                                onChange={e => field.onChange(parseInt(e.target.value))}
                                                            />
                                                        </FormControl>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />
                                        </div>

                                        <div className="w-full md:w-40 space-y-1.5">
                                            <label className="text-xs font-bold text-muted-foreground ml-1">Subtotal</label>
                                            <div className="h-11 flex items-center px-4 rounded-xl bg-white border border-primary/10 font-bold text-sm">
                                                Rp {((watchItems[index]?.quantity || 0) * (watchItems[index]?.price || 0)).toLocaleString("id-ID")}
                                            </div>
                                        </div>

                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            className="h-11 w-11 rounded-xl hover:bg-rose-50 hover:text-rose-600 transition-colors"
                                            onClick={() => remove(index)}
                                            disabled={fields.length === 1}
                                        >
                                            <Trash2 className="h-5 w-5" />
                                        </Button>
                                    </div>
                                ))}

                                <Button
                                    type="button"
                                    variant="outline"
                                    className="w-full rounded-2xl border-dashed border-2 py-8 hover:bg-primary/5 hover:border-primary/20 transition-all flex flex-col items-center gap-2"
                                    onClick={() => append({ productId: "", quantity: 1, price: 0 })}
                                >
                                    <Plus className="h-5 w-5" />
                                    <span className="font-bold">Tambah Produk Lain</span>
                                </Button>
                            </form>
                        </CardContent>
                    </Card>
                </div>

                <div className="space-y-6">
                    <Card className="border-none shadow-sm rounded-3xl overflow-hidden bg-white">
                        <CardHeader className="bg-muted/30 border-b border-primary/5">
                            <CardTitle className="text-lg flex items-center justify-between">
                                <span className="flex items-center gap-2">
                                    <User className="h-5 w-5 text-primary" />
                                    Pelanggan
                                </span>
                                <div className="flex bg-muted/50 p-1 rounded-xl">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setIsGeneral(true)
                                            form.setValue("studentId", null)
                                            form.setValue("customerName", "Umum")
                                        }}
                                        className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${isGeneral ? 'bg-white shadow-sm text-primary' : 'text-muted-foreground'}`}
                                    >
                                        Umum
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setIsGeneral(false)
                                            form.setValue("customerName", null)
                                        }}
                                        className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${!isGeneral ? 'bg-white shadow-sm text-primary' : 'text-muted-foreground'}`}
                                    >
                                        Siswa
                                    </button>
                                </div>
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-6 space-y-4">
                            {!isGeneral ? (
                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-muted-foreground ml-1">Pilih Siswa</label>
                                    <FormField
                                        control={form.control as any}
                                        name="studentId"
                                        render={({ field }) => (
                                            <FormItem>
                                                <Select onValueChange={field.onChange} defaultValue={field.value || ""}>
                                                    <FormControl>
                                                        <SelectTrigger className="rounded-xl h-11 bg-white border-primary/10">
                                                            <SelectValue placeholder="Pilih Siswa" />
                                                        </SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent className="rounded-xl max-h-[300px]">
                                                        {students.map(s => (
                                                            <SelectItem key={s.id} value={s.id}>{s.name} ({s.rombel.name})</SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                            ) : (
                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-muted-foreground ml-1">Nama Pembeli</label>
                                    <FormField
                                        control={form.control as any}
                                        name="customerName"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormControl>
                                                    <Input
                                                        className="rounded-xl h-11 bg-white border-primary/10"
                                                        {...field}
                                                        value={field.value || ""}
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                            )}

                            <div className="space-y-1.5">
                                <label className="text-xs font-bold text-muted-foreground ml-1">Metode Pembayaran</label>
                                <FormField
                                    control={form.control as any}
                                    name="paymentMethod"
                                    render={({ field }) => (
                                        <FormItem>
                                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                <FormControl>
                                                    <SelectTrigger className="rounded-xl h-11 bg-white border-primary/10">
                                                        <SelectValue />
                                                    </SelectTrigger>
                                                </FormControl>
                                                <SelectContent className="rounded-xl">
                                                    <SelectItem value="CASH">Tunai (Cash)</SelectItem>
                                                    <SelectItem value="TRANSFER">Transfer Bank</SelectItem>
                                                    <SelectItem value="E-WALLET">E-Wallet</SelectItem>
                                                </SelectContent>
                                            </Select>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-none shadow-sm rounded-3xl overflow-hidden bg-primary text-white">
                        <CardHeader>
                            <CardTitle className="text-lg">Ringkasan Pesanan</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex justify-between items-center text-sm opacity-80">
                                <span>Jumlah Item</span>
                                <span className="font-bold">{watchItems.length}</span>
                            </div>
                            <div className="border-t border-white/20 pt-4 opacity-80">
                                <span>Total Pembayaran</span>
                            </div>
                            <div className="text-3xl font-black">
                                Rp {total.toLocaleString("id-ID")}
                            </div>
                        </CardContent>
                        <CardFooter className="pb-6">
                            <Button
                                disabled={loading || fields.some((_, i) => !watchItems[i]?.productId || (watchItems[i]?.quantity || 0) <= 0)}
                                onClick={form.handleSubmit(onSubmit as any)}
                                className="w-full rounded-2xl bg-white text-primary hover:bg-slate-100 font-bold py-6"
                            >
                                {loading ? "Memproses..." : "Selesaikan Transaksi"}
                            </Button>
                        </CardFooter>
                    </Card>
                </div>
            </div>
        </Form>
    )
}
