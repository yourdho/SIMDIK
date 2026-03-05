import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent } from "@/components/ui/card"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow
} from "@/components/ui/table"
// No Dialog imports needed here as they are moved to SaleRowActions
import { getSales, getProducts } from "./actions"
import { getStudents } from "../students/actions"
import { getSuppliers } from "./purchase-actions"
import { getPurchaseHistory } from "./history-actions" // New import
import { SaleForm } from "./SaleForm"
import { ProductForm } from "./ProductForm"
import { PurchaseSection } from "./PurchaseSection"
import { ProductActions } from "./ProductActions" // New import
import { SaleRowActions } from "./SaleRowActions"
import { Badge } from "@/components/ui/badge"
import { format } from "date-fns"
import {
    ShoppingBag,
    ClipboardList,
    Package,
    TrendingUp,
    Store,
    Truck,
} from "lucide-react"


import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface SalesPageProps {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

export default async function SalesPage({
    searchParams
}: SalesPageProps) {
    const params = await searchParams
    const page = typeof params.page === 'string' ? parseInt(params.page) : 1

    const [salesData, products, studentsData, suppliersRes, purchasesRes] = await Promise.all([
        getSales({ page }),
        getProducts(),
        getStudents({ pageSize: 100 }),
        getSuppliers(),
        getPurchaseHistory({ page: 1 }) // Fetch history
    ])

    const suppliers = suppliersRes.success ? suppliersRes.suppliers : []
    const purchases = purchasesRes.success ? purchasesRes.purchases : []

    return (
        <div className="space-y-8 max-w-[1600px] mx-auto animate-in fade-in duration-500">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
                        <Store className="text-primary h-8 w-8" />
                        Modul Penjualan
                    </h1>
                    <p className="text-sm text-muted-foreground mt-1 font-medium">
                        Kelola penjualan seragam, alat tulis, dan inventaris sekolah lainnya.
                    </p>
                </div>
            </div>

            <Tabs defaultValue="pos" className="w-full">
                <div className="flex items-center justify-between mb-6 bg-white p-2 rounded-2xl shadow-sm border border-primary/5">
                    <TabsList className="bg-transparent gap-2 h-auto p-0 flex-wrap">
                        <TabsTrigger
                            value="pos"
                            className="rounded-xl px-4 md:px-6 py-2.5 data-[state=active]:bg-primary data-[state=active]:text-white font-bold transition-all flex items-center gap-2"
                        >
                            <ShoppingBag size={18} /> Transaksi Baru
                        </TabsTrigger>
                        <TabsTrigger
                            value="list"
                            className="rounded-xl px-4 md:px-6 py-2.5 data-[state=active]:bg-primary data-[state=active]:text-white font-bold transition-all flex items-center gap-2"
                        >
                            <ClipboardList size={18} /> Riwayat Penjualan
                        </TabsTrigger>
                        <TabsTrigger
                            value="purchases"
                            className="rounded-xl px-4 md:px-6 py-2.5 data-[state=active]:bg-primary data-[state=active]:text-white font-bold transition-all flex items-center gap-2"
                        >
                            <Truck size={18} /> Persediaan Barang
                        </TabsTrigger>
                        <TabsTrigger
                            value="products"
                            className="rounded-xl px-4 md:px-6 py-2.5 data-[state=active]:bg-primary data-[state=active]:text-white font-bold transition-all flex items-center gap-2"
                        >
                            <Package size={18} /> Data Barang
                        </TabsTrigger>
                    </TabsList>

                    <div className="px-4 hidden lg:flex items-center gap-2 text-primary font-bold">
                        <TrendingUp size={18} />
                        <span className="text-sm">Rp {salesData.sales.reduce((acc: number, s: any) => acc + s.totalAmount, 0).toLocaleString()} (Hari Ini)</span>
                    </div>
                </div>

                <TabsContent value="pos" className="mt-0 focus-visible:ring-0">
                    <SaleForm students={studentsData.students} products={products} />
                </TabsContent>

                <TabsContent value="list" className="mt-0 focus-visible:ring-0">
                    <Card className="border-none shadow-sm rounded-3xl overflow-hidden bg-white">
                        <Table>
                            <TableHeader className="bg-muted/30">
                                <TableRow className="hover:bg-transparent border-none">
                                    <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Waktu</TableHead>
                                    <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Pelanggan</TableHead>
                                    <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Detail Item</TableHead>
                                    <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Metode</TableHead>
                                    <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-right">Total</TableHead>
                                    <TableHead className="py-4 px-6"></TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {salesData.sales.map((sale: any) => (
                                    <TableRow key={sale.id} className="group hover:bg-muted/20 border-primary/5 transition-colors">
                                        <TableCell className="py-4 px-6 whitespace-nowrap">
                                            <div className="font-bold text-sm">{format(new Date(sale.date), "dd MMM yyyy")}</div>
                                            <div className="text-[10px] text-muted-foreground">{format(new Date(sale.date), "HH:mm")}</div>
                                        </TableCell>
                                        <TableCell className="py-4 px-6">
                                            <div className="font-bold text-foreground">
                                                {sale.student?.name || sale.customerName || "Umum"}
                                            </div>
                                            {sale.student && (
                                                <Badge variant="outline" className="text-[9px] h-4 px-1 rounded bg-indigo-50/50 border-indigo-100/50 text-indigo-600">
                                                    Siswa: {sale.student.rombel.name}
                                                </Badge>
                                            )}
                                        </TableCell>
                                        <TableCell className="py-4 px-6">
                                            <div className="flex flex-col gap-1">
                                                {sale.saledetail.map((d: any, idx: number) => (
                                                    <div key={idx} className="text-xs text-muted-foreground flex items-center gap-2">
                                                        <span className="font-bold text-foreground">{d.quantity}x</span> {d.product.name}
                                                    </div>
                                                ))}
                                            </div>
                                        </TableCell>
                                        <TableCell className="py-4 px-6">
                                            <Badge variant="secondary" className="rounded-full bg-slate-100 text-slate-700 font-bold text-[10px] uppercase border-none px-2.5">
                                                {sale.paymentMethod}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="py-4 px-6 text-right font-black text-primary">
                                            Rp {sale.totalAmount.toLocaleString("id-ID")}
                                        </TableCell>
                                        <TableCell className="py-4 px-6 text-right">
                                            <SaleRowActions 
                                                sale={sale} 
                                                students={studentsData.students} 
                                                products={products} 
                                            />
                                        </TableCell>
                                    </TableRow>
                                ))}
                                {salesData.sales.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan={6} className="py-20 text-center text-muted-foreground">
                                            Belum ada riwayat penjualan.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </Card>
                </TabsContent>

                <TabsContent value="purchases" className="mt-0 focus-visible:ring-0">
                    <PurchaseSection products={products} suppliers={suppliers} purchases={purchases} />
                </TabsContent>

                <TabsContent value="products" className="mt-0 focus-visible:ring-0">
                    <div className="space-y-6">
                        <div className="flex items-center justify-between">
                            <h2 className="text-xl font-bold flex items-center gap-2">
                                <Package className="text-primary" /> List Data Barang
                            </h2>
                            <ProductForm />
                        </div>
                        <Card className="border-none shadow-sm rounded-3xl overflow-hidden bg-white">
                            <Table>
                                <TableHeader className="bg-muted/30">
                                    <TableRow className="hover:bg-transparent border-none">
                                        <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Kategori</TableHead>
                                        <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Nama Produk</TableHead>
                                        <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-right">Stok Terkini</TableHead>
                                        <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-right">Harga Jual</TableHead>
                                        <TableHead className="py-4 px-6"></TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {products.map((p: any) => (
                                        <TableRow key={p.id} className="group hover:bg-muted/20 border-primary/5 transition-colors">
                                            <TableCell className="py-4 px-6">
                                                <Badge variant="outline" className="rounded-full border-primary/20 text-primary font-bold text-[9px] uppercase">
                                                    {p.category}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="py-4 px-6 font-bold text-foreground">
                                                {p.name}
                                            </TableCell>
                                            <TableCell className="py-4 px-6 text-right">
                                                <span className={cn(
                                                    "px-3 py-1 rounded-full text-xs font-bold",
                                                    p.stock > 10 ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"
                                                )}>
                                                    {p.stock} pcs
                                                </span>
                                            </TableCell>
                                            <TableCell className="py-4 px-6 text-right font-black text-foreground">
                                                Rp {p.price.toLocaleString("id-ID")}
                                            </TableCell>
                                            <TableCell className="py-4 px-6 text-right">
                                                <ProductActions product={p} />
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </Card>
                    </div>
                </TabsContent>
            </Tabs>
        </div>
    )
}
