"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { 
    Wallet, 
    Plus, 
    Search, 
    CheckCircle2, 
    Clock, 
    Banknote, 
    Filter,
    ArrowUpRight,
    ArrowDownRight,
    MinusCircle
} from "lucide-react"
import { format } from "date-fns"
import { toast } from "sonner"
import { createDeposit, createWithdrawal } from "./actions"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"

export function DepositManager({ deposits, students }: { deposits: any[], students: any[] }) {
    const [loading, setLoading] = useState(false)
    const [searchQuery, setSearchQuery] = useState("")
    const [open, setOpen] = useState(false)
    const [openWithdraw, setOpenWithdraw] = useState(false)

    const filteredDeposits = deposits.filter(d => 
        d.student?.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.student?.nis.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.referenceNumber?.toLowerCase().includes(searchQuery.toLowerCase())
    )

    const [studentSearch, setStudentSearch] = useState("")
    const filteredStudents = students.filter(s => 
        s.name.toLowerCase().includes(studentSearch.toLowerCase()) ||
        s.nis.toLowerCase().includes(studentSearch.toLowerCase())
    ).slice(0, 50) // Limit to 50 for performance

    const handleCreateDeposit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        setLoading(true)
        const formData = new FormData(e.currentTarget)
        
        const data = {
            studentId: formData.get("studentId") as string,
            amount: parseFloat(formData.get("amount") as string),
            paymentMethod: formData.get("paymentMethod") as string,
            description: formData.get("description") as string
        }

        try {
            const res = await createDeposit(data)
            if (res.success) {
                toast.success("Deposit berhasil dicatat")
                setOpen(false)
            } else {
                toast.error(res.error || "Gagal mencatat deposit")
            }
        } catch (error) {
            toast.error("Terjadi kesalahan sistem")
        } finally {
            setLoading(false)
        }
    }

    const handleCreateWithdrawal = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        setLoading(true)
        const formData = new FormData(e.currentTarget)
        
        const data = {
            studentId: formData.get("studentId") as string,
            amount: parseFloat(formData.get("amount") as string),
            description: formData.get("description") as string
        }

        try {
            const res = await createWithdrawal(data)
            if (res.success) {
                toast.success("Pengambilan tabungan berhasil dicatat")
                setOpenWithdraw(false)
            } else {
                toast.error(res.error || "Gagal mencatat pengambilan")
            }
        } catch (error) {
            toast.error("Terjadi kesalahan sistem")
        } finally {
            setLoading(false)
        }
    }


    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="relative w-full md:w-96">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Cari nama, NIS, atau referensi..."
                        className="pl-10 rounded-2xl border-primary/10"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>
                
                <div className="flex items-center gap-3">
                    <Dialog open={open} onOpenChange={(val) => {
                        setOpen(val)
                        if (!val) setStudentSearch("")
                    }}>
                        <DialogTrigger asChild>
                            <Button className="rounded-2xl h-11 px-6 font-bold gap-2 bg-emerald-600 hover:bg-emerald-700">
                                <Plus className="h-5 w-5" />
                                Deposit
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[425px] rounded-[2rem]">
                            <DialogHeader>
                                <DialogTitle className="text-2xl font-black">Input Deposit Baru</DialogTitle>
                                <DialogDescription>
                                    Masukkan detail setoran tabungan siswa secara manual.
                                </DialogDescription>
                            </DialogHeader>
                            <form onSubmit={handleCreateDeposit} className="space-y-6 py-4">
                                <div className="space-y-2">
                                    <Label>Pilih Siswa</Label>
                                    <div className="space-y-2">
                                        <div className="relative">
                                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                            <input 
                                                className="w-full text-xs h-10 pl-10 pr-4 bg-muted/50 border-none rounded-xl outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                                                placeholder="Ketik Nama / NIS untuk memfilter..." 
                                                value={studentSearch}
                                                onChange={e => setStudentSearch(e.target.value)}
                                            />
                                        </div>
                                        <Select name="studentId" required>
                                            <SelectTrigger className="rounded-xl h-11">
                                                <SelectValue placeholder={studentSearch ? "Hasil filter..." : "Pilih Siswa"} />
                                            </SelectTrigger>
                                            <SelectContent className="max-h-[300px]">
                                                {filteredStudents.map(s => (
                                                    <SelectItem key={s.id} value={s.id}>
                                                        {s.name} ({s.nis})
                                                    </SelectItem>
                                                ))}
                                                {filteredStudents.length === 0 && (
                                                    <div className="p-4 text-center text-xs text-muted-foreground">
                                                        Siswa tidak ditemukan
                                                    </div>
                                                )}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label>Jumlah Setoran (Rp)</Label>
                                    <Input 
                                        name="amount" 
                                        type="number" 
                                        placeholder="Cth: 50000" 
                                        required 
                                        className="rounded-xl h-11 font-black text-lg"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Metode Pembayaran</Label>
                                    <Select name="paymentMethod" defaultValue="CASH">
                                        <SelectTrigger className="rounded-xl h-11">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="CASH">Tunai (Langsung Sukses)</SelectItem>
                                            <SelectItem value="TRANSFER">Transfer Offline (Perlu Verifikasi)</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label>Keterangan (Opsional)</Label>
                                    <Input 
                                        name="description" 
                                        placeholder="Cth: Tabungan Mingguan" 
                                        className="rounded-xl h-11"
                                    />
                                </div>
                                <button 
                                    type="submit" 
                                    className="w-full h-12 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-bold text-lg disabled:opacity-50 transition-colors"
                                    disabled={loading}
                                >
                                    {loading ? "Memproses..." : "Simpan Deposit"}
                                </button>
                            </form>
                        </DialogContent>
                    </Dialog>

                    <Dialog open={openWithdraw} onOpenChange={(val) => {
                        setOpenWithdraw(val)
                        if (!val) setStudentSearch("")
                    }}>
                        <DialogTrigger asChild>
                            <Button variant="outline" className="rounded-2xl h-11 px-6 font-bold gap-2 border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700">
                                <MinusCircle className="h-5 w-5" />
                                Tarik Saldo
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[425px] rounded-[2rem]">
                            <DialogHeader>
                                <DialogTitle className="text-2xl font-black text-rose-600">Ambil Tabungan</DialogTitle>
                                <DialogDescription>
                                    Catat pengambilan uang tabungan oleh siswa. Saldo akan otomatis berkurang.
                                </DialogDescription>
                            </DialogHeader>
                            <form onSubmit={handleCreateWithdrawal} className="space-y-6 py-4">
                                <div className="space-y-2">
                                    <Label>Pilih Siswa</Label>
                                    <div className="space-y-2">
                                        <div className="relative">
                                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                            <input 
                                                className="w-full text-xs h-10 pl-10 pr-4 bg-muted/50 border-none rounded-xl outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                                                placeholder="Ketik Nama / NIS untuk memfilter..." 
                                                value={studentSearch}
                                                onChange={e => setStudentSearch(e.target.value)}
                                            />
                                        </div>
                                        <Select name="studentId" required>
                                            <SelectTrigger className="rounded-xl h-11">
                                                <SelectValue placeholder={studentSearch ? "Hasil filter..." : "Pilih Siswa"} />
                                            </SelectTrigger>
                                            <SelectContent className="max-h-[300px]">
                                                {filteredStudents.map(s => (
                                                    <SelectItem key={s.id} value={s.id}>
                                                        {s.name} ({s.nis})
                                                    </SelectItem>
                                                ))}
                                                {filteredStudents.length === 0 && (
                                                    <div className="p-4 text-center text-xs text-muted-foreground">
                                                        Siswa tidak ditemukan
                                                    </div>
                                                )}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label>Jumlah Penarikan (Rp)</Label>
                                    <Input 
                                        name="amount" 
                                        type="number" 
                                        placeholder="Cth: 50000" 
                                        required 
                                        className="rounded-xl h-11 font-black text-lg text-rose-600"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Keterangan (Opsional)</Label>
                                    <Input 
                                        name="description" 
                                        placeholder="Cth: Uang saku tambahan" 
                                        className="rounded-xl h-11"
                                    />
                                </div>
                                <button 
                                    type="submit" 
                                    className="w-full h-12 bg-rose-600 hover:bg-rose-700 text-white rounded-2xl font-bold text-lg disabled:opacity-50 transition-colors"
                                    disabled={loading}
                                >
                                    {loading ? "Memproses..." : "Potong Saldo (Ambil)"}
                                </button>
                            </form>
                        </DialogContent>
                    </Dialog>
                </div>
            </div>

            <Card className="border-none shadow-sm rounded-[2rem] overflow-hidden bg-white">
                <Table>
                    <TableHeader className="bg-muted/30">
                        <TableRow className="hover:bg-transparent border-none">
                            <TableHead className="py-5 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Siswa / Ket</TableHead>
                            <TableHead className="py-5 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Waktu</TableHead>
                            <TableHead className="py-5 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Metode</TableHead>
                            <TableHead className="py-5 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Mutasi</TableHead>
                            <TableHead className="py-5 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Status</TableHead>
                            <TableHead className="py-5 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-right">Aksi</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {filteredDeposits.map((d) => (
                            <TableRow key={d.id} className="group hover:bg-primary/5 transition-colors border-primary/5">
                                <TableCell className="py-5 px-6">
                                    <div className="flex flex-col gap-1">
                                        <div className="flex items-center gap-2 mb-1">
                                            <div className="h-7 w-7 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-[10px]">
                                                {d.student?.name?.[0] || "?"}
                                            </div>
                                            <div className="flex flex-col">
                                                <p className="text-sm font-black text-slate-900 leading-none">{d.student?.name || "Umum"}</p>
                                                <p className="text-[10px] font-bold text-muted-foreground mt-0.5">NIS {d.student?.nis || "-"}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            {(() => {
                                                const isIncrement = d.category === 'DEPOSIT' && d.type === 'IN';
                                                return <div className={`w-1.5 h-1.5 rounded-full ${isIncrement ? 'bg-emerald-500' : 'bg-rose-500'}`}></div>
                                            })()}
                                            <span className="text-[10px] font-black tracking-widest uppercase text-muted-foreground">{d.category}</span>
                                        </div>
                                        <p className="text-xs font-semibold text-slate-500 line-clamp-1">{d.description || "-"}</p>
                                    </div>
                                </TableCell>
                                <TableCell className="py-5 px-6 text-xs font-medium text-muted-foreground">
                                    {format(new Date(d.createdAt), "dd MMM yyyy, HH:mm")}
                                </TableCell>
                                <TableCell className="py-5 px-6">
                                    <Badge variant="outline" className="rounded-lg bg-slate-50 border-slate-200 text-slate-600 font-bold gap-1 px-2">
                                        {d.paymentMethod === "CASH" ? <Banknote size={10} /> : <ArrowUpRight size={10} />}
                                        {d.paymentMethod}
                                    </Badge>
                                </TableCell>
                                {(() => {
                                    const isIncrement = d.category === 'DEPOSIT' && d.type === 'IN';
                                    return (
                                        <TableCell className={`py-5 px-6 font-black ${isIncrement ? 'text-emerald-600' : 'text-rose-600'}`}>
                                            {isIncrement ? '+' : '-'} Rp {d.amount.toLocaleString("id-ID")}
                                        </TableCell>
                                    );
                                })()}
                                <TableCell className="py-5 px-6">
                                    {d.status === "SUCCESS" ? (
                                        <Badge className="bg-emerald-50 text-emerald-600 border-none rounded-full px-3 py-1 font-bold gap-1.5 shadow-none">
                                            <CheckCircle2 size={12} />
                                            Berhasil
                                        </Badge>
                                    ) : (
                                        <Badge className="bg-amber-50 text-amber-600 border-none rounded-full px-3 py-1 font-bold gap-1.5 shadow-none">
                                            <Clock size={12} />
                                            Pending
                                        </Badge>
                                    )}
                                </TableCell>
                                <TableCell className="py-5 px-6 text-right">
                                    <span className="text-[10px] text-muted-foreground italic">
                                        Cek Menu Transaksi
                                    </span>
                                </TableCell>
                            </TableRow>
                        ))}
                        {filteredDeposits.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={6} className="py-20 text-center text-muted-foreground italic">
                                    Tidak ada data deposit ditemukan.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </Card>
        </div>
    )
}
