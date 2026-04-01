import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { getSales, getProducts } from "./actions"
import { getStudents } from "../students/actions"
import { SaleForm } from "./SaleForm"
import { SalesHistoryList } from "./SalesHistoryList"
import { Badge } from "@/components/ui/badge"
import {
    ShoppingBag,
    ClipboardList,
    TrendingUp,
    Store,
} from "lucide-react"

interface SalesPageProps {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

export default async function SalesPage({
    searchParams
}: SalesPageProps) {
    const params = await searchParams
    const page = typeof params.page === 'string' ? parseInt(params.page) : 1

    const [salesData, products, studentsData] = await Promise.all([
        getSales({ page }),
        getProducts(),
        getStudents({ pageSize: 9999 }),
    ])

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
                <div className="flex items-center gap-4 bg-white px-5 py-3 rounded-2xl shadow-sm border border-primary/5">
                    <TrendingUp className="text-primary" size={20} />
                    <div>
                        <p className="text-xs text-muted-foreground font-bold uppercase tracking-wider">Pendapatan Hari Ini</p>
                        <p className="text-lg font-black text-foreground">
                            Rp {salesData.sales.reduce((acc: number, s: any) => acc + s.totalAmount, 0).toLocaleString('id-ID')}
                        </p>
                    </div>
                </div>
            </div>

            <Tabs defaultValue="pos" className="w-full">
                <TabsList className="flex items-center w-fit mb-6 bg-white p-2 rounded-2xl shadow-sm border border-primary/5 gap-2 h-auto">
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
                </TabsList>

                <TabsContent value="pos" className="mt-0 focus-visible:ring-0">
                    <SaleForm students={studentsData.students} products={products} />
                </TabsContent>

                <TabsContent value="list" className="mt-0 focus-visible:ring-0">
                    <SalesHistoryList
                        initialData={salesData.sales.map((s: any) => ({
                            ...s,
                            totalAmount: Number(s.totalAmount),
                            createdAt: s.createdAt instanceof Date ? s.createdAt.toISOString() : s.createdAt,
                            updatedAt: s.updatedAt instanceof Date ? s.updatedAt?.toISOString() : s.updatedAt,
                            student: s.student ? {
                                ...s.student,
                                createdAt: s.student.createdAt instanceof Date ? s.student.createdAt.toISOString() : s.student.createdAt,
                                updatedAt: s.student.updatedAt instanceof Date ? s.student.updatedAt?.toISOString() : s.student.updatedAt,
                            } : null,
                            saledetail: s.saledetail?.map((d: any) => ({
                                ...d,
                                price: Number(d.price),
                                subtotal: Number(d.subtotal),
                            })) ?? []
                        }))}
                        students={studentsData.students}
                        products={products}
                    />
                </TabsContent>
            </Tabs>
        </div>
    )
}
