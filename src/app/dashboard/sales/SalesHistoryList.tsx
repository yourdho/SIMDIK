"use client"

import { useState, useEffect, useRef, KeyboardEvent } from "react"
import { useDebounce } from "@/hooks/use-debounce"
import { useRouter } from "next/navigation"
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    CardDescription,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
    Search,
    Loader2,
    MoreVertical,
    Trash,
    Edit,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
    ClipboardList,
    ShoppingBag,
    Banknote,
    Receipt,
} from "lucide-react"
import { format } from "date-fns"
import { id as localeId } from "date-fns/locale"
import { toast } from "sonner"
import { deleteSale } from "./actions"
import { SaleForm } from "./SaleForm"

interface SalesHistoryListProps {
    initialData: any[]
    students: any[]
    products: any[]
}

export function SalesHistoryList({ initialData, students, products }: SalesHistoryListProps) {
    const router = useRouter()
    const searchRef = useRef<HTMLInputElement>(null)

    // ── State ──────────────────────────────────────────────
    const [sales, setSales] = useState<any[]>(initialData)
    const [isSearching, setIsSearching] = useState(false)

    // Filters
    const [searchQuery, setSearchQuery] = useState("")
    const [filterPayment, setFilterPayment] = useState("all")
    const [periodType, setPeriodType] = useState<string>("month")
    const [dateFrom, setDateFrom] = useState(() => {
        const d = new Date()
        d.setDate(1)
        return d.toISOString().split("T")[0]
    })
    const [dateTo, setDateTo] = useState(() => new Date().toISOString().split("T")[0])

    // Delete state
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
    const [saleToDelete, setSaleToDelete] = useState<any>(null)
    const [isDeleting, setIsDeleting] = useState(false)

    // Edit state
    const [editDialogOpen, setEditDialogOpen] = useState(false)
    const [saleToEdit, setSaleToEdit] = useState<any>(null)

    // Pagination
    const [currentPage, setCurrentPage] = useState(1)
    const itemsPerPage = 10

    const debouncedSearch = useDebounce(searchQuery, 400)

    // ── Keyboard shortcuts ─────────────────────────────────
    useEffect(() => {
        const handleGlobalKey = (e: globalThis.KeyboardEvent) => {
            // Ctrl+F or / to focus search
            if ((e.ctrlKey && e.key === "f") || (e.key === "/" && document.activeElement?.tagName !== "INPUT")) {
                e.preventDefault()
                searchRef.current?.focus()
            }
        }
        document.addEventListener("keydown", handleGlobalKey)
        return () => document.removeEventListener("keydown", handleGlobalKey)
    }, [])

    const handleSearchKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Escape") {
            setSearchQuery("")
            searchRef.current?.blur()
        }
        if (e.key === "Enter") {
            // Trigger search immediately (bypass debounce)
            fetchSales(searchQuery)
        }
    }

    // ── Period helpers ─────────────────────────────────────
    const handlePeriodChange = (value: string) => {
        setPeriodType(value)
        const today = new Date()

        switch (value) {
            case "today":
                setDateFrom(today.toISOString().split("T")[0])
                setDateTo(today.toISOString().split("T")[0])
                break
            case "week": {
                const currentDay = today.getDay()
                const diff = today.getDate() - currentDay + (currentDay === 0 ? -6 : 1)
                const first = new Date(new Date().setDate(diff))
                const last = new Date(first)
                last.setDate(last.getDate() + 6)
                setDateFrom(first.toISOString().split("T")[0])
                setDateTo(last.toISOString().split("T")[0])
                break
            }
            case "month": {
                const first = new Date(today.getFullYear(), today.getMonth(), 1)
                const last = new Date(today.getFullYear(), today.getMonth() + 1, 0)
                setDateFrom(first.toISOString().split("T")[0])
                setDateTo(last.toISOString().split("T")[0])
                break
            }
            case "year": {
                const first = new Date(today.getFullYear(), 0, 1)
                const last = new Date(today.getFullYear(), 11, 31)
                setDateFrom(first.toISOString().split("T")[0])
                setDateTo(last.toISOString().split("T")[0])
                break
            }
            case "custom":
                break
        }
        setCurrentPage(1)
    }

    // ── Fetch data ─────────────────────────────────────────
    const fetchSales = async (overrideQuery?: string) => {
        setIsSearching(true)
        try {
            const params = new URLSearchParams()
            const q = overrideQuery !== undefined ? overrideQuery : debouncedSearch
            if (q.trim()) params.append("q", q)
            if (filterPayment !== "all") params.append("payment_method", filterPayment)
            if (dateFrom) params.append("start_date", dateFrom)
            if (dateTo) params.append("end_date", dateTo)

            const res = await fetch(`/api/sales?${params.toString()}`)
            if (res.ok) {
                const data = await res.json()
                setSales(data)
                setCurrentPage(1)
            }
        } catch (err) {
            console.error("Failed to fetch sales", err)
        } finally {
            setIsSearching(false)
        }
    }

    // Auto-fetch on filter change (debounced search)
    useEffect(() => {
        fetchSales()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [debouncedSearch, filterPayment, dateFrom, dateTo])

    // ── Delete ─────────────────────────────────────────────
    const handleDelete = async () => {
        if (!saleToDelete) return
        setIsDeleting(true)
        try {
            const res = await deleteSale(saleToDelete.id)
            if (res.success) {
                toast.success("Transaksi berhasil dihapus, stok dikembalikan")
                setSales(prev => prev.filter(s => s.id !== saleToDelete.id))
                setIsDeleteDialogOpen(false)
                setSaleToDelete(null)
            } else {
                toast.error(res.error || "Gagal menghapus transaksi")
            }
        } catch {
            toast.error("Gagal menghapus transaksi")
        } finally {
            setIsDeleting(false)
        }
    }

    // ── Pagination ─────────────────────────────────────────
    const totalPages = Math.ceil(sales.length / itemsPerPage)
    const paginatedSales = sales.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)

    // ── Stats ──────────────────────────────────────────────
    const totalAmount = sales.reduce((sum, s) => sum + Number(s.totalAmount), 0)
    const totalTransactions = sales.length

    const paymentLabel: Record<string, string> = {
        CASH: "Tunai",
        SAVINGS: "Dompet Siswa",
        TRANSFER: "Transfer",
        "E-WALLET": "E-Wallet",
    }

    // ── Render ─────────────────────────────────────────────
    return (
        <div className="space-y-6">
            <Card className="border-t-4 border-t-primary shadow-xl bg-white/50 backdrop-blur-sm overflow-hidden">
                <CardHeader className="pb-4 border-b bg-muted/5">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <CardTitle className="text-xl font-bold text-primary flex items-center gap-2">
                                <ClipboardList className="h-5 w-5" />
                                Riwayat Penjualan
                            </CardTitle>
                            <CardDescription className="text-xs font-medium mt-1">
                                {isSearching ? "Memuat..." : `Total ${sales.length} transaksi ditemukan`}
                            </CardDescription>
                        </div>

                        {/* Summary chips */}
                        <div className="flex flex-wrap items-center gap-2">
                            <div className="px-4 py-2 bg-white rounded-xl border border-blue-100 shadow-sm flex flex-col items-center min-w-[110px]">
                                <span className="text-[8px] font-black text-blue-400 uppercase tracking-[2px]">Total Penjualan</span>
                                <span className="text-base font-black text-blue-600 tracking-tighter">
                                    {new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(totalAmount / 1000)}
                                    <span className="text-[9px] opacity-70 ml-1">Rb</span>
                                </span>
                            </div>
                            <div className="px-4 py-2 bg-white rounded-xl border border-primary/20 shadow-sm flex flex-col items-center min-w-[80px]">
                                <span className="text-[8px] font-black text-primary uppercase tracking-[2px]">Nota</span>
                                <span className="text-base font-black text-primary tracking-tighter">
                                    {totalTransactions} <span className="text-[9px] opacity-70">Nota</span>
                                </span>
                            </div>
                        </div>
                    </div>
                </CardHeader>

                <CardContent className="pt-6">
                    {/* ── Filter Bar ── */}
                    <div className="flex flex-wrap items-end gap-3 mb-6">
                        {/* Search */}
                        <div className="flex-1 min-w-[220px] space-y-1.5">
                            <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1 tracking-widest">
                                Cari Transaksi
                                <span className="ml-2 text-[9px] normal-case font-medium opacity-60">
                                    [Ctrl+F] atau [/] • Enter untuk langsung cari
                                </span>
                            </Label>
                            <div className="relative">
                                <Input
                                    ref={searchRef}
                                    id="search-sales"
                                    placeholder="Nama pelanggan / siswa..."
                                    value={searchQuery}
                                    onChange={e => setSearchQuery(e.target.value)}
                                    onKeyDown={handleSearchKeyDown}
                                    className="pl-9 pr-9 bg-primary/5 border-primary/20 font-bold focus-visible:ring-primary h-10"
                                />
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-primary" />
                                {isSearching ? (
                                    <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-primary" />
                                ) : searchQuery && (
                                    <button
                                        onClick={() => setSearchQuery("")}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground text-xs font-bold"
                                        title="Hapus pencarian (Esc)"
                                    >
                                        ✕
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Payment Filter */}
                        <div className="space-y-1.5 w-full sm:w-[150px]">
                            <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1 tracking-widest">Metode Bayar</Label>
                            <Select value={filterPayment} onValueChange={v => { setFilterPayment(v); setCurrentPage(1) }}>
                                <SelectTrigger className="w-full bg-background/50 border-primary/20 focus:ring-primary h-10 font-bold">
                                    <SelectValue placeholder="Semua Metode" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Semua Metode</SelectItem>
                                    <SelectItem value="CASH">Tunai</SelectItem>
                                    <SelectItem value="SAVINGS">Dompet Siswa</SelectItem>
                                    <SelectItem value="TRANSFER">Transfer</SelectItem>
                                    <SelectItem value="E-WALLET">E-Wallet</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Period */}
                        <div className="space-y-1.5 w-full sm:w-[150px]">
                            <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1 tracking-widest">Periode</Label>
                            <Select value={periodType} onValueChange={handlePeriodChange}>
                                <SelectTrigger className="bg-primary/5 border-primary/20 font-bold focus:ring-primary h-10 text-xs text-primary">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="today">Hari Ini</SelectItem>
                                    <SelectItem value="week">Minggu Ini</SelectItem>
                                    <SelectItem value="month">Bulan Ini</SelectItem>
                                    <SelectItem value="year">Tahun Ini</SelectItem>
                                    <SelectItem value="custom">Range Tanggal</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Custom date range */}
                        {periodType === "custom" && (
                            <div className="flex items-center gap-2 animate-in fade-in zoom-in duration-300">
                                <div className="space-y-1.5">
                                    <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1 tracking-widest">Dari</Label>
                                    <Input
                                        type="date"
                                        value={dateFrom}
                                        onChange={e => { setDateFrom(e.target.value); setCurrentPage(1) }}
                                        className="w-full sm:w-[130px] h-10 text-xs font-bold focus:ring-primary"
                                    />
                                </div>
                                <span className="text-muted-foreground mt-6 leading-none">–</span>
                                <div className="space-y-1.5">
                                    <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1 tracking-widest">Ke</Label>
                                    <Input
                                        type="date"
                                        value={dateTo}
                                        onChange={e => { setDateTo(e.target.value); setCurrentPage(1) }}
                                        className="w-full sm:w-[130px] h-10 text-xs font-bold focus:ring-primary"
                                    />
                                </div>
                            </div>
                        )}
                    </div>

                    {/* ── Table ── */}
                    <div className="rounded-xl border overflow-x-auto">
                        <Table>
                            <TableHeader className="bg-muted/30">
                                <TableRow className="hover:bg-transparent border-none">
                                    <TableHead className="font-black text-xs uppercase py-4 pl-6 text-primary w-[40px]">No.</TableHead>
                                    <TableHead className="font-black text-xs uppercase py-4 text-primary">Waktu</TableHead>
                                    <TableHead className="font-black text-xs uppercase py-4 text-primary">Pelanggan</TableHead>
                                    <TableHead className="font-black text-xs uppercase py-4 text-primary">Detail Item</TableHead>
                                    <TableHead className="font-black text-xs uppercase py-4 text-primary text-center">Metode</TableHead>
                                    <TableHead className="font-black text-xs uppercase py-4 text-primary text-right">Total</TableHead>
                                    <TableHead className="font-black text-xs uppercase py-4 pr-6 text-primary text-right">Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {paginatedSales.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={7} className="text-center py-16 text-muted-foreground">
                                            <div className="flex flex-col items-center gap-3">
                                                <ShoppingBag className="h-10 w-10 opacity-20" />
                                                <span className="text-sm font-medium">
                                                    {isSearching ? "Memuat data..." : "Tidak ada riwayat penjualan"}
                                                </span>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    paginatedSales.map((sale: any, index: number) => (
                                        <TableRow key={sale.id} className="hover:bg-primary/5 transition-colors border-primary/5">
                                            <TableCell className="pl-6 py-4 font-bold text-xs text-muted-foreground">
                                                {(currentPage - 1) * itemsPerPage + index + 1}
                                            </TableCell>
                                            <TableCell className="py-4">
                                                <div className="font-bold text-sm">
                                                    {format(new Date(sale.createdAt), "dd MMM yyyy", { locale: localeId })}
                                                </div>
                                                <div className="text-[10px] text-muted-foreground">
                                                    {format(new Date(sale.createdAt), "HH:mm")}
                                                </div>
                                            </TableCell>
                                            <TableCell className="py-4">
                                                <div className="font-bold text-foreground">
                                                    {sale.student?.name || sale.customerName || "Umum"}
                                                </div>
                                                {sale.student && (
                                                    <Badge variant="outline" className="text-[9px] h-4 px-1.5 rounded-full bg-indigo-50 border-indigo-100 text-indigo-600 mt-0.5">
                                                        {sale.student.rombel?.name}
                                                    </Badge>
                                                )}
                                            </TableCell>
                                            <TableCell className="py-4">
                                                <div className="flex flex-col gap-0.5">
                                                    {sale.saledetail?.map((d: any, idx: number) => (
                                                        <div key={idx} className="text-xs text-muted-foreground flex items-center gap-1.5">
                                                            <span className="font-bold text-foreground">{d.quantity}×</span>
                                                            {d.product?.name}
                                                        </div>
                                                    ))}
                                                </div>
                                            </TableCell>
                                            <TableCell className="py-4 text-center">
                                                <Badge
                                                    variant="secondary"
                                                    className="rounded-full bg-slate-100 text-slate-700 font-bold text-[10px] uppercase border-none px-2.5"
                                                >
                                                    {paymentLabel[sale.paymentMethod] ?? sale.paymentMethod}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="py-4 text-right font-black text-primary text-sm">
                                                Rp {Number(sale.totalAmount).toLocaleString("id-ID")}
                                            </TableCell>
                                            <TableCell className="py-4 pr-6 text-right">
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-primary hover:bg-primary/10">
                                                            <MoreVertical className="h-4 w-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end" className="w-[180px]">
                                                        <DropdownMenuItem
                                                            onSelect={() => {
                                                                setSaleToEdit(sale)
                                                                setEditDialogOpen(true)
                                                            }}
                                                        >
                                                            <Edit className="mr-2 h-4 w-4 text-blue-500" />
                                                            <span className="text-blue-500">Edit Transaksi</span>
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem
                                                            className="text-destructive focus:text-destructive"
                                                            onSelect={() => {
                                                                setSaleToDelete(sale)
                                                                setIsDeleteDialogOpen(true)
                                                            }}
                                                        >
                                                            <Trash className="mr-2 h-4 w-4" />
                                                            Hapus Transaksi
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>

                    {/* ── Pagination ── */}
                    {totalPages > 1 && (
                        <div className="flex flex-col sm:flex-row items-center justify-between mt-6 pt-6 border-t gap-4">
                            <p className="text-sm text-muted-foreground">
                                Hal {currentPage} dari {totalPages} ({sales.length} data)
                            </p>
                            <div className="flex items-center gap-1 flex-wrap justify-center">
                                <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentPage(1)} disabled={currentPage === 1}>
                                    <ChevronsLeft className="h-4 w-4" />
                                </Button>
                                <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}>
                                    <ChevronLeft className="h-4 w-4" />
                                </Button>
                                {(() => {
                                    let start = Math.max(1, currentPage - 4)
                                    let end = Math.min(totalPages, start + 9)
                                    if (end - start < 9) start = Math.max(1, end - 9)
                                    return Array.from({ length: end - start + 1 }, (_, i) => start + i).map(page => (
                                        <Button
                                            key={page}
                                            variant={currentPage === page ? "default" : "outline"}
                                            size="sm"
                                            className={`h-8 w-8 p-0 ${currentPage === page ? "bg-primary text-primary-foreground hover:bg-primary/90" : ""}`}
                                            onClick={() => setCurrentPage(page)}
                                        >
                                            {page}
                                        </Button>
                                    ))
                                })()}
                                <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}>
                                    <ChevronRight className="h-4 w-4" />
                                </Button>
                                <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages}>
                                    <ChevronsRight className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* ── Edit Dialog ── */}
            <Dialog open={editDialogOpen} onOpenChange={open => {
                setEditDialogOpen(open)
                if (!open) setSaleToEdit(null)
            }}>
                <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto rounded-3xl">
                    <DialogHeader>
                        <DialogTitle>Edit Data Penjualan</DialogTitle>
                    </DialogHeader>
                    {saleToEdit && (
                        <SaleForm
                            students={students}
                            products={products}
                            sale={saleToEdit}
                            onOpenChange={open => {
                                setEditDialogOpen(open)
                                if (!open) setSaleToEdit(null)
                            }}
                            onSuccess={() => {
                                setEditDialogOpen(false)
                                fetchSales()
                                router.refresh()
                            }}
                        />
                    )}
                </DialogContent>
            </Dialog>

            {/* ── Delete Confirm Dialog ── */}
            <AlertDialog open={isDeleteDialogOpen} onOpenChange={open => {
                setIsDeleteDialogOpen(open)
                if (!open) setSaleToDelete(null)
            }}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Hapus Transaksi Penjualan?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Tindakan ini akan menghapus data penjualan secara permanen, <strong>mengembalikan stok barang</strong>, dan menghapus jurnal keuangan terkait. Tidak dapat dibatalkan.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    {saleToDelete && (
                        <div className="bg-muted/50 p-3 rounded-md text-xs font-mono border">
                            <div className="flex justify-between">
                                <span>Pelanggan:</span>
                                <span className="font-bold">{saleToDelete.student?.name || saleToDelete.customerName || "Umum"}</span>
                            </div>
                            <div className="flex justify-between mt-1">
                                <span>Total:</span>
                                <span className="font-bold">Rp {Number(saleToDelete.totalAmount).toLocaleString("id-ID")}</span>
                            </div>
                        </div>
                    )}
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={isDeleting}>Batal</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={e => {
                                e.preventDefault()
                                handleDelete()
                            }}
                            disabled={isDeleting}
                            className="bg-destructive text-white hover:bg-destructive/90"
                        >
                            {isDeleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash className="mr-2 h-4 w-4" />}
                            Ya, Hapus Permanen
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
