"use client"

import { useState, useEffect, useRef, KeyboardEvent } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import {
    Card, CardContent, CardHeader, CardTitle,
} from "@/components/ui/card"
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog"
import {
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import {
    Search, Plus, Minus, Trash2, CheckCircle2, Loader2,
    ShoppingCart, User, Banknote, CreditCard, Wallet, X,
    ShoppingBag, RotateCcw,
} from "lucide-react"
import { toast } from "sonner"
import { createSale, updateSale } from "./actions"

// ─── Types ─────────────────────────────────────────────────────────
interface CartItem {
    productId: string
    name: string
    price: number
    quantity: number
    stock: number
}

interface SaleFormProps {
    students: any[]
    products: any[]
    settings?: any
    sale?: any
    onSuccess?: () => void
    onOpenChange?: (open: boolean) => void
}

// ─── Payment method config ──────────────────────────────────────────
const PAYMENT_METHODS = [
    { value: "CASH", label: "Tunai", icon: Banknote, color: "emerald" },
    { value: "SAVINGS", label: "Dompet", icon: Wallet, color: "orange" },
    { value: "TRANSFER", label: "Transfer", icon: CreditCard, color: "blue" },
    { value: "E-WALLET", label: "E-Wallet", icon: Wallet, color: "purple" },
]

// ─── Helper: format rupiah ──────────────────────────────────────────
const fmt = (n: number) => n.toLocaleString("id-ID")

// ═══════════════════════════════════════════════════════════════════
// Main Component
// ═══════════════════════════════════════════════════════════════════
export function SaleForm({ students, products, settings, sale, onSuccess, onOpenChange }: SaleFormProps) {
    const isEdit = !!sale

    // ── Cart state ──────────────────────────────────────────────────
    const [cart, setCart] = useState<CartItem[]>(() => {
        if (sale?.saledetail) {
            return sale.saledetail.map((d: any) => ({
                productId: d.productId,
                name: d.product?.name ?? "",
                price: Number(d.price),
                quantity: d.quantity,
                stock: d.product?.stock ?? 999,
            }))
        }
        return []
    })

    // ── Product search ──────────────────────────────────────────────
    const [productQuery, setProductQuery] = useState("")
    const [filteredProducts, setFilteredProducts] = useState<any[]>([])
    const [showProductDropdown, setShowProductDropdown] = useState(false)
    const [activeProductIdx, setActiveProductIdx] = useState(0)
    const [inputQty, setInputQty] = useState(1)
    const productSearchRef = useRef<HTMLInputElement>(null)
    const productDropdownRef = useRef<HTMLDivElement>(null)
    const qtyRef = useRef<HTMLInputElement>(null)

    // ── Student / customer state ────────────────────────────────────
    const [isGeneral, setIsGeneral] = useState(sale ? !sale.studentId : true)
    const [customerName, setCustomerName] = useState(sale?.customerName ?? "Umum")
    const [studentSearch, setStudentSearch] = useState(() => sale?.student?.name ?? "")
    const [selectedStudentId, setSelectedStudentId] = useState<string | null>(sale?.studentId ?? null)
    const [showStudentDropdown, setShowStudentDropdown] = useState(false)
    const [activeStudentIdx, setActiveStudentIdx] = useState(0)
    const studentSearchRef = useRef<HTMLInputElement>(null)
    const studentDropdownRef = useRef<HTMLDivElement>(null)

    const filteredStudents = students.filter(s =>
        s.name.toLowerCase().includes(studentSearch.toLowerCase()) ||
        s.nis?.toLowerCase().includes(studentSearch.toLowerCase()) ||
        s.rombel?.name?.toLowerCase().includes(studentSearch.toLowerCase())
    ).slice(0, 40)

    // ── Payment dialog ──────────────────────────────────────────────
    const [dialogOpen, setDialogOpen] = useState(false)
    const [paymentMethod, setPaymentMethod] = useState(sale?.paymentMethod ?? "CASH")
    const [payAmount, setPayAmount] = useState(0)
    const [loading, setLoading] = useState(false)
    const payAmountRef = useRef<HTMLInputElement>(null)

    // ── Derived totals ──────────────────────────────────────────────
    const total = cart.reduce((sum, i) => sum + i.price * i.quantity, 0)
    const change = payAmount - total

    // ── Product search filter ───────────────────────────────────────
    useEffect(() => {
        if (!productQuery.trim()) {
            setFilteredProducts([])
            setShowProductDropdown(false)
            return
        }
        const q = productQuery.toLowerCase()
        const res = products
            .filter(p => 
                p.name.toLowerCase().includes(q) || 
                p.category?.toLowerCase().includes(q) ||
                (p.sku && p.sku.toLowerCase().includes(q))
            )
            .slice(0, 20)
        setFilteredProducts(res)
        setShowProductDropdown(res.length > 0)
        setActiveProductIdx(0)
    }, [productQuery, products])

    // ── Auto-scroll product dropdown ────────────────────────────────
    useEffect(() => {
        if (productDropdownRef.current) {
            const el = productDropdownRef.current.children[activeProductIdx] as HTMLElement
            el?.scrollIntoView({ block: "nearest", behavior: "smooth" })
        }
    }, [activeProductIdx])

    // ── Auto-scroll student dropdown ────────────────────────────────
    useEffect(() => {
        if (studentDropdownRef.current) {
            const el = studentDropdownRef.current.children[activeStudentIdx] as HTMLElement
            el?.scrollIntoView({ block: "nearest", behavior: "smooth" })
        }
    }, [activeStudentIdx])

    // ── Global keyboard shortcuts ───────────────────────────────────
    useEffect(() => {
        const handler = (e: globalThis.KeyboardEvent) => {
            // F1 → focus cari siswa
            if (e.key === "F1") {
                e.preventDefault()
                if (!isGeneral) {
                    studentSearchRef.current?.focus()
                }
            }
            // F2 → focus cari produk
            if (e.key === "F2") {
                e.preventDefault()
                productSearchRef.current?.focus()
            }
            // F4 → buka dialog bayar
            if (e.key === "F4") {
                e.preventDefault()
                if (cart.length > 0) handleOpenPayment()
            }
            // Esc → tutup dropdown
            if (e.key === "Escape") {
                setShowProductDropdown(false)
                setShowStudentDropdown(false)
            }
        }
        window.addEventListener("keydown", handler)
        return () => window.removeEventListener("keydown", handler)
    }, [cart.length, isGeneral])

    // ── Close dropdowns on outside click ───────────────────────────
    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (!productDropdownRef.current?.contains(e.target as Node) &&
                !productSearchRef.current?.contains(e.target as Node)) {
                setShowProductDropdown(false)
            }
            if (!studentDropdownRef.current?.contains(e.target as Node) &&
                !studentSearchRef.current?.contains(e.target as Node)) {
                setShowStudentDropdown(false)
            }
        }
        document.addEventListener("mousedown", handler)
        return () => document.removeEventListener("mousedown", handler)
    }, [])

    // ── Cart operations ─────────────────────────────────────────────
    const addToCart = (product: any, qty = inputQty) => {
        if (product.stock <= 0) {
            toast.error(`Stok ${product.name} habis!`)
            return
        }
        if (qty > product.stock) {
            toast.error(`Stok tidak cukup! Sisa: ${product.stock}`)
            return
        }
        setCart(prev => {
            const existing = prev.find(i => i.productId === product.id)
            if (existing) {
                const newQty = existing.quantity + qty
                if (newQty > product.stock) {
                    toast.error(`Stok tidak cukup! Sisa: ${product.stock}`)
                    return prev
                }
                return prev.map(i => i.productId === product.id
                    ? { ...i, quantity: newQty }
                    : i
                )
            }
            return [...prev, {
                productId: product.id,
                name: product.name,
                price: product.price,
                quantity: qty,
                stock: product.stock,
            }]
        })
        // Reset search
        setProductQuery("")
        setFilteredProducts([])
        setShowProductDropdown(false)
        setInputQty(1)
        // Re-focus search input
        setTimeout(() => productSearchRef.current?.focus(), 50)
        toast.success(`${product.name} ditambahkan`, { duration: 1000 })
    }

    const updateQty = (productId: string, delta: number) => {
        setCart(prev => prev
            .map(i => i.productId === productId
                ? { ...i, quantity: Math.max(1, i.quantity + delta) }
                : i
            )
            .filter(i => i.quantity > 0)
        )
    }

    const removeFromCart = (productId: string) => {
        setCart(prev => prev.filter(i => i.productId !== productId))
    }

    const resetCart = () => {
        if (cart.length === 0 && !selectedStudentId) return
        if (confirm("Reset semua item keranjang?")) {
            setCart([])
            setSelectedStudentId(null)
            setStudentSearch("")
            setCustomerName("Umum")
            setIsGeneral(true)
            setPayAmount(0)
            setPaymentMethod("CASH")
            toast.info("Keranjang dikosongkan")
        }
    }

    // ── Keyboard handlers ───────────────────────────────────────────
    const handleProductKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "ArrowDown") {
            e.preventDefault()
            setActiveProductIdx(i => Math.min(i + 1, filteredProducts.length - 1))
        } else if (e.key === "ArrowUp") {
            e.preventDefault()
            setActiveProductIdx(i => Math.max(i - 1, 0))
        } else if (e.key === "Enter") {
            e.preventDefault()
            const p = filteredProducts[activeProductIdx]
            
            // LOGIK SCAN: Jika barcode cocok persis, langsung masukkan keranjang
            const q = productQuery.toLowerCase()
            const exactSkuMatch = products.find(prod => prod.sku?.toLowerCase() === q)
            
            if (exactSkuMatch) {
                addToCart(exactSkuMatch, 1)
                return
            }

            if (p) {
                // First Enter: confirm product, focus qty
                setProductQuery(p.name)
                setShowProductDropdown(false)
                setTimeout(() => {
                    qtyRef.current?.focus()
                    qtyRef.current?.select()
                }, 50)
            }
        } else if (e.key === "Escape") {
            setShowProductDropdown(false)
            setProductQuery("")
        }
    }

    const handleQtyKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter") {
            e.preventDefault()
            // Find product by current query
            const p = filteredProducts[activeProductIdx] || products.find(p => p.name === productQuery)
            if (p) {
                addToCart(p, inputQty)
            }
        }
    }

    const handleStudentKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "ArrowDown") {
            e.preventDefault()
            setActiveStudentIdx(i => Math.min(i + 1, filteredStudents.length - 1))
        } else if (e.key === "ArrowUp") {
            e.preventDefault()
            setActiveStudentIdx(i => Math.max(i - 1, 0))
        } else if (e.key === "Enter") {
            e.preventDefault()
            const s = filteredStudents[activeStudentIdx]
            if (s) selectStudent(s)
        } else if (e.key === "Escape") {
            setShowStudentDropdown(false)
        } else if (e.key === "Tab") {
            setShowStudentDropdown(false)
        }
    }

    const selectStudent = (s: any) => {
        setSelectedStudentId(s.id)
        setStudentSearch(s.name)
        setShowStudentDropdown(false)
        setActiveStudentIdx(0)
        
        // If payment was SAVINGS but now we have a different student, keep it
        // but if we were General and switched to Student, we might want to default to CASH or let them choose SAVINGS
        
        // Move focus to product search
        setTimeout(() => productSearchRef.current?.focus(), 50)
    }

    const selectedStudent = students.find(s => s.id === selectedStudentId)

    // ── Payment ─────────────────────────────────────────────────────
    const handleOpenPayment = () => {
        if (cart.length === 0) { toast.error("Keranjang masih kosong!"); return }
        setPayAmount(total) // auto-fill with exact total
        setDialogOpen(true)
        // Focus pay amount field after dialog opens
        setTimeout(() => {
            payAmountRef.current?.focus()
            payAmountRef.current?.select()
        }, 200)
    }

    const handleSubmit = async () => {
        if (cart.length === 0) { toast.error("Keranjang kosong"); return }
        
        if (paymentMethod === "SAVINGS") {
            if (isGeneral || !selectedStudentId) {
                toast.error("Metode pembayaran Dompet Siswa hanya untuk Siswa!");
                return;
            }
            if (selectedStudent && selectedStudent.savingsBalance < total) {
                toast.error(`Saldo tidak cukup! Saldo: Rp ${fmt(selectedStudent.savingsBalance)}`);
                return;
            }
        }

        setLoading(true)
        try {
            const values = {
                studentId: isGeneral ? null : (selectedStudentId || null),
                customerName: isGeneral ? (customerName || "Umum") : null,
                paymentMethod,
                items: cart.map(i => ({
                    productId: i.productId,
                    quantity: i.quantity,
                    price: i.price,
                })),
            }

            const res = isEdit
                ? await updateSale(sale.id, values as any)
                : await createSale(values as any)

            if (res.error) {
                toast.error(res.error)
            } else {
                toast.success(isEdit ? "Transaksi berhasil diperbarui!" : "Transaksi berhasil! 🎉")
                setDialogOpen(false)
                if (!isEdit) {
                    // Reset for next transaction
                    setCart([])
                    setSelectedStudentId(null)
                    setStudentSearch("")
                    setCustomerName("Umum")
                    setIsGeneral(true)
                    setPayAmount(0)
                    setPaymentMethod("CASH")
                    setTimeout(() => productSearchRef.current?.focus(), 100)
                }
                if (onSuccess) onSuccess()
                if (onOpenChange) onOpenChange(false)
            }
        } catch {
            toast.error("Terjadi kesalahan. Coba lagi.")
        } finally {
            setLoading(false)
        }
    }

    // ── Render ──────────────────────────────────────────────────────
    return (
        <div className="space-y-4">
            {/* Shortcut hint - only on desktop */}
            {!isEdit && (
                <div className="hidden lg:flex items-center gap-3 text-[10px] text-muted-foreground bg-muted/30 rounded-xl px-4 py-2 border border-dashed">
                    <span className="font-bold">⌨️ Shortcut:</span>
                    <span className="bg-white border rounded px-1.5 py-0.5 font-mono font-bold">F1</span> Cari Siswa
                    <span className="bg-white border rounded px-1.5 py-0.5 font-mono font-bold">F2</span> Cari Barang
                    <span className="bg-white border rounded px-1.5 py-0.5 font-mono font-bold">F4</span> Bayar
                    <span className="bg-white border rounded px-1.5 py-0.5 font-mono font-bold">↑↓</span> Navigasi
                    <span className="bg-white border rounded px-1.5 py-0.5 font-mono font-bold">Enter</span> Pilih
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

                {/* ══════════════════════════════════════════
                    LEFT: Keranjang Belanja
                ══════════════════════════════════════════ */}
                <div className="lg:col-span-2 space-y-4">

                    {/* Product Search Bar */}
                    <Card className="border-t-4 border-t-primary shadow-sm bg-white">
                        <CardHeader className="pb-2 pt-4 px-4 border-b">
                            <CardTitle className="text-sm font-black uppercase tracking-wider text-primary flex items-center gap-2">
                                <ShoppingCart className="h-4 w-4" />
                                Cari &amp; Tambah Produk
                                <span className="text-[9px] bg-muted border rounded px-1 font-normal text-muted-foreground">F2</span>
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-3">
                            <div className="flex gap-2">
                                {/* Search input */}
                                <div className="relative flex-1">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                    <Input
                                        id="pos-search"
                                        ref={productSearchRef}
                                        value={productQuery}
                                        onChange={e => setProductQuery(e.target.value)}
                                        onKeyDown={handleProductKeyDown}
                                        onFocus={() => productQuery && setShowProductDropdown(true)}
                                        placeholder="Scan Barcode / Cari nama barang... (F2)"
                                        className="pl-9 h-12 text-base font-bold shadow-sm bg-muted/30 border-primary/20 focus-visible:ring-primary rounded-xl"
                                        autoComplete="off"
                                    />
                                    {/* Dropdown */}
                                    {showProductDropdown && filteredProducts.length > 0 && (
                                        <div
                                            ref={productDropdownRef}
                                            className="absolute top-full left-0 w-full mt-1 bg-white border border-primary/10 rounded-xl shadow-2xl z-50 max-h-[300px] overflow-y-auto"
                                        >
                                            {filteredProducts.map((p, i) => (
                                                <div
                                                    key={p.id}
                                                    onMouseDown={() => addToCart(p)}
                                                    onMouseEnter={() => setActiveProductIdx(i)}
                                                    className={`flex items-center justify-between px-4 py-3 cursor-pointer border-b last:border-0 transition-colors ${i === activeProductIdx ? "bg-primary text-white" : "hover:bg-primary/5"}`}
                                                >
                                                    <div>
                                                        <div className="font-bold text-sm tracking-tight">{p.name}</div>
                                                        <div className={`text-[10px] mt-0.5 flex items-center gap-2 ${i === activeProductIdx ? "text-white/70" : "text-muted-foreground"}`}>
                                                            <span className="bg-muted px-1 rounded font-mono border italic">{p.sku || 'No SKU'}</span>
                                                            <span>&bull;</span>
                                                            <span>{p.category}</span>
                                                            <span>&bull;</span>
                                                            <span>Stok: {p.stock}</span>
                                                        </div>
                                                    </div>
                                                    <div className="text-right shrink-0 ml-4">
                                                        <div className={`font-black text-sm ${i === activeProductIdx ? "text-white" : "text-primary"}`}>
                                                            Rp {fmt(p.price)}
                                                        </div>
                                                        {p.stock <= 0 && (
                                                            <span className="text-[9px] bg-red-100 text-red-600 rounded px-1">HABIS</span>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                    {productQuery && filteredProducts.length === 0 && (
                                        <div className="absolute top-full left-0 w-full mt-1 bg-white border border-primary/10 rounded-xl shadow-lg z-50 px-4 py-3 text-sm text-muted-foreground text-center">
                                            Produk &quot;{productQuery}&quot; tidak ditemukan
                                        </div>
                                    )}
                                </div>
                                {/* Qty input */}
                                <Input
                                    id="pos-qty"
                                    ref={qtyRef}
                                    type="number"
                                    min={1}
                                    value={inputQty}
                                    onChange={e => setInputQty(Math.max(1, parseInt(e.target.value) || 1))}
                                    onFocus={e => e.target.select()}
                                    onKeyDown={handleQtyKeyDown}
                                    className="w-20 h-12 text-center text-base font-bold border-primary/20 rounded-xl"
                                    placeholder="Qty"
                                />
                                {/* Add button */}
                                <Button
                                    type="button"
                                    className="h-12 px-4 rounded-xl font-bold shadow-sm"
                                    onClick={() => {
                                        const p = filteredProducts[activeProductIdx] || products.find(p => p.name === productQuery)
                                        if (p) addToCart(p, inputQty)
                                        else toast.error("Pilih produk terlebih dahulu")
                                    }}
                                >
                                    <Plus className="h-5 w-5 mr-1 hidden sm:inline" />
                                    Tambah
                                </Button>
                            </div>

                            {/* Product grid chips - quick access (only show top 8 available products) */}
                            {!productQuery && (
                                <div className="mt-3 flex flex-wrap gap-2">
                                    {products.filter(p => p.stock > 0).slice(0, 8).map(p => (
                                        <button
                                            key={p.id}
                                            type="button"
                                            onClick={() => addToCart(p, 1)}
                                            className="flex items-center gap-1.5 bg-muted/50 hover:bg-primary hover:text-white border border-primary/10 rounded-xl px-3 py-1.5 text-xs font-bold transition-all group"
                                        >
                                            <span>{p.name}</span>
                                            <span className="text-[10px] opacity-60 group-hover:opacity-80">Rp {fmt(p.price)}</span>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Cart Table */}
                    <Card className="border-none shadow-sm rounded-3xl overflow-hidden bg-white">
                        <CardHeader className="pb-3 pt-4 px-4 border-b flex-row items-center justify-between">
                            <CardTitle className="text-sm font-black uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                                <ShoppingBag className="h-4 w-4 text-primary" />
                                Keranjang Belanja
                                {cart.length > 0 && (
                                    <Badge className="text-[10px] h-5 px-1.5">{cart.length} Item</Badge>
                                )}
                            </CardTitle>
                            {cart.length > 0 && (
                                <button
                                    type="button"
                                    onClick={resetCart}
                                    className="text-[11px] text-muted-foreground hover:text-destructive flex items-center gap-1 transition-colors"
                                >
                                    <RotateCcw className="h-3 w-3" /> Reset
                                </button>
                            )}
                        </CardHeader>
                        <CardContent className="p-0">
                            {cart.length === 0 ? (
                                <div className="py-16 flex flex-col items-center gap-3 text-muted-foreground">
                                    <ShoppingCart className="h-12 w-12 opacity-20" />
                                    <p className="font-medium">Keranjang masih kosong</p>
                                    <p className="text-xs opacity-60">Cari produk di atas atau klik tombol produk</p>
                                </div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <Table>
                                        <TableHeader className="bg-muted/30">
                                            <TableRow className="hover:bg-transparent border-none">
                                                <TableHead className="pl-4 py-3 text-xs font-black uppercase text-primary w-8">#</TableHead>
                                                <TableHead className="py-3 text-xs font-black uppercase text-primary">Produk</TableHead>
                                                <TableHead className="py-3 text-xs font-black uppercase text-primary text-right">Harga</TableHead>
                                                <TableHead className="py-3 text-xs font-black uppercase text-primary text-center w-32">Jumlah</TableHead>
                                                <TableHead className="py-3 text-xs font-black uppercase text-primary text-right">Subtotal</TableHead>
                                                <TableHead className="py-3 pr-4 w-10"></TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {cart.map((item, idx) => (
                                                <TableRow key={item.productId} className="hover:bg-primary/5 transition-colors border-primary/5">
                                                    <TableCell className="pl-4 py-3 text-xs text-muted-foreground font-mono">{idx + 1}</TableCell>
                                                    <TableCell className="py-3">
                                                        <div className="font-bold text-sm">{item.name}</div>
                                                        <div className="text-[10px] text-muted-foreground">Rp {fmt(item.price)} / pcs</div>
                                                    </TableCell>
                                                    <TableCell className="py-3 text-right text-sm font-mono">
                                                        {fmt(item.price)}
                                                    </TableCell>
                                                    <TableCell className="py-3 text-center">
                                                        <div className="flex items-center justify-center gap-1">
                                                            <Button
                                                                type="button" variant="outline" size="icon"
                                                                className="h-7 w-7 rounded-full border-primary/20 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200"
                                                                onClick={() => updateQty(item.productId, -1)}
                                                            >
                                                                <Minus className="h-3 w-3" />
                                                            </Button>
                                                            <span className="w-8 text-center font-black text-sm">{item.quantity}</span>
                                                            <Button
                                                                type="button" variant="outline" size="icon"
                                                                className="h-7 w-7 rounded-full border-primary/20 hover:bg-primary/5"
                                                                onClick={() => updateQty(item.productId, 1)}
                                                                disabled={item.quantity >= item.stock}
                                                            >
                                                                <Plus className="h-3 w-3" />
                                                            </Button>
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="py-3 text-right font-black text-primary text-sm">
                                                        Rp {fmt(item.price * item.quantity)}
                                                    </TableCell>
                                                    <TableCell className="py-3 pr-2 text-right">
                                                        <Button
                                                            type="button" variant="ghost" size="icon"
                                                            className="h-7 w-7 text-muted-foreground hover:text-destructive hover:bg-destructive/5"
                                                            onClick={() => removeFromCart(item.productId)}
                                                        >
                                                            <Trash2 className="h-3.5 w-3.5" />
                                                        </Button>
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* ══════════════════════════════════════════
                    RIGHT: Pelanggan + Total + Bayar
                ══════════════════════════════════════════ */}
                <div className="space-y-4">

                    {/* Pelanggan */}
                    <Card className="border-l-4 border-l-orange-400 shadow-sm bg-white">
                        <CardHeader className="pb-2 pt-4 px-4">
                            <CardTitle className="text-xs font-black uppercase tracking-widest text-muted-foreground flex items-center justify-between">
                                <span className="flex items-center gap-2">
                                    <User className="h-4 w-4 text-orange-500" />
                                    Pelanggan
                                    <span className="text-[9px] bg-muted border rounded px-1 font-normal text-muted-foreground">F1</span>
                                </span>
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="px-4 pb-4 space-y-3">
                            {/* Toggle Umum / Siswa */}
                            <div className="flex rounded-xl overflow-hidden border border-primary/10 bg-muted/30">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setIsGeneral(true)
                                        setSelectedStudentId(null)
                                        setStudentSearch("")
                                        setCustomerName("Umum")
                                    }}
                                    className={`flex-1 py-2.5 text-sm font-bold transition-all ${isGeneral ? "bg-primary text-white shadow" : "text-muted-foreground hover:text-foreground"}`}
                                >
                                    👤 Umum
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setIsGeneral(false)
                                        setCustomerName("")
                                    }}
                                    className={`flex-1 py-2.5 text-sm font-bold transition-all ${!isGeneral ? "bg-primary text-white shadow" : "text-muted-foreground hover:text-foreground"}`}
                                >
                                    🎓 Siswa
                                </button>
                            </div>

                            {isGeneral ? (
                                <div>
                                    <Label className="text-xs font-bold text-muted-foreground">Nama Pembeli</Label>
                                    <Input
                                        value={customerName}
                                        onChange={e => setCustomerName(e.target.value)}
                                        placeholder="Nama pembeli (opsional)"
                                        className="mt-1.5 h-11 rounded-xl border-primary/10 bg-muted/20"
                                    />
                                </div>
                            ) : (
                                <div className="relative">
                                    <Label className="text-xs font-bold text-muted-foreground">
                                        Cari Siswa
                                        <span className="ml-1 text-[9px] font-normal opacity-60">(↑↓ navigasi, Enter pilih)</span>
                                    </Label>
                                    <div className="relative mt-1.5">
                                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                        <Input
                                            id="pos-student-search"
                                            ref={studentSearchRef}
                                            value={studentSearch}
                                            onChange={e => {
                                                setStudentSearch(e.target.value)
                                                setSelectedStudentId(null)
                                                setShowStudentDropdown(true)
                                                setActiveStudentIdx(0)
                                            }}
                                            onKeyDown={handleStudentKeyDown}
                                            onFocus={() => setShowStudentDropdown(true)}
                                            placeholder="Nama, NIS (Scan), atau Kelas... (F1)"
                                            className="pl-9 pr-8 h-11 rounded-xl border-primary/10 bg-muted/20 focus-visible:ring-orange-500"
                                            autoComplete="off"
                                        />
                                        {studentSearch && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setStudentSearch("")
                                                    setSelectedStudentId(null)
                                                    studentSearchRef.current?.focus()
                                                }}
                                                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                            >
                                                <X className="h-3.5 w-3.5" />
                                            </button>
                                        )}
                                    </div>

                                    {/* Student dropdown */}
                                    {showStudentDropdown && filteredStudents.length > 0 && (
                                        <div
                                            ref={studentDropdownRef}
                                            className="absolute z-50 w-full mt-1 bg-white border border-primary/10 rounded-xl shadow-2xl max-h-[240px] overflow-y-auto"
                                        >
                                            {filteredStudents.map((s, i) => (
                                                <div
                                                    key={s.id}
                                                    onMouseDown={() => selectStudent(s)}
                                                    onMouseEnter={() => setActiveStudentIdx(i)}
                                                    className={`flex items-center justify-between px-4 py-2.5 cursor-pointer border-b last:border-0 transition-colors text-sm ${i === activeStudentIdx ? "bg-primary text-white" : "hover:bg-primary/5"}`}
                                                >
                                                    <span className="font-medium">{s.name}</span>
                                                    <Badge
                                                        variant="outline"
                                                        className={`text-[9px] h-4 px-1.5 rounded-full border-0 shrink-0 ml-2 ${i === activeStudentIdx ? "bg-white/20 text-white" : "bg-indigo-50 text-indigo-600"}`}
                                                    >
                                                        {s.rombel?.name}
                                                    </Badge>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                    {showStudentDropdown && studentSearch && filteredStudents.length === 0 && (
                                        <div className="absolute z-50 w-full mt-1 bg-white border border-primary/10 rounded-xl shadow-lg px-4 py-3 text-sm text-muted-foreground text-center">
                                            Siswa tidak ditemukan
                                        </div>
                                    )}

                                    {/* Selected student display */}
                                    {selectedStudentId && selectedStudent && (
                                        <div className="mt-2 p-3 rounded-2xl bg-emerald-50 border border-emerald-100 space-y-2">
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-2">
                                                    <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                                                    <div className="text-xs font-black text-emerald-800 uppercase tracking-tighter">Siswa Terpilih</div>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setSelectedStudentId(null)
                                                        setStudentSearch("")
                                                        studentSearchRef.current?.focus()
                                                    }}
                                                    className="text-emerald-400 hover:text-rose-500 transition-colors"
                                                >
                                                    <X className="h-4 w-4" />
                                                </button>
                                            </div>
                                            
                                            <div className="flex justify-between items-end">
                                                <div>
                                                    <div className="text-sm font-black text-slate-900">{selectedStudent.name}</div>
                                                    <div className="text-[10px] font-bold text-slate-500 uppercase tracking-tight">NIS: {selectedStudent.nis} &bull; {selectedStudent.rombel?.name}</div>
                                                </div>
                                                <div className="text-right">
                                                    <div className="text-[9px] font-bold text-emerald-600 uppercase tracking-widest">Saldo Dompet Siswa</div>
                                                    <div className="text-sm font-black text-emerald-700">Rp {fmt(selectedStudent.savingsBalance || 0)}</div>
                                                </div>
                                            </div>
                                            
                                            {selectedStudent.savingsBalance < total && total > 0 && (
                                                <div className="pt-1 text-[9px] font-bold text-rose-500 flex items-center gap-1">
                                                    <X className="h-3 w-3" /> Saldo tidak cukup untuk transaksi ini
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Total & Bayar */}
                    <Card className="bg-primary text-white shadow-lg overflow-hidden rounded-3xl">
                        <CardContent className="p-5 space-y-4">
                            <div className="space-y-1">
                                <div className="text-xs font-black uppercase tracking-widest text-white/60">Total Belanja</div>
                                <div className="text-4xl font-black tracking-tight">
                                    Rp {fmt(total)}
                                </div>
                                <div className="text-xs text-white/60">
                                    {cart.length} jenis produk &bull; {cart.reduce((s, i) => s + i.quantity, 0)} pcs total
                                </div>
                            </div>

                            <Button
                                id="btn-bayar"
                                type="button"
                                onClick={handleOpenPayment}
                                disabled={cart.length === 0 || loading}
                                className="w-full bg-white text-primary hover:bg-slate-50 font-black text-base h-14 rounded-2xl shadow-md disabled:opacity-50 transition-all"
                            >
                                {loading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <CheckCircle2 className="mr-2 h-5 w-5" />}
                                {isEdit ? "Simpan Perubahan" : "Selesaikan Transaksi (F4)"}
                            </Button>

                            {cart.length === 0 && (
                                <p className="text-center text-xs text-white/40">Tambahkan produk ke keranjang dulu</p>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>

            {/* ══════════════════════════════════════════
                PAYMENT DIALOG
            ══════════════════════════════════════════ */}
            <Dialog open={dialogOpen} onOpenChange={open => {
                setDialogOpen(open)
                if (!open) setTimeout(() => productSearchRef.current?.focus(), 100)
            }}>
                <DialogContent className="sm:max-w-md rounded-3xl">
                    <DialogHeader>
                        <DialogTitle className="text-lg font-black">Konfirmasi Pembayaran</DialogTitle>
                        <DialogDescription>
                            Pilih metode bayar lalu konfirmasi transaksi
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-5 py-2">
                        {/* Payment method selector */}
                        <div className="grid grid-cols-3 gap-2">
                            {PAYMENT_METHODS.filter(m => {
                                        if (m.value === "CASH") return settings?.enableCash !== false
                                        if (m.value === "SAVINGS") return settings?.enableSavings !== false
                                        if (m.value === "TRANSFER") return settings?.enableBankTransfer === true
                                        if (m.value === "E-WALLET") return settings?.enableMidtrans === true
                                        return true
                                    }).map((method) => {
                                const Icon = method.icon
                                const isActive = paymentMethod === method.value
                                const colorClass = method.color === "emerald" ? "emerald" : 
                                                 method.color === "orange" ? "orange" :
                                                 method.color === "blue" ? "blue" : "purple"
                                                 
                                return (
                                    <button
                                        key={method.value}
                                        type="button"
                                        onClick={() => setPaymentMethod(method.value)}
                                        className={`border rounded-2xl p-3 flex flex-col items-center gap-1.5 transition-all cursor-pointer ${isActive
                                            ? colorClass === "emerald" ? "bg-emerald-50 border-emerald-400 ring-2 ring-emerald-200"
                                                : colorClass === "orange" ? "bg-orange-50 border-orange-400 ring-2 ring-orange-200"
                                                : colorClass === "blue" ? "bg-blue-50 border-blue-400 ring-2 ring-blue-200"
                                                    : "bg-purple-50 border-purple-400 ring-2 ring-purple-200"
                                            : "hover:bg-muted/50 border-muted-foreground/20"
                                            }`}
                                    >
                                        <Icon className={`h-6 w-6 ${isActive
                                            ? colorClass === "emerald" ? "text-emerald-600"
                                                : colorClass === "orange" ? "text-orange-600"
                                                : colorClass === "blue" ? "text-blue-600"
                                                    : "text-purple-600"
                                            : "text-muted-foreground"
                                            }`} />
                                        <span className={`text-xs font-black ${isActive
                                            ? colorClass === "emerald" ? "text-emerald-700"
                                                : colorClass === "orange" ? "text-orange-700"
                                                : colorClass === "blue" ? "text-blue-700"
                                                    : "text-purple-700"
                                            : "text-muted-foreground"
                                            }`}>{method.label}</span>
                                    </button>
                                )
                            })}
                        </div>

                        {/* Order summary */}
                        <div className="bg-muted/30 border rounded-2xl p-4 space-y-3">
                            <div className="flex justify-between text-sm">
                                <span className="text-muted-foreground">Subtotal</span>
                                <span className="font-bold">Rp {fmt(total)}</span>
                            </div>
                            <div className="border-t pt-3 flex justify-between">
                                <span className="font-bold text-base">Total Tagihan</span>
                                <span className="font-black text-2xl text-primary">Rp {fmt(total)}</span>
                            </div>
                        </div>

                        {/* Pay amount (only for cash) */}
                        {paymentMethod === "CASH" && (
                            <div className="space-y-2">
                                <Label className="text-xs font-black text-muted-foreground uppercase tracking-widest">
                                    Uang Dibayar (Rp)
                                </Label>
                                <Input
                                    ref={payAmountRef}
                                    id="pay-amount"
                                    type="number"
                                    min={0}
                                    value={payAmount}
                                    onChange={e => setPayAmount(Number(e.target.value))}
                                    onFocus={e => e.target.select()}
                                    onKeyDown={e => e.key === "Enter" && !loading && handleSubmit()}
                                    className="h-14 text-right text-2xl font-black border-primary/30 rounded-2xl"
                                    placeholder="0"
                                />

                                {/* Quick amount buttons */}
                                <div className="flex gap-2 flex-wrap">
                                    {[total, Math.ceil(total / 5000) * 5000, Math.ceil(total / 10000) * 10000, Math.ceil(total / 50000) * 50000].filter((v, i, a) => a.indexOf(v) === i && v >= total).slice(0, 4).map(amt => (
                                        <button
                                            key={amt}
                                            type="button"
                                            onClick={() => setPayAmount(amt)}
                                            className="flex-1 min-w-[80px] text-xs font-bold bg-primary/5 hover:bg-primary/10 border border-primary/10 rounded-xl py-2 transition-all"
                                        >
                                            Rp {fmt(amt)}
                                        </button>
                                    ))}
                                </div>

                                {/* Change display */}
                                {payAmount > 0 && (
                                    <div className={`p-3 rounded-2xl text-center border ${change >= 0 ? "bg-emerald-50 border-emerald-200 text-emerald-700" : "bg-rose-50 border-rose-200 text-rose-700"}`}>
                                        <div className="text-xs font-bold uppercase">{change >= 0 ? "💵 Kembalian" : "⚠️ Kurang Bayar"}</div>
                                        <div className="text-2xl font-black font-mono mt-1">
                                            Rp {fmt(Math.abs(change))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    <DialogFooter className="flex gap-2">
                        <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={loading} className="flex-1 rounded-2xl">
                            Batal
                        </Button>
                        <Button
                            onClick={handleSubmit}
                            disabled={loading || (paymentMethod === "CASH" && payAmount < total)}
                            className="flex-1 font-bold h-12 rounded-2xl"
                        >
                            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCircle2 className="mr-2 h-4 w-4" />}
                            {paymentMethod === "CASH" && payAmount < total ? `Kurang Rp ${fmt(total - payAmount)}` : "Proses Transaksi"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
