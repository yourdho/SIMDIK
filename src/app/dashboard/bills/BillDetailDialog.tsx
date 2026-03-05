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
import { Info, Loader2, Receipt, History } from "lucide-react"
import { getBillTransactions } from "./actions"
import { format } from "date-fns"
import { id } from "date-fns/locale"
import { Badge } from "@/components/ui/badge"

interface BillDetailDialogProps {
    bill: {
        id: string
        title: string
        amount: number
        paidAmount: number
        student: {
            name: string
        }
    }
}

export function BillDetailDialog({ bill }: BillDetailDialogProps) {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)
    const [transactions, setTransactions] = useState<any[]>([])

    const fetchTransactions = async () => {
        setLoading(true)
        try {
            const res = await getBillTransactions(bill.id)
            if (res.transactions) {
                setTransactions(res.transactions)
            }
        } catch (error) {
            console.error(error)
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={(v) => {
            setOpen(v)
            if (v) fetchTransactions()
        }}>
            <DialogTrigger asChild>
                <Button variant="outline" size="icon" className="h-8 w-8 rounded-full border-primary/20 hover:bg-primary/5 mr-2">
                    <Info size={16} className="text-primary" />
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px] rounded-3xl">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                            <Receipt className="h-4 w-4 text-primary" />
                        </div>
                        Detail Tagihan & Pembayaran
                    </DialogTitle>
                    <DialogDescription>
                        {bill.student.name} - {bill.title}
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-6 py-4">
                    {/* Summary Info */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="bg-muted/30 p-3 rounded-2xl border border-border/50">
                            <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider mb-1">Total Tagihan</p>
                            <p className="text-lg font-black">Rp {bill.amount.toLocaleString("id-ID")}</p>
                        </div>
                        <div className="bg-emerald-50/50 p-3 rounded-2xl border border-emerald-100/50">
                            <p className="text-[10px] text-emerald-600 uppercase font-bold tracking-wider mb-1">Sudah Dibayar</p>
                            <p className="text-lg font-black text-emerald-600">Rp {bill.paidAmount.toLocaleString("id-ID")}</p>
                        </div>
                    </div>

                    {/* Transaction History */}
                    <div className="space-y-3">
                        <h4 className="text-sm font-bold flex items-center gap-2">
                            <History size={16} className="text-muted-foreground" />
                            Riwayat Pembayaran
                        </h4>
                        
                        {loading ? (
                            <div className="flex flex-col items-center justify-center py-10 text-muted-foreground">
                                <Loader2 className="h-8 w-8 animate-spin mb-2" />
                                <p className="text-xs">Memuat riwayat...</p>
                            </div>
                        ) : transactions.length > 0 ? (
                            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                                {transactions.map((tx) => (
                                    <div key={tx.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 group hover:border-primary/20 transition-all">
                                        <div className="space-y-0.5">
                                            <p className="text-xs font-bold text-foreground capitalize">{tx.description}</p>
                                            <div className="flex items-center gap-2">
                                                <Badge variant="outline" className="text-[9px] h-4 font-bold border-primary/20 text-primary bg-primary/5 uppercase">
                                                    {tx.paymentMethod}
                                                </Badge>
                                                <span className="text-[10px] text-muted-foreground">
                                                    {format(new Date(tx.date), "dd MMMM yyyy HH:mm", { locale: id })}
                                                </span>
                                            </div>
                                        </div>
                                        <p className="text-sm font-black text-emerald-600 text-right">
                                            + Rp {tx.amount.toLocaleString("id-ID")}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center py-10 bg-muted/20 rounded-2xl border border-dashed border-border">
                                <History size={24} className="text-muted-foreground/30 mb-2" />
                                <p className="text-xs text-muted-foreground">Belum ada riwayat pembayaran</p>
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
