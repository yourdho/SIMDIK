import { getReportStats } from "./actions"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
    TrendingUp,
    TrendingDown,
    Wallet,
    AlertCircle,
    FileText,
    Download,
    Calendar,
    ArrowUpRight,
    ArrowDownRight,
    PieChart,
    BarChart3,
    ListFilter,
    ChevronRight,
    History
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { ReportDateFilter } from "./ReportDateFilter"
import { Metadata } from "next"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatRupiah } from "@/lib/utils"
import { format } from "date-fns"
import { id } from "date-fns/locale"

export const metadata: Metadata = {
    title: "Laporan Keuangan",
}

export default async function ReportsPage({
    searchParams
}: {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
    const params = await searchParams
    const from = typeof params.from === 'string' ? new Date(params.from) : undefined
    const to = typeof params.to === 'string' ? new Date(params.to) : undefined

    const dateRange = from && to ? { from, to } : undefined
    const stats = await getReportStats(dateRange)

    const summaryItems = [
        {
            title: "Total Pemasukan",
            value: formatRupiah(stats.income),
            icon: ArrowUpRight,
            color: "text-emerald-600",
            bg: "bg-emerald-50",
            description: "Total uang kas masuk"
        },
        {
            title: "Total Pengeluaran",
            value: formatRupiah(stats.expense),
            icon: ArrowDownRight,
            color: "text-rose-600",
            bg: "bg-rose-50",
            description: "Total operasional & belanja"
        },
        {
            title: "Saldo Bersih",
            value: formatRupiah(stats.balance),
            icon: Wallet,
            color: "text-primary",
            bg: "bg-primary/5",
            description: "Kas tersedia saat ini"
        },
        {
            title: "Tunggakan SPP",
            value: formatRupiah(stats.totalReceivables),
            icon: AlertCircle,
            color: "text-amber-600",
            bg: "bg-amber-50",
            description: "Piutang belum tertagih"
        }
    ]

    return (
        <div className="space-y-8 max-w-[1600px] mx-auto animate-in fade-in duration-700 p-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
                        <FileText className="text-primary h-8 w-8" />
                        Laporan Keuangan
                    </h1>
                    <p className="text-sm text-muted-foreground mt-1 font-medium">
                        Analisis data keuangan sekolah secara menyeluruh dan mendalam.
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                    <ReportDateFilter />
                    <Button className="rounded-full px-6 bg-primary hover:bg-primary/90 shadow-lg">
                        <Download className="mr-2 h-4 w-4" /> Export Data
                    </Button>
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
                                    {dateRange ? "Filtered" : "All Time"}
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
                        {/* Chart Trends */}
                        <Card className="lg:col-span-2 border-none shadow-sm rounded-3xl overflow-hidden bg-white">
                            <CardHeader className="bg-muted/30 border-b border-primary/5 pb-4">
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <BarChart3 className="text-primary h-5 w-5" />
                                    Tren Kas 6 Bulan Terakhir
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="p-8">
                                <div className="flex items-end justify-between h-64 gap-2">
                                    {stats.months.map((m, i) => {
                                        const max = Math.max(...stats.months.map(x => x.income));
                                        const height = max > 0 ? (m.income / max) * 100 : 0;
                                        return (
                                            <div key={i} className="flex-1 flex flex-col items-center gap-2 group">
                                                <div className="w-full flex justify-center items-end gap-1 h-full">
                                                    <div
                                                        style={{ height: `${height}%` }}
                                                        className="w-1/2 bg-primary/20 group-hover:bg-primary rounded-t-lg transition-all duration-500 relative"
                                                    >
                                                        <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-foreground text-white text-[10px] py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50">
                                                            Rp {m.income.toLocaleString()}
                                                        </div>
                                                    </div>
                                                    <div
                                                        style={{ height: `${(m.expense / max) * 100}%` }}
                                                        className="w-1/2 bg-rose-200 group-hover:bg-rose-500 rounded-t-lg transition-all duration-500"
                                                    ></div>
                                                </div>
                                                <span className="text-[10px] font-bold text-muted-foreground uppercase">{m.name}</span>
                                            </div>
                                        )
                                    })}
                                </div>
                                <div className="flex items-center gap-6 mt-8 pt-6 border-t border-primary/5">
                                    <div className="flex items-center gap-2">
                                        <div className="w-3 h-3 bg-primary rounded-full"></div>
                                        <span className="text-xs font-bold text-muted-foreground">Pemasukan</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <div className="w-3 h-3 bg-rose-400 rounded-full"></div>
                                        <span className="text-xs font-bold text-muted-foreground">Pengeluaran</span>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Category Breakdown */}
                        <Card className="border-none shadow-sm rounded-3xl overflow-hidden bg-white">
                            <CardHeader className="bg-muted/30 border-b border-primary/5 pb-4">
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <PieChart className="text-primary h-5 w-5" />
                                    Breakdown Kategori
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="p-6">
                                <div className="space-y-5">
                                    {stats.breakdown.map((item, i) => (
                                        <div key={i} className="space-y-1.5">
                                            <div className="flex justify-between items-center px-1">
                                                <div className="flex items-center gap-2">
                                                    {item.type === 'IN' ? (
                                                        <div className="w-2 h-2 rounded-full bg-primary"></div>
                                                    ) : (
                                                        <div className="w-2 h-2 rounded-full bg-rose-400"></div>
                                                    )}
                                                    <span className="text-xs font-bold text-foreground">{item.name}</span>
                                                </div>
                                                <span className="text-xs font-black text-primary">Rp {item.amount.toLocaleString()}</span>
                                            </div>
                                            <div className="h-2 w-full bg-muted/50 rounded-full overflow-hidden">
                                                <div
                                                    className={`h-full ${item.type === 'IN' ? 'bg-primary' : 'bg-rose-400'} rounded-full transition-all duration-1000`}
                                                    style={{ width: `${(item.amount / stats.income) * 100}%` }}
                                                ></div>
                                            </div>
                                        </div>
                                    ))}
                                    {stats.breakdown.length === 0 && (
                                        <div className="py-20 text-center text-muted-foreground italic text-sm">
                                            Tidak ada data untuk periode ini.
                                        </div >
                                    )}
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
                                Rincian Transaksi
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-0">
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm text-left">
                                    <thead className="text-[10px] uppercase font-black text-muted-foreground bg-muted/5">
                                        <tr>
                                            <th className="px-8 py-5">Tanggal</th>
                                            <th className="px-6 py-5">Keterangan</th>
                                            <th className="px-6 py-5">Kategori</th>
                                            <th className="px-6 py-5">Metode</th>
                                            <th className="px-8 py-5 text-right">Nominal</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-primary/5">
                                        {stats.transactions.map((t, i) => (
                                            <tr key={t.id} className="group hover:bg-muted/5 transition-colors">
                                                <td className="px-8 py-4 font-medium text-muted-foreground">
                                                    {format(new Date(t.date), "dd/MM/yyyy", { locale: id })}
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="flex flex-col">
                                                        <span className="font-bold text-slate-900 line-clamp-1">{t.description}</span>
                                                        <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-widest">{t.id.substring(0, 8)}</span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <Badge variant="secondary" className="bg-primary/5 text-primary border-none font-bold text-[10px] uppercase px-2 py-0.5">
                                                        {t.category}
                                                    </Badge>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <Badge variant="outline" className="text-[9px] font-black uppercase tracking-[0.1em] text-muted-foreground border-slate-200">
                                                        {t.paymentMethod}
                                                    </Badge>
                                                </td>
                                                <td className={`px-8 py-4 text-right font-black ${t.type === 'IN' ? 'text-emerald-600' : 'text-rose-600'}`}>
                                                    <div className="flex items-center justify-end gap-1">
                                                        {t.type === 'IN' ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                                                        {formatRupiah(t.amount)}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                        {stats.transactions.length === 0 && (
                                            <tr>
                                                <td colSpan={5} className="px-8 py-24 text-center">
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
