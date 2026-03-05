"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Trash2, MoreHorizontal } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { deleteSale } from "./actions"
import { SaleForm } from "./SaleForm"

interface SaleRowActionsProps {
    sale: any
    students: any[]
    products: any[]
}

export function SaleRowActions({ sale, students, products }: SaleRowActionsProps) {
    const router = useRouter()
    const [open, setOpen] = useState(false)

    async function handleDelete() {
        if (confirm("Hapus data penjualan ini? Stok akan dikembalikan dan riwayat kas akan dihapus.")) {
            const res = await deleteSale(sale.id)
            if (res.success) {
                toast.success("Penjualan dihapus")
                router.refresh()
            } else {
                toast.error(res.error)
            }
        }
    }

    return (
        <div className="flex items-center justify-end gap-2">
            <Button
                variant="ghost"
                size="icon"
                className="rounded-full text-muted-foreground hover:text-rose-600 hover:bg-rose-50"
                onClick={handleDelete}
            >
                <Trash2 size={16} />
            </Button>
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogTrigger asChild>
                    <Button variant="ghost" size="icon" className="rounded-full text-muted-foreground hover:text-blue-600 hover:bg-blue-50">
                        <MoreHorizontal size={18} />
                    </Button>
                </DialogTrigger>
                <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto rounded-3xl">
                    <DialogHeader>
                        <DialogTitle>Edit Data Penjualan</DialogTitle>
                    </DialogHeader>
                    <SaleForm
                        students={students}
                        products={products}
                        sale={sale}
                        onOpenChange={setOpen}
                        onSuccess={() => {
                            router.refresh()
                        }}
                    />
                </DialogContent>
            </Dialog>
        </div>
    )
}
