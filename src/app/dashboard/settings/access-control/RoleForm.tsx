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
import { createRole } from "./actions"
import { ShieldPlus } from "lucide-react"
import { toast } from "sonner"
import { 
    Select, 
    SelectContent, 
    SelectItem, 
    SelectTrigger, 
    SelectValue 
} from "@/components/ui/select"

export function RoleForm() {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault()
        setLoading(true)

        const formData = new FormData(e.currentTarget)
        
        try {
            const result = await createRole(formData)
            if (result.error) {
                toast.error(result.error)
            } else {
                toast.success("Role berhasil ditambahkan")
                setOpen(false)
            }
        } catch (error) {
            toast.error("Gagal menambahkan role")
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button className="rounded-xl px-6 bg-primary border-none hover:bg-primary/90 shadow-lg shadow-primary/20 group">
                    <ShieldPlus className="mr-2 h-4 w-4" /> Tambah Role
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px] rounded-[2rem] p-8">
                <DialogHeader className="space-y-3">
                    <DialogTitle className="text-2xl font-black">Tambah Peran</DialogTitle>
                    <DialogDescription className="text-slate-500 font-medium">Buat jenis peran baru untuk menetapkan izin akses.</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                    <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Nama Role</label>
                        <Input name="name" required className="rounded-2xl h-12 border-slate-200 focus:ring-primary/20" placeholder="Contoh: BENDAHARA_SEKOLAH" />
                    </div>
                    <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Deskripsi</label>
                        <Input name="description" className="rounded-2xl h-12 border-slate-200 focus:ring-primary/20" placeholder="Peran yang berhak mengelola keuangan." />
                    </div>
                    <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Dashboard Layout</label>
                        <Select name="dashboardLayout" defaultValue="ADMIN">
                            <SelectTrigger className="rounded-2xl h-12 border-slate-200 focus:ring-primary/20">
                                <SelectValue placeholder="Pilih Layout" />
                            </SelectTrigger>
                            <SelectContent className="rounded-xl">
                                <SelectItem value="ADMIN" className="font-bold py-3">Administrasi Desktop</SelectItem>
                                <SelectItem value="MOBILE_GURU" className="font-bold py-3">Guru Mobile</SelectItem>
                                <SelectItem value="MOBILE_STUDENT" className="font-bold py-3">Siswa Mobile</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <Button type="submit" disabled={loading} className="w-full rounded-2xl py-7 mt-6 text-lg font-black shadow-xl shadow-primary/20">
                        {loading ? "Menyimpan..." : "Simpan Role"}
                    </Button>
                </form>
            </DialogContent>
        </Dialog>
    )
}
