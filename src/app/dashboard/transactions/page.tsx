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
import { ArrowDownCircle, ArrowUpCircle, Receipt } from "lucide-react"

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
        <div className="space-y-8 p-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-4xl font-black bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
                        Transaksi Keuangan
                    </h1>
                    <p className="text-muted-foreground mt-2">
                        Kelola semua transaksi pemasukan dan pengeluaran sekolah
                    </p>
                </div>
                <TransactionForm students={students} />
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="border-none shadow-sm rounded-3xl overflow-hidden bg-gradient-to-br from-green-50 to-emerald-50">
                    <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-medium text-green-700 flex items-center gap-2">
                            <ArrowUpCircle className="h-4 w-4" />
                            Total Pemasukan
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-black text-green-600">
                            Rp {totalIncome.toLocaleString("id-ID")}
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-none shadow-sm rounded-3xl overflow-hidden bg-gradient-to-br from-red-50 to-rose-50">
                    <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-medium text-red-700 flex items-center gap-2">
                            <ArrowDownCircle className="h-4 w-4" />
                            Total Pengeluaran
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-black text-red-600">
                            Rp {totalExpense.toLocaleString("id-ID")}
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-none shadow-sm rounded-3xl overflow-hidden bg-gradient-to-br from-blue-50 to-indigo-50">
                    <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-medium text-blue-700 flex items-center gap-2">
                            <Receipt className="h-4 w-4" />
                            Total Transaksi
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-black text-blue-600">
                            {total}
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Filters */}
            <Suspense fallback={<div>Loading filters...</div>}>
                <TransactionFilters rombels={rombels} />
            </Suspense>

            {/* Transactions Table */}
            <Card className="border-none shadow-sm rounded-3xl overflow-hidden">
                <CardHeader className="bg-muted/30 border-b border-primary/5">
                    <CardTitle className="text-xl">Daftar Transaksi</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow className="hover:bg-transparent border-primary/5">
                                <TableHead className="font-bold text-xs uppercase tracking-wider py-4 px-6">Tanggal</TableHead>
                                <TableHead className="font-bold text-xs uppercase tracking-wider">Tipe</TableHead>
                                <TableHead className="font-bold text-xs uppercase tracking-wider">Kategori</TableHead>
                                <TableHead className="font-bold text-xs uppercase tracking-wider">Deskripsi</TableHead>
                                <TableHead className="font-bold text-xs uppercase tracking-wider">Siswa</TableHead>
                                <TableHead className="font-bold text-xs uppercase tracking-wider text-right">Jumlah</TableHead>
                                <TableHead className="font-bold text-xs uppercase tracking-wider">Metode</TableHead>
                                <TableHead className="font-bold text-xs uppercase tracking-wider">Status</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {transactions.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={8} className="text-center py-12 text-muted-foreground">
                                        Tidak ada transaksi ditemukan
                                    </TableCell>
                                </TableRow>
                            ) : (
                                transactions.map((transaction) => (
                                    <TableRow key={transaction.id} className="group hover:bg-muted/20 border-primary/5 transition-colors">
                                        <TableCell className="py-4 px-6 whitespace-nowrap">
                                            <div className="font-bold text-sm">{format(new Date(transaction.date), "dd MMM yyyy")}</div>
                                            <div className="text-[10px] text-muted-foreground">{format(new Date(transaction.date), "HH:mm")}</div>
                                        </TableCell>
                                        <TableCell>
                                            <Badge
                                                variant={transaction.type === 'IN' ? 'default' : 'destructive'}
                                                className="rounded-full font-bold text-[9px] uppercase"
                                            >
                                                {transaction.type === 'IN' ? 'Masuk' : 'Keluar'}
                                            </Badge>
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant="outline" className="rounded-full border-primary/20 text-primary font-bold text-[9px] uppercase">
                                                {transaction.category}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="max-w-xs">
                                            <div className="font-medium truncate">{transaction.description}</div>
                                        </TableCell>
                                        <TableCell>
                                            {transaction.student ? (
                                                <div>
                                                    <div className="font-medium text-sm">{transaction.student.name}</div>
                                                    <div className="text-[10px] text-muted-foreground">
                                                        {transaction.student.rombel?.name}
                                                    </div>
                                                </div>
                                            ) : (
                                                <span className="text-muted-foreground text-sm">-</span>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className={`font-black text-base ${transaction.type === 'IN' ? 'text-green-600' : 'text-red-600'}`}>
                                                {transaction.type === 'IN' ? '+' : '-'} Rp {transaction.amount.toLocaleString("id-ID")}
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <span className="text-xs font-medium text-muted-foreground uppercase">
                                                {transaction.paymentMethod}
                                            </span>
                                        </TableCell>
                                        <TableCell>
                                            <Badge
                                                variant={transaction.status === 'SUCCESS' ? 'default' : 'secondary'}
                                                className="rounded-full font-bold text-[9px]"
                                            >
                                                {transaction.status}
                                            </Badge>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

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
