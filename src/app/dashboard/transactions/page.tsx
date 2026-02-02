import { Suspense } from "react"
import { getTransactions } from "./actions"
import { getRombels } from "../master/actions"
import { getStudents } from "../students/actions"
import { TransactionFilters } from "./TransactionFilters"
import { TransactionForm } from "./TransactionForm"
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
import { Pagination } from "@/components/ui/pagination"
import { format } from "date-fns"
import { ArrowDownCircle, ArrowUpCircle, Receipt, Search, Filter, History, Users, CheckCircle, Clock } from "lucide-react"
import { StudentAvatar } from "@/components/students/StudentAvatar"
import { cn } from "@/lib/utils"

interface TransactionsPageProps {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

export default async function TransactionsPage({ searchParams }: TransactionsPageProps) {
    const params = await searchParams
    const page = Number(params.page) || 1
    const search = typeof params.search === 'string' ? params.search : undefined
    const type = typeof params.type === 'string' ? params.type : undefined
    const category = typeof params.category === 'string' ? params.category : undefined
    const rombelId = typeof params.rombelId === 'string' ? params.rombelId : undefined

    const { transactions, total, totalPages } = await getTransactions({
        page,
        search,
        type,
        category,
        rombelId
    })

    const rombels = await getRombels()
    const { students } = await getStudents({})

    // Calculate summary
    const totalIncome = transactions
        .filter(t => t.type === 'IN')
        .reduce((sum, t) => sum + t.amount, 0)

    const totalExpense = transactions
        .filter(t => t.type === 'OUT')
        .reduce((sum, t) => sum + t.amount, 0)

    return (
        <div className="space-y-8 w-full mx-auto">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-foreground">Transaksi Keuangan</h1>
                    <p className="text-sm text-muted-foreground mt-1">
                        Total {total} transaksi ditemukan di sistem
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <TransactionForm students={students} />
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="border-none shadow-sm rounded-[2rem] overflow-hidden bg-gradient-to-br from-emerald-50 to-green-50/30">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-xs font-bold text-emerald-700 uppercase tracking-widest flex items-center gap-2">
                            <ArrowUpCircle className="h-3 w-3" />
                            Total Pemasukan
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-black text-emerald-600">
                            Rp {totalIncome.toLocaleString("id-ID")}
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-none shadow-sm rounded-[2rem] overflow-hidden bg-gradient-to-br from-rose-50 to-red-50/30">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-xs font-bold text-rose-700 uppercase tracking-widest flex items-center gap-2">
                            <ArrowDownCircle className="h-3 w-3" />
                            Total Pengeluaran
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-black text-rose-600">
                            Rp {totalExpense.toLocaleString("id-ID")}
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-none shadow-sm rounded-[2rem] overflow-hidden bg-gradient-to-br from-blue-50 to-indigo-50/30">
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
            <Suspense fallback={<div>Loading filters...</div>}>
                <TransactionFilters rombels={rombels} />
            </Suspense>

            <div className="bg-card rounded-[2rem] shadow-xl border border-primary/5 overflow-hidden transition-all duration-300">
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader className="bg-muted/40 border-b border-primary/5">
                            <TableRow className="hover:bg-transparent border-none">
                                <TableHead className="py-5 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Waktu & Tanggal</TableHead>
                                <TableHead className="py-5 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-center">Tipe</TableHead>
                                <TableHead className="py-5 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-center">Kategori</TableHead>
                                <TableHead className="py-5 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Deskripsi</TableHead>
                                <TableHead className="py-5 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Entitas Terkait</TableHead>
                                <TableHead className="py-5 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-right">Nominal</TableHead>
                                <TableHead className="py-5 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-center">Status</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {transactions.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={7} className="text-center py-24">
                                        <div className="flex flex-col items-center gap-3">
                                            <div className="h-16 w-16 rounded-full bg-muted/30 flex items-center justify-center">
                                                <History className="h-8 w-8 text-muted-foreground/30" />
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
                                            <div className="text-[10px] text-muted-foreground uppercase font-medium mt-0.5">{transaction.paymentMethod}</div>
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
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </div>
            </div>

            {/* Pagination */}
            <Pagination
                currentPage={page}
                totalPages={totalPages}
                baseUrl="/dashboard/transactions"
                searchParams={{ search, type, category, rombelId }}
            />
        </div>
    )
}
