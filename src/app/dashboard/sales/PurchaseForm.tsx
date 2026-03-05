"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Plus, Trash2, ShoppingCart, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { createPurchase } from "./purchase-actions"
import { updatePurchase } from "./history-actions"
import { SupplierManager } from "./SupplierManager"
import { useRouter } from "next/navigation"

interface PurchaseFormProps {
    products: any[]
    suppliers: any[]
}

export function PurchaseForm({ products, suppliers, purchase, onSuccess, onCancel }: { 
    products: any[]
    suppliers: any[]
    purchase?: any
    onSuccess?: () => void
    onCancel?: () => void
}) {
    const router = useRouter()
    const [loading, setLoading] = useState(false)
    const [supplierId, setSupplierId] = useState(purchase?.supplierId || "")
    const [items, setItems] = useState<any[]>(purchase?.purchasedetail?.map((d: any) => ({
        productId: d.productId,
        quantity: d.quantity,
        costPrice: d.costPrice
    })) || [])
    const [paidAmount, setPaidAmount] = useState<string>(purchase?.paidAmount?.toString() || "0")
    const [date, setDate] = useState<string>(purchase?.date ? new Date(purchase.date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0])

    const addItem = () => {
        setItems([...items, { productId: "", quantity: 1, costPrice: 0 }])
    }

    const removeItem = (index: number) => {
        const newItems = [...items]
        newItems.splice(index, 1)
        setItems(newItems)
    }

    const updateItem = (index: number, field: string, value: any) => {
        const newItems = [...items]
        newItems[index][field] = value

        // Auto-fill cost price if product selected (optional, can be improved)
        if (field === "productId") {
            // we could look up last price, but for now 0
        }

        setItems(newItems)
    }

    const totalAmount = items.reduce((sum, item) => sum + (item.quantity * item.costPrice), 0)
    const remaining = totalAmount - (parseFloat(paidAmount) || 0)

    async function handleSubmit() {
        if (!supplierId) return toast.error("Pilih supplier terlebih dahulu")
        if (items.length === 0) return toast.error("Minimal harus ada 1 barang")
        if (items.some(i => !i.productId || i.quantity <= 0)) return toast.error("Data barang tidak valid")

        setLoading(true)
        const payload = {
            supplierId,
            date,
            items,
            paidAmount: parseFloat(paidAmount),
            amount: totalAmount
        }

        const res = purchase 
            ? await updatePurchase(purchase.id, payload)
            : await createPurchase(payload)
            
        setLoading(false)
        if (res.success) {
            toast.success(purchase ? "Data pembelian diperbarui" : "Pembelian berhasil disimpan")
            if (!purchase) {
                setItems([])
                setPaidAmount("0")
                setSupplierId("")
            }
            if (onSuccess) onSuccess()
            router.refresh()
        } else {
            toast.error(res.error)
        }
    }

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
                <Card className="border-none shadow-sm rounded-3xl overflow-hidden bg-white">
                    <CardHeader className="bg-muted/30 border-b border-primary/5 pb-4">
                        <div className="flex flex-row items-center justify-between">
                            <CardTitle className="text-xl flex items-center gap-2 font-black">
                                <ShoppingCart className="h-5 w-5 text-primary" />
                                Daftar Barang
                            </CardTitle>
                            <Button 
                                onClick={addItem} 
                                size="sm" 
                                variant="outline" 
                                className="rounded-xl border-primary/20 text-primary hover:bg-primary/5 gap-2 px-4"
                            >
                                <Plus size={16} /> Tambah Item
                            </Button>
                        </div>
                    </CardHeader>
                    <CardContent className="p-0">
                        <Table>
                            <TableHeader className="bg-muted/10">
                                <TableRow className="border-primary/5">
                                    <TableHead className="w-[40%] pl-6 py-4 font-bold text-xs uppercase tracking-wider">Produk</TableHead>
                                    <TableHead className="w-[15%] py-4 font-bold text-xs uppercase tracking-wider">Jumlah</TableHead>
                                    <TableHead className="w-[20%] py-4 font-bold text-xs uppercase tracking-wider">Harga Belanja</TableHead>
                                    <TableHead className="w-[20%] py-4 text-right font-bold text-xs uppercase tracking-wider">Subtotal</TableHead>
                                    <TableHead className="w-[5%] pr-6"></TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {items.map((item, index) => (
                                    <TableRow key={index} className="border-primary/5 hover:bg-muted/5 transition-colors">
                                        <TableCell className="pl-6 py-4">
                                            <Select
                                                value={item.productId}
                                                onValueChange={(val) => updateItem(index, "productId", val)}
                                            >
                                                <SelectTrigger className="h-11 rounded-xl bg-white border-primary/10 shadow-sm focus:ring-primary">
                                                    <SelectValue placeholder="Pilih Produk..." />
                                                </SelectTrigger>
                                                <SelectContent className="rounded-xl">
                                                    {products.map(p => (
                                                        <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </TableCell>
                                        <TableCell className="py-4">
                                            <Input
                                                type="number"
                                                min="1"
                                                className="h-11 rounded-xl bg-white border-primary/10 shadow-sm text-center"
                                                value={item.quantity}
                                                onChange={e => updateItem(index, "quantity", parseInt(e.target.value) || 0)}
                                            />
                                        </TableCell>
                                        <TableCell className="py-4">
                                            <Input
                                                type="number"
                                                min="0"
                                                className="h-11 rounded-xl bg-white border-primary/10 shadow-sm font-medium"
                                                value={item.costPrice}
                                                onChange={e => updateItem(index, "costPrice", parseFloat(e.target.value) || 0)}
                                            />
                                        </TableCell>
                                        <TableCell className="py-4 text-right font-black text-sm text-primary">
                                            Rp {(item.quantity * item.costPrice).toLocaleString()}
                                        </TableCell>
                                        <TableCell className="pr-6 py-4">
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-10 w-10 rounded-xl text-rose-500 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                                                onClick={() => removeItem(index)}
                                            >
                                                <Trash2 size={18} />
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                                {items.length > 0 && (
                                    <TableRow className="bg-muted/5 font-black">
                                        <TableCell colSpan={3} className="pl-6 py-4 text-right text-xs uppercase tracking-widest text-muted-foreground font-bold">Total Nilai Barang</TableCell>
                                        <TableCell className="py-4 text-right text-base text-primary">Rp {totalAmount.toLocaleString()}</TableCell>
                                        <TableCell className="pr-6 py-4"></TableCell>
                                    </TableRow>
                                )}
                                {items.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan={5} className="text-center py-16 text-muted-foreground italic">
                                            Belum ada item terpilih. Klik "Tambah Item" untuk mulai.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>

            <div className="space-y-6">
                <Card className="border-none shadow-sm rounded-3xl overflow-hidden bg-white">
                    <CardHeader className="bg-muted/30 border-b border-primary/5 pb-4">
                        <CardTitle className="text-xl font-black">Informasi Stok</CardTitle>
                    </CardHeader>
                    <CardContent className="p-6 space-y-6">
                        <div className="space-y-2">
                            <Label className="text-xs font-bold uppercase tracking-widest text-muted-foreground ml-1">Tanggal Transaksi</Label>
                            <Input
                                type="date"
                                className="h-12 rounded-xl bg-muted/20 border-primary/10 focus:bg-white transition-all font-medium"
                                value={date}
                                onChange={e => setDate(e.target.value)}
                            />
                        </div>

                        <div className="space-y-2">
                            <div className="flex justify-between items-center mb-1">
                                <Label className="text-xs font-bold uppercase tracking-widest text-muted-foreground ml-1">Supplier</Label>
                                <SupplierManager />
                            </div>
                            <Select value={supplierId} onValueChange={setSupplierId}>
                                <SelectTrigger className="h-12 rounded-xl bg-muted/20 border-primary/10 focus:bg-white transition-all">
                                    <SelectValue placeholder="Pilih Supplier" />
                                </SelectTrigger>
                                <SelectContent className="rounded-xl">
                                    {suppliers.map(s => (
                                        <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-none shadow-sm rounded-3xl overflow-hidden bg-primary text-white">
                    <CardContent className="p-8 space-y-6">
                        <div className="flex justify-between items-center opacity-80 text-sm">
                            <span className="font-medium tracking-wide">TOTAL BELANJA</span>
                            <span className="font-black text-base">Rp {totalAmount.toLocaleString()}</span>
                        </div>

                        <div className="space-y-2 bg-white/10 p-4 rounded-2xl border border-white/10">
                            <Label className="text-[10px] font-black uppercase tracking-[0.2em] text-white/70 ml-1">JUMLAH DIBAYAR (KAS KELUAR)</Label>
                            <Input
                                type="number"
                                value={paidAmount}
                                onChange={e => setPaidAmount(e.target.value)}
                                className="bg-transparent border-none text-3xl font-black text-right focus-visible:ring-0 p-0 h-auto placeholder:text-white/30"
                            />
                        </div>

                        <div className="flex justify-between items-center pt-2 border-t border-white/10">
                            <span className="text-sm font-medium tracking-wide opacity-80">SISA HUTANG</span>
                            <span className={`text-xl font-black ${remaining > 0 ? "text-yellow-300" : "text-emerald-300"}`}>
                                Rp {Math.max(0, remaining).toLocaleString()}
                            </span>
                        </div>

                        <Button
                            className="w-full h-14 rounded-2xl bg-white text-primary hover:bg-slate-50 font-black text-lg shadow-xl shadow-primary/20 transition-all active:scale-[0.98] disabled:opacity-50"
                            onClick={handleSubmit}
                            disabled={loading || items.length === 0}
                        >
                            {loading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <ShoppingCart className="mr-2 h-5 w-5" />}
                            {purchase ? "PERBARUI PEMBELIAN" : "SIMPAN PEMBELIAN"}
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
