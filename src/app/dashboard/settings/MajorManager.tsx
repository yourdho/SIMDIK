"use client"

import { useState } from "react"
import { createMajor, deleteMajor, updateMajor } from "./actions"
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
import { Plus, Trash2, Pencil, X, Briefcase, RotateCcw } from "lucide-react"
import { toast } from "sonner"

export function MajorManager({ majors }: { majors: any[] }) {
    const [loading, setLoading] = useState(false)
    const [editData, setEditData] = useState<any>(null)

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault()
        setLoading(true)
        const formData = new FormData(e.currentTarget)

        let res
        if (editData) {
            res = await updateMajor(editData.id, formData)
        } else {
            res = await createMajor(formData)
        }

        setLoading(false)

        if (res.success) {
            toast.success(editData ? "Jurusan berhasil diperbarui" : "Jurusan berhasil ditambahkan")
            setEditData(null)
            // Reset form manually since we don't have ref here easily without adding one, 
            // but for now relying on native reset or just letting re-render do it if we controlled inputs.
            // Since inputs are uncontrolled, we should reset the form target.
            e.currentTarget.reset()
        } else {
            toast.error(res.error || "Gagal menyimpan data")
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
            {/* Add/Edit Form / Card */}
            <div className="md:col-span-1">
                <div className="bg-white rounded-3xl shadow-sm border border-primary/5 overflow-hidden sticky top-24">
                    <div className="p-6 bg-muted/30 border-b border-primary/5 flex justify-between items-center">
                        <h3 className="font-bold flex items-center gap-2">
                            {editData ? (
                                <Pencil className="w-5 h-5 text-indigo-500" />
                            ) : (
                                <Button 
                                    variant="ghost" 
                                    size="icon" 
                                    onClick={() => {
                                        const form = document.querySelector('form')
                                        if (form) form.reset()
                                    }}
                                    className="h-8 w-8 rounded-lg bg-primary/10 hover:bg-primary/20 p-0"
                                >
                                    <Plus className="w-4 h-4 text-primary" />
                                </Button>
                            )}
                            {editData ? "Edit Jurusan" : "Tambah Jurusan"}
                        </h3>
                        {editData && (
                            <Button variant="ghost" size="sm" onClick={() => { setEditData(null); const form = document.querySelector('form'); if (form) form.reset(); }} className="h-6 px-2 rounded-xl text-[10px] uppercase font-bold gap-1">
                                <X size={12} /> Batal
                            </Button>
                        )}
                    </div>
                    <div className="p-6">
                        <form key={editData ? editData.id : 'create'} onSubmit={handleSubmit} className="space-y-4">
                            <div className="space-y-2">
                                <Label>Kode Jurusan</Label>
                                <Input name="code" defaultValue={editData?.code} placeholder="RPL" required className="uppercase" />
                            </div>
                            <div className="space-y-2">
                                <Label>Nama Jurusan</Label>
                                <Input name="name" defaultValue={editData?.name} placeholder="Rekayasa Perangkat Lunak" required />
                            </div>
                            <div className="space-y-2">
                                <Label>Deskripsi</Label>
                                <Input name="description" defaultValue={editData?.description} placeholder="Program Keahlian..." />
                            </div>
                            <Button type="submit" disabled={loading} className="w-full rounded-xl">
                                {loading ? "Menyimpan..." : (editData ? "Simpan Perubahan" : "Simpan")}
                            </Button>
                        </form>
                    </div>
                </div>
            </div>

            {/* List */}
            <div className="md:col-span-2">
                <div className="bg-white rounded-3xl shadow-sm border border-primary/5 overflow-hidden">
                    <div className="p-6 bg-muted/30 border-b border-primary/5 flex justify-between items-center">
                        <h3 className="font-bold text-lg flex items-center gap-2">
                             <Briefcase className="text-secondary w-5 h-5" />
                             Daftar Jurusan
                        </h3>
                        <div className="flex items-center gap-3">
                            <span className="text-sm text-muted-foreground">{majors.length} Jurusan</span>
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                    setEditData(null)
                                    const form = document.querySelector('form')
                                    if (form) form.reset()
                                    window.scrollTo({ top: 0, behavior: 'smooth' })
                                }}
                                className="h-8 rounded-xl border-primary/20 text-primary hover:bg-primary/5 gap-1.5"
                            >
                                <Plus size={14} /> Baru
                            </Button>
                        </div>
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
                                        <div className="flex justify-end gap-1">
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => {
                                                    setEditData(m)
                                                    // Reset form inputs to new values by ref or by re-rendering. 
                                                    // Since we use defaultValue, we need to force reset or change keys. 
                                                    // Changing key of form is easiest way to reset defaultValues.
                                                    // But here we rely on React re-render of Inputs with new defaultValues? 
                                                    // No, defaultValue only works on mount.
                                                    // We need to set key on inputs or form.
                                                    // Let's reset the form element.
                                                    const form = document.querySelector('form')
                                                    if (form) {
                                                        form.reset()
                                                        // This only clears, doesn't set new values.
                                                        // We need controlled inputs for best experience or key on form.
                                                        // We will use key={editData ? editData.id : 'create'} on form.
                                                    }
                                                }}
                                                className="text-muted-foreground hover:text-indigo-500 hover:bg-indigo-50"
                                            >
                                                <Pencil size={16} />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => handleDelete(m.id)}
                                                className="text-muted-foreground hover:text-red-500 hover:bg-red-50"
                                            >
                                                <Trash2 size={16} />
                                            </Button>
                                        </div>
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
