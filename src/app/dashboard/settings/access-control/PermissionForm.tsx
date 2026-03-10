"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { createPermission } from "./actions"
import { Key } from "lucide-react"
import { toast } from "sonner"

export function PermissionForm() {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault()
        setLoading(true)

        const formData = new FormData(e.currentTarget)
        
        try {
            const result = await createPermission(formData)
            if (result.error) {
                toast.error(result.error)
            } else {
                toast.success("Permission berhasil ditambahkan")
                setOpen(false)
            }
        } catch (error) {
            toast.error("Gagal menambahkan permission")
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" className="rounded-xl px-6 border-slate-200 hover:bg-slate-50 group shadow-sm">
                    <Key className="mr-2 h-4 w-4" /> Tambah Kunci
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px] rounded-[2rem] p-8">
                <DialogHeader className="space-y-3">
                    <DialogTitle className="text-2xl font-black">Tambah Permission</DialogTitle>
                    <DialogDescription className="text-slate-500 font-medium">Buat permission (kunci akses) baru untuk fitur tertentu.</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                    <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Nama Permission</label>
                        <Input name="name" required className="rounded-2xl h-12 border-slate-200 focus:ring-primary/20" placeholder="Contoh: view:dashboard" />
                    </div>
                    <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Deskripsi</label>
                        <Input name="description" className="rounded-2xl h-12 border-slate-200 focus:ring-primary/20" placeholder="Akses untuk melihat halaman utama." />
                    </div>
                    <Button type="submit" disabled={loading} className="w-full rounded-2xl py-7 mt-6 text-lg font-black bg-slate-900 border-none hover:bg-slate-800 shadow-xl shadow-slate-200">
                        {loading ? "Menyimpan..." : "Simpan Permission"}
                    </Button>
                </form>
            </DialogContent>
        </Dialog>
    )
}
