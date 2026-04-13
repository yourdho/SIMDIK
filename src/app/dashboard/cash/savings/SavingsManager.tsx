"use client"

import { useState, useMemo, useEffect } from "react"
import { 
    Search, User, CreditCard, History, ArrowDownToLine, 
    ArrowUpFromLine, Loader2, CheckCircle2, PiggyBank,
    Plus, Minus, TrendingUp, Users, Wallet, Circle,
    Filter, X, CheckSquare, Square, ChevronLeft, ChevronRight,
    ChevronsLeft, ChevronsRight, ListOrdered, Printer,
    ArrowRight, BookOpen
} from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { 
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger 
} from "@/components/ui/dialog"
import { 
    Tabs, TabsContent, TabsList, TabsTrigger 
} from "@/components/ui/tabs"
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select"
import { format } from "date-fns"
import { id as localeId } from "date-fns/locale"
import { createSavingsTransaction } from "./actions"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

export function SavingsManager({ students, transactions, rombels, schoolProfile }: { students: any[], transactions: any[], rombels: any[], schoolProfile?: any }) {
    // Main Tab State
    const [activeTab, setActiveTab] = useState("recap")
    
    // Filter States
    const [recapSearch, setRecapSearch] = useState("")
    const [selectedRombelId, setSelectedRombelId] = useState<string>("all")
    const [onlyWithBalance, setOnlyWithBalance] = useState(false)
    
    // History Trace Filter
    const [historyFilterStudentId, setHistoryFilterStudentId] = useState<string | null>(null)
    
    // Pagination States
    const [currentPage, setCurrentPage] = useState(1)
    const [pageSize, setPageSize] = useState<number | "all">(10)
    
    // Modal & Transaction States
    const [searchQuery, setSearchQuery] = useState("")
    const [selectedStudent, setSelectedStudent] = useState<any>(null)
    const [amount, setAmount] = useState("")
    const [description, setDescription] = useState("")
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [activeType, setActiveType] = useState<"DEPOSIT" | "WITHDRAWAL">("DEPOSIT")
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [highlightIndex, setHighlightIndex] = useState(-1)

    const currentAmount = useMemo(() => parseFloat(amount.replace(/[^0-9]/g, "")) || 0, [amount])
    const feeConfig = schoolProfile?.adminFee || 0
    const feeType = schoolProfile?.adminFeeType || "FIXED"
    const calculatedAdminFee = useMemo(() => 
        feeType === "PERCENTAGE" ? (currentAmount * (feeConfig / 100)) : feeConfig,
    [currentAmount, feeConfig, feeType])

    // Reset pagination when filters change
    useEffect(() => {
        setCurrentPage(1)
    }, [recapSearch, selectedRombelId, onlyWithBalance, pageSize])

    // Filter for Modal Search (Quick Pick)
    const filteredQuickSearchStudents = searchQuery.length > 1
        ? students.filter(s =>
            s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            s.nis.includes(searchQuery)
        ).slice(0, 5)
        : []

    // Filter for Recap List
    const allFilteredRecapList = useMemo(() => {
        return students.map(s => {
            const totalDeposit = s.transactions
                .filter((t: any) => t.type === 'DEPOSIT')
                .reduce((acc: number, t: any) => acc + t.amount, 0)
            const totalWithdrawal = s.transactions
                .filter((t: any) => t.type === 'WITHDRAWAL')
                .reduce((acc: number, t: any) => acc + t.amount, 0)
            
            return { ...s, totalDeposit, totalWithdrawal }
        }).filter(s => {
            const matchesSearch = !recapSearch || 
                s.name.toLowerCase().includes(recapSearch.toLowerCase()) ||
                s.nis.includes(recapSearch)
            
            const matchesRombel = selectedRombelId === "all" || s.rombelId === selectedRombelId
            const matchesBalance = !onlyWithBalance || (s.pureSavingsBalance || 0) > 0
            
            return matchesSearch && matchesRombel && matchesBalance
        })
    }, [students, recapSearch, selectedRombelId, onlyWithBalance])

    // Paginated List Calculation
    const effectivePageSize = pageSize === "all" ? allFilteredRecapList.length || 1 : pageSize
    const totalPages = Math.ceil(allFilteredRecapList.length / effectivePageSize)
    
    const paginatedRecapList = useMemo(() => {
        if (pageSize === "all") return allFilteredRecapList
        const start = (currentPage - 1) * pageSize
        return allFilteredRecapList.slice(start, start + pageSize)
    }, [allFilteredRecapList, currentPage, pageSize])

    // Filtered Transactions for History Tab
    const filteredTransactions = useMemo(() => {
        if (!historyFilterStudentId) return transactions
        return transactions.filter(t => t.studentId === historyFilterStudentId)
    }, [transactions, historyFilterStudentId])

    const filteredStudentName = useMemo(() => {
        if (!historyFilterStudentId) return null
        return students.find(s => s.id === historyFilterStudentId)?.name
    }, [students, historyFilterStudentId])

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (filteredQuickSearchStudents.length === 0) return
        if (e.key === "ArrowDown") {
            e.preventDefault()
            setHighlightIndex(prev => (prev + 1) % filteredQuickSearchStudents.length)
        } else if (e.key === "ArrowUp") {
            e.preventDefault()
            setHighlightIndex(prev => (prev - 1 + filteredQuickSearchStudents.length) % filteredQuickSearchStudents.length)
        } else if (e.key === "Enter" && highlightIndex >= 0) {
            e.preventDefault()
            setSelectedStudent(filteredQuickSearchStudents[highlightIndex])
            setHighlightIndex(-1)
        }
    }

    const openTransactionModal = (type: "DEPOSIT" | "WITHDRAWAL", student?: any) => {
        setActiveType(type)
        if (student) setSelectedStudent(student)
        setIsModalOpen(true)
    }

    const closeModal = () => {
        setIsModalOpen(false)
        setSelectedStudent(null)
        setAmount("")
        setDescription("")
        setSearchQuery("")
    }

    const handlePrintRecap = () => {
        const query = new URLSearchParams()
        query.set("mode", "recap")
        query.set("rombelId", selectedRombelId)
        if (onlyWithBalance) query.set("onlyWithBalance", "true")
        
        window.open(`/dashboard/cash/savings/print?${query.toString()}`, "_blank")
    }

    const handlePrintBook = (studentId: string) => {
        window.open(`/dashboard/cash/savings/print?mode=book&studentId=${studentId}`, "_blank")
    }

    const showStudentHistory = (studentId: string) => {
        setHistoryFilterStudentId(studentId)
        setActiveTab("history")
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!selectedStudent || !amount || isSubmitting) return

        const val = parseFloat(amount.replace(/[^0-9]/g, ""))
        if (isNaN(val) || val <= 0) return toast.error("Jumlah tidak valid")

        setIsSubmitting(true)
        try {
            const res = await createSavingsTransaction({
                studentId: selectedStudent.id,
                amount: val,
                type: activeType,
                description
            })

            if (res.error) {
                toast.error(res.error)
            } else {
                toast.success(activeType === "DEPOSIT" ? "Berhasil menabung" : "Berhasil menarik tabungan")
                closeModal()
            }
        } catch (err) {
            toast.error("Terjadi kesalahan")
        } finally {
            setIsSubmitting(false)
            setCurrentPage(1) // Refresh view
        }
    }

    const formatRp = (val: number) => `Rp ${(val || 0).toLocaleString("id-ID")}`

    const resetFilters = () => {
        setRecapSearch("")
        setSelectedRombelId("all")
        setOnlyWithBalance(false)
        setCurrentPage(1)
        setPageSize(10)
    }

    return (
        <div className="space-y-8">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full space-y-8">
                {/* Actions & Tabs Container */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    <TabsList className="bg-white/50 border border-border/40 p-1 rounded-2xl h-14 shadow-sm w-fit shrink-0">
                        <TabsTrigger value="recap" className="rounded-xl px-6 h-11 font-bold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-lg data-[state=active]:shadow-primary/20 transition-all duration-300 gap-2">
                            <Users className="h-4 w-4" /> Rekap Saldo Siswa
                        </TabsTrigger>
                        <TabsTrigger value="history" className="rounded-xl px-6 h-11 font-bold data-[state=active]:bg-indigo-500 data-[state=active]:text-white data-[state=active]:shadow-lg data-[state=active]:shadow-indigo-500/20 transition-all duration-300 gap-2">
                            <History className="h-4 w-4" /> Riwayat Keuangan
                        </TabsTrigger>
                    </TabsList>

                    <div className="flex gap-3">
                        <Button 
                            onClick={() => openTransactionModal("DEPOSIT")}
                            className="rounded-xl h-12 px-6 font-bold shadow-lg shadow-primary/20 bg-primary hover:bg-primary/90 transition-all gap-2"
                        >
                            <Plus className="h-5 w-5" /> Setoran
                        </Button>
                        <Button 
                            onClick={() => openTransactionModal("WITHDRAWAL")}
                            variant="outline"
                            className="rounded-xl h-12 px-6 font-bold border-rose-100 text-rose-600 hover:bg-rose-50 transition-all gap-2"
                        >
                            <Minus className="h-5 w-5" /> Penarikan
                        </Button>
                    </div>
                </div>

                <TabsContent value="recap" className="space-y-8 m-0 animate-in fade-in slide-in-from-bottom-4 duration-500 focus-visible:outline-none">
                    {/* Filter Panel */}
                    <div className="bg-white p-6 rounded-2xl shadow-md border border-border/40 space-y-6">
                        <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                            <div className="flex-1 relative group">
                                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground h-5 w-5 group-focus-within:text-primary transition-colors" />
                                <Input 
                                    placeholder="Cari Nama Siswa atau NIS..."
                                    className="pl-12 h-11 rounded-xl border-slate-100 bg-slate-50/50 focus-visible:ring-primary/20 shadow-none text-sm font-medium"
                                    value={recapSearch}
                                    onChange={(e) => setRecapSearch(e.target.value)}
                                />
                            </div>

                            <div className="w-full lg:w-64">
                                <Select value={selectedRombelId} onValueChange={setSelectedRombelId}>
                                    <SelectTrigger className="h-11 rounded-xl bg-slate-50/50 border-slate-100 font-bold text-sm">
                                        <div className="flex items-center gap-2">
                                            <Filter className="h-4 w-4 text-primary" />
                                            <SelectValue placeholder="Pilih Rombel" />
                                        </div>
                                    </SelectTrigger>
                                    <SelectContent className="rounded-xl border-slate-100 shadow-xl">
                                        <SelectItem value="all" className="font-bold">Semua Rombel</SelectItem>
                                        {rombels.map(r => (
                                            <SelectItem key={r.id} value={r.id} className="font-medium">{r.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <Button 
                                variant={onlyWithBalance ? "default" : "outline"}
                                className={cn(
                                    "h-11 px-6 rounded-xl font-bold transition-all gap-2",
                                    onlyWithBalance ? "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/20" : "border-slate-100 text-slate-600"
                                )}
                                onClick={() => setOnlyWithBalance(!onlyWithBalance)}
                            >
                                {onlyWithBalance ? <CheckSquare className="h-5 w-5" /> : <Square className="h-5 w-5" />}
                                Saldo {">"} 0
                            </Button>

                            <div className="flex gap-2">
                                <Button 
                                    onClick={handlePrintRecap}
                                    className="h-11 px-6 rounded-xl font-bold bg-slate-900 hover:bg-slate-800 text-white shadow-xl shadow-slate-900/10 gap-2 border-none"
                                >
                                    <Printer className="h-5 w-5" /> Cetak Rekap
                                </Button>
                                {(recapSearch || selectedRombelId !== "all" || onlyWithBalance) && (
                                    <Button variant="ghost" className="h-11 px-4 rounded-xl font-bold text-rose-500 hover:bg-rose-50 gap-2" onClick={resetFilters}>
                                        <X className="h-4 w-4" /> Reset
                                    </Button>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Table Section */}
                    <div className="bg-white rounded-2xl shadow-md border border-border/40 overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead className="bg-slate-900 border-b-2 border-primary/20">
                                    <tr>
                                        <th className="px-8 py-5 text-[10px] font-black text-white uppercase tracking-[0.2em]">Profil Siswa / NIS</th>
                                        <th className="px-8 py-5 text-[10px] font-black text-white uppercase tracking-[0.2em] text-center">Rombel</th>
                                        <th className="px-8 py-5 text-[10px] font-black text-white uppercase tracking-[0.2em] text-right">Total Setoran</th>
                                        <th className="px-8 py-5 text-[10px] font-black text-white uppercase tracking-[0.2em] text-right">Total Penarikan</th>
                                        <th className="px-8 py-5 text-[10px] font-black text-white uppercase tracking-[0.2em] text-right">Saldo Saat Ini</th>
                                        <th className="px-8 py-5 text-[10px] font-black text-white uppercase tracking-[0.2em] text-center">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50">
                                    {paginatedRecapList.length === 0 ? (
                                        <tr>
                                            <td colSpan={6} className="px-8 py-20 text-center text-muted-foreground opacity-50 font-bold italic">
                                                Data siswa tidak ditemukan dengan filter ini
                                            </td>
                                        </tr>
                                    ) : (
                                        paginatedRecapList.map(s => (
                                            <tr key={s.id} className="group hover:bg-primary/[0.02] border-primary/5 transition-all duration-200">
                                                <td className="px-8 py-5">
                                                    <div 
                                                        className="flex items-center gap-4 cursor-pointer hover:opacity-80 transition-opacity"
                                                        onClick={() => showStudentHistory(s.id)}
                                                    >
                                                        <Avatar className="h-12 w-12 rounded-xl border-2 border-white shadow-md transition-all duration-300 group-hover:scale-105 group-hover:shadow-xl group-hover:border-primary/20">
                                                            <AvatarFallback className="bg-primary/5 text-primary text-xs font-black">{s.name[0]}</AvatarFallback>
                                                        </Avatar>
                                                        <div>
                                                            <p className="font-bold text-foreground group-hover:text-primary transition-colors leading-tight text-sm flex items-center gap-2">
                                                                {s.name}
                                                                <ArrowRight className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-all -translate-x-2 group-hover:translate-x-0" />
                                                            </p>
                                                            <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mt-1 bg-muted/50 px-2 py-0.5 rounded-md inline-block border border-primary/5">{s.nis}</p>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-8 py-5 text-center">
                                                    <span className="inline-flex items-center px-3 py-1 bg-slate-50 text-slate-500 rounded-lg text-[10px] font-black uppercase tracking-wider border border-slate-100">
                                                        {s.rombelName}
                                                    </span>
                                                </td>
                                                <td className="px-8 py-5 text-right font-bold text-xs text-emerald-600">
                                                    {formatRp(s.totalDeposit)}
                                                </td>
                                                <td className="px-8 py-5 text-right font-bold text-xs text-rose-600">
                                                    {formatRp(s.totalWithdrawal)}
                                                </td>
                                                <td className="px-8 py-5 text-right">
                                                    <span className={cn(
                                                        "font-black text-sm",
                                                        (s.pureSavingsBalance || 0) > 0 ? "text-slate-900 drop-shadow-sm" : "text-slate-300"
                                                    )}>
                                                        {formatRp(s.pureSavingsBalance)}
                                                    </span>
                                                </td>
                                                <td className="px-8 py-5 text-center">
                                                    <div className="flex items-center justify-center gap-2">
                                                        <Button 
                                                            size="icon" 
                                                            variant="ghost" 
                                                            title="Print Buku Tabungan"
                                                            className="rounded-xl h-10 w-10 hover:bg-blue-50 hover:text-blue-600 text-blue-500 ring-1 ring-blue-500/10"
                                                            onClick={() => handlePrintBook(s.id)}
                                                        >
                                                            <BookOpen size={18} />
                                                        </Button>
                                                        <Button 
                                                            size="icon" 
                                                            variant="ghost" 
                                                            title="Setoran"
                                                            className="rounded-xl h-10 w-10 hover:bg-emerald-50 hover:text-emerald-600 text-emerald-500 ring-1 ring-emerald-500/10"
                                                            onClick={() => openTransactionModal("DEPOSIT", s)}
                                                        >
                                                            <Plus size={18} />
                                                        </Button>
                                                        <Button 
                                                            size="icon" 
                                                            variant="ghost"
                                                            title="Penarikan"
                                                            className="rounded-xl h-10 w-10 hover:bg-rose-50 hover:text-rose-600 text-rose-500 ring-1 ring-rose-500/10"
                                                            onClick={() => openTransactionModal("WITHDRAWAL", s)}
                                                        >
                                                            <Minus size={18} />
                                                        </Button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination & Page Size UI */}
                        <div className="flex flex-col xl:flex-row items-center justify-between px-8 py-6 border-t border-primary/5 bg-muted/20 gap-6">
                            <div className="flex flex-col md:flex-row items-center gap-4 text-sm text-muted-foreground font-medium w-full xl:w-auto">
                                <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-xl shadow-sm border border-border/50">
                                    <span className="text-[10px] font-black uppercase text-muted-foreground">Tampilkan:</span>
                                    <Select 
                                        value={pageSize.toString()} 
                                        onValueChange={(val) => setPageSize(val === "all" ? "all" : parseInt(val))}
                                    >
                                        <SelectTrigger className="h-7 w-20 border-none shadow-none bg-transparent hover:bg-slate-50 font-black text-foreground gap-1 p-0 justify-center">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent className="rounded-xl border-slate-100 shadow-xl">
                                            <SelectItem value="10" className="font-bold">10</SelectItem>
                                            <SelectItem value="20" className="font-bold">20</SelectItem>
                                            <SelectItem value="30" className="font-bold">30</SelectItem>
                                            <SelectItem value="40" className="font-bold">40</SelectItem>
                                            <SelectItem value="50" className="font-bold">50</SelectItem>
                                            <SelectItem value="all" className="font-bold text-primary">Semua</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="text-sm font-medium">
                                    Menampilkan <span className="text-foreground font-bold">{Math.min((currentPage - 1) * (pageSize === "all" ? 0 : pageSize) + 1, allFilteredRecapList.length)} - {Math.min(currentPage * (pageSize === "all" ? allFilteredRecapList.length : pageSize), allFilteredRecapList.length)}</span> dari <span className="text-primary font-bold">{allFilteredRecapList.length}</span> data
                                </div>
                            </div>

                            {pageSize !== "all" && totalPages > 1 && (
                                <div className="flex items-center gap-1.5 overflow-x-auto max-w-full py-1">
                                    <Button variant="outline" size="icon" className="h-9 w-9 rounded-xl border-primary/10 bg-background disabled:opacity-30 shrink-0" disabled={currentPage === 1} onClick={() => setCurrentPage(1)}><ChevronsLeft className="h-4 w-4" /></Button>
                                    <Button variant="outline" size="icon" className="h-9 w-9 rounded-xl border-primary/10 bg-background disabled:opacity-30 shrink-0" disabled={currentPage === 1} onClick={() => setCurrentPage(prev => prev - 1)}><ChevronLeft className="h-4 w-4" /></Button>
                                    <div className="flex items-center gap-1.5 mx-2">
                                        {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                                            let pageNum = currentPage <= 3 ? i + 1 : (currentPage >= totalPages - 2 ? totalPages - 4 + i : currentPage - 2 + i);
                                            if (pageNum < 1 || pageNum > totalPages) return null;
                                            return (
                                                <Button key={pageNum} variant={currentPage === pageNum ? "default" : "outline"} size="icon" className={cn("h-9 w-9 rounded-xl font-bold shrink-0", currentPage === pageNum ? "bg-primary text-primary-foreground scale-110 z-10 shadow-lg shadow-primary/20" : "")} onClick={() => setCurrentPage(pageNum)}>{pageNum}</Button>
                                            )
                                        })}
                                    </div>
                                    <Button variant="outline" size="icon" className="h-9 w-9 rounded-xl border-primary/10 bg-background disabled:opacity-30 shrink-0" disabled={currentPage === totalPages} onClick={() => setCurrentPage(prev => prev + 1)}><ChevronRight className="h-4 w-4" /></Button>
                                    <Button variant="outline" size="icon" className="h-9 w-9 rounded-xl border-primary/10 bg-background disabled:opacity-30 shrink-0" disabled={currentPage === totalPages} onClick={() => setCurrentPage(totalPages)}><ChevronsRight className="h-4 w-4" /></Button>
                                </div>
                            )}
                        </div>
                    </div>
                </TabsContent>

                <TabsContent value="history" className="space-y-8 m-0 animate-in fade-in slide-in-from-bottom-4 duration-500 focus-visible:outline-none">
                    <Card className="bg-white rounded-2xl shadow-md border border-border/40 overflow-hidden min-h-[500px]">
                        <CardHeader className="p-8 pb-4">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 rounded-xl bg-orange-100 text-orange-600 uppercase">
                                        <History size={22} />
                                    </div>
                                    <div>
                                        <CardTitle className="text-xl font-black">
                                            {historyFilterStudentId ? `Riwayat: ${filteredStudentName}` : "History Transaksi Global"}
                                        </CardTitle>
                                        <CardDescription>
                                            {historyFilterStudentId 
                                                ? `Menampilkan seluruh aktivitas tabungan untuk ${filteredStudentName}.` 
                                                : "Daftar seluruh aktivitas tabungan terbaru dari semua siswa."
                                            }
                                        </CardDescription>
                                    </div>
                                </div>
                                <div className="flex gap-2">
                                    {historyFilterStudentId && (
                                        <>
                                            <Button 
                                                onClick={() => handlePrintBook(historyFilterStudentId)}
                                                className="rounded-xl font-black bg-blue-600 hover:bg-blue-500 text-white gap-2 shadow-lg shadow-blue-500/20"
                                            >
                                                <Printer className="h-4 w-4" /> Cetak Buku
                                            </Button>
                                            <Button 
                                                variant="outline" 
                                                onClick={() => setHistoryFilterStudentId(null)}
                                                className="rounded-xl font-bold border-primary/10 hover:bg-primary/5 gap-2"
                                            >
                                                <X className="h-4 w-4" /> Tutup Filter
                                            </Button>
                                        </>
                                    )}
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent className="p-8 pt-4">
                            <div className="space-y-4">
                                {filteredTransactions.length === 0 ? (
                                    <div className="py-20 text-center text-muted-foreground opacity-50 italic">Tidak ada riwayat transaksi yang ditemukan</div>
                                ) : (
                                    filteredTransactions.map(t => (
                                        <div key={t.id} className="group p-5 rounded-2xl hover:bg-primary/[0.02] border border-border/40 transition-all flex flex-col md:flex-row md:items-center gap-4">
                                            <div className={cn(
                                                "h-12 w-12 rounded-xl flex items-center justify-center shrink-0 shadow-md border-2 border-white",
                                                t.type === "DEPOSIT" ? "bg-emerald-50 text-emerald-600 ring-1 ring-emerald-500/10" : "bg-rose-50 text-rose-600 ring-1 ring-rose-500/10"
                                            )}>
                                                {t.type === "DEPOSIT" ? <ArrowUpFromLine size={24} strokeWidth={2.5} /> : <ArrowDownToLine size={24} strokeWidth={2.5} />}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2 mb-1">
                                                    <p className="font-black text-foreground group-hover:text-primary transition-colors line-clamp-1">{t.student.name}</p>
                                                    <span className="text-[10px] font-black text-muted-foreground opacity-30 hidden sm:inline">•</span>
                                                    <span className="bg-muted px-2 py-0.5 rounded text-[10px] font-bold text-muted-foreground uppercase">{t.student.nis}</span>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <div className="flex items-center gap-1.5 text-[10px] font-bold text-muted-foreground uppercase tracking-widest bg-slate-50 px-2 py-0.5 rounded-md border border-slate-100">
                                                        <History className="h-3 w-3" />
                                                        {format(new Date(t.date), "dd MMM yyyy, HH:mm", { locale: localeId })}
                                                    </div>
                                                </div>
                                                {t.description && (
                                                    <p className="text-xs text-slate-500 mt-2 italic font-medium bg-slate-50/50 p-2 rounded-lg border border-slate-100/50 line-clamp-1">"{t.description}"</p>
                                                )}
                                            </div>
                                            <div className="text-left md:text-right">
                                                <p className={cn(
                                                    "text-xl font-black",
                                                    t.type === "DEPOSIT" ? "text-emerald-600" : "text-rose-600"
                                                )}>
                                                    {t.type === "DEPOSIT" ? "+" : "-"} {formatRp(t.amount)}
                                                </p>
                                                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mt-1 bg-white inline-block px-2 py-1 rounded shadow-sm border border-border/20">Saldo Akhir: {formatRp(t.student.pureSavingsBalance)}</p>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>

            {/* Transaction Modal (Dialog) */}
            <Dialog open={isModalOpen} onOpenChange={(open) => !open && closeModal()}>
                <DialogContent className="sm:max-w-[600px] p-0 overflow-hidden border-none rounded-2xl shadow-2xl">
                    <DialogHeader className={cn(
                        "p-8 text-white",
                        activeType === "DEPOSIT" ? "bg-primary" : "bg-rose-500"
                    )}>
                        <div className="flex items-center gap-4 mb-2">
                            <div className="p-3 rounded-xl bg-white/20 backdrop-blur-md ring-1 ring-white/30">
                                {activeType === "DEPOSIT" ? <ArrowUpFromLine size={28} /> : <ArrowDownToLine size={28} />}
                            </div>
                            <div>
                                <DialogTitle className="text-2xl font-black tracking-tight flex items-center gap-2">
                                    {activeType === "DEPOSIT" ? "Setoran Tabungan" : "Penarikan Tabungan"}
                                </DialogTitle>
                                <DialogDescription className="text-white/80 font-bold">
                                    Input data setoran atau penarikan tunai siswa.
                                </DialogDescription>
                            </div>
                        </div>
                    </DialogHeader>

                    <div className="p-8 space-y-8 bg-white">
                        {/* Student Picker if not selected */}
                        {!selectedStudent ? (
                            <div className="space-y-4">
                                <p className="text-[11px] font-black text-muted-foreground uppercase tracking-widest flex items-center gap-2">
                                    <span className="h-2 w-2 rounded-full bg-primary" />
                                    1. Pilih Siswa
                                </p>
                                <div className="relative group">
                                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground h-5 w-5 group-focus-within:text-primary transition-colors" />
                                    <Input
                                        className="pl-12 py-7 rounded-xl border-slate-100 bg-slate-50/50 text-lg shadow-none focus-visible:ring-primary/20"
                                        placeholder="Cari Nama Siswa..."
                                        value={searchQuery}
                                        onChange={(e) => {
                                            setSearchQuery(e.target.value)
                                            setHighlightIndex(-1)
                                        }}
                                        onKeyDown={handleKeyDown}
                                        autoFocus
                                    />
                                    {filteredQuickSearchStudents.length > 0 && (
                                        <div className="absolute top-full left-0 right-0 z-[60] mt-2 p-2 bg-white rounded-xl shadow-2xl border border-slate-100 overflow-hidden">
                                            {filteredQuickSearchStudents.map((student, index) => (
                                                <button
                                                    key={student.id}
                                                    onClick={() => setSelectedStudent(student)}
                                                    className={cn(
                                                        "w-full flex items-center gap-4 p-4 rounded-lg transition-all group",
                                                        highlightIndex === index ? "bg-primary/10 border-l-4 border-l-primary" : "hover:bg-slate-50"
                                                    )}
                                                >
                                                    <Avatar className="h-10 w-10 border-2 border-white shadow-sm">
                                                        <AvatarFallback className="bg-primary/5 text-primary text-xs font-black">{student.name[0]}</AvatarFallback>
                                                    </Avatar>
                                                    <div className="text-left font-black">
                                                        <p className={cn("text-sm transition-colors", highlightIndex === index ? "text-primary" : "text-slate-800")}>{student.name}</p>
                                                        <p className="text-[10px] text-muted-foreground uppercase">{student.nis} • {student.rombelName}</p>
                                                    </div>
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div className="animate-in slide-in-from-top-4 duration-500 space-y-6">
                                {/* Selected Student Bar */}
                                <div className="flex items-center justify-between p-5 rounded-xl bg-slate-50 border border-slate-100 relative group overflow-hidden">
                                    <div className="absolute top-0 left-0 h-full w-1.5 bg-primary" />
                                    <div className="flex items-center gap-3">
                                        <Avatar className="h-12 w-12 border-2 border-white shadow-md ring-1 ring-primary/10">
                                            <AvatarFallback className="bg-primary text-white font-black">{selectedStudent.name[0]}</AvatarFallback>
                                        </Avatar>
                                        <div>
                                            <p className="font-black text-foreground">{selectedStudent.name}</p>
                                            <p className="text-[10px] font-black text-primary uppercase tracking-widest">{selectedStudent.rombelName}</p>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-[9px] font-black text-muted-foreground uppercase mb-1">Saldo Saat Ini</p>
                                        <p className="text-lg font-black text-foreground bg-white px-3 py-1 rounded-lg border border-border/50 shadow-sm">{formatRp(selectedStudent.pureSavingsBalance)}</p>
                                    </div>
                                    <Button variant="ghost" size="sm" onClick={() => setSelectedStudent(null)} className="h-8 w-8 px-0 rounded-full font-black ml-4 hover:bg-rose-50 hover:text-rose-500">×</Button>
                                </div>

                                {/* Transaction Form */}
                                <form onSubmit={handleSubmit} className="space-y-6">
                                    <div className="space-y-4">
                                        <p className="text-[11px] font-black text-muted-foreground uppercase tracking-widest flex items-center gap-2">
                                            <span className="h-2 w-2 rounded-full bg-primary" />
                                            2. Nominal & Keterangan
                                        </p>
                                        <div className="relative group">
                                            <div className="absolute left-6 top-1/2 -translate-y-1/2 text-2xl font-black text-slate-400 group-focus-within:text-primary transition-colors">Rp</div>
                                            <Input
                                                className="pl-16 py-10 text-4xl font-black rounded-2xl border-slate-100 bg-slate-50/50 shadow-none focus-visible:ring-primary/20"
                                                placeholder="0"
                                                value={amount}
                                                onChange={(e) => {
                                                    const val = e.target.value.replace(/[^0-9]/g, "")
                                                    if (val) setAmount(parseInt(val).toLocaleString("id-ID"))
                                                    else setAmount("")
                                                }}
                                                autoFocus
                                            />
                                            {activeType === "WITHDRAWAL" && (
                                                <div className="mt-2 p-3 rounded-lg bg-rose-50 border border-rose-100 text-[10px] font-bold text-rose-600 flex items-center gap-2">
                                                    <Circle className="fill-rose-500 h-2 w-2" />
                                                    Biaya Admin {feeType === "PERCENTAGE" ? `(${feeConfig}%)` : ""} Rp {calculatedAdminFee.toLocaleString("id-ID")} akan dipotong otomatis dari saldo.
                                                </div>
                                            )}
                                        </div>
                                        <Input
                                            className="px-6 py-7 rounded-xl border-slate-100 bg-slate-50 shadow-none font-bold placeholder:font-bold"
                                            placeholder="Tulis keterangan transaksi di sini..."
                                            value={description}
                                            onChange={(e) => setDescription(e.target.value)}
                                        />
                                    </div>
                                    <div className="flex w-full gap-4 pt-4">
                                        <Button 
                                            type="button" 
                                            variant="ghost" 
                                            onClick={closeModal}
                                            className="flex-1 h-14 rounded-xl font-bold text-muted-foreground hover:bg-slate-50"
                                        >
                                            Batal
                                        </Button>
                                        <Button
                                            disabled={isSubmitting || !amount}
                                            className={cn(
                                                "flex-[2] h-14 rounded-xl text-lg font-black shadow-xl transition-all gap-2",
                                                activeType === "WITHDRAWAL" ? "bg-rose-500 hover:bg-rose-600 shadow-rose-500/20" : "bg-primary shadow-primary/20"
                                            )}
                                        >
                                            {isSubmitting ? (
                                                <Loader2 className="h-6 w-6 animate-spin" />
                                            ) : (
                                                <CheckCircle2 className="mr-2 h-6 w-6" />
                                            )}
                                            {activeType === "DEPOSIT" ? "Simpan Setoran" : "Konfirmasi Tarik"}
                                        </Button>
                                    </div>
                                </form>
                            </div>
                        )}
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    )
}
