import { Suspense } from "react"
import { getTransactions, getTransactionCategories } from "./actions"
import { getStudents } from "../students/actions"
import { TransactionFilters } from "./TransactionFilters"
import { Metadata } from "next"

export const metadata: Metadata = {
    title: "Transaksi Keuangan",
}
import { TransactionForm } from "./TransactionForm"
import { TransactionDateFilter } from "./TransactionDateFilter"
import { TransactionReportActions } from "./TransactionReportActions"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import Link from "next/link"

import { format } from "date-fns"
import { ArrowDownCircle, ArrowUpCircle, Receipt, Search, Filter, History, Users, CheckCircle, Clock } from "lucide-react"
import { StudentAvatar } from "@/components/students/StudentAvatar"
import { cn } from "@/lib/utils"

import { TransactionRowActions } from "./TransactionRowActions"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { CategoryManager } from "./CategoryManager"
import { Tag, History as HistoryIcon, LayoutDashboard, Database } from "lucide-react"

interface TransactionsPageProps {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}


export default async function TransactionsPage({ searchParams }: TransactionsPageProps) {
    const params = await searchParams
    const page = Number(params.page) || 1
    const search = typeof params.search === 'string' ? params.search : undefined
    const type = typeof params.type === 'string' ? params.type : undefined
    const category = typeof params.category === 'string' ? params.category : undefined
    const pageSizeParam = typeof params.pageSize === 'string' ? params.pageSize : '10'
    const pageSize = pageSizeParam === 'all' ? 10000 : parseInt(pageSizeParam)
    const period = typeof params.period === 'string' ? params.period : undefined
    const month = typeof params.month === 'string' ? parseInt(params.month) : undefined
    const year = typeof params.year === 'string' ? parseInt(params.year) : undefined

    const { transactions, total, totalPages, stats } = await getTransactions({
        page,
        pageSize,
        search,
        type,
        category,
        period,
        month,
        year
    })

    const { students } = await getStudents({ pageSize: 2000 })
    const categories = await getTransactionCategories()

    return (
        <div className="space-y-8 max-w-[1600px] mx-auto pb-10">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-center gap-4">

                    <div>
                        <h1 className="text-2xl font-black tracking-tight text-foreground flex items-center gap-3">
                            <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
                                <History className="h-5 w-5 text-primary" />
                            </div>
                            Transaksi Keuangan
                        </h1>
                        <p className="text-sm text-muted-foreground mt-2 flex items-center gap-2">
                            <span className="flex h-2 w-2 rounded-full bg-emerald-500" />
                            Total <span className="font-bold text-foreground">{total}</span> transaksi ditemukan
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <TransactionDateFilter />
                    <TransactionReportActions />
                    <TransactionForm students={students} categories={categories} />
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="bg-white rounded-2xl shadow-md border border-border/40 overflow-hidden transition-all duration-300">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-xs font-bold text-emerald-700 uppercase tracking-widest flex items-center gap-2">
                            <ArrowUpCircle className="h-3 w-3" />
                            Total Pemasukan
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-black text-emerald-600">
                            Rp {stats.totalIncome.toLocaleString("id-ID")}
                        </div>
                    </CardContent>
                </Card>

                <Card className="bg-white rounded-2xl shadow-md border border-border/40 overflow-hidden transition-all duration-300">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-xs font-bold text-rose-700 uppercase tracking-widest flex items-center gap-2">
                            <ArrowDownCircle className="h-3 w-3" />
                            Total Pengeluaran
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-black text-rose-600">
                            Rp {stats.totalExpense.toLocaleString("id-ID")}
                        </div>
                    </CardContent>
                </Card>

                <Card className="bg-white rounded-2xl shadow-md border border-border/40 overflow-hidden transition-all duration-300">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-xs font-bold text-blue-700 uppercase tracking-widest flex items-center gap-2">
                            <History className="h-3 w-3" />
                            Total Record
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-black text-blue-600">
                            {total} <span className="text-sm font-medium opacity-60">Transaksi</span>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Filters */}
            <Tabs defaultValue="history" className="w-full" dir="ltr">
                <div className="bg-white p-2 rounded-2xl shadow-sm border border-primary/5 flex items-center mb-8">
                    <TabsList className="bg-transparent gap-2 h-auto p-0 border-none">
                        <TabsTrigger 
                            value="history" 
                            className="rounded-xl px-6 py-2.5 data-[state=active]:bg-primary data-[state=active]:text-white font-bold transition-all flex items-center gap-2 group border-none"
                        >
                            <HistoryIcon size={18} className="group-data-[state=active]:text-white text-muted-foreground" />
                            Riwayat Transaksi
                        </TabsTrigger>
                        <TabsTrigger 
                            value="categories" 
                            className="rounded-xl px-6 py-2.5 data-[state=active]:bg-primary data-[state=active]:text-white font-bold transition-all flex items-center gap-2 group border-none"
                        >
                            <Tag size={18} className="group-data-[state=active]:text-white text-muted-foreground" />
                            Kategori Transaksi
                        </TabsTrigger>
                    </TabsList>
                </div>

                <TabsContent value="history" className="space-y-6 mt-0 focus-visible:ring-0 outline-none">
                    <Suspense fallback={<div>Loading filters...</div>}>
                        <TransactionFilters categories={categories} />
                    </Suspense>

                    <div className="bg-white rounded-2xl shadow-md border border-border/40 overflow-hidden transition-all duration-300">
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader className="bg-slate-900 border-b-2 border-primary/20">
                                    <TableRow className="hover:bg-transparent border-none">
                                        <TableHead className="py-5 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em]">Waktu & Tanggal</TableHead>
                                        <TableHead className="py-5 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em] text-center">Tipe</TableHead>
                                        <TableHead className="py-5 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em] text-center">Kategori</TableHead>
                                        <TableHead className="py-5 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em]">Deskripsi</TableHead>
                                        <TableHead className="py-5 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em]">Entitas</TableHead>
                                        <TableHead className="py-5 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em] text-right">Nominal</TableHead>
                                        <TableHead className="py-5 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em] text-center">Status</TableHead>
                                        <TableHead className="py-5 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em] text-center">Aksi</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {transactions.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={8} className="text-center py-24">
                                                <div className="flex flex-col items-center gap-3">
                                                    <div className="h-16 w-16 rounded-full bg-muted/30 flex items-center justify-center">
                                                        <HistoryIcon className="h-8 w-8 text-muted-foreground/30" />
                                                    </div>
                                                    <p className="text-lg font-bold text-foreground">Tidak ada transaksi ditemukan</p>
                                                    <p className="text-sm text-muted-foreground">Silahkan tambahkan transaksi baru atau sesuaikan filter Anda.</p>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        transactions.map((transaction) => (
                                            <TableRow key={transaction.id} className="group hover:bg-primary/[0.02] border-primary/5 transition-all duration-200">
                                                <TableCell className="py-4 px-6 whitespace-nowrap">
                                                    <div className="flex flex-col">
                                                        <span className="font-bold text-sm text-foreground">{format(new Date(transaction.date), "dd MMM yyyy")}</span>
                                                        <span className="text-[10px] text-muted-foreground uppercase font-medium">{format(new Date(transaction.date), "HH:mm")}</span>
                                                    </div>
                                                </TableCell>
                                                <TableCell className="py-4 px-6 text-center">
                                                    <Badge
                                                        className={cn(
                                                            "rounded-full font-black text-[9px] uppercase tracking-wider px-3 py-1 border-none",
                                                            transaction.type === 'IN'
                                                                ? "bg-emerald-500/10 text-emerald-600"
                                                                : "bg-rose-500/10 text-rose-600"
                                                        )}
                                                    >
                                                        {transaction.type === 'IN' ? 'Pemasukan' : 'Pengeluaran'}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell className="py-4 px-6 text-center">
                                                    <Badge variant="outline" className="rounded-lg border-primary/10 bg-primary/[0.03] text-primary/80 font-bold text-[9px] uppercase px-2 py-0.5">
                                                        {transaction.category}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell className="py-4 px-6 max-w-xs">
                                                    <div className="font-bold text-sm text-foreground/80 truncate">{transaction.description}</div>
                                                    <div className="flex items-center gap-2 mt-0.5">
                                                        <span className="text-[10px] text-muted-foreground uppercase font-medium">{transaction.paymentMethod}</span>
                                                        {transaction.referenceNumber && (
                                                            <Badge variant="outline" className="text-[9px] h-4 border-slate-200 text-slate-500 font-bold px-1.5 bg-slate-50/50">
                                                                REF: {transaction.referenceNumber}
                                                            </Badge>
                                                        )}
                                                        {transaction.proofImage && (
                                                            <a 
                                                                href={transaction.proofImage} 
                                                                target="_blank" 
                                                                rel="noopener noreferrer"
                                                                className="text-primary hover:text-primary/70 transition-colors"
                                                                title="Lihat Bukti"
                                                            >
                                                                <Receipt className="h-3 w-3" />
                                                            </a>
                                                        )}
                                                    </div>
                                                </TableCell>
                                                <TableCell className="py-4 px-6">
                                                    {transaction.student ? (
                                                        <StudentAvatar name={transaction.student.name} nis={transaction.student.nis} src={(transaction.student as any).photo} />
                                                    ) : (
                                                        <div className="flex items-center gap-2">
                                                            <div className="h-8 w-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                                                                <Users className="h-4 w-4" />
                                                            </div>
                                                            <span className="text-sm font-medium text-slate-400 italic">Umum</span>
                                                        </div>
                                                    )}
                                                </TableCell>
                                                <TableCell className="py-4 px-6 text-right">
                                                    <div className={cn(
                                                        "font-black text-base flex flex-col",
                                                        transaction.type === 'IN' ? 'text-emerald-600' : 'text-rose-600'
                                                    )}>
                                                        <span>{transaction.type === 'IN' ? '+' : '-'} Rp {transaction.amount.toLocaleString("id-ID")}</span>
                                                        <span className="text-[9px] opacity-60 uppercase font-black">{transaction.status}</span>
                                                    </div>
                                                </TableCell>
                                                <TableCell className="py-4 px-6 text-center">
                                                    <div className="flex justify-center">
                                                        {transaction.status === 'SUCCESS' ? (
                                                            <div className="h-8 w-8 rounded-full bg-emerald-50 flex items-center justify-center">
                                                                <CheckCircle className="h-4 w-4 text-emerald-500" />
                                                            </div>
                                                        ) : (
                                                            <div className="h-8 w-8 rounded-full bg-amber-50 flex items-center justify-center">
                                                                <Clock className="h-4 w-4 text-amber-500" />
                                                            </div>
                                                        )}
                                                    </div>
                                                </TableCell>
                                                <TableCell className="py-4 px-6 text-center">
                                                    <div className="flex justify-center">
                                                        <TransactionRowActions transaction={transaction} students={students} categories={categories} />
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </div>

                        {/* Pagination */}
                        {totalPages > 1 && (
                            <div className="flex flex-col md:flex-row items-center justify-between px-8 py-6 border-t border-primary/5 bg-muted/20 gap-4">
                                <div className="text-sm text-muted-foreground font-medium flex items-center gap-2">
                                    Menampilkan <span className="text-foreground font-bold">{(page - 1) * pageSize + 1} - {Math.min(page * pageSize, total)}</span> dari <span className="text-primary font-bold">{total}</span> data
                                </div>

                                <div className="flex items-center gap-1.5">
                                    <Button variant="outline" size="icon" className="h-9 w-9 rounded-xl border-primary/10 shadow-sm bg-background hover:bg-primary/5" disabled={page <= 1} asChild>
                                        <Link href={`?${new URLSearchParams({ ...Object.fromEntries(Object.entries(params).filter(([_, v]) => v !== undefined)), page: '1' } as any).toString()}`}>
                                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m11 17-5-5 5-5" /><path d="m18 17-5-5 5-5" /></svg>
                                        </Link>
                                    </Button>
                                    <Button variant="outline" size="icon" className="h-9 w-9 rounded-xl border-primary/10 shadow-sm bg-background hover:bg-primary/5" disabled={page <= 1} asChild>
                                        <Link href={`?${new URLSearchParams({ ...Object.fromEntries(Object.entries(params).filter(([_, v]) => v !== undefined)), page: (page - 1).toString() } as any).toString()}`}>
                                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
                                        </Link>
                                    </Button>

                                    <div className="flex items-center gap-1.5 mx-1">
                                        {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                                            let pageNum = page;
                                            if (page <= 3) pageNum = i + 1;
                                            else if (page >= totalPages - 2) pageNum = totalPages - 4 + i;
                                            else pageNum = page - 2 + i;

                                            if (pageNum < 1 || pageNum > totalPages) return null;
                                            const isActive = page === pageNum;

                                            return (
                                                <Button
                                                    key={pageNum}
                                                    variant={isActive ? "default" : "outline"}
                                                    size="icon"
                                                    className={`h-9 w-9 rounded-xl font-bold shadow-sm transition-all duration-200 ${isActive ? "bg-primary text-primary-foreground shadow-primary/20 scale-110 z-10" : "border-primary/10 bg-background hover:bg-primary/5"}`}
                                                    asChild={!isActive}
                                                >
                                                    {isActive ? <span>{pageNum}</span> : <Link href={`?${new URLSearchParams({ ...Object.fromEntries(Object.entries(params).filter(([_, v]) => v !== undefined)), page: pageNum.toString() } as any).toString()}`}>{pageNum}</Link>}
                                                </Button>
                                            );
                                        })}
                                    </div>

                                    <Button variant="outline" size="icon" className="h-9 w-9 rounded-xl border-primary/10 shadow-sm bg-background hover:bg-primary/5" disabled={page >= totalPages} asChild>
                                        <Link href={`?${new URLSearchParams({ ...Object.fromEntries(Object.entries(params).filter(([_, v]) => v !== undefined)), page: (page + 1).toString() } as any).toString()}`}>
                                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
                                        </Link>
                                    </Button>
                                    <Button variant="outline" size="icon" className="h-9 w-9 rounded-xl border-primary/10 shadow-sm bg-background hover:bg-primary/5" disabled={page >= totalPages} asChild>
                                        <Link href={`?${new URLSearchParams({ ...Object.fromEntries(Object.entries(params).filter(([_, v]) => v !== undefined)), page: totalPages.toString() } as any).toString()}`}>
                                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m13 17 5-5-5-5" /><path d="m6 17 5-5-5-5" /></svg>
                                        </Link>
                                    </Button>
                                </div>
                            </div>
                        )}
                    </div>
                </TabsContent>

                <TabsContent value="categories" className="mt-0 focus-visible:ring-0 outline-none">
                    <CategoryManager categories={categories} />
                </TabsContent>
            </Tabs>
        </div>
    )
}
