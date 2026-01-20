"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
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
import { createUser } from "./actions"
import { Plus } from "lucide-react"
import { toast } from "sonner"

export function UserForm({ roles }: { roles: any[] }) {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault()
        setLoading(true)

        const formData = new FormData(e.currentTarget)
        const data = Object.fromEntries(formData)

        try {
            await createUser(data)
            toast.success("Pengguna berhasil ditambahkan")
            setOpen(false)
        } catch (error) {
            toast.error("Gagal menambahkan pengguna")
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button className="rounded-full bg-primary hover:bg-primary/90">
                    <Plus className="mr-2 h-4 w-4" /> Tambah User
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px] rounded-3xl">
                <DialogHeader>
                    <DialogTitle>Tambah Pengguna Baru</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                    <div className="space-y-2">
                        <label className="text-xs font-bold uppercase text-muted-foreground mr-1">Nama Lengkap</label>
                        <Input name="name" required className="rounded-xl h-11" placeholder="Nama Lengkap" />
                    </div>
                    <div className="space-y-2">
                        <label className="text-xs font-bold uppercase text-muted-foreground mr-1">Username</label>
                        <Input name="username" required className="rounded-xl h-11" placeholder="username" />
                    </div>
                    <div className="space-y-2">
                        <label className="text-xs font-bold uppercase text-muted-foreground mr-1">Password</label>
                        <Input name="password" type="password" required className="rounded-xl h-11" placeholder="******" />
                    </div>
                    <div className="space-y-2">
                        <label className="text-xs font-bold uppercase text-muted-foreground mr-1">Role / Hak Akses</label>
                        <Select name="roleId" required>
                            <SelectTrigger className="rounded-xl h-11">
                                <SelectValue placeholder="Pilih Role" />
                            </SelectTrigger>
                            <SelectContent className="rounded-xl">
                                {roles.map(role => (
                                    <SelectItem key={role.id} value={role.id}>{role.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <Button type="submit" disabled={loading} className="w-full rounded-xl py-6 mt-4">
                        {loading ? "Menyimpan..." : "Simpan Pengguna"}
                    </Button>
                </form>
            </DialogContent>
        </Dialog>
    )
}
