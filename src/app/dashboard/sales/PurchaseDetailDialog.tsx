"use client"

import { useState } from "react"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Info, Loader2, Receipt, History, Package2, Truck } from "lucide-react"
import { getPurchaseTransactions } from "./history-actions"
import { format } from "date-fns"
import { id } from "date-fns/locale"
import { Badge } from "@/components/ui/badge"

interface PurchaseDetailDialogProps {
    purchase: {
        id: string
        date: Date
        totalAmount: number
        paidAmount: number
        remainingAmount: number
        status: string
        supplier: {
            name: string
        }
        purchasedetail: any[]
    }
}

export function PurchaseDetailDialog({ purchase }: PurchaseDetailDialogProps) {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)
    const [transactions, setTransactions] = useState<any[]>([])

    const fetchTransactions = async () => {
        setLoading(true)
        try {
            const res = await getPurchaseTransactions(purchase.id)
            if (res && res.success && 'transactions' in res) {
                setTransactions((res.transactions as any[]) || [])
            }
        } catch (error) {
            console.error("Fetch transactions error:", error)
        } finally {
            setLoading(false)
        }
    }

    const totalPcs = purchase.purchasedetail.reduce((acc, d) => acc + d.quantity, 0)

    return (
        <Dialog open={open} onOpenChange={(v) => {
            setOpen(v)
            if (v) fetchTransactions()
        }}>
            <DialogTrigger asChild>
                <Button variant="ghost" size="icon" className="h-9 w-9 rounded-xl text-muted-foreground hover:bg-primary/5 hover:text-primary transition-colors">
                    <Info size={18} className="text-primary" />
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px] rounded-3xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                            <Truck className="h-4 w-4 text-primary" />
                        </div>
                        Detail Pembelian Stok
                    </DialogTitle>
                    <DialogDescription>
                        Ref: {purchase.id.substring(0, 8)} • {format(new Date(purchase.date), "dd MMMM yyyy", { locale: id })}
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-6 py-4">
                    {/* Supplier & Status */}
                    <div className="flex justify-between items-center p-4 bg-slate-50 rounded-2xl border border-slate-100">
                        <div>
                            <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Supplier</p>
                            <p className="text-lg font-black text-foreground">{purchase.supplier.name}</p>
                        </div>
                        <Badge className={
                            purchase.status === 'PAID' ? "bg-emerald-500 text-white" :
                            purchase.status === 'PARTIAL' ? "bg-amber-500 text-white" :
                            "bg-rose-500 text-white"
                        }>
                            {purchase.status === 'PAID' ? 'LUNAS' : purchase.status === 'PARTIAL' ? 'SEBAGIAN' : 'BELUM BAYAR'}
                        </Badge>
                    </div>

                    {/* Summary Info */}
                    <div className="grid grid-cols-3 gap-4">
                        <div className="bg-muted/30 p-3 rounded-2xl border border-border/50">
                            <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider mb-1">Total Tagihan</p>
                            <p className="text-sm font-black text-foreground">Rp {purchase.totalAmount.toLocaleString("id-ID")}</p>
                        </div>
                        <div className="bg-emerald-50/50 p-3 rounded-2xl border border-emerald-100/50">
                            <p className="text-[10px] text-emerald-600 uppercase font-bold tracking-wider mb-1">Dibayar</p>
                            <p className="text-sm font-black text-emerald-600">Rp {purchase.paidAmount.toLocaleString("id-ID")}</p>
                        </div>
                        <div className="bg-rose-50/50 p-3 rounded-2xl border border-rose-100/50">
                            <p className="text-[10px] text-rose-600 uppercase font-bold tracking-wider mb-1">Sisa Hutang</p>
                            <p className="text-sm font-black text-rose-600">Rp {purchase.remainingAmount.toLocaleString("id-ID")}</p>
                        </div>
                    </div>

                    {/* Items List */}
                    <div className="space-y-3">
                        <h4 className="text-sm font-bold flex items-center gap-2">
                            <Package2 size={16} className="text-muted-foreground" />
                            Daftar Barang ({totalPcs} pcs)
                        </h4>
                        <div className="border border-slate-100 rounded-2xl overflow-hidden">
                            <table className="w-full text-xs">
                                <thead className="bg-slate-50 border-b border-slate-100">
                                    <tr>
                                        <th className="px-4 py-2 text-left font-bold text-muted-foreground uppercase text-[9px]">Nama Barang</th>
                                        <th className="px-4 py-2 text-center font-bold text-muted-foreground uppercase text-[9px]">Jumlah</th>
                                        <th className="px-4 py-2 text-right font-bold text-muted-foreground uppercase text-[9px]">Harga</th>
                                        <th className="px-4 py-2 text-right font-bold text-muted-foreground uppercase text-[9px]">Subtotal</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {purchase.purchasedetail.map((d: any) => (
                                        <tr key={d.id} className="border-b border-slate-50 last:border-0">
                                            <td className="px-4 py-3 font-medium">{d.product.name}</td>
                                            <td className="px-4 py-3 text-center">{d.quantity} pcs</td>
                                            <td className="px-4 py-3 text-right">Rp {d.costPrice.toLocaleString("id-ID")}</td>
                                            <td className="px-4 py-3 text-right font-bold">Rp {d.subtotal.toLocaleString("id-ID")}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Transaction History */}
                    <div className="space-y-3">
                        <h4 className="text-sm font-bold flex items-center gap-2">
                            <History size={16} className="text-muted-foreground" />
                            Riwayat Pembayaran Kas
                        </h4>
                        
                        {loading ? (
                            <div className="flex flex-col items-center justify-center py-6 text-muted-foreground">
                                <Loader2 className="h-6 w-6 animate-spin mb-2" />
                                <p className="text-[10px]">Memuat riwayat...</p>
                            </div>
                        ) : transactions.length > 0 ? (
                            <div className="space-y-2">
                                {transactions.map((tx) => (
                                    <div key={tx.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
                                        <div className="space-y-0.5">
                                            <p className="text-[11px] font-bold text-foreground">{tx.description}</p>
                                            <div className="flex items-center gap-2">
                                                <Badge variant="outline" className="text-[9px] h-4 font-bold border-rose-200 text-rose-600 bg-rose-50 uppercase">
                                                    {tx.paymentMethod}
                                                </Badge>
                                                <span className="text-[10px] text-muted-foreground">
                                                    {format(new Date(tx.date), "dd MMM yyyy HH:mm", { locale: id })}
                                                </span>
                                            </div>
                                        </div>
                                        <p className="text-sm font-black text-rose-600">
                                            - Rp {tx.amount.toLocaleString("id-ID")}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-6 bg-muted/20 rounded-2xl border border-dashed border-border">
                                <p className="text-[10px] text-muted-foreground">Belum ada riwayat pembayaran yang tercatat</p>
                            </div>
                        )}
                    </div>
                </div>

                <div className="flex justify-end pt-2">
                    <Button variant="outline" onClick={() => setOpen(false)} className="rounded-xl px-8 border-primary/10 hover:bg-primary/5">
                        Tutup
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    )
}
