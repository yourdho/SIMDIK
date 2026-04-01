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
import { Checkbox } from "@/components/ui/checkbox"
import { Button } from "@/components/ui/button"
import { format } from "date-fns"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { StudentAvatar } from "@/components/students/StudentAvatar"
import { PayBillDialog } from "./PayBillDialog"
import { BillDetailDialog } from "./BillDetailDialog"
import { BillRowActions } from "./BillRowActions"
import { Trash2, Receipt, CheckCircle, MessageSquare, Loader2 } from "lucide-react"
import { deleteBills, sendBillNotificationWA } from "./actions"
import { toast } from "sonner"
import Link from "next/link"

export function BillsTable({ bills, isStudent, schoolProfile, categories }: { bills: any[], isStudent: boolean, schoolProfile: any, categories: any[] }) {
    const [selectedIds, setSelectedIds] = useState<string[]>([])
    const [progressWA, setProgressWA] = useState<{current: number, total: number} | null>(null)
    const [countdownWA, setCountdownWA] = useState<number>(0)
    const [sendingWA, setSendingWA] = useState<string | null>(null)

    const toggleSelectAll = (checked: boolean) => {
        if (checked) {
            setSelectedIds(bills.map(b => b.id))
        } else {
            setSelectedIds([])
        }
    }

    const toggleSelect = (id: string, checked: boolean) => {
        if (checked) {
            setSelectedIds(prev => [...prev, id])
        } else {
            setSelectedIds(prev => prev.filter(i => i !== id))
        }
    }

    const handleBulkDelete = async () => {
        if (selectedIds.length === 0) return
        if (!confirm(`Hapus ${selectedIds.length} tagihan terpilih? (Tagihan yang sudah dibayar tidak akan dihapus)`)) return

        const res = await deleteBills(selectedIds)
        if (res.success) {
            toast.success(`Berhasil menghapus ${res.count} tagihan. ${res.skipped > 0 ? `${res.skipped} tagihan dilewati karena sudah dibayar.` : ''}`)
            setSelectedIds([])
        } else {
            toast.error(res.error || "Gagal menghapus tagihan")
        }
    }

    const handleSendWA = async (id: string) => {
        setSendingWA(id)
        try {
            const res = await sendBillNotificationWA(id)
            if (res.success) {
                toast.success("Notifikasi WA berhasil dikirim")
            } else {
                toast.error(res.error || "Gagal mengirim WA")
            }
        } catch (err) {
            toast.error("Terjadi kesalahan")
        } finally {
            setSendingWA(null)
        }
    }

    const handleBulkSendWA = async () => {
        if (selectedIds.length === 0) return
        if (!confirm(`Kirim notifikasi WA ke ${selectedIds.length} tagihan terpilih?\n\nSistem akan menjeda 10-20 detik tiap pesan agar aman dari blokir WA.\nHarap jangan tutup halaman ini selama proses berlangsung.`)) return

        setSendingWA('bulk')
        setProgressWA({ current: 0, total: selectedIds.length })
        
        let successCount = 0
        let failCount = 0
        
        try {
            for (let i = 0; i < selectedIds.length; i++) {
                const id = selectedIds[i]
                setProgressWA({ current: i + 1, total: selectedIds.length })
                
                const res = await sendBillNotificationWA(id)
                if (res.success) successCount++
                else failCount++
                
                // If not last message, wait for random delay between 10-20 seconds
                if (i < selectedIds.length - 1) {
                    const delaySeconds = Math.floor(Math.random() * 11) + 10 // 10-20s
                    setCountdownWA(delaySeconds)
                    
                    for (let s = delaySeconds; s > 0; s--) {
                        setCountdownWA(s)
                        await new Promise(r => setTimeout(r, 1000))
                    }
                    setCountdownWA(0)
                }
            }
            toast.success(`Broadcasting selesai: ${successCount} Terkirim. ${failCount > 0 ? `${failCount} Gagal.` : ''}`)
            setSelectedIds([])
        } catch (err) {
            console.error("WA Bulk Error:", err)
            toast.error("Terjadi kesalahan saat pengiriman bulk")
        } finally {
            setSendingWA(null)
            setProgressWA(null)
            setCountdownWA(0)
        }
    }

    return (
        <div className="space-y-4">
            {!isStudent && selectedIds.length > 0 && (
                <div className="flex items-center justify-between p-4 bg-primary/5 border border-primary/20 rounded-2xl animate-in fade-in slide-in-from-top-2">
                    <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                            <Receipt className="h-4 w-4 text-primary" />
                        </div>
                        <p className="text-sm font-bold text-foreground">
                            {selectedIds.length} tagihan dipilih
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <Button 
                            variant="outline" 
                            size="sm" 
                            className="rounded-full px-5 font-bold border-emerald-200 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 min-w-[160px] h-9 shadow-sm"
                            onClick={handleBulkSendWA}
                            disabled={sendingWA === 'bulk'}
                        >
                            {sendingWA === 'bulk' ? (
                                <div className="flex items-center gap-2">
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    <span className="text-[11px] font-black">{progressWA?.current}/{progressWA?.total} SENT</span>
                                    {countdownWA > 0 && (
                                        <div className="flex items-center gap-1 ml-1 pl-2 border-l border-emerald-200">
                                            <span className="text-[10px] text-amber-500 font-black animate-pulse">Wait: {countdownWA}s</span>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <div className="flex items-center gap-2">
                                    <MessageSquare className="h-4 w-4" />
                                    <span>Kirim WA Terpilih</span>
                                </div>
                            )}
                        </Button>
                        <Button 
                            variant="destructive" 
                            size="sm" 
                            className="rounded-full px-5 font-bold shadow-lg shadow-destructive/20 h-9"
                            onClick={handleBulkDelete}
                        >
                            <Trash2 className="mr-2 h-4 w-4" /> Hapus Terpilih
                        </Button>
                    </div>
                </div>
            )}

            <div className="bg-white rounded-2xl shadow-md border border-border/40 overflow-hidden transition-all duration-300">
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader className="bg-slate-900 border-b-2 border-primary/20">
                            <TableRow className="hover:bg-transparent border-none">
                                {!isStudent && (
                                    <TableHead className="py-5 px-6 w-[50px]">
                                        <Checkbox 
                                            checked={selectedIds.length === bills.length && bills.length > 0}
                                            onCheckedChange={(checked) => toggleSelectAll(!!checked)}
                                            className="border-white/20 data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground"
                                        />
                                    </TableHead>
                                )}
                                <TableHead className="py-5 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em]">Siswa</TableHead>
                                {!isStudent && <TableHead className="py-5 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em]">Rombel</TableHead>}
                                <TableHead className="py-5 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em]">Judul Tagihan</TableHead>
                                <TableHead className="py-5 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em] text-center">Jatuh Tempo</TableHead>
                                <TableHead className="py-5 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em] text-right">Jumlah</TableHead>
                                <TableHead className="py-5 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em] text-right">Sisa</TableHead>
                                <TableHead className="py-5 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em] text-center">Status</TableHead>
                                <TableHead className="py-5 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em] text-right">Aksi</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {bills.map((bill: any) => (
                                <TableRow key={bill.id} className="group hover:bg-primary/[0.02] border-primary/5 transition-all duration-200">
                                    {!isStudent && (
                                        <TableCell className="py-4 px-6">
                                            <Checkbox 
                                                checked={selectedIds.includes(bill.id)}
                                                onCheckedChange={(checked) => toggleSelect(bill.id, !!checked)}
                                                className="border-muted-foreground/30"
                                            />
                                        </TableCell>
                                    )}
                                    <TableCell className="py-4 px-6">
                                        <StudentAvatar name={bill.student.name} nis={bill.student.nis} src={(bill.student as any).photo} />
                                    </TableCell>
                                    {!isStudent && (
                                        <TableCell className="py-4 px-6">
                                            <Badge variant="secondary" className="rounded-lg bg-indigo-50 text-indigo-700 border-indigo-100/50 px-2.5 py-0.5 text-[11px] font-bold shadow-sm">
                                                {bill.student.rombel?.name || '-'}
                                            </Badge>
                                        </TableCell>
                                    )}
                                    <TableCell className="py-4 px-6 font-bold text-foreground/80">{bill.title}</TableCell>
                                    <TableCell className="py-4 px-6 text-center">
                                        <div className="flex flex-col items-center">
                                            <span className="text-sm font-bold text-foreground">{format(new Date(bill.dueDate), "dd MMM")}</span>
                                            <span className="text-[10px] text-muted-foreground uppercase font-medium">{format(new Date(bill.dueDate), "yyyy")}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="py-4 px-6 text-right font-black text-foreground">
                                        Rp {bill.amount.toLocaleString("id-ID")}
                                    </TableCell>
                                    <TableCell className="py-4 px-6 text-right font-black text-rose-600">
                                        Rp {(bill.amount - bill.paidAmount).toLocaleString("id-ID")}
                                    </TableCell>
                                    <TableCell className="py-4 px-6 text-center">
                                        <Badge className={cn(
                                            "rounded-full border-none px-3 py-1 font-bold text-[10px] uppercase tracking-wider",
                                            bill.status === 'PAID'
                                                ? "bg-emerald-500/10 text-emerald-600"
                                                : bill.status === 'PARTIAL'
                                                    ? "bg-amber-500/10 text-amber-600"
                                                    : "bg-rose-500/10 text-rose-600"
                                        )}>
                                            {bill.status === 'PAID' ? 'Lunas' : bill.status === 'PARTIAL' ? 'Sebagian' : 'Belum Bayar'}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="py-4 px-6 text-right">
                                        <div className="flex items-center justify-end gap-2">
                                            {!isStudent && bill.status !== 'PAID' && (
                                                <Button
                                                    variant="outline"
                                                    size="icon"
                                                    className="h-9 w-9 rounded-full border-emerald-200 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 hover:text-emerald-700 shadow-sm transition-all"
                                                    onClick={() => handleSendWA(bill.id)}
                                                    title="Kirim Notifikasi WA"
                                                    disabled={sendingWA === bill.id}
                                                >
                                                    {sendingWA === bill.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <MessageSquare className="h-4 w-4" />}
                                                </Button>
                                            )}
                                            {!isStudent && bill.status !== 'PAID' && (
                                                <PayBillDialog bill={bill} schoolProfile={schoolProfile} />
                                            )}
                                            <BillDetailDialog bill={bill} />
                                            {!isStudent && <BillRowActions bill={bill} categories={categories} />}
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
                {bills.length === 0 && (
                    <div className="py-24 text-center">
                        <div className="flex flex-col items-center gap-3">
                            <div className="h-16 w-16 rounded-full bg-muted/30 flex items-center justify-center">
                                <Receipt className="h-8 w-8 text-muted-foreground/30" />
                            </div>
                            <p className="text-lg font-bold text-foreground">Belum ada data tagihan</p>
                            <p className="text-sm text-muted-foreground max-w-xs mx-auto">Data tagihan akan muncul setelah operator membangkitkan tagihan untuk siswa.</p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}
