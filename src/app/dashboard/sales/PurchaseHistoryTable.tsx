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
import { Eye, CreditCard, CheckCircle2, Loader2, AlertCircle } from "lucide-react"
import { payPurchaseDebt } from "./history-actions"
import { toast } from "sonner"
import { useRouter } from "next/navigation"

export function PurchaseHistoryTable({ purchases }: { purchases: any[] }) {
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
                        <TableHead className="font-bold">Tanggal</TableHead>
                        <TableHead className="font-bold">Supplier</TableHead>
                        <TableHead className="font-bold">Status</TableHead>
                        <TableHead className="font-bold text-right">Total</TableHead>
                        <TableHead className="font-bold text-right">Terbayar</TableHead>
                        <TableHead className="font-bold text-right">Sisa Hutang</TableHead>
                        <TableHead className="font-bold"></TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {purchases.map((p) => (
                        <TableRow key={p.id} className="group hover:bg-muted/20">
                            <TableCell className="whitespace-nowrap">
                                {format(new Date(p.date), "dd MMM yyyy", { locale: id })}
                            </TableCell>
                            <TableCell>
                                <div className="font-medium">{p.supplier.name}</div>
                                <div className="text-xs text-muted-foreground">{p.details.length} jenis barang</div>
                            </TableCell>
                            <TableCell>
                                <Badge variant="outline" className={`
                                    ${p.status === 'PAID' ? 'bg-green-50 text-green-700 border-green-200' :
                                        p.status === 'PARTIAL' ? 'bg-yellow-50 text-yellow-700 border-yellow-200' :
                                            'bg-red-50 text-red-700 border-red-200'}
                                `}>
                                    {p.status === 'PAID' ? 'LUNAS' : p.status === 'PARTIAL' ? 'SEBAGIAN' : 'BELUM LUNAS'}
                                </Badge>
                            </TableCell>
                            <TableCell className="text-right font-medium">Rp {p.totalAmount.toLocaleString()}</TableCell>
                            <TableCell className="text-right text-green-600">Rp {p.paidAmount.toLocaleString()}</TableCell>
                            <TableCell className="text-right font-bold text-red-600">
                                {p.remainingAmount > 0 ? `Rp ${p.remainingAmount.toLocaleString()}` : '-'}
                            </TableCell>
                            <TableCell>
                                {p.status !== 'PAID' && (
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        className="h-8 gap-2 border-red-200 text-red-700 hover:bg-red-50 hover:text-red-800"
                                        onClick={() => setSelectedDebt(p)}
                                    >
                                        <CreditCard size={14} /> Bayar
                                    </Button>
                                )}
                                {p.status === 'PAID' && (
                                    <div className="flex justify-end text-green-600">
                                        <CheckCircle2 size={20} />
                                    </div>
                                )}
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
