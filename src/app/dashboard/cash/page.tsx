import { Suspense } from "react"
import { getBosFunds, getCashSummary } from "./actions"
import { getAcademicYears } from "../master/actions"
import { BosFundForm } from "./BosFundForm"
import { CashReportButton } from "./CashReportButton"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { format } from "date-fns"
import {
    Wallet,
    ArrowUpCircle,
    ArrowDownCircle,
    History,
    PiggyBank,
    TrendingUp,
    Filter
} from "lucide-react"

import { TransactionDateFilter } from "../transactions/TransactionDateFilter"

export default async function CashPage({
    searchParams
}: {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
    const params = await searchParams
    const month = typeof params.month === 'string' ? parseInt(params.month) : undefined
    const year = typeof params.year === 'string' ? parseInt(params.year) : undefined
    const period = typeof params.period === 'string' ? params.period : undefined

    const [bosFunds, summary, academicYears] = await Promise.all([
        getBosFunds({ month, year, period }),
        getCashSummary({ month, year, period }),
        getAcademicYears()
    ])

    const stats = [
        {
            title: "Saldo Kas Saat Ini",
            value: `Rp ${summary.balance.toLocaleString("id-ID")}`,
            icon: Wallet,
            color: "text-primary",
            bg: "bg-primary/5"
        },
        {
            title: "Total Pemasukan",
            value: `Rp ${summary.totalIn.toLocaleString("id-ID")}`,
            icon: ArrowUpCircle,
            color: "text-emerald-600",
            bg: "bg-emerald-50"
        },
        {
            title: "Total Pengeluaran",
            value: `Rp ${summary.totalOut.toLocaleString("id-ID")}`,
            icon: ArrowDownCircle,
            color: "text-rose-600",
            bg: "bg-rose-50"
        }
    ]

    return (
        <div className="space-y-8 max-w-[1600px] mx-auto animate-in fade-in duration-700">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-extrabold tracking-tight text-foreground">Manajemen Kas Sekolah</h1>
                    <p className="text-sm text-muted-foreground mt-1 font-medium">
                        Pantau aliran dana BOS dan operasional sekolah Anda.
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <Suspense fallback={<div className="h-10 w-32 animate-pulse bg-muted rounded-xl" />}>
                        <TransactionDateFilter />
                    </Suspense>
                    <BosFundForm academicYears={academicYears} />
                </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {stats.map((stat, i) => (
                    <Card key={i} className="border-none shadow-sm rounded-3xl overflow-hidden bg-white">
                        <CardContent className="p-6">
                            <div className="flex items-center gap-4">
                                <div className={`p-4 rounded-2xl ${stat.bg} ${stat.color}`}>
                                    <stat.icon size={28} />
                                </div>
                                <div>
                                    <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">{stat.title}</p>
                                    <h3 className="text-2xl font-black mt-1 text-foreground">{stat.value}</h3>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* BOS History Table */}
                <Card className="lg:col-span-2 border-none shadow-sm rounded-3xl overflow-hidden bg-white">
                    <CardHeader className="bg-muted/30 border-b border-primary/5 flex flex-row items-center justify-between pb-4">
                        <CardTitle className="text-lg flex items-center gap-2">
                            <PiggyBank className="text-primary h-5 w-5" />
                            Riwayat Dana BOS
                        </CardTitle>
                        <div className="flex items-center gap-2">
                            <Badge variant="secondary" className="bg-primary/10 text-primary border-none font-bold">
                                {bosFunds.length} Catatan
                            </Badge>
                        </div>
                    </CardHeader>
                    <Table>
                        <TableHeader>
                            <TableRow className="hover:bg-transparent border-none">
                                <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Tanggal Terima</TableHead>
                                <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Tahap</TableHead>
                                <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Tahun Ajaran</TableHead>
                                <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-right">Jumlah</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {bosFunds.map((bos) => (
                                <TableRow key={bos.id} className="group hover:bg-muted/20 border-primary/5 transition-colors">
                                    <TableCell className="py-4 px-6 font-medium">
                                        {format(bos.receivedDate, "dd MMMM yyyy")}
                                    </TableCell>
                                    <TableCell className="py-4 px-6">
                                        <Badge variant="outline" className="rounded-full border-primary/20 text-primary font-bold px-3">
                                            {bos.stage}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="py-4 px-6 text-muted-foreground">
                                        {bos.academicyear.name}
                                    </TableCell>
                                    <TableCell className="py-4 px-6 text-right font-black text-emerald-600">
                                        Rp {bos.amount.toLocaleString("id-ID")}
                                    </TableCell>
                                </TableRow>
                            ))}
                            {bosFunds.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={4} className="py-20 text-center text-muted-foreground italic">
                                        Belum ada data Dana BOS tercatat.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </Card>

                {/* Quick Reports / Distribution Info */}
                <div className="space-y-6">
                    <Card className="border-none shadow-sm rounded-3xl p-6 bg-gradient-to-br from-indigo-600 to-primary text-white relative overflow-hidden">
                        <div className="relative z-10">
                            <h3 className="text-xl font-bold flex items-center gap-2 mb-4">
                                <TrendingUp className="h-5 w-5" />
                                Ringkasan Tahun Ini
                            </h3>
                            <div className="space-y-4">
                                <div className="bg-white/10 rounded-2xl p-4 backdrop-blur-md">
                                    <p className="text-[10px] font-bold uppercase opacity-70">Dana BOS Cair</p>
                                    <p className="text-2xl font-black">Rp {bosFunds.reduce((acc, b) => acc + b.amount, 0).toLocaleString("id-ID")}</p>
                                </div>
                                <div className="bg-white/10 rounded-2xl p-4 backdrop-blur-md">
                                    <p className="text-[10px] font-bold uppercase opacity-70">Pengeluaran Operasional</p>
                                    <p className="text-2xl font-black">Rp {summary.totalOut.toLocaleString("id-ID")}</p>
                                </div>
                            </div>
                        </div>
                        <Wallet className="absolute -bottom-6 -right-6 h-32 w-32 opacity-10" />
                    </Card>

                    <Card className="border-none shadow-sm rounded-3xl p-6 bg-white overflow-hidden">
                        <h3 className="text-lg font-bold flex items-center gap-2 mb-4">
                            <History className="text-primary h-5 w-5" />
                            Aksi Cepat
                        </h3>
                        <CashReportButton />
                    </Card>
                </div>
            </div>
        </div>
    )
}
