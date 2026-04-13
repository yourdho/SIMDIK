"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { Button } from "@/components/ui/button"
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { createProduct, updateProduct } from "./actions"
import { ProductSchema } from "@/lib/schemas"
import { Plus, Edit } from "lucide-react"
import { toast } from "sonner"

interface ProductFormProps {
    trigger?: React.ReactNode
    onSuccess?: () => void
    product?: {
        id: string
        name: string
        category: string
        price: number
        stock: number
        sku?: string | null
        purchasePrice?: number
    }
    open?: boolean
    onOpenChange?: (open: boolean) => void
}

export function ProductForm({ trigger, onSuccess, product, open: controlledOpen, onOpenChange }: ProductFormProps) {
    const [internalOpen, setInternalOpen] = useState(false)
    const isControlled = controlledOpen !== undefined
    const open = isControlled ? controlledOpen : internalOpen
    const setOpen = isControlled ? (onOpenChange || (() => { })) : setInternalOpen
    const [loading, setLoading] = useState(false)

    const form = useForm<z.infer<typeof ProductSchema>>({
        resolver: zodResolver(ProductSchema) as any,
        defaultValues: {
            name: product?.name || "",
            sku: product?.sku || "",
            category: (product?.category || "SERAGAM") as string,
            price: product?.price || 0,
            purchasePrice: (product as any)?.purchasePrice || 0,
            stock: product?.stock || 0
        },
    })

    async function onSubmit(values: z.infer<typeof ProductSchema>) {
        setLoading(true)
        try {
            const res = product
                ? await updateProduct(product.id, values)
                : await createProduct(values)

            if (res.error) {
                toast.error(res.error)
            } else {
                toast.success(product ? "Produk berhasil diperbarui" : "Produk berhasil ditambahkan")
                setOpen(false)
                form.reset()
                if (onSuccess) onSuccess()
            }
        } catch (error) {
            toast.error("Gagal menyimpan produk")
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            {(!isControlled || trigger) && (
                <DialogTrigger asChild>
                    {trigger ? trigger : (
                        <Button className="rounded-full px-6 bg-primary hover:bg-primary/90 shadow-md">
                            <Plus className="mr-2 h-4 w-4" /> Tambah Item
                        </Button>
                    )}
                </DialogTrigger>
            )}
            <DialogContent className="sm:max-w-[425px] rounded-3xl">
                <DialogHeader>
                    <DialogTitle>Tambah Produk Baru</DialogTitle>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit as any)} className="space-y-4">
                        <FormField
                            control={form.control as any}
                            name="name"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Nama Produk</FormLabel>
                                    <FormControl>
                                        <Input placeholder="Seragam Batik Lengan Pendek" className="rounded-xl h-11" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control as any}
                            name="sku"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Kode SKU / Barcode</FormLabel>
                                    <FormControl>
                                        <Input 
                                            placeholder="Scan atau ketik kode barcode..." 
                                            className="rounded-xl h-11 font-mono tracking-wider" 
                                            {...field} 
                                            value={field.value || ''} 
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control as any}
                            name="category"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Kategori</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                            <SelectTrigger className="rounded-xl h-11">
                                                <SelectValue placeholder="Pilih Kategori" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent className="rounded-xl">
                                            <SelectItem value="SERAGAM">Seragam</SelectItem>
                                            <SelectItem value="ALAT_TULIS">Alat Tulis</SelectItem>
                                            <SelectItem value="BUKU">Buku</SelectItem>
                                            <SelectItem value="LAINNYA">Lainnya</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control as any}
                                name="purchasePrice"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Harga Beli (Rp)</FormLabel>
                                        <FormControl>
                                            <Input type="number" className="rounded-xl h-11" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control as any}
                                name="price"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Harga Jual (Rp)</FormLabel>
                                        <FormControl>
                                            <Input type="number" className="rounded-xl h-11" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>
                        <FormField
                            control={form.control as any}
                            name="stock"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{product ? "Stok Saat Ini" : "Stok Awal"}</FormLabel>
                                    <FormControl>
                                        <Input type="number" className="rounded-xl h-11" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <Button type="submit" disabled={loading} className="w-full rounded-xl py-6 mt-4">
                            {loading ? "Menyimpan..." : "Simpan Produk"}
                        </Button>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
