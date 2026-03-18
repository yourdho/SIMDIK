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
import { Label } from "@/components/ui/label"
import { generateBills } from "./actions"
import { toast } from "sonner"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover"
import { Check, ChevronsUpDown, Loader2, Plus, Search } from "lucide-react"
import { cn } from "@/lib/utils"
import { ScrollArea } from "@/components/ui/scroll-area"

export function GenerateBillDialog({ rombels = [], categories = [], students = [] }: { rombels?: any[], categories?: any[], students?: any[] }) {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)

    const [title, setTitle] = useState("Pembayaran SPP Januari")
    const [amount, setAmount] = useState(0)
    const [dueDate, setDueDate] = useState(new Date().toISOString().split('T')[0])
    const [rombelId, setRombelId] = useState("all")
    const [studentId, setStudentId] = useState("all")
    const [searchStudent, setSearchStudent] = useState("")
    const [type, setType] = useState("SPP")
    const [studentOpen, setStudentOpen] = useState(false)

    async function handleGenerate() {
        setLoading(true)
        try {
            const res = await generateBills({
                title,
                amount: Number(amount),
                dueDate: new Date(dueDate),
                rombelId: rombelId,
                studentId: studentId,
                type: type
            })
            if (res.success) {
                toast.success(`Berhasil generate ${res.count} tagihan`)
                setOpen(false)
            } else {
                toast.error(res.error || "Gagal generate tagihan")
            }
        } catch (error) {
            toast.error("Terjadi kesalahan")
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button className="rounded-full px-6 bg-primary hover:bg-primary/90 shadow-md">
                    <Plus className="mr-2 h-4 w-4" /> Generate Tagihan
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px] rounded-3xl">
                <DialogHeader>
                    <DialogTitle>Buat Tagihan Baru</DialogTitle>
                </DialogHeader>
                <div className="grid gap-6 py-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="type">Kategori Tagihan</Label>
                            <Select value={type} onValueChange={setType}>
                                <SelectTrigger className="rounded-xl h-11">
                                    <SelectValue placeholder="Pilih Kategori" />
                                </SelectTrigger>
                                <SelectContent className="rounded-xl">
                                    <SelectItem value="SPP">SPP</SelectItem>
                                    <SelectItem value="TAGIHAN">Tagihan Lainnya</SelectItem>
                                    {categories.filter((c: any) => c.name !== 'SPP').map((c: any) => (
                                        <SelectItem key={c.id} value={c.name}>
                                            {c.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="dueDate">Jatuh Tempo</Label>
                            <Input id="dueDate" type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} className="rounded-xl h-11" />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="rombel">Filter Rombel</Label>
                            <Select value={rombelId} onValueChange={(v) => {
                                setRombelId(v)
                                if (v !== 'all') setStudentId('all')
                            }}>
                                <SelectTrigger className="rounded-xl h-11">
                                    <SelectValue placeholder="Semua Rombel" />
                                </SelectTrigger>
                                <SelectContent className="rounded-xl">
                                    <SelectItem value="all">Semua Rombel</SelectItem>
                                    {rombels.map((r) => (
                                        <SelectItem key={r.id} value={r.id}>
                                            {r.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="student">Pilih Siswa</Label>
                            <Popover open={studentOpen} onOpenChange={setStudentOpen}>
                                <PopoverTrigger asChild>
                                    <Button
                                        variant="outline"
                                        role="combobox"
                                        aria-expanded={studentOpen}
                                        className="w-full justify-between rounded-xl h-11 bg-background hover:bg-accent/50 border-input shadow-sm"
                                    >
                                        <div className="flex items-center truncate">
                                            {studentId === "all"
                                                ? "Semua Siswa"
                                                : students.find((s) => s.id === studentId)?.name || "Pilih Siswa..."
                                            }
                                        </div>
                                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-[300px] p-0 rounded-2xl shadow-xl border-primary/10 overflow-hidden" align="start">
                                    <div className="flex items-center border-b px-3 bg-muted/20">
                                        <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
                                        <input
                                            className="flex h-11 w-full rounded-md bg-transparent py-3 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
                                            placeholder="Cari nama atau NIS..."
                                            autoFocus
                                            value={searchStudent}
                                            onChange={(e) => setSearchStudent(e.target.value)}
                                        />
                                    </div>
                                    <ScrollArea className="h-[300px]">
                                        <div className="p-1">
                                            <div
                                                className={cn(
                                                    "relative flex cursor-default select-none items-center rounded-lg px-3 py-2.5 text-sm outline-none transition-colors hover:bg-primary/10 hover:text-primary",
                                                    studentId === "all" && "bg-primary/5 text-primary font-bold"
                                                )}
                                                onClick={() => {
                                                    setStudentId("all")
                                                    setStudentOpen(false)
                                                }}
                                            >
                                                <Check
                                                    className={cn(
                                                        "mr-2 h-4 w-4",
                                                        studentId === "all" ? "opacity-100" : "opacity-0"
                                                    )}
                                                />
                                                Semua Siswa
                                            </div>
                                            {students
                                                .filter(s => {
                                                    const matchesSearch = s.name.toLowerCase().includes(searchStudent.toLowerCase()) || 
                                                                        s.nis.toLowerCase().includes(searchStudent.toLowerCase())
                                                    const matchesRombel = rombelId === 'all' || s.rombelId === rombelId
                                                    return matchesSearch && matchesRombel
                                                })
                                                .map((s) => (
                                                    <div
                                                        key={s.id}
                                                        className={cn(
                                                            "relative flex cursor-default select-none items-center rounded-lg px-3 py-2.5 text-sm outline-none transition-colors hover:bg-primary/10 hover:text-primary",
                                                            studentId === s.id && "bg-primary/5 text-primary font-bold"
                                                        )}
                                                        onClick={() => {
                                                            setStudentId(s.id)
                                                            setRombelId("all")
                                                            setStudentOpen(false)
                                                        }}
                                                    >
                                                        <Check
                                                            className={cn(
                                                                "mr-2 h-4 w-4",
                                                                studentId === s.id ? "opacity-100" : "opacity-0"
                                                            )}
                                                        />
                                                        <div className="flex flex-col">
                                                            <span className="font-medium">{s.name}</span>
                                                            <span className="text-[10px] opacity-70">{s.nis} • {s.rombel?.name || '-'}</span>
                                                        </div>
                                                    </div>
                                                ))}
                                        </div>
                                    </ScrollArea>
                                </PopoverContent>
                            </Popover>
                        </div>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="title">Judul Tagihan</Label>
                        <Input id="title" value={title} onChange={e => setTitle(e.target.value)} className="rounded-xl h-11" placeholder="Contoh: SPP Januari 2026" />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="amount">Jumlah (Rp)</Label>
                        <Input id="amount" type="number" value={amount} onChange={e => setAmount(Number(e.target.value))} className="rounded-xl h-11" />
                    </div>
                </div>
                <Button onClick={handleGenerate} disabled={loading} className="w-full rounded-xl py-6">
                    {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Generate Tagihan
                </Button>
            </DialogContent>
        </Dialog>
    )
}
