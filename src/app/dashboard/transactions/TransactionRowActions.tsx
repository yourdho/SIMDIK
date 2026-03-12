"use client"

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import { MoreHorizontal, Pencil, Trash2, Printer, CheckCircle } from "lucide-react"
import { deleteTransaction, verifyTransaction } from "./actions"
import { toast } from "sonner"
import { TransactionForm } from "./TransactionForm"

export function TransactionRowActions({ 
    transaction, 
    students,
    categories = [] 
}: { 
    transaction: any, 
    students: any[],
    categories?: any[]
}) {
    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="h-8 w-8 p-0 hover:bg-primary/10 rounded-full">
                    <span className="sr-only">Open menu</span>
                    <MoreHorizontal className="h-4 w-4" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="rounded-xl w-48 shadow-xl border-primary/10">
                <DropdownMenuLabel className="text-[10px] uppercase font-black text-muted-foreground tracking-widest pb-1">Tindakan</DropdownMenuLabel>
                <DropdownMenuSeparator />
                
                <TransactionForm students={students} categories={categories} mode="edit" initialData={transaction}>
                    <button className="relative flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 w-full hover:bg-slate-100 text-left">
                        <Pencil className="h-3.5 w-3.5 text-blue-500" />
                        <span>Edit Transaksi</span>
                    </button>
                </TransactionForm>

                {transaction.status === "PENDING" && (
                    <DropdownMenuItem 
                        className="text-emerald-600 focus:text-emerald-600 focus:bg-emerald-50 font-bold"
                        onClick={async () => {
                            if (confirm("Pastikan pembayaran sudah benar. Verifikasi transaksi ini?")) {
                                try {
                                    const res = await verifyTransaction(transaction.id)
                                    if (res.success) toast.success("Transaksi berhasil diverifikasi")
                                    else toast.error(res.error || "Gagal memverifikasi")
                                } catch (e) {
                                    toast.error("Terjadi kesalahan")
                                }
                            }
                        }}
                    >
                        <CheckCircle className="h-3.5 w-3.5 text-emerald-500" />
                        <span>Verifikasi Pembayaran</span>
                    </DropdownMenuItem>
                )}

                <DropdownMenuItem 
                    onClick={() => window.open(`/dashboard/transactions/receipt/${transaction.id}`, '_blank')}
                >
                    <Printer className="h-3.5 w-3.5 text-emerald-500" />
                    Cetak Kwitansi
                </DropdownMenuItem>

                <DropdownMenuItem 
                    className="text-rose-600 focus:text-rose-600 focus:bg-rose-50"
                    onClick={async () => {
                        if (confirm("Apakah Anda yakin ingin menghapus transaksi ini?")) {
                            try {
                                const res = await deleteTransaction(transaction.id)
                                if (res.success) toast.success("Transaksi dihapus")
                                else toast.error(res.error || "Gagal menghapus")
                            } catch (e) {
                                toast.error("Terjadi kesalahan")
                            }
                        }
                    }}
                >
                    <Trash2 className="h-3.5 w-3.5" />
                    Hapus Transaksi
                </DropdownMenuItem>

                <DropdownMenuSeparator />
                <DropdownMenuLabel className="text-[10px] uppercase font-black text-muted-foreground tracking-widest pb-1">Status: {transaction.status}</DropdownMenuLabel>
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
