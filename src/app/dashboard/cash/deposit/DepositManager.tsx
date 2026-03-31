"use client"

import { useState, Fragment } from "react"
import { Card } from "@/components/ui/card"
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
    ArrowUpRight,
    MinusCircle,
    BarChart3,
    ExternalLink,
    ArrowDownCircle,
    ShoppingCart,
    ChevronsUpDown,
    Check,
    X,
    ChevronDown,
    ArrowUpCircle
} from "lucide-react"
import { id as localeId } from "date-fns/locale"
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
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import Link from "next/link"

interface TxDetail {
    id: string
    type: string
    amount: number
    paymentMethod: string
    category: string
    description: string | null
    date: string | Date
}

interface StudentRecap {
    id: string
    name: string
    nis: string
    rombelName: string
    savingsBalance: number
    totalIn: number
    totalOut: number
    transactions: TxDetail[]
}

export function DepositManager({ deposits, students }: { deposits: any[], students: StudentRecap[] }) {
    const [loading, setLoading] = useState(false)
    const [searchQuery, setSearchQuery] = useState("")
    const [recapSearch, setRecapSearch] = useState("")
    const [open, setOpen] = useState(false)
    const [openWithdraw, setOpenWithdraw] = useState(false)
    const [activeTab, setActiveTab] = useState<'transactions' | 'recap'>('transactions')
    const [expandedId, setExpandedId] = useState<string | null>(null)
    const [studentSearch, setStudentSearch] = useState("")
    const [selectedStudent, setSelectedStudent] = useState<StudentRecap | null>(null)
    const [isComboboxOpen, setIsComboboxOpen] = useState(false)

    const filteredDeposits = deposits.filter(d =>
        d.student?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.student?.nis?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.referenceNumber?.toLowerCase().includes(searchQuery.toLowerCase())
    )

    const filteredRecap = students.filter(s =>
        s.name.toLowerCase().includes(recapSearch.toLowerCase()) ||
        s.nis.toLowerCase().includes(recapSearch.toLowerCase()) ||
        s.rombelName.toLowerCase().includes(recapSearch.toLowerCase())
    )

    const filteredStudents = students.filter(s =>
        s.name.toLowerCase().includes(studentSearch.toLowerCase()) ||
        s.nis.toLowerCase().includes(studentSearch.toLowerCase())
    ).slice(0, 50)

    const formatRp = (val: number) => `Rp ${val.toLocaleString("id-ID")}`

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
            if (res.success) { toast.success("Dompet Siswa berhasil dicatat"); setOpen(false) }
            else toast.error(res.error || "Gagal mencatat dompet siswa")
        } catch { toast.error("Terjadi kesalahan sistem") }
        finally { setLoading(false) }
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
            if (res.success) { toast.success("Pengambilan dompet siswa berhasil dicatat"); setOpenWithdraw(false) }
            else toast.error(res.error || "Gagal mencatat pengambilan")
        } catch { toast.error("Terjadi kesalahan sistem") }
        finally { setLoading(false) }
    }

    const StudentSelectForm = ({ name = "studentId" }: { name?: string }) => (
        <div className="space-y-2">
            <Popover open={isComboboxOpen} onOpenChange={setIsComboboxOpen}>
                <PopoverTrigger asChild>
                    <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={isComboboxOpen}
                        className="w-full justify-between rounded-xl h-11 font-medium bg-muted/20 border-primary/10 hover:bg-muted/30 transition-all text-left px-4"
                    >
                        {selectedStudent ? (
                            <span className="truncate flex items-center gap-2">
                                <span className="font-bold">{selectedStudent.name}</span>
                                <span className="text-xs text-muted-foreground">({selectedStudent.nis})</span>
                            </span>
                        ) : (
                            <span className="text-muted-foreground">Pilih Siswa...</span>
                        )}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="p-0 w-[--radix-popover-trigger-width] rounded-2xl overflow-hidden shadow-2xl border-primary/10 bg-white" align="start">
                    <div className="p-3 border-b bg-muted/10">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Cari Nama / NIS..."
                                className="pl-10 h-10 rounded-xl border-none bg-white shadow-sm ring-1 ring-primary/5 focus-visible:ring-primary/20 transition-all"
                                value={studentSearch}
                                onChange={(e) => setStudentSearch(e.target.value)}
                                autoFocus
                            />
                        </div>
                    </div>
                    <div className="max-h-[300px] overflow-y-auto p-1 custom-scrollbar">
                        {filteredStudents.length === 0 ? (
                            <div className="p-8 text-center text-xs text-muted-foreground font-medium italic">Siswa tidak ditemukan</div>
                        ) : (
                            filteredStudents.map((s) => (
                                <button
                                    key={s.id}
                                    type="button"
                                    onClick={() => {
                                        setSelectedStudent(s)
                                        setIsComboboxOpen(false)
                                        setStudentSearch("")
                                    }}
                                    className={cn(
                                        "w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm transition-all hover:bg-primary/5 group mb-0.5",
                                        selectedStudent?.id === s.id ? "bg-primary/10 text-primary" : "text-slate-700"
                                    )}
                                >
                                    <div className="flex flex-col items-start truncate mr-2">
                                        <span className={cn("font-bold truncate", selectedStudent?.id === s.id && "text-primary")}>{s.name}</span>
                                        <span className="text-[10px] font-medium text-muted-foreground bg-slate-100/50 px-1.5 py-0.5 rounded-md mt-0.5">{s.nis} • {s.rombelName}</span>
                                    </div>
                                    {selectedStudent?.id === s.id && <Check className="h-4 w-4 text-primary shrink-0 animate-in zoom-in-50 duration-300" />}
                                </button>
                            ))
                        )}
                    </div>
                </PopoverContent>
            </Popover>
            {/* Hidden input to pass to form */}
            <input type="hidden" name={name} value={selectedStudent?.id || ""} required />
        </div>
    )

    return (
        <div className="space-y-6">
            {/* Tab Nav + Action Buttons */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex bg-muted/40 rounded-2xl p-1 gap-1">
                    <button
                        onClick={() => setActiveTab('transactions')}
                        className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-black transition-all ${activeTab === 'transactions' ? 'bg-white shadow text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                    >
                        <Wallet className="h-4 w-4" /> Riwayat Transaksi
                    </button>
                    <button
                        onClick={() => setActiveTab('recap')}
                        className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-black transition-all ${activeTab === 'recap' ? 'bg-white shadow text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                    >
                        <BarChart3 className="h-4 w-4" /> Rekap per Siswa
                        <span className="bg-primary/10 text-primary text-[10px] font-black px-2 py-0.5 rounded-full">{students.length}</span>
                    </button>
                </div>

                <div className="flex items-center gap-3">
                    {/* Deposit Dialog */}
                    <Dialog open={open} onOpenChange={(v) => { 
                        setOpen(v); 
                        if (!v) { setStudentSearch(""); setSelectedStudent(null); } 
                    }}>
                        <DialogTrigger asChild>
                            <Button className="rounded-2xl h-11 px-6 font-bold gap-2 bg-emerald-600 hover:bg-emerald-700">
                                <Plus className="h-5 w-5" /> Isi Dompet
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[425px] rounded-[2rem]">
                            <DialogHeader>
                                <DialogTitle className="text-2xl font-black">Input Dompet Baru</DialogTitle>
                                <DialogDescription>Masukkan detail setoran dompet siswa secara manual.</DialogDescription>
                            </DialogHeader>
                            <form onSubmit={handleCreateDeposit} className="space-y-5 py-4">
                                <div className="space-y-2"><Label>Pilih Siswa</Label><StudentSelectForm /></div>
                                <div className="space-y-2">
                                    <Label>Jumlah Setoran (Rp)</Label>
                                    <Input name="amount" type="number" placeholder="Cth: 50000" required className="rounded-xl h-11 font-black text-lg" />
                                </div>
                                <div className="space-y-2">
                                    <Label>Metode Pembayaran</Label>
                                    <Select name="paymentMethod" defaultValue="CASH">
                                        <SelectTrigger className="rounded-xl h-11"><SelectValue /></SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="CASH">Tunai (Langsung Sukses)</SelectItem>
                                            <SelectItem value="TRANSFER">Transfer Offline (Perlu Verifikasi)</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label>Keterangan (Opsional)</Label>
                                    <Input name="description" placeholder="Cth: Dompet Mingguan" className="rounded-xl h-11" />
                                </div>
                                <button type="submit" disabled={loading} className="w-full h-12 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-bold text-lg disabled:opacity-50 transition-colors">
                                    {loading ? "Memproses..." : "Simpan Dompet"}
                                </button>
                            </form>
                        </DialogContent>
                    </Dialog>

                    {/* Withdraw Dialog */}
                    <Dialog open={openWithdraw} onOpenChange={(v) => { 
                        setOpenWithdraw(v); 
                        if (!v) { setStudentSearch(""); setSelectedStudent(null); } 
                    }}>
                        <DialogTrigger asChild>
                            <Button variant="outline" className="rounded-2xl h-11 px-6 font-bold gap-2 border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700">
                                <MinusCircle className="h-5 w-5" /> Tarik Dompet
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[425px] rounded-[2rem]">
                            <DialogHeader>
                                <DialogTitle className="text-2xl font-black text-rose-600">Ambil Dompet Siswa</DialogTitle>
                                <DialogDescription>Catat pengambilan uang dompet oleh siswa. Saldo akan otomatis berkurang.</DialogDescription>
                            </DialogHeader>
                            <form onSubmit={handleCreateWithdrawal} className="space-y-5 py-4">
                                <div className="space-y-2"><Label>Pilih Siswa</Label><StudentSelectForm /></div>
                                <div className="space-y-2">
                                    <Label>Jumlah Penarikan (Rp)</Label>
                                    <Input name="amount" type="number" placeholder="Cth: 50000" required className="rounded-xl h-11 font-black text-lg text-rose-600" />
                                </div>
                                <div className="space-y-2">
                                    <Label>Keterangan (Opsional)</Label>
                                    <Input name="description" placeholder="Cth: Uang saku tambahan" className="rounded-xl h-11" />
                                </div>
                                <button type="submit" disabled={loading} className="w-full h-12 bg-rose-600 hover:bg-rose-700 text-white rounded-2xl font-bold text-lg disabled:opacity-50 transition-colors">
                                    {loading ? "Memproses..." : "Potong Dompet (Ambil)"}
                                </button>
                            </form>
                        </DialogContent>
                    </Dialog>
                </div>
            </div>

            {/* TAB: Riwayat Transaksi */}
            {activeTab === 'transactions' && (
                <Card className="border-none shadow-sm rounded-[2rem] overflow-hidden bg-white">
                    <div className="px-6 py-4 border-b border-muted/20">
                        <div className="relative w-full md:w-96">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input placeholder="Cari nama, NIS, atau referensi..." className="pl-10 rounded-2xl border-primary/10" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
                        </div>
                    </div>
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
                            {filteredDeposits.map((d) => {
                                const isIncrement = d.category === 'DEPOSIT' && d.type === 'IN'
                                return (
                                    <TableRow key={d.id} className="group hover:bg-primary/5 transition-colors border-primary/5">
                                        <TableCell className="py-5 px-6">
                                            <div className="flex flex-col gap-1">
                                                <div className="flex items-center gap-2 mb-1">
                                                    <div className="h-7 w-7 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-[10px]">{d.student?.name?.[0] || "?"}</div>
                                                    <div className="flex flex-col">
                                                        <p className="text-sm font-black text-slate-900 leading-none">{d.student?.name || "Umum"}</p>
                                                        <p className="text-[10px] font-bold text-muted-foreground mt-0.5">NIS {d.student?.nis || "-"}</p>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <div className={`w-1.5 h-1.5 rounded-full ${isIncrement ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                                                    <span className="text-[10px] font-black tracking-widest uppercase text-muted-foreground">
                                                        {d.category === "DEPOSIT" || d.category === "TABUNGAN" ? "DOMPET SISWA" : d.category}
                                                    </span>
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
                                        <TableCell className={`py-5 px-6 font-black ${isIncrement ? 'text-emerald-600' : 'text-rose-600'}`}>
                                            {isIncrement ? '+' : '-'} Rp {d.amount.toLocaleString("id-ID")}
                                        </TableCell>
                                        <TableCell className="py-5 px-6">
                                            {d.status === "SUCCESS" ? (
                                                <Badge className="bg-emerald-50 text-emerald-600 border-none rounded-full px-3 py-1 font-bold gap-1.5 shadow-none"><CheckCircle2 size={12} /> Berhasil</Badge>
                                            ) : (
                                                <Badge className="bg-amber-50 text-amber-600 border-none rounded-full px-3 py-1 font-bold gap-1.5 shadow-none"><Clock size={12} /> Pending</Badge>
                                            )}
                                        </TableCell>
                                        <TableCell className="py-5 px-6 text-right">
                                            <span className="text-[10px] text-muted-foreground italic">Cek Menu Transaksi</span>
                                        </TableCell>
                                    </TableRow>
                                )
                            })}
                            {filteredDeposits.length === 0 && (
                                <TableRow><TableCell colSpan={6} className="py-20 text-center text-muted-foreground italic">Tidak ada data dompet ditemukan.</TableCell></TableRow>
                            )}
                        </TableBody>
                    </Table>
                </Card>
            )}

            {/* TAB: Rekap per Siswa */}
            {activeTab === 'recap' && (
                <Card className="border-none shadow-sm rounded-[2rem] overflow-hidden bg-white">
                    <div className="px-6 py-4 border-b border-muted/20 flex items-center justify-between gap-4">
                        <div className="relative w-full md:w-96">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input placeholder="Cari nama, NIS, atau kelas..." className="pl-10 rounded-2xl border-primary/10" value={recapSearch} onChange={(e) => setRecapSearch(e.target.value)} />
                        </div>
                        <p className="text-xs text-muted-foreground font-bold whitespace-nowrap">{filteredRecap.length} siswa</p>
                    </div>
                    <Table>
                        <TableHeader className="bg-muted/30">
                            <TableRow className="hover:bg-transparent border-none">
                                <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">NIS</TableHead>
                                <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Nama Siswa</TableHead>
                                <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Kelas</TableHead>
                                <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-right">Jumlah Setoran</TableHead>
                                <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-right">Dipakai</TableHead>
                                <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-right">Saldo</TableHead>
                                <TableHead className="py-4 px-4 w-12"></TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredRecap.map((s) => {
                                const isExpanded = expandedId === s.id
                                return (
                                    <Fragment key={s.id}>
                                        {/* Main Row */}
                                        <TableRow
                                            key={s.id}
                                            className={`transition-colors border-primary/5 group cursor-pointer select-none ${
                                                isExpanded ? 'bg-primary/5' : 'hover:bg-primary/5'
                                            }`}
                                            onClick={() => setExpandedId(isExpanded ? null : s.id)}
                                        >
                                            <TableCell className="py-4 px-6">
                                                <span className="text-xs font-black text-muted-foreground bg-muted/50 px-2 py-1 rounded-lg">{s.nis}</span>
                                            </TableCell>
                                            <TableCell className="py-4 px-6">
                                                <div className="flex items-center gap-2">
                                                    <div className="h-8 w-8 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-black text-xs shrink-0">{s.name[0]}</div>
                                                    <p className="font-black text-sm text-foreground">{s.name}</p>
                                                </div>
                                            </TableCell>
                                            <TableCell className="py-4 px-6">
                                                <Badge variant="outline" className="rounded-lg font-bold text-xs border-primary/10">{s.rombelName}</Badge>
                                            </TableCell>
                                            <TableCell className="py-4 px-6 text-right font-black text-emerald-600 text-sm">{formatRp(s.totalIn)}</TableCell>
                                            <TableCell className="py-4 px-6 text-right font-black text-rose-500 text-sm">{formatRp(s.totalOut)}</TableCell>
                                            <TableCell className="py-4 px-6 text-right">
                                                <span className={`font-black text-base ${s.savingsBalance > 0 ? 'text-blue-600' : 'text-muted-foreground'}`}>
                                                    {formatRp(s.savingsBalance)}
                                                </span>
                                            </TableCell>
                                            <TableCell className="py-4 px-4">
                                                <div className="flex items-center gap-1.5">
                                                    <Link
                                                        href={`/dashboard/students/${s.id}`}
                                                        onClick={e => e.stopPropagation()}
                                                        className="opacity-0 group-hover:opacity-100 transition-opacity inline-flex items-center justify-center h-7 w-7 rounded-xl bg-primary/5 hover:bg-primary/10 text-primary"
                                                    >
                                                        <ExternalLink className="h-3 w-3" />
                                                    </Link>
                                                    <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} />
                                                </div>
                                            </TableCell>
                                        </TableRow>

                                        {/* Expanded Detail Rows */}
                                        {isExpanded && (
                                            <TableRow className="bg-slate-50/80 border-primary/5">
                                                <TableCell colSpan={7} className="px-8 py-4">
                                                    <div className="rounded-2xl overflow-hidden border border-muted/30">
                                                        <div className="bg-muted/30 px-4 py-2 flex items-center justify-between">
                                                            <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Detail Transaksi — {s.name}</p>
                                                            <span className="text-[10px] text-muted-foreground font-bold">{s.transactions.length} transaksi</span>
                                                        </div>
                                                        {s.transactions.length === 0 ? (
                                                            <div className="py-6 text-center text-xs text-muted-foreground italic">Tidak ada transaksi</div>
                                                        ) : (
                                                            <div className="divide-y divide-muted/20">
                                                                {s.transactions.map((tx) => {
                                                                    const method = (tx.paymentMethod || '').toUpperCase()
                                                                    const isIn = tx.type === 'IN' && !['SAVINGS', 'DEPOSIT', 'BALANCE', 'TABUNGAN'].includes(method)
                                                                    const isKantin = ['SAVINGS', 'DEPOSIT', 'BALANCE', 'TABUNGAN'].includes(method)
                                                                    return (
                                                                        <div key={tx.id} className="flex items-center gap-3 px-4 py-3 hover:bg-white/60 transition-colors">
                                                                            <div className={`h-7 w-7 rounded-xl flex items-center justify-center shrink-0 ${
                                                                                isKantin ? 'bg-orange-50 text-orange-500' :
                                                                                isIn ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-500'
                                                                            }`}>
                                                                                {isKantin
                                                                                    ? <ShoppingCart className="h-3.5 w-3.5" />
                                                                                    : isIn
                                                                                        ? <ArrowUpCircle className="h-3.5 w-3.5" />
                                                                                        : <ArrowDownCircle className="h-3.5 w-3.5" />
                                                                                }
                                                                            </div>
                                                                            <div className="flex-1 min-w-0">
                                                                                <p className="text-xs font-black text-foreground truncate">
                                                                                    {tx.description || (tx.category === "DEPOSIT" || tx.category === "TABUNGAN" ? "Dompet Siswa" : tx.category)}
                                                                                </p>
                                                                                <div className="flex items-center gap-2 mt-0.5">
                                                                                    <span className="text-[10px] text-muted-foreground">
                                                                                        {format(new Date(tx.date), "dd MMM yyyy", { locale: localeId })}
                                                                                    </span>
                                                                                    <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded-full bg-muted/50 text-muted-foreground">
                                                                                        {isKantin ? 'Kantin/Toko' : (tx.category === "DEPOSIT" || tx.category === "TABUNGAN" ? "DOMPET SISWA" : tx.category)}
                                                                                    </span>
                                                                                    <span className="text-[9px] font-medium text-muted-foreground">{tx.paymentMethod}</span>
                                                                                </div>
                                                                            </div>
                                                                            <p className={`font-black text-sm shrink-0 ${
                                                                                isKantin ? 'text-orange-600' :
                                                                                isIn ? 'text-emerald-600' : 'text-rose-600'
                                                                            }`}>
                                                                                {isIn ? '+' : '-'} {formatRp(tx.amount)}
                                                                            </p>
                                                                        </div>
                                                                    )
                                                                })}
                                                            </div>
                                                        )}
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        )}
                                    </Fragment>
                                )
                            })}
                            {filteredRecap.length === 0 && (
                                <TableRow><TableCell colSpan={7} className="py-20 text-center text-muted-foreground italic">Tidak ada data siswa ditemukan.</TableCell></TableRow>
                            )}
                        </TableBody>
                    </Table>
                </Card>
            )}
        </div>
    )
}
