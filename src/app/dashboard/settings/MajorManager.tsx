"use client"

import { useState } from "react"
import { createMajor, deleteMajor } from "./actions"
import { Button } from "@/components/ui/button"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea" // Ensure Textarea exists (I created it successfully in step 735)
import { Plus, Trash2, BookOpen } from "lucide-react"
import { toast } from "sonner"

export function MajorManager({ majors }: { majors: any[] }) {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault()
        setLoading(true)
        const formData = new FormData(e.currentTarget)

        const res = await createMajor(formData)
        setLoading(false)

        if (res.success) {
            toast.success("Jurusan berhasil ditambahkan")
            setOpen(false)
        } else {
            toast.error(res.error || "Gagal menambah jurusan")
        }
    }

    async function handleDelete(id: string) {
        if (!confirm("Hapus jurusan ini?")) return
        const res = await deleteMajor(id)
        if (res.success) {
            toast.success("Jurusan dihapus")
        } else {
            toast.error("Gagal menghapus")
        }
    }

    return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Add Form / Card */}
            <div className="md:col-span-1">
                <div className="bg-white rounded-3xl shadow-sm border border-primary/5 overflow-hidden">
                    <div className="p-6 bg-muted/30 border-b border-primary/5">
                        <h3 className="font-bold flex items-center gap-2">
                            <Plus className="w-5 h-5 text-primary" />
                            Tambah Jurusan
                        </h3>
                    </div>
                    <div className="p-6">
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="space-y-2">
                                <Label>Kode Jurusan</Label>
                                <Input name="code" placeholder="RPL" required className="uppercase" />
                            </div>
                            <div className="space-y-2">
                                <Label>Nama Jurusan</Label>
                                <Input name="name" placeholder="Rekayasa Perangkat Lunak" required />
                            </div>
                            <div className="space-y-2">
                                <Label>Deskripsi</Label>
                                <Input name="description" placeholder="Program Keahlian..." />
                            </div>
                            <Button type="submit" disabled={loading} className="w-full rounded-xl">
                                {loading ? "Menyimpan..." : "Simpan"}
                            </Button>
                        </form>
                    </div>
                </div>
            </div>

            {/* List */}
            <div className="md:col-span-2">
                <div className="bg-white rounded-3xl shadow-sm border border-primary/5 overflow-hidden">
                    <div className="p-6 bg-muted/30 border-b border-primary/5 flex justify-between items-center">
                        <h3 className="font-bold text-lg">Daftar Jurusan</h3>
                        <span className="text-sm text-muted-foreground">{majors.length} Jurusan</span>
                    </div>
                    <Table>
                        <TableHeader>
                            <TableRow className="border-none hover:bg-transparent">
                                <TableHead className="font-bold uppercase text-[11px] tracking-wider px-6">Kode</TableHead>
                                <TableHead className="font-bold uppercase text-[11px] tracking-wider px-6">Nama Jurusan</TableHead>
                                <TableHead className="font-bold uppercase text-[11px] tracking-wider px-6 text-right">Aksi</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {majors.map((m) => (
                                <TableRow key={m.id} className="border-primary/5 hover:bg-muted/10">
                                    <TableCell className="px-6 font-mono font-bold text-primary">{m.code}</TableCell>
                                    <TableCell className="px-6 relative">
                                        <div className="font-medium">{m.name}</div>
                                        {m.description && <div className="text-[10px] text-muted-foreground">{m.description}</div>}
                                    </TableCell>
                                    <TableCell className="px-6 text-right">
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => handleDelete(m.id)}
                                            className="text-muted-foreground hover:text-red-500 hover:bg-red-50"
                                        >
                                            <Trash2 size={16} />
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {majors.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={3} className="text-center py-12 text-muted-foreground">
                                        Belum ada data jurusan.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>
            </div>
        </div>
    )
}
