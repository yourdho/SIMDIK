"use client"

import { useState } from "react"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { format } from "date-fns"
import { id } from "date-fns/locale"
import { PurchaseForm } from "./PurchaseForm"
import { Eye, CreditCard, CheckCircle2, Loader2, AlertCircle, Trash2, Pencil } from "lucide-react"
import { payPurchaseDebt, deletePurchase } from "./history-actions"
import { toast } from "sonner"
import { useRouter } from "next/navigation"
import { PurchaseDetailDialog } from "./PurchaseDetailDialog"

export function PurchaseHistoryTable({ 
    purchases, 
    products, 
    suppliers,
    onEdit,
    hidePayment = false
}: { 
    purchases: any[], 
    products: any[], 
    suppliers: any[],
    onEdit?: (purchase: any) => void,
    hidePayment?: boolean
}) {
    const [selectedDebt, setSelectedDebt] = useState<any>(null)
    const [payAmount, setPayAmount] = useState("")
    const [loading, setLoading] = useState(false)
    const router = useRouter()

    async function handlePayDebt() {
        if (!selectedDebt || !payAmount) return
        setLoading(true)

        const res = await payPurchaseDebt(selectedDebt.id, parseFloat(payAmount))
        setLoading(false)

        if (res.success) {
            toast.success("Pembayaran hutang berhasil")
            setSelectedDebt(null)
            setPayAmount("")
            router.refresh()
        } else {
            toast.error(res.error)
        }
    }

    async function handleDelete(id: string) {
        if (!confirm("Apakah Anda yakin ingin menghapus data pembelian ini? Stok barang akan dikembalikan (dikurangi) dan riwayat kas terkait akan dihapus.")) return

        setLoading(true)
        const res = await deletePurchase(id)
        setLoading(false)

        if (res.success) {
            toast.success("Data pembelian berhasil dihapus")
            router.refresh()
        } else {
            toast.error(res.error)
        }
    }

    return (
        <div className="space-y-4">
            {/* Debt Payment Dialog */}
            <Dialog open={!!selectedDebt} onOpenChange={(open) => !open && setSelectedDebt(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Bayar Hutang Supplier</DialogTitle>
                    </DialogHeader>
                    {selectedDebt && (
                        <div className="space-y-4">
                            <div className="p-4 bg-slate-50 rounded-lg space-y-2 text-sm">
                                <div className="flex justify-between">
                                    <span>Supplier</span>
                                    <span className="font-bold">{selectedDebt.supplier.name}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span>Total Tagihan</span>
                                    <span>Rp {selectedDebt.totalAmount.toLocaleString()}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span>Sudah Dibayar</span>
                                    <span>Rp {selectedDebt.paidAmount.toLocaleString()}</span>
                                </div>
                                <div className="flex justify-between border-t pt-2 mt-2">
                                    <span className="font-bold">Sisa Hutang</span>
                                    <span className="font-bold text-red-600">Rp {selectedDebt.remainingAmount.toLocaleString()}</span>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label>Nominal Pembayaran</Label>
                                <Input
                                    type="number"
                                    value={payAmount}
                                    onChange={e => setPayAmount(e.target.value)}
                                    max={selectedDebt.remainingAmount}
                                />
                                <p className="text-xs text-muted-foreground">Maksimal: Rp {selectedDebt.remainingAmount}</p>
                            </div>

                            <Button onClick={handlePayDebt} disabled={loading} className="w-full">
                                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Proses Pembayaran
                            </Button>
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            <Table>
                <TableHeader className="bg-muted/30">
                    <TableRow className="hover:bg-transparent border-none">
                        <TableHead className="font-bold text-xs uppercase tracking-wider pl-6 py-4">Tanggal</TableHead>
                        <TableHead className="font-bold text-xs uppercase tracking-wider py-4">Supplier</TableHead>
                        <TableHead className="font-bold text-xs uppercase tracking-wider py-4 text-center">Status</TableHead>
                        <TableHead className="font-bold text-xs uppercase tracking-wider py-4 text-right">Total Tagihan</TableHead>
                        <TableHead className="font-bold text-xs uppercase tracking-wider py-4 text-right">Dibayar</TableHead>
                        <TableHead className="font-bold text-xs uppercase tracking-wider py-4 text-right">Sisa Hutang</TableHead>
                        <TableHead className="font-bold text-xs uppercase tracking-wider pr-6 py-4 text-right">Aksi</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {purchases.map((p) => (
                        <TableRow key={p.id} className="group hover:bg-muted/20 border-primary/5">
                            <TableCell className="whitespace-nowrap pl-6 py-4">
                                {format(new Date(p.date), "dd MMM yyyy", { locale: id })}
                            </TableCell>
                            <TableCell className="py-4">
                                <div className="font-medium">{p.supplier.name}</div>
                                <div className="text-[10px] text-muted-foreground flex flex-col gap-0.5">
                                    <span>{p.purchasedetail?.length || 0} Jenis Barang</span>
                                    <span className="font-bold text-primary">{(p.purchasedetail || []).reduce((acc: number, d: any) => acc + d.quantity, 0)} Pcs</span>
                                </div>
                            </TableCell>
                            <TableCell className="py-4 text-center">
                                <Badge variant="outline" className={`
                                    rounded-lg font-bold text-[10px] px-2 py-0
                                    ${p.status === 'PAID' ? 'bg-green-50 text-green-700 border-green-200' :
                                        p.status === 'PARTIAL' ? 'bg-yellow-50 text-yellow-700 border-yellow-200' :
                                            'bg-red-50 text-red-700 border-red-200'}
                                `}>
                                    {p.status === 'PAID' ? 'LUNAS' : p.status === 'PARTIAL' ? 'SEBAGIAN' : 'BELUM LUNAS'}
                                </Badge>
                            </TableCell>
                            <TableCell className="text-right font-medium py-4">Rp {p.totalAmount.toLocaleString()}</TableCell>
                            <TableCell className="text-right text-green-600 py-4">Rp {p.paidAmount.toLocaleString()}</TableCell>
                            <TableCell className="text-right font-bold text-red-600 py-4">
                                {p.remainingAmount > 0 ? `Rp ${p.remainingAmount.toLocaleString()}` : '-'}
                            </TableCell>
                            <TableCell className="pr-6 py-4 text-right">
                                <div className="flex items-center justify-end gap-2">
                                    <PurchaseDetailDialog purchase={p} />
                                    {onEdit && (
                                        <Button 
                                            variant="ghost" 
                                            size="icon" 
                                            className="h-9 w-9 rounded-xl text-muted-foreground hover:text-blue-600 hover:bg-blue-50 transition-colors"
                                            onClick={() => onEdit(p)}
                                        >
                                            <Pencil size={16} />
                                        </Button>
                                    )}
                                    {!hidePayment && p.status !== 'PAID' && (
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            className="h-9 rounded-xl gap-2 border-emerald-200 bg-emerald-50/50 text-emerald-700 hover:bg-emerald-100 hover:text-emerald-800 transition-all font-bold px-4 shadow-sm"
                                            onClick={() => setSelectedDebt(p)}
                                        >
                                            <CreditCard size={14} className="animate-pulse" /> Bayar
                                        </Button>
                                    )}
                                    {p.status === 'PAID' && (
                                        <div className="flex justify-end text-emerald-600 px-3 bg-emerald-50 rounded-xl h-9 items-center border border-emerald-100 shadow-sm">
                                            <CheckCircle2 size={16} className="mr-1.5" />
                                            <span className="text-[10px] font-black uppercase tracking-wider">Lunas</span>
                                        </div>
                                    )}
                                    <Button
                                        size="icon"
                                        variant="ghost"
                                        className="h-9 w-9 rounded-xl text-muted-foreground hover:text-rose-600 hover:bg-rose-50 transition-colors"
                                        onClick={() => handleDelete(p.id)}
                                        disabled={loading}
                                    >
                                        <Trash2 size={16} />
                                    </Button>
                                </div>
                            </TableCell>
                        </TableRow>
                    ))}
                    {purchases.length === 0 && (
                        <TableRow>
                            <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                                Belum ada riwayat pembelian stok.
                            </TableCell>
                        </TableRow>
                    )}
                </TableBody>
            </Table>
        </div>
    )
}
