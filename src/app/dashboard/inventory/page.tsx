import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card } from "@/components/ui/card"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow
} from "@/components/ui/table"
import { getProducts } from "../sales/actions"
import { getSuppliers } from "../sales/purchase-actions"
import { getPurchaseHistory } from "../sales/history-actions"
import { ProductForm } from "../sales/ProductForm"
import { PurchaseSection } from "../sales/PurchaseSection"
import { ProductActions } from "../sales/ProductActions"
import { Badge } from "@/components/ui/badge"
import {
    Package,
    Truck,
    Warehouse,
    LayoutGrid,
} from "lucide-react"
import { cn } from "@/lib/utils"

interface InventoryPageProps {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

export default async function InventoryPage({
    searchParams
}: InventoryPageProps) {
    const params = await searchParams
    const tab = typeof params.tab === 'string' ? params.tab : "products"

    const [products, suppliersRes, purchasesRes] = await Promise.all([
        getProducts(),
        getSuppliers(),
        getPurchaseHistory({ page: 1 })
    ])

    const suppliers = suppliersRes.success ? suppliersRes.suppliers : []
    const purchases = purchasesRes.success ? purchasesRes.purchases : []

    return (
        <div className="space-y-8 max-w-[1600px] mx-auto animate-in fade-in duration-500">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
                        <Warehouse className="text-primary h-8 w-8" />
                        Persediaan Barang
                    </h1>
                    <p className="text-sm text-muted-foreground mt-1 font-medium">
                        Kelola stok barang, master data produk, dan pembelian dari supplier.
                    </p>
                </div>
            </div>

            <Tabs defaultValue={tab} className="w-full">
                <div className="flex items-center justify-between mb-6 bg-white p-2 rounded-2xl shadow-sm border border-primary/5">
                    <TabsList className="bg-transparent gap-2 h-auto p-0 flex-wrap">
                        <TabsTrigger
                            value="products"
                            className="rounded-xl px-4 md:px-6 py-2.5 data-[state=active]:bg-primary data-[state=active]:text-white font-bold transition-all flex items-center gap-2"
                        >
                            <Package size={18} /> Data Barang
                        </TabsTrigger>
                        <TabsTrigger
                            value="purchases"
                            className="rounded-xl px-4 md:px-6 py-2.5 data-[state=active]:bg-primary data-[state=active]:text-white font-bold transition-all flex items-center gap-2"
                        >
                            <Truck size={18} /> Pembelian & Stok Masuk
                        </TabsTrigger>
                    </TabsList>
                </div>

                <TabsContent value="purchases" className="mt-0 focus-visible:ring-0">
                    <PurchaseSection products={products} suppliers={suppliers} purchases={purchases} />
                </TabsContent>

                <TabsContent value="products" className="mt-0 focus-visible:ring-0">
                    <div className="space-y-6">
                        <div className="flex items-center justify-between">
                            <h2 className="text-xl font-bold flex items-center gap-2 text-foreground/80">
                                <LayoutGrid className="text-primary" size={20} /> List Master Barang
                            </h2>
                            <ProductForm />
                        </div>
                        <Card className="border-none shadow-sm rounded-3xl overflow-hidden bg-white">
                            <Table>
                                <TableHeader className="bg-muted/30">
                                    <TableRow className="hover:bg-transparent border-none">
                                        <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-center">No</TableHead>
                                        <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Kategori</TableHead>
                                        <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Nama Produk</TableHead>
                                        <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">SKU/Barcode</TableHead>
                                        <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-right">Stok</TableHead>
                                        <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-right">Harga Beli</TableHead>
                                        <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-right">Harga Jual</TableHead>
                                        <TableHead className="py-4 px-6 text-right">Aksi</TableHead>
                                     </TableRow>
                                 </TableHeader>
                                 <TableBody>
                                     {products.map((p: any, idx: number) => (
                                         <TableRow key={p.id} className="group hover:bg-muted/20 border-primary/5 transition-colors">
                                             <TableCell className="py-4 px-6 text-center text-xs text-muted-foreground font-bold">
                                                 {idx + 1}
                                             </TableCell>
                                             <TableCell className="py-4 px-6">
                                                 <Badge variant="outline" className="rounded-full border-primary/20 text-primary font-bold text-[9px] uppercase">
                                                     {p.category}
                                                 </Badge>
                                             </TableCell>
                                             <TableCell className="py-4 px-6 font-bold text-foreground">
                                                 {p.name}
                                             </TableCell>
                                             <TableCell className="py-4 px-6 text-foreground font-mono text-sm">
                                                 {p.sku || <span className="text-muted-foreground italic text-xs">Kosong</span>}
                                             </TableCell>
                                             <TableCell className="py-4 px-6 text-right font-black">
                                                 <span className={cn(
                                                     "px-3 py-1 rounded-full text-xs font-bold",
                                                     p.stock > 10 ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"
                                                 )}>
                                                     {p.stock} pcs
                                                 </span>
                                             </TableCell>
                                             <TableCell className="py-4 px-6 text-right font-bold text-muted-foreground">
                                                 Rp {p.purchasePrice?.toLocaleString("id-ID") || 0}
                                             </TableCell>
                                             <TableCell className="py-4 px-6 text-right font-black text-foreground">
                                                 Rp {p.price.toLocaleString("id-ID")}
                                             </TableCell>
                                             <TableCell className="py-4 px-6 text-right">
                                                 <ProductActions product={p} />
                                             </TableCell>
                                         </TableRow>
                                     ))}
                                     {products.length === 0 && (
                                         <TableRow>
                                             <TableCell colSpan={8} className="py-10 text-center text-muted-foreground italic">
                                                 Belum ada data barang.
                                             </TableCell>
                                         </TableRow>
                                     )}
                                </TableBody>
                            </Table>
                        </Card>
                    </div>
                </TabsContent>
            </Tabs>
        </div>
    )
}
