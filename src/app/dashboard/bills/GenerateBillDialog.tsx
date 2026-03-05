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
import { generateMonthlySPP } from "./actions"
import { Loader2, Plus } from "lucide-react"
import { toast } from "sonner"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"

export function GenerateBillDialog({ rombels = [] }: { rombels?: any[] }) {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)

    const [title, setTitle] = useState("SPP Januari 2026")
    const [amount, setAmount] = useState(150000)
    const [dueDate, setDueDate] = useState("2026-01-20")
    const [rombelId, setRombelId] = useState("all")

    async function handleGenerate() {
        setLoading(true)
        try {
            const res = await generateMonthlySPP({
                title,
                amount: Number(amount),
                dueDate: new Date(dueDate),
                rombelId: rombelId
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
                    <DialogTitle>Generate SPP Bulanan</DialogTitle>
                </DialogHeader>
                <div className="grid gap-6 py-4">
                    <div className="space-y-2">
                        <Label htmlFor="rombel">Filter Rombel</Label>
                        <Select value={rombelId} onValueChange={setRombelId}>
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
                        <p className="text-[10px] text-muted-foreground ml-1">
                            Pilih rombel tertentu atau biarkan "Semua Rombel"
                        </p>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="title">Judul Tagihan</Label>
                        <Input id="title" value={title} onChange={e => setTitle(e.target.value)} className="rounded-xl h-11" placeholder="Contoh: SPP Januari 2026" />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="amount">Jumlah (Rp)</Label>
                        <Input id="amount" type="number" value={amount} onChange={e => setAmount(Number(e.target.value))} className="rounded-xl h-11" />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="date">Tanggal Jatuh Tempo</Label>
                        <Input id="date" type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} className="rounded-xl h-11" />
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
