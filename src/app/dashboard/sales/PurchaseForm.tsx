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
import { SupplierManager } from "./SupplierManager"
import { useRouter } from "next/navigation"

interface PurchaseFormProps {
    products: any[]
    suppliers: any[]
}

export function PurchaseForm({ products, suppliers }: PurchaseFormProps) {
    const router = useRouter()
    const [loading, setLoading] = useState(false)
    const [supplierId, setSupplierId] = useState("")
    const [items, setItems] = useState<any[]>([])
    const [paidAmount, setPaidAmount] = useState<string>("0")
    const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0])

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

        const res = await createPurchase(payload)
        setLoading(false)

        if (res.success) {
            toast.success("Pembelian berhasil disimpan")
            setItems([])
            setPaidAmount("0")
            setSupplierId("")
            router.refresh()
        } else {
            toast.error(res.error)
        }
    }

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                        <CardTitle className="text-lg">Daftar Barang Belanja</CardTitle>
                        <Button onClick={addItem} size="sm" variant="outline" className="gap-2">
                            <Plus size={16} /> Tambah Item
                        </Button>
                    </CardHeader>
                    <CardContent className="p-0">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-[40%]">Produk</TableHead>
                                    <TableHead className="w-[15%]">Jml</TableHead>
                                    <TableHead className="w-[20%]">Harga Beli (@)</TableHead>
                                    <TableHead className="w-[20%] text-right">Subtotal</TableHead>
                                    <TableHead className="w-[5%]"></TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {items.map((item, index) => (
                                    <TableRow key={index}>
                                        <TableCell>
                                            <Select
                                                value={item.productId}
                                                onValueChange={(val) => updateItem(index, "productId", val)}
                                            >
                                                <SelectTrigger className="h-8">
                                                    <SelectValue placeholder="Pilih Produk..." />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {products.map(p => (
                                                        <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </TableCell>
                                        <TableCell>
                                            <Input
                                                type="number"
                                                min="1"
                                                className="h-8"
                                                value={item.quantity}
                                                onChange={e => updateItem(index, "quantity", parseInt(e.target.value) || 0)}
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <Input
                                                type="number"
                                                min="0"
                                                className="h-8"
                                                value={item.costPrice}
                                                onChange={e => updateItem(index, "costPrice", parseFloat(e.target.value) || 0)}
                                            />
                                        </TableCell>
                                        <TableCell className="text-right font-medium">
                                            {(item.quantity * item.costPrice).toLocaleString()}
                                        </TableCell>
                                        <TableCell>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-8 w-8 text-destructive hover:bg-destructive/10"
                                                onClick={() => removeItem(index)}
                                            >
                                                <Trash2 size={14} />
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                                {items.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                                            Klik "Tambah Item" untuk mulai input
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>

            <div className="space-y-6">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg">Informasi Transaksi</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Label>Tanggal Transaksi</Label>
                            <Input
                                type="date"
                                value={date}
                                onChange={e => setDate(e.target.value)}
                            />
                        </div>

                        <div className="space-y-2">
                            <div className="flex justify-between">
                                <Label>Supplier</Label>
                                <SupplierManager />
                            </div>
                            <Select value={supplierId} onValueChange={setSupplierId}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Pilih Supplier" />
                                </SelectTrigger>
                                <SelectContent>
                                    {suppliers.map(s => (
                                        <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </CardContent>
                </Card>

                <Card className="bg-muted/30">
                    <CardContent className="pt-6 space-y-4">
                        <div className="flex justify-between text-sm">
                            <span>Total Belanja</span>
                            <span className="font-bold">Rp {totalAmount.toLocaleString()}</span>
                        </div>

                        <div className="space-y-2">
                            <Label>Nominal Dibayar (Kas Keluar)</Label>
                            <Input
                                type="number"
                                value={paidAmount}
                                onChange={e => setPaidAmount(e.target.value)}
                                className="font-bold text-right"
                            />
                        </div>

                        <div className="flex justify-between items-center pt-2 border-t">
                            <span className="text-sm font-medium">Sisa Hutang</span>
                            <span className={remaining > 0 ? "text-red-500 font-bold" : "text-green-600 font-bold"}>
                                Rp {Math.max(0, remaining).toLocaleString()}
                            </span>
                        </div>

                        <Button
                            className="w-full mt-4 bg-primary hover:bg-primary/90"
                            size="lg"
                            onClick={handleSubmit}
                            disabled={loading || items.length === 0}
                        >
                            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ShoppingCart className="mr-2 h-4 w-4" />}
                            Simpan Transaksi
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
