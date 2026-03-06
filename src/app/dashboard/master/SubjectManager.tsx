"use client"

import { useState } from "react"
import { createSubject, deleteSubject, updateSubject } from "./actions"
import { Button } from "@/components/ui/button"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Plus, Trash2, Pencil, X, BookOpen } from "lucide-react"
import { toast } from "sonner"

export function SubjectManager({ subjects }: { subjects: any[] }) {
    const [loading, setLoading] = useState(false)
    const [editData, setEditData] = useState<any>(null)

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault()
        const form = e.currentTarget
        setLoading(true)
        const formData = new FormData(form)
        const data = {
            name: formData.get("name") as string,
            code: formData.get("code") as string,
            description: formData.get("description") as string,
        }

        let res
        if (editData) {
            res = await updateSubject(editData.id, data)
        } else {
            res = await createSubject(data)
        }

        setLoading(false)

        if (res.success) {
            toast.success(editData ? "Mapel berhasil diperbarui" : "Mapel berhasil ditambahkan")
            form.reset()
            setEditData(null)
        } else {
            toast.error(res.error || "Gagal menyimpan data")
        }
    }

    async function handleDelete(id: string) {
        if (!confirm("Hapus mata pelajaran ini?")) return
        const res = await deleteSubject(id)
        if (res.success) {
            toast.success("Mata pelajaran dihapus")
        } else {
            toast.error(res.error || "Gagal menghapus")
        }
    }

    return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="md:col-span-1">
                <div className="bg-white rounded-3xl shadow-sm border border-primary/5 overflow-hidden sticky top-24">
                    <div className="p-6 bg-muted/30 border-b border-primary/5 flex justify-between items-center">
                        <h3 className="font-bold flex items-center gap-2">
                            {editData ? <Pencil className="w-5 h-5 text-indigo-500" /> : <Plus className="w-5 h-5 text-primary" />}
                            {editData ? "Edit Mapel" : "Tambah Mapel"}
                        </h3>
                        {editData && (
                            <Button variant="ghost" size="sm" onClick={() => setEditData(null)} className="h-6 w-6 p-0 rounded-full">
                                <X size={14} />
                            </Button>
                        )}
                    </div>
                    <div className="p-6">
                        <form key={editData ? editData.id : 'create'} onSubmit={handleSubmit} className="space-y-4">
                            <div className="space-y-2">
                                <Label>Kode Mapel</Label>
                                <Input name="code" defaultValue={editData?.code} placeholder="MTK, INDO, etc." required className="uppercase" />
                            </div>
                            <div className="space-y-2">
                                <Label>Nama Mata Pelajaran</Label>
                                <Input name="name" defaultValue={editData?.name} placeholder="Matematika" required />
                            </div>
                            <div className="space-y-2">
                                <Label>Deskripsi (Opsional)</Label>
                                <Input name="description" defaultValue={editData?.description} placeholder="Deskripsi singkat..." />
                            </div>
                            <Button type="submit" disabled={loading} className="w-full rounded-xl">
                                {loading ? "Menyimpan..." : (editData ? "Simpan Perubahan" : "Simpan")}
                            </Button>
                        </form>
                    </div>
                </div>
            </div>

            <div className="md:col-span-2">
                <div className="bg-white rounded-3xl shadow-sm border border-primary/5 overflow-hidden">
                    <div className="p-6 bg-muted/30 border-b border-primary/5 flex justify-between items-center">
                        <h3 className="font-bold text-lg flex items-center gap-2">
                            <BookOpen className="text-primary w-5 h-5" />
                            Daftar Mata Pelajaran
                        </h3>
                        <span className="text-sm text-muted-foreground">{subjects.length} Mapel</span>
                    </div>
                    <Table>
                        <TableHeader>
                            <TableRow className="border-none hover:bg-transparent">
                                <TableHead className="font-bold uppercase text-[11px] tracking-wider px-6">Kode</TableHead>
                                <TableHead className="font-bold uppercase text-[11px] tracking-wider px-6">Nama Mata Pelajaran</TableHead>
                                <TableHead className="font-bold uppercase text-[11px] tracking-wider px-6 text-right">Aksi</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {subjects.map((s) => (
                                <TableRow key={s.id} className="border-primary/5 hover:bg-muted/10">
                                    <TableCell className="px-6 font-mono font-bold text-primary">{s.code}</TableCell>
                                    <TableCell className="px-6">
                                        <div className="font-medium">{s.name}</div>
                                        {s.description && <div className="text-[10px] text-muted-foreground">{s.description}</div>}
                                    </TableCell>
                                    <TableCell className="px-6 text-right">
                                        <div className="flex justify-end gap-1">
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => setEditData(s)}
                                                className="text-muted-foreground hover:text-indigo-500 hover:bg-indigo-50"
                                            >
                                                <Pencil size={16} />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => handleDelete(s.id)}
                                                className="text-muted-foreground hover:text-red-500 hover:bg-red-50"
                                            >
                                                <Trash2 size={16} />
                                            </Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {subjects.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={3} className="text-center py-12 text-muted-foreground">
                                        Belum ada data mata pelajaran.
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
