import { getCanteenReport } from "../actions"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
    TrendingUp,
    ShoppingBag,
    Wallet,
    Calendar,
    PieChart,
    BarChart3,
    Store,
    CreditCard,
    ArrowLeft,
    History,
    ListFilter
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { ReportDateFilter } from "../../reports/ReportDateFilter"
import { formatRupiah } from "@/lib/utils"
import { format } from "date-fns"
import { id } from "date-fns/locale"
import Link from "next/link"
import { Metadata } from "next"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export const metadata: Metadata = {
    title: "Laporan Penerimaan Kantin",
}

export default async function CanteenReportsPage({
    searchParams
}: {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
    const params = await searchParams
    const from = typeof params.from === 'string' ? new Date(params.from) : undefined
    const to = typeof params.to === 'string' ? new Date(params.to) : undefined

    const dateRange = from && to ? { from, to } : undefined
    const stats = await getCanteenReport(dateRange)

    const summaryItems = [
        {
            title: "Total Penerimaan",
            value: formatRupiah(stats.totalIncome),
            icon: TrendingUp,
            color: "text-emerald-600",
            bg: "bg-emerald-50",
            description: "Total omzet penjualan"
        },
        {
            title: "Jumlah Transaksi",
            value: `${stats.totalTransactions} Items`,
            icon: ShoppingBag,
            color: "text-blue-600",
            bg: "bg-blue-50",
            description: "Total nota terjual"
        },
        {
            title: "Rata-rata / Transaksi",
            value: formatRupiah(stats.totalTransactions > 0 ? stats.totalIncome / stats.totalTransactions : 0),
            icon: CreditCard,
            color: "text-indigo-600",
            bg: "bg-indigo-50",
            description: "Rata-rata belanja"
        },
        {
            title: "Metode Terpopuler",
            value: stats.paymentBreakdown[0]?.method || "-",
            icon: Wallet,
            color: "text-amber-600",
            bg: "bg-amber-50",
            description: "Metode bayar sring digunakan"
        }
    ]

    return (
        <div className="p-6 space-y-8 max-w-[1600px] mx-auto animate-in fade-in duration-700">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <div className="flex items-center gap-2 mb-2">
                        <Link href="/dashboard/sales" className="p-2 hover:bg-muted rounded-full transition-colors">
                            <ArrowLeft className="h-4 w-4" />
                        </Link>
                        <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 font-black px-3">UNIT USAHA</Badge>
                    </div>
                    <h1 className="text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
                        <BarChart3 className="text-primary h-8 w-8" />
                        Laporan Penerimaan Kantin
                    </h1>
                    <p className="text-sm text-muted-foreground mt-1 font-medium">
                        Analisis penjualan dan performa unit usaha kantin sekolah.
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                    <ReportDateFilter />
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {summaryItems.map((item, i) => (
                    <Card key={i} className="border-none shadow-sm rounded-3xl overflow-hidden bg-white card-hover">
                        <CardContent className="p-6">
                            <div className="flex items-center justify-between mb-4">
                                <div className={`p-3 rounded-2xl ${item.bg} ${item.color}`}>
                                    <item.icon size={24} />
                                </div>
                                <Badge variant="secondary" className="bg-muted/50 text-muted-foreground border-none font-bold text-[10px]">
                                    {dateRange ? "Filtered" : "Realtime"}
                                </Badge>
                            </div>
                            <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">{item.title}</p>
                            <h3 className="text-2xl font-black mt-1 text-foreground leading-none">{item.value}</h3>
                            <p className="text-[10px] text-muted-foreground mt-2 flex items-center gap-1 font-medium">
                                <Calendar size={10} /> {item.description}
                            </p>
                        </CardContent>
                    </Card>
                ))}
            </div>

            <Tabs defaultValue="overview" className="space-y-8">
                <TabsList className="bg-muted/50 p-1 rounded-2xl border border-primary/5">
                    <TabsTrigger value="overview" className="rounded-xl px-8 data-[state=active]:bg-primary data-[state=active]:text-white data-[state=active]:shadow-lg font-bold flex items-center gap-2">
                        <BarChart3 size={16} /> Ikhtisar
                    </TabsTrigger>
                    <TabsTrigger value="details" className="rounded-xl px-8 data-[state=active]:bg-primary data-[state=active]:text-white data-[state=active]:shadow-lg font-bold flex items-center gap-2">
                        <History size={16} /> Rincian Transaksi
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="overview" className="space-y-8 animate-in slide-in-from-bottom-2 duration-500">
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        {/* Top Products */}
                        <Card className="lg:col-span-2 border-none shadow-sm rounded-3xl overflow-hidden bg-white">
                            <CardHeader className="bg-muted/30 border-b border-primary/5 pb-4">
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <Store className="text-primary h-5 w-5" />
                                    Produk Terlaris
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="p-8">
                                <div className="space-y-8">
                                    {stats.topProducts.map((p, i) => (
                                        <div key={i} className="space-y-2">
                                            <div className="flex justify-between items-center px-1">
                                                <div className="flex items-center gap-3">
                                                    <span className="text-lg font-black text-primary/40">#{i + 1}</span>
                                                    <div>
                                                        <p className="text-sm font-bold text-foreground">{p.name}</p>
                                                        <p className="text-[10px] text-muted-foreground font-bold uppercase">{p.quantity} Pcs Terjual</p>
                                                    </div>
                                                </div>
                                                <span className="text-sm font-black text-primary">{formatRupiah(p.total)}</span>
                                            </div>
                                            <div className="h-2 w-full bg-muted/50 rounded-full overflow-hidden">
                                                <div
                                                    className="h-full bg-primary rounded-full transition-all duration-1000"
                                                    style={{ width: `${(p.quantity / (stats.topProducts[0]?.quantity || 1)) * 100}%` }}
                                                ></div>
                                            </div>
                                        </div>
                                    ))}
                                    {stats.topProducts.length === 0 && (
                                        <div className="py-20 text-center text-muted-foreground italic text-sm">
                                            Belum ada data penjualan.
                                        </div>
                                    )}
                                </div>
                            </CardContent>
                        </Card>

                        {/* Payment Breakdown */}
                        <Card className="border-none shadow-sm rounded-3xl overflow-hidden bg-white">
                            <CardHeader className="bg-muted/30 border-b border-primary/5 pb-4">
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <PieChart className="text-primary h-5 w-5" />
                                    Metode Pembayaran
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="p-6">
                                <div className="space-y-6">
                                    {stats.paymentBreakdown.map((item, i) => (
                                        <div key={i} className="flex items-center justify-between p-4 rounded-2xl bg-muted/20 border border-transparent hover:border-primary/10 transition-all">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-xl bg-white shadow-sm flex items-center justify-center text-primary">
                                                    <CreditCard size={18} />
                                                </div>
                                                <div>
                                                    <p className="text-sm font-bold text-foreground">{item.method}</p>
                                                    <p className="text-[10px] text-muted-foreground font-bold">{item.count} Transaksi</p>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-sm font-black text-primary">{formatRupiah(item.amount)}</p>
                                                <p className="text-[9px] text-muted-foreground font-bold uppercase">
                                                    {((item.amount / (stats.totalIncome || 1)) * 100).toFixed(1)}%
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </TabsContent>

                <TabsContent value="details" className="animate-in slide-in-from-bottom-2 duration-500">
                    <Card className="border-none shadow-sm rounded-[2rem] overflow-hidden bg-white">
                        <CardHeader className="bg-muted/30 border-b border-primary/5 pb-4 px-8">
                            <CardTitle className="text-lg flex items-center gap-2">
                                <ListFilter className="text-primary h-5 w-5" />
                                Rincian Transaksi Penjualan
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-0">
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm text-left">
                                    <thead className="text-[10px] uppercase font-black text-muted-foreground bg-muted/5">
                                        <tr>
                                            <th className="px-8 py-5">Waktu</th>
                                            <th className="px-6 py-5">Pelanggan</th>
                                            <th className="px-6 py-5">Metode</th>
                                            <th className="px-8 py-5 text-right">Total</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-primary/5">
                                        {stats.allSales.map((sale, i) => (
                                            <tr key={sale.id} className="group hover:bg-muted/5 transition-colors">
                                                <td className="px-8 py-4 font-medium text-muted-foreground">
                                                    {format(new Date(sale.date), "dd/MM/yyyy HH:mm", { locale: id })}
                                                </td>
                                                <td className="px-6 py-4 font-black text-slate-900">{sale.customer}</td>
                                                <td className="px-6 py-4">
                                                    <Badge variant="outline" className="text-[9px] font-black uppercase tracking-widest">{sale.method}</Badge>
                                                </td>
                                                <td className="px-8 py-4 text-right font-black text-primary">
                                                    {formatRupiah(sale.amount)}
                                                </td>
                                            </tr>
                                        ))}
                                        {stats.allSales.length === 0 && (
                                            <tr>
                                                <td colSpan={4} className="px-8 py-24 text-center">
                                                    <div className="flex flex-col items-center gap-3">
                                                        <div className="w-20 h-20 rounded-full bg-muted/30 flex items-center justify-center text-muted-foreground">
                                                            <History size={40} />
                                                        </div>
                                                        <p className="text-sm font-bold text-muted-foreground italic">Belum ada transaksi di periode ini.</p>
                                                    </div>
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    )
}
