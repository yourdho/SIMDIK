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
import { MoreHorizontal, Pencil, Trash2, Printer } from "lucide-react"
import { deleteBill, getLatestTransactionIdByBillId } from "./actions"
import { toast } from "sonner"
import { BillForm } from "./BillForm"

export function BillRowActions({ bill, categories }: { bill: any, categories: any[] }) {
    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="h-8 w-8 p-0 hover:bg-primary/10 rounded-full">
                    <span className="sr-only">Open menu</span>
                    <MoreHorizontal className="h-4 w-4" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="rounded-xl w-52 shadow-xl border-primary/10">
                <DropdownMenuLabel className="text-[10px] uppercase font-black text-muted-foreground tracking-widest pb-1">Opsi Tagihan</DropdownMenuLabel>
                <DropdownMenuSeparator />
                
                <BillForm bill={bill} categories={categories}>
                    <button className="relative flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 w-full hover:bg-slate-100 text-left">
                        <Pencil className="h-3.5 w-3.5 text-blue-500" />
                        <span>Edit Tagihan</span>
                    </button>
                </BillForm>

                {(bill.status === 'PAID' || bill.status === 'PARTIAL') && (
                    <DropdownMenuItem 
                        onClick={async () => {
                            const txId = await getLatestTransactionIdByBillId(bill.id)
                            if (txId) {
                                window.open(`/dashboard/transactions/receipt/${txId}`, '_blank')
                            } else {
                                toast.error("Transaksi tidak ditemukan")
                            }
                        }}
                    >
                        <Printer className="h-3.5 w-3.5 text-emerald-500" />
                        Cetak Kwitansi Terakhir
                    </DropdownMenuItem>
                )}

                <DropdownMenuItem 
                    className="text-rose-600 focus:text-rose-600 focus:bg-rose-50"
                    onClick={async () => {
                        if (confirm("Apakah Anda yakin ingin menghapus tagihan ini?")) {
                            try {
                                const res = await deleteBill(bill.id)
                                if (res.success) toast.success("Tagihan dihapus")
                                else toast.error(res.error || "Gagal menghapus")
                            } catch (e: any) {
                                toast.error(e.message || "Terjadi kesalahan")
                            }
                        }
                    }}
                >
                    <Trash2 className="h-3.5 w-3.5" />
                    Hapus Tagihan
                </DropdownMenuItem>

                <DropdownMenuSeparator />
                <DropdownMenuLabel className="text-[10px] uppercase font-black text-muted-foreground tracking-widest pb-1">
                    Status: {bill.status === 'PAID' ? 'LUNAS' : bill.status === 'PARTIAL' ? 'DICICIL' : 'BELUM BAYAR'}
                </DropdownMenuLabel>
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
