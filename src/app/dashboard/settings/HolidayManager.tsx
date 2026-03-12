"use client"

import { useState } from "react"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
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
    DialogFooter,
} from "@/components/ui/dialog"
import { Plus, Trash2, CalendarDays, Info } from "lucide-react"
import { toast } from "sonner"
import { createHoliday, deleteHoliday, updateOffDays } from "./actions"
import { Checkbox } from "@/components/ui/checkbox"

export function HolidayManager({ holidays = [], profile }: { holidays: any[], profile: any }) {
    const [isOpen, setIsOpen] = useState(false)
    const [isPending, setIsPending] = useState(false)
    const [offDays, setOffDays] = useState<string[]>(profile?.offDays?.split(',').filter(Boolean) || ["0"])

    const DAYS = [
        { id: "0", label: "MI" }, // Minggu
        { id: "1", label: "SE" }, // Senin
        { id: "2", label: "SL" }, // Selasa
        { id: "3", label: "RA" }, // Rabu
        { id: "4", label: "KA" }, // Kamis
        { id: "5", label: "JU" }, // Jumat
        { id: "6", label: "SA" }, // Sabtu
    ]

    async function handleToggleOffDay(dayId: string) {
        let newOffDays = [...offDays]
        if (newOffDays.includes(dayId)) {
            newOffDays = newOffDays.filter(d => d !== dayId)
        } else {
            newOffDays.push(dayId)
        }
        setOffDays(newOffDays)
        const res = await updateOffDays(newOffDays.join(','))
        if (res.success) {
            toast.success("Pengaturan hari libur mingguan diperbarui")
        } else {
            toast.error(res.error || "Gagal memperbarui")
        }
    }

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault()
        setIsPending(true)
        const formData = new FormData(e.currentTarget)
        const res = await createHoliday(formData)
        setIsPending(false)
        if (res.success) {
            toast.success("Hari libur berhasil ditambahkan")
            setIsOpen(false)
        } else {
            toast.error(res.error || "Gagal menyimpan")
        }
    }

    async function handleDelete(id: string) {
        if (!confirm("Hapus data libur ini?")) return
        const res = await deleteHoliday(id)
        if (res.success) {
            toast.success("Dihapus")
        } else {
            toast.error(res.error || "Gagal menghapus")
        }
    }

    return (
        <Card className="border-none shadow-sm rounded-3xl overflow-hidden bg-white">
            <CardHeader className="bg-muted/30 border-b border-primary/5 flex flex-row items-center justify-between py-4">
                <div>
                    <CardTitle className="text-lg">Pengaturan Hari Libur</CardTitle>
                    <p className="text-xs text-muted-foreground mt-1">Daftar tanggal di mana absensi dinonaktifkan.</p>
                </div>
                <div className="flex items-center gap-4">
                    <div className="flex bg-muted/50 p-1 rounded-xl border border-primary/5">
                        {DAYS.map((day) => (
                            <button
                                key={day.id}
                                onClick={() => handleToggleOffDay(day.id)}
                                className={`w-8 h-8 rounded-lg text-[10px] font-bold transition-all ${
                                    offDays.includes(day.id) 
                                    ? "bg-destructive text-destructive-foreground shadow-sm" 
                                    : "text-muted-foreground hover:bg-white hover:text-foreground"
                                }`}
                                title={`Libur setiap ${day.label}`}
                            >
                                {day.label}
                            </button>
                        ))}
                    </div>
                    <div className="h-8 w-[1px] bg-primary/10 mx-1" />
                    <Dialog open={isOpen} onOpenChange={setIsOpen}>
                    <DialogTrigger asChild>
                        <Button className="rounded-xl gap-2 h-10 bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20">
                            <Plus size={16} />
                            Tambah Libur
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="rounded-3xl max-w-md">
                        <form onSubmit={handleSubmit}>
                            <DialogHeader>
                                <DialogTitle>Tambah Hari Libur</DialogTitle>
                            </DialogHeader>
                            <div className="space-y-4 py-4">
                                <div className="space-y-2">
                                    <Label>Nama Libur</Label>
                                    <Input name="name" placeholder="Contoh: Libur Idul Fitri" required className="rounded-xl" />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label>Tanggal Mulai</Label>
                                        <Input name="startDate" type="date" required className="rounded-xl" />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Tanggal Selesai</Label>
                                        <Input name="endDate" type="date" required className="rounded-xl" />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label>Keterangan (Opsional)</Label>
                                    <Input name="description" placeholder="Catatan tambahan..." className="rounded-xl" />
                                </div>
                            </div>
                            <DialogFooter>
                                <Button type="button" variant="outline" onClick={() => setIsOpen(false)} className="rounded-xl">Batal</Button>
                                <Button type="submit" disabled={isPending} className="rounded-xl">Simpan Data</Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>
                </div>
            </CardHeader>

            <div className="p-4 bg-amber-50 mx-6 mt-6 rounded-2xl border border-amber-100 flex items-start gap-3">
                <Info size={18} className="text-amber-600 shrink-0 mt-0.5" />
                <p className="text-xs text-amber-800 leading-relaxed">
                    <b>Penting:</b> Pada rentang tanggal yang diatur sebagai hari libur, sistem akan otomatis menonaktifkan tombol absensi bagi seluruh siswa dan guru. Harap pastikan rentang tanggal sudah benar.
                </p>
            </div>
            <CardContent className="p-0 mt-6">
                <Table>
                    <TableHeader>
                        <TableRow className="hover:bg-transparent border-none">
                            <TableHead className="py-4 px-8 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-left">Nama Libur</TableHead>
                            <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-left">Rentang Tanggal</TableHead>
                            <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-left">Keterangan</TableHead>
                            <TableHead className="py-4 px-6"></TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {holidays.length > 0 ? (
                            holidays.map((h) => (
                                <TableRow key={h.id} className="group hover:bg-muted/20 border-primary/5">
                                    <TableCell className="py-4 px-8">
                                        <div className="font-bold text-foreground">{h.name}</div>
                                    </TableCell>
                                    <TableCell className="py-4 px-6">
                                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                            <CalendarDays size={14} className="text-primary/60" />
                                            {new Date(h.startDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })} - {new Date(h.endDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                                        </div>
                                    </TableCell>
                                    <TableCell className="py-4 px-6 text-sm text-muted-foreground">
                                        {h.description || "-"}
                                    </TableCell>
                                    <TableCell className="py-4 px-6 text-right">
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-8 w-8 text-destructive hover:bg-destructive/10 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                                            onClick={() => handleDelete(h.id)}
                                        >
                                            <Trash2 size={16} />
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={4} className="py-10 text-center text-muted-foreground italic text-sm">
                                    Belum ada data hari libur yang diatur.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    )
}
