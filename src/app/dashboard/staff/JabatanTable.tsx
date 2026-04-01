"use client"

import { useState } from "react"
import { Plus, Pencil, Trash, Building2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow
} from "@/components/ui/table"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { toast } from "sonner"
import { useRouter } from "next/navigation"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { createJabatan, updateJabatan, deleteJabatan } from "./actions"

export function JabatanTable({ jabatans }: { jabatans: any[] }) {
    const router = useRouter()
    const [search, setSearch] = useState("")

    const [open, setOpen] = useState(false)
    const [isEditing, setIsEditing] = useState(false)
    const [formId, setFormId] = useState("")
    const [formName, setFormName] = useState("")
    const [isSubmitting, setIsSubmitting] = useState(false)

    const filtered = jabatans.filter(j => j.name.toLowerCase().includes(search.toLowerCase()))

    const handleOpenAdd = () => {
        setIsEditing(false)
        setFormId("")
        setFormName("")
        setOpen(true)
    }

    const handleOpenEdit = (j: any) => {
        setIsEditing(true)
        setFormId(j.id)
        setFormName(j.name)
        setOpen(true)
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!formName.trim()) return toast.error("Nama jabatan wajib diisi")

        setIsSubmitting(true)
        try {
            let res
            if (isEditing) {
                res = await updateJabatan(formId, formName)
            } else {
                res = await createJabatan(formName)
            }

            if (res.error) {
                toast.error(res.error)
            } else {
                toast.success(isEditing ? "Jabatan diperbarui" : "Jabatan ditambahkan")
                setOpen(false)
                router.refresh()
            }
        } finally {
            setIsSubmitting(false)
        }
    }

    const handleDelete = async (id: string) => {
        if (!confirm("Yakin ingin menghapus jabatan ini?")) return
        const res = await deleteJabatan(id)
        if (res.error) {
            toast.error(res.error)
        } else {
            toast.success("Jabatan dihapus")
            router.refresh()
        }
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
                <div className="relative w-full sm:w-80">
                    <Input
                        placeholder="Cari nama jabatan..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="pl-10 rounded-xl h-11"
                    />
                    <Building2 className="absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" />
                </div>
                <Button onClick={handleOpenAdd} className="w-full sm:w-auto rounded-xl h-11 px-6 font-bold shadow-sm group">
                    <Plus className="mr-2 h-4 w-4 group-hover:scale-110 transition-transform" />
                    Tambah Jabatan
                </Button>
            </div>

            <Card className="border-none shadow-sm rounded-3xl overflow-hidden bg-white">
                <Table>
                    <TableHeader className="bg-muted/30">
                        <TableRow className="hover:bg-transparent border-none">
                            <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-center w-16">No</TableHead>
                            <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Nama Jabatan</TableHead>
                            <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-right">Aksi</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {filtered.map((j, idx) => (
                            <TableRow key={j.id} className="group hover:bg-muted/20 border-primary/5 transition-colors">
                                <TableCell className="py-4 px-6 text-center text-xs text-muted-foreground font-bold">{idx + 1}</TableCell>
                                <TableCell className="py-4 px-6 font-bold text-foreground">
                                    {j.name}
                                </TableCell>
                                <TableCell className="py-4 px-6 text-right">
                                    <div className="flex items-center justify-end gap-2">
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => handleOpenEdit(j)}
                                            className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                                        >
                                            <Pencil size={16} />
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => handleDelete(j.id)}
                                            className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
                                        >
                                            <Trash size={16} />
                                        </Button>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ))}
                        {filtered.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={3} className="py-10 text-center text-muted-foreground italic">
                                    Belum ada data jabatan.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </Card>

            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="rounded-3xl border-none shadow-2xl overflow-hidden max-w-sm">
                    <DialogHeader className="p-6 pb-2">
                        <DialogTitle className="text-xl font-bold flex items-center gap-2">
                            <Building2 className="text-primary" /> 
                            {isEditing ? "Edit Jabatan" : "Tambah Jabatan"}
                        </DialogTitle>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="p-6 pt-2 space-y-6">
                        <div className="space-y-4">
                            <div className="space-y-2">
                                <Label className="text-sm font-bold text-foreground/80">Nama Jabatan Struktural</Label>
                                <Input 
                                    placeholder="Contoh: Kepala Sekolah..." 
                                    value={formName}
                                    onChange={(e) => setFormName(e.target.value)}
                                    className="rounded-xl h-11"
                                    autoFocus
                                />
                            </div>
                        </div>

                        <DialogFooter className="gap-2 sm:gap-0">
                            <Button type="button" variant="ghost" onClick={() => setOpen(false)} className="rounded-xl font-bold" disabled={isSubmitting}>
                                Batal
                            </Button>
                            <Button type="submit" disabled={isSubmitting} className="rounded-xl px-8 font-bold shadow-sm">
                                {isSubmitting ? "Menyimpan..." : "Simpan"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    )
}
