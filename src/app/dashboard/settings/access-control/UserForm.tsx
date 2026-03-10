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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { createUser, updateUser } from "./actions"
import { UserPlus, Pencil, KeyRound } from "lucide-react"
import { toast } from "sonner"
import { Switch } from "@/components/ui/switch"

export function UserForm({ 
    roles, 
    user, 
    trigger 
}: { 
    roles: any[], 
    user?: any, 
    trigger?: React.ReactNode
}) {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)
    const [isActive, setIsActive] = useState(user ? user.isActive : true)

    const isEdit = !!user

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault()
        setLoading(true)

        const formData = new FormData(e.currentTarget)
        formData.append("isActive", isActive.toString())

        if (isEdit) {
            // Remove password if it is empty, meaning no change requested
            if (!formData.get("password") || formData.get("password") === "") {
                formData.delete("password")
            }
        }
        
        try {
            const result = isEdit 
                ? await updateUser(user.id, formData) 
                : await createUser(formData)

            if (result.error) {
                toast.error(result.error)
            } else {
                toast.success(isEdit ? "Data berhasil diperbarui" : "Pengguna berhasil ditambahkan")
                setOpen(false)
            }
        } catch (error) {
            toast.error("Terjadi kesalahan sistem")
        } finally {
            setLoading(false)
        }
    }

    const title = isEdit ? "Edit Pengguna" : "Tambah Pengguna"
    const description = isEdit 
        ? "Ubah data akun pengguna. Kosongkan field kata sandi jika tidak ingin diubah." 
        : "Buat akun baru untuk staf atau operator sistem."

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {trigger ? trigger : (
                    <Button className="rounded-xl px-6 bg-slate-900 border-none hover:bg-slate-800 shadow-lg shadow-slate-200 group">
                        <UserPlus className="mr-2 h-4 w-4 group-hover:scale-110 transition-transform" /> Tambah User
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px] rounded-[2rem] p-8">
                <DialogHeader className="space-y-3">
                    <DialogTitle className="text-2xl font-black">{title}</DialogTitle>
                    <DialogDescription className="text-slate-500 font-medium">{description}</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                    <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Nama Lengkap</label>
                        <Input name="name" defaultValue={user?.name} required className="rounded-2xl h-12 border-slate-200 focus:ring-primary/20" placeholder="Contoh: Budi Santoso" />
                    </div>
                    <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Username</label>
                        <Input name="username" defaultValue={user?.username} required className="rounded-2xl h-12 border-slate-200 focus:ring-primary/20" placeholder="budi.santoso" />
                    </div>

                    <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">
                            {isEdit ? "Ubah Password (Opsional)" : "Password"}
                        </label>
                        <Input name="password" type="password" required={!isEdit} className="rounded-2xl h-12 border-slate-200 focus:ring-primary/20" placeholder={isEdit ? "Kosongkan jika tidak ingin merubah" : "******"} />
                    </div>

                    <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Role / Hak Akses</label>
                        <Select name="roleId" defaultValue={user?.roleId} required>
                            <SelectTrigger className="rounded-2xl h-12 border-slate-200 focus:ring-primary/20">
                                <SelectValue placeholder="Pilih Role" />
                            </SelectTrigger>
                            <SelectContent className="rounded-xl">
                                {roles.map(role => (
                                    <SelectItem key={role.id} value={role.id} className="font-bold py-3">{role.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    {isEdit && (
                        <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                            <div>
                                <h4 className="text-sm font-bold text-slate-900">Status Akun</h4>
                                <p className="text-[10px] text-slate-500 font-medium">{isActive ? "Bisa mengakses sistem" : "Akses sistem ditutup"}</p>
                            </div>
                            <Switch 
                                checked={isActive} 
                                onCheckedChange={setIsActive}
                                className="data-[state=checked]:bg-emerald-500"
                            />
                        </div>
                    )}
                    
                    <Button type="submit" disabled={loading} className="w-full rounded-2xl py-7 mt-6 text-lg font-black shadow-xl shadow-primary/20">
                        {loading ? "Menyimpan..." : (isEdit ? "Simpan Perubahan" : "Buat Akun Sekarang")}
                    </Button>
                </form>
            </DialogContent>
        </Dialog>
    )
}
