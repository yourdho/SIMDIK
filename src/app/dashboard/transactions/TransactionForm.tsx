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
import { createTransaction, updateTransaction } from "./actions"
import { TransactionSchema } from "@/lib/schemas"
import { Plus, Camera, Upload, X, Loader2, Image as ImageIcon } from "lucide-react"
import { toast } from "sonner"
import { useEffect } from "react"

export function TransactionForm({ 
    students, 
    categories = [],
    children,
    mode = "create",
    initialData
}: { 
    students: any[], 
    categories?: any[],
    children?: React.ReactNode,
    mode?: "create" | "edit",
    initialData?: any
}) {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)

    const [uploading, setUploading] = useState(false)

    // Helper to find category ID by name
    const findCategoryIdByName = (name: string) => {
        if (!name) return "";
        const found = categories.find(c => c.name.toUpperCase() === name.toUpperCase());
        return found ? found.id : "";
    };

    const form = useForm<z.infer<typeof TransactionSchema>>({
        resolver: zodResolver(TransactionSchema) as any,
        defaultValues: {
            type: initialData?.type || "IN",
            amount: initialData?.amount || 0,
            category: initialData?.category || "",
            categoryId: initialData?.categoryId || findCategoryIdByName(initialData?.category),
            description: initialData?.description || "",
            paymentMethod: initialData?.paymentMethod || "CASH",
            studentId: initialData?.studentId || "null",
            proofImage: initialData?.proofImage || "",
            referenceNumber: initialData?.referenceNumber || ""
        },
    })

    // Reset form when initialData changes (for Edit mode)
    useEffect(() => {
        if (mode === "edit" && initialData && open) {
            form.reset({
                type: initialData.type,
                amount: initialData.amount,
                category: initialData.category,
                categoryId: initialData.categoryId || findCategoryIdByName(initialData.category),
                description: initialData.description || "",
                paymentMethod: initialData.paymentMethod,
                studentId: initialData.studentId || "null",
                proofImage: initialData.proofImage || "",
                referenceNumber: initialData.referenceNumber || ""
            })
        }
    }, [initialData, mode, open, form])

    async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0]
        if (!file) return

        setUploading(true)
        const formData = new FormData()
        formData.append("file", file)

        try {
            const res = await fetch("/api/upload", {
                method: "POST",
                body: formData
            })
            const data = await res.json()
            if (data.url) {
                form.setValue("proofImage", data.url)
                toast.success("Gambar berhasil diunggah")
            } else {
                throw new Error(data.error || "Gagal mengunggah")
            }
        } catch (error: any) {
            toast.error(error.message || "Terjadi kesalahan saat mengunggah")
        } finally {
            setUploading(false)
        }
    }

    async function onSubmit(values: z.infer<typeof TransactionSchema>) {
        setLoading(true)
        try {
            if (mode === "edit" && initialData?.id) {
                const res = await updateTransaction(initialData.id, values)
                if (res.error) throw new Error(res.error)
                toast.success("Transaksi diperbarui")
            } else {
                await createTransaction(values)
                toast.success("Transaksi berhasil dicatat")
            }
            setOpen(false)
            if (mode === "create") form.reset()
        } catch (error: any) {
            toast.error(error.message || "Gagal menyimpan transaksi")
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {children || (
                    <Button className="rounded-full px-6 bg-primary hover:bg-primary/90 shadow-md">
                        <Plus className="mr-2 h-4 w-4" /> Tambah Transaksi
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px] rounded-3xl">
                <DialogHeader>
                    <DialogTitle>{mode === "edit" ? "Edit Transaksi" : "Catat Transaksi Baru"}</DialogTitle>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="type"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Jenis Transaksi</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                            <SelectTrigger className="rounded-xl h-11">
                                                <SelectValue />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent className="rounded-xl">
                                            <SelectItem value="IN">Pemasukan (IN)</SelectItem>
                                            <SelectItem value="OUT">Pengeluaran (OUT)</SelectItem>
                                        </SelectContent>
                                    </Select>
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
                                        <Input type="number" className="rounded-xl h-11" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="categoryId"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Kategori</FormLabel>
                                    <Select 
                                        onValueChange={(val) => {
                                            field.onChange(val)
                                            const cat = categories.find(c => c.id === val)
                                            if (cat) {
                                                form.setValue("category", cat.name)
                                            }
                                        }} 
                                        defaultValue={field.value || ""}
                                    >
                                        <FormControl>
                                            <SelectTrigger className="rounded-xl h-11">
                                                <SelectValue placeholder="Pilih Kategori" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent className="rounded-xl">
                                            {categories.map((cat) => (
                                                <SelectItem key={cat.id} value={cat.id}>
                                                    {cat.name}
                                                </SelectItem>
                                            ))}
                                            {categories.length === 0 && (
                                                <div className="p-2 text-xs text-muted-foreground text-center">
                                                    Belum ada kategori. Silahkan buat di tab Kategori.
                                                </div>
                                            )}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="studentId"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Siswa (Opsional)</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                            <SelectTrigger className="rounded-xl h-11">
                                                <SelectValue placeholder="Pilih Siswa" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent className="rounded-xl">
                                            <SelectItem value="null">-- Bukan Siswa --</SelectItem>
                                            {students.map(s => (
                                                <SelectItem key={s.id} value={s.id}>{s.name} - {s.rombel.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="description"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Keterangan</FormLabel>
                                    <FormControl>
                                        <Input className="rounded-xl h-11" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="referenceNumber"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>No. Bukti Fisik</FormLabel>
                                        <FormControl>
                                            <Input className="rounded-xl h-11" placeholder="Halaman/No. Buku" {...field} value={field.value || ""} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="proofImage"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Foto Bukti</FormLabel>
                                        <FormControl>
                                            <div className="space-y-2">
                                                {field.value ? (
                                                    <div className="relative h-24 w-full rounded-xl overflow-hidden border border-border group">
                                                        <img src={field.value} alt="Bukti" className="h-full w-full object-cover" />
                                                        <button 
                                                            type="button"
                                                            onClick={() => field.onChange("")}
                                                            className="absolute top-1 right-1 h-6 w-6 rounded-full bg-rose-500 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                                                        >
                                                            <X size={12} />
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <div className="grid grid-cols-2 gap-2">
                                                        <label className="flex flex-col items-center justify-center h-20 rounded-xl border-2 border-dashed border-primary/20 bg-primary/5 hover:bg-primary/10 transition-colors cursor-pointer group">
                                                            <Upload size={18} className="text-primary mb-1 group-hover:scale-110 transition-transform" />
                                                            <span className="text-[10px] font-bold text-primary uppercase">Upload</span>
                                                            <input type="file" accept="image/*" className="hidden" onChange={handleFileUpload} disabled={uploading} />
                                                        </label>
                                                        <label className="flex flex-col items-center justify-center h-20 rounded-xl border-2 border-dashed border-emerald-200 bg-emerald-50 hover:bg-emerald-100 transition-colors cursor-pointer group">
                                                            <Camera size={18} className="text-emerald-600 mb-1 group-hover:scale-110 transition-transform" />
                                                            <span className="text-[10px] font-bold text-emerald-600 uppercase">Kamera</span>
                                                            <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handleFileUpload} disabled={uploading} />
                                                        </label>
                                                    </div>
                                                )}
                                                {uploading && (
                                                    <div className="flex items-center gap-2 text-[10px] text-primary font-bold animate-pulse">
                                                        <Loader2 className="h-3 w-3 animate-spin" />
                                                        Mengunggah...
                                                    </div>
                                                )}
                                            </div>
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>
                        <Button type="submit" disabled={loading} className="w-full rounded-xl py-6">
                            {mode === "edit" ? "Update Transaksi" : "Simpan Transaksi"}
                        </Button>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
