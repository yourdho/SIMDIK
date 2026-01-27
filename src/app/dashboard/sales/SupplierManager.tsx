"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { Plus, Loader2 } from "lucide-react"
import { createSupplier } from "./purchase-actions"
import { toast } from "sonner"

export function SupplierManager({ onSupplierAdded }: { onSupplierAdded?: () => void }) {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault()
        setLoading(true)
        const formData = new FormData(e.currentTarget)

        const data = {
            name: formData.get("name") as string,
            contact: formData.get("contact") as string,
            email: formData.get("email") as string,
            address: formData.get("address") as string,
        }

        const res = await createSupplier(data)
        setLoading(false)

        if (res.success) {
            toast.success("Supplier berhasil ditambahkan")
            setOpen(false)
            if (onSupplierAdded) onSupplierAdded()
        } else {
            toast.error(res.error)
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="gap-1">
                    <Plus size={14} /> Baru
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Tambah Supplier Baru</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                        <Label>Nama Supplier</Label>
                        <Input name="name" required placeholder="PT. Jaya Abadi" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Kontak / HP</Label>
                            <Input name="contact" placeholder="08123..." />
                        </div>
                        <div className="space-y-2">
                            <Label>Email (Opsional)</Label>
                            <Input name="email" type="email" placeholder="email@example.com" />
                        </div>
                    </div>
                    <div className="space-y-2">
                        <Label>Alamat</Label>
                        <Input name="address" placeholder="Alamat lengkap..." />
                    </div>
                    <Button type="submit" disabled={loading} className="w-full">
                        {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Simpan Supplier
                    </Button>
                </form>
            </DialogContent>
        </Dialog>
    )
}
