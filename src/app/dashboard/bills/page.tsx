import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { cn } from "@/lib/utils"
import { getBills, getBillRecap } from "./actions"
import { GenerateBillDialog } from "./GenerateBillDialog"
import { PayBillDialog } from "./PayBillDialog"
import { SidebarTrigger } from "@/components/layout/SidebarTrigger"
import { BillsDateFilter } from "./BillsDateFilter"
import { BillFilters } from "./BillFilters"
import { getClasses, getSemesters, getAcademicYears } from "../master/actions"
import { ReportActions } from "./ReportActions"
import { BulkPayDialog } from "./BulkPayDialog"
import { format } from "date-fns"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { auth } from "@/auth"

import { Pagination } from "@/components/ui/pagination"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Search, MoreHorizontal, Calendar, Receipt, CheckCircle, Clock, AlertCircle } from "lucide-react"
import { Input } from "@/components/ui/input"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export default async function BillsPage({
    searchParams
}: {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
    const params = await searchParams
    const page = typeof params.page === 'string' ? parseInt(params.page) : 1
    const search = typeof params.search === 'string' ? params.search : undefined
    const status = typeof params.status === 'string' ? params.status : undefined
    const tab = typeof params.tab === 'string' ? params.tab : 'list'
    const month = typeof params.month === 'string' ? parseInt(params.month) : undefined
    const year = typeof params.year === 'string' ? parseInt(params.year) : undefined
    const classId = typeof params.classId === 'string' ? params.classId : undefined
    const academicYearId = typeof params.academicYearId === 'string' ? params.academicYearId : undefined
    const semesterId = typeof params.semesterId === 'string' ? params.semesterId : undefined

    const [classes, semesters, academicYears] = await Promise.all([
        getClasses(),
        getSemesters(),
        getAcademicYears()
    ])

    let billsData = { bills: [], total: 0, totalPages: 0, stats: { totalAmount: 0, totalPaid: 0, totalRemaining: 0 } }
    let recapData = { recap: [], total: 0, totalPages: 0, stats: { totalAmount: 0, totalPaid: 0, totalRemaining: 0 } }

    if (tab === 'recap') {
        const result = await getBillRecap({ page, pageSize: 10, search, month, year, classId, semesterId, academicYearId })
        // @ts-ignore
        recapData = result
    } else {
        const result = await getBills({ page, pageSize: 10, search, status, month, year, classId, semesterId, academicYearId })
        // @ts-ignore
        billsData = result
    }

    const currentStats = tab === 'recap' ? recapData.stats : billsData.stats
    const total = tab === 'recap' ? recapData.total : billsData.total
    const totalPages = tab === 'recap' ? recapData.totalPages : billsData.totalPages

    const session = await auth()
    const isStudent = session?.user?.role === 'SISWA'

    return (
        <div className="space-y-8 w-full mx-auto">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-start gap-4">
                    <SidebarTrigger />
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight text-foreground">Tagihan SPP</h1>
                        <p className="text-sm text-muted-foreground mt-1">
                            Total {total} data ditemukan
                        </p>
                    </div>
                </div>
                {!isStudent && (
                    <div className="flex items-center gap-3">
                        <BillsDateFilter />
                        <ReportActions />
                        <GenerateBillDialog />
                    </div>
                )}
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="border-none shadow-sm rounded-3xl overflow-hidden bg-gradient-to-br from-blue-50 to-indigo-50">
                    <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-medium text-blue-700 flex items-center gap-2">
                            <Receipt className="h-4 w-4" />
                            Total Tagihan
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-black text-blue-600">
                            Rp {currentStats?.totalAmount.toLocaleString("id-ID") || 0}
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-none shadow-sm rounded-3xl overflow-hidden bg-gradient-to-br from-emerald-50 to-green-50">
                    <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-medium text-emerald-700 flex items-center gap-2">
                            <CheckCircle className="h-4 w-4" />
                            Total Terbayar
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-black text-emerald-600">
                            Rp {currentStats?.totalPaid.toLocaleString("id-ID") || 0}
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-none shadow-sm rounded-3xl overflow-hidden bg-gradient-to-br from-orange-50 to-amber-50">
                    <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-medium text-orange-700 flex items-center gap-2">
                            <Clock className="h-4 w-4" />
                            Sisa Tagihan
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-black text-orange-600">
                            Rp {currentStats?.totalRemaining.toLocaleString("id-ID") || 0}
                        </div>
                    </CardContent>
                </Card>
            </div>

            <BillFilters
                classes={classes}
                semesters={semesters}
                academicYears={academicYears}
                isStudent={isStudent}
            />

            <Tabs defaultValue={tab} className="w-full space-y-6">
                <div className="flex flex-col md:flex-row gap-4 items-end justify-between">
                    <TabsList className="grid w-full grid-cols-2 md:w-[400px] h-12 p-1 rounded-full bg-muted/50">
                        <TabsTrigger value="list" className="rounded-full data-[state=active]:bg-white data-[state=active]:shadow-sm" asChild>
                            <Link href={{ query: { ...params, tab: 'list', page: 1 } }}>Daftar Tagihan</Link>
                        </TabsTrigger>
                        <TabsTrigger value="recap" className="rounded-full data-[state=active]:bg-white data-[state=active]:shadow-sm" asChild>
                            <Link href={{ query: { ...params, tab: 'recap', page: 1 } }}>Rekap Tagihan</Link>
                        </TabsTrigger>
                    </TabsList>
                </div>

                <TabsContent value="list" className="space-y-4 m-0">
                    <div className="bg-white rounded-3xl shadow-sm border border-primary/5 overflow-hidden">
                        <Table>
                            <TableHeader className="bg-muted/30">
                                <TableRow className="hover:bg-transparent border-none">
                                    <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[11px] tracking-wider">Siswa</TableHead>
                                    {!isStudent && <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[11px] tracking-wider">Rombel</TableHead>}
                                    <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[11px] tracking-wider">Judul Tagihan</TableHead>
                                    <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[11px] tracking-wider">Jatuh Tempo</TableHead>

                                    <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[11px] tracking-wider text-right">Jumlah</TableHead>
                                    <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[11px] tracking-wider text-right">Terbayar</TableHead>
                                    <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[11px] tracking-wider text-right">Sisa</TableHead>
                                    <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[11px] tracking-wider text-right">Status</TableHead>
                                    <TableHead className="py-4 px-6 text-right"></TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {billsData.bills.map((bill: any) => (
                                    <TableRow key={bill.id} className="group hover:bg-muted/20 border-primary/5 transition-colors">
                                        <TableCell className="py-4 px-6">
                                            <div className="font-semibold text-foreground">{bill.student.name}</div>
                                            <div className="text-[10px] text-muted-foreground">{bill.student.nis}</div>
                                        </TableCell>
                                        {!isStudent && (
                                            <TableCell className="py-4 px-6">
                                                <Badge variant="secondary" className="rounded-full bg-indigo-50 text-indigo-700 border-none px-3 font-medium">
                                                    {bill.student.rombel.name}
                                                </Badge>
                                            </TableCell>
                                        )}
                                        <TableCell className="py-4 px-6 font-medium text-foreground/80">{bill.title}</TableCell>
                                        <TableCell className="py-4 px-6 text-sm text-muted-foreground">
                                            {format(bill.dueDate, "dd MMM yyyy")}
                                        </TableCell>
                                        <TableCell className="py-4 px-6 text-right font-bold text-foreground">
                                            Rp {bill.amount.toLocaleString("id-ID")}
                                        </TableCell>
                                        <TableCell className="py-4 px-6 text-right font-medium text-emerald-600">
                                            Rp {bill.paidAmount.toLocaleString("id-ID")}
                                        </TableCell>
                                        <TableCell className="py-4 px-6 text-right font-bold text-rose-600">
                                            Rp {(bill.amount - bill.paidAmount).toLocaleString("id-ID")}
                                        </TableCell>
                                        <TableCell className="py-4 px-6 text-right">
                                            <Badge className={cn(
                                                "rounded-full border-none px-3 font-medium",
                                                bill.status === 'PAID'
                                                    ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                                    : "bg-rose-50 text-rose-700 hover:bg-rose-100"
                                            )}>
                                                {bill.status === 'PAID' ? 'Lunas' : 'Belum Bayar'}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="py-4 px-6 text-right">
                                            {isStudent && bill.status === 'UNPAID' ? (
                                                <Button asChild size="sm" className="rounded-full bg-primary hover:bg-primary/90">
                                                    <Link href={`/dashboard/payment/${bill.id}`}>Bayar</Link>
                                                </Button>
                                            ) : (
                                                !isStudent && bill.status !== 'PAID' ? (
                                                    <PayBillDialog bill={bill} />
                                                ) : (
                                                    <Button variant="ghost" size="icon" className="rounded-full" disabled>
                                                        <MoreHorizontal size={18} />
                                                    </Button>
                                                )
                                            )}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                        {billsData.bills.length === 0 && (
                            <div className="py-20 text-center text-muted-foreground">
                                Belum ada data tagihan yang tersedia.
                            </div>
                        )}
                    </div>
                </TabsContent>

                <TabsContent value="recap" className="space-y-4 m-0">
                    <div className="bg-white rounded-3xl shadow-sm border border-primary/5 overflow-hidden">
                        <Table>
                            <TableHeader className="bg-muted/30">
                                <TableRow className="hover:bg-transparent border-none">
                                    <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[11px] tracking-wider">Siswa</TableHead>
                                    <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[11px] tracking-wider">Rombel & Walikelas</TableHead>
                                    <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[11px] tracking-wider">Info Belum Lunas</TableHead>
                                    <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[11px] tracking-wider text-right">Total Tagihan</TableHead>
                                    <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[11px] tracking-wider text-right">Total Bayar</TableHead>
                                    <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[11px] tracking-wider text-right">Sisa</TableHead>
                                    <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[11px] tracking-wider text-center">Status</TableHead>
                                    {!isStudent && <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[11px] tracking-wider text-center">Aksi</TableHead>}
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {recapData.recap.map((item: any) => (
                                    <TableRow key={item.student.id} className="group hover:bg-muted/20 border-primary/5 transition-colors">
                                        <TableCell className="py-4 px-6">
                                            <div className="font-semibold text-foreground">{item.student.name}</div>
                                            <div className="text-[10px] text-muted-foreground">{item.student.nis}</div>
                                        </TableCell>
                                        <TableCell className="py-4 px-6">
                                            <Badge variant="secondary" className="rounded-full bg-indigo-50 text-indigo-700 border-none px-3 font-medium">
                                                {item.student.rombel.name}
                                            </Badge>
                                            <div className="text-[11px] text-muted-foreground mt-1.5 flex items-center gap-1 ml-1">
                                                <span className="opacity-70">Wali:</span>
                                                <span className="font-medium text-foreground/80">{item.student.rombel.homeroomTeacher.name}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell className="py-4 px-6">
                                            {item.unpaidTitles.length > 0 ? (
                                                <div className="flex flex-wrap gap-1.5 direction-row max-w-[200px]">
                                                    {item.unpaidTitles.slice(0, 2).map((t: string, i: number) => (
                                                        <Badge key={i} variant="outline" className="text-[10px] bg-red-50 text-red-600 border-red-100">{t}</Badge>
                                                    ))}
                                                    {item.unpaidTitles.length > 2 && (
                                                        <Badge variant="outline" className="text-[10px] bg-muted/50">+{item.unpaidTitles.length - 2} lainnya</Badge>
                                                    )}
                                                </div>
                                            ) : (
                                                <div className="flex items-center gap-1 text-emerald-600 text-xs font-medium">
                                                    <CheckCircle size={14} />
                                                    Lunas
                                                </div>
                                            )}
                                        </TableCell>
                                        <TableCell className="py-4 px-6 text-right font-bold text-foreground">
                                            Rp {item.totalAmount.toLocaleString('id-ID')}
                                        </TableCell>
                                        <TableCell className="py-4 px-6 text-right text-emerald-600 font-medium">
                                            Rp {item.totalPaid.toLocaleString('id-ID')}
                                        </TableCell>
                                        <TableCell className="py-4 px-6 text-right text-rose-600 font-bold">
                                            Rp {item.totalRemaining.toLocaleString('id-ID')}
                                        </TableCell>
                                        <TableCell className="py-4 px-6 text-center">
                                            {item.hasOverdue ? (
                                                <Badge variant="destructive" className="rounded-full">Jatuh Tempo</Badge>
                                            ) : (
                                                item.totalRemaining === 0 ?
                                                    <Badge className="bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-full border-none">Lunas</Badge>
                                                    : <Badge variant="secondary" className="rounded-full">Belum Lunas</Badge>
                                            )}
                                        </TableCell>
                                        {!isStudent && (
                                            <TableCell className="py-4 px-6 text-center">
                                                {item.totalRemaining > 0 ? (
                                                    <BulkPayDialog student={item.student} totalRemaining={item.totalRemaining} />
                                                ) : (
                                                    <span className="text-muted-foreground text-[10px]">-</span>
                                                )}
                                            </TableCell>
                                        )}
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                        {recapData.recap.length === 0 && (
                            <div className="py-20 text-center text-muted-foreground">
                                Belum ada data rekap yang tersedia.
                            </div>
                        )}
                    </div>
                </TabsContent>
            </Tabs>

            {/* Pagination Component */}
            <Pagination
                currentPage={page}
                totalPages={totalPages}
                baseUrl="/dashboard/bills"
                searchParams={{ ...params, tab }}
            />
        </div>
    )
}
