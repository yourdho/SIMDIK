import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { cn } from "@/lib/utils"
import { getBills, getBillRecap, getSchoolProfile, getAllStudents } from "./actions"
import { getRombels, getTeachers } from "../students/actions"
import { getClasses, getSemesters, getAcademicYears } from "../master/actions"
import { getTransactionCategories } from "../transactions/actions"
import { GenerateBillDialog } from "./GenerateBillDialog"
import { BillsTable } from "./BillsTable"
import { PayBillDialog } from "./PayBillDialog"
import { BillDetailDialog } from "./BillDetailDialog"
import { Metadata } from "next"

export const metadata: Metadata = {
    title: "Tagihan SPP",
}

import { BillsDateFilter } from "./BillsDateFilter"
import { BillFilters } from "./BillFilters"
import { ReportActions } from "./ReportActions"
import { BulkPayDialog } from "./BulkPayDialog"
import { BillRowActions } from "./BillRowActions"
import { format } from "date-fns"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { auth } from "@/auth"
import { StudentAvatar } from "@/components/students/StudentAvatar"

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
    const rombelId = typeof params.rombelId === 'string' ? params.rombelId : undefined
    const teacherId = typeof params.teacherId === 'string' ? params.teacherId : undefined
    const period = typeof params.period === 'string' ? params.period : undefined
    const dueFilter = typeof params.dueFilter === 'string' ? params.dueFilter : undefined
    const pageSizeParam = typeof params.pageSize === 'string' ? params.pageSize : '10'
    const pageSize = pageSizeParam === 'all' ? 10000 : parseInt(pageSizeParam)

    const [semesters, academicYears, rombels, teachers, categories, schoolProfile, allStudents] = await Promise.all([
        getSemesters(),
        getAcademicYears(),
        getRombels(),
        getTeachers(),
        getTransactionCategories(),
        getSchoolProfile(),
        getAllStudents()
    ])

    let billsData = { bills: [], total: 0, totalPages: 0, stats: { totalAmount: 0, totalPaid: 0, totalRemaining: 0 } }
    let recapData = { recap: [], total: 0, totalPages: 0, stats: { totalAmount: 0, totalPaid: 0, totalRemaining: 0 } }

    if (tab === 'recap') {
        const result = await getBillRecap({ page, pageSize, search, month, year, classId, semesterId, academicYearId, period, rombelId, teacherId, dueFilter })
        // @ts-ignore
        recapData = result
    } else {
        const result = await getBills({ page, pageSize, search, status, month, year, classId, semesterId, academicYearId, period, rombelId, teacherId, dueFilter })
        // @ts-ignore
        billsData = result
    }

    const currentStats = tab === 'recap' ? recapData.stats : billsData.stats
    const total = tab === 'recap' ? recapData.total : billsData.total
    const totalPages = tab === 'recap' ? recapData.totalPages : billsData.totalPages

    const session = await auth()
    const isStudent = session?.user?.role === 'SISWA'

    return (
        <div className="space-y-8 max-w-[1600px] mx-auto pb-10">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-center gap-4">

                    <div>
                        <h1 className="text-2xl font-black tracking-tight text-foreground flex items-center gap-3">
                            <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
                                <Receipt className="h-5 w-5 text-primary" />
                            </div>
                            Tagihan SPP
                        </h1>
                        <p className="text-sm text-muted-foreground mt-2 flex items-center gap-2">
                            <span className="flex h-2 w-2 rounded-full bg-emerald-500" />
                            Total <span className="font-bold text-foreground">{total}</span> data tagihan ditemukan
                        </p>
                    </div>
                </div>
                {!isStudent && (
                    <div className="flex items-center gap-3">
                        <BillsDateFilter />
                        <ReportActions />
                        <GenerateBillDialog rombels={rombels} categories={categories} students={allStudents} />
                    </div>
                )}
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="border-none shadow-sm rounded-2xl overflow-hidden bg-gradient-to-br from-blue-50 to-indigo-50">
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

                <Card className="border-none shadow-sm rounded-2xl overflow-hidden bg-gradient-to-br from-emerald-50 to-green-50">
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

                <Card className="border-none shadow-sm rounded-2xl overflow-hidden bg-gradient-to-br from-orange-50 to-amber-50">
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
                semesters={semesters}
                rombels={rombels}
                teachers={teachers}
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
                    <BillsTable 
                        bills={billsData.bills} 
                        isStudent={isStudent} 
                        schoolProfile={schoolProfile} 
                        categories={categories} 
                    />

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="bg-white rounded-2xl shadow-md border border-border/40 overflow-hidden mt-4">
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
                        </div>
                    )}
                </TabsContent>

                <TabsContent value="recap" className="space-y-4 m-0">
                    <div className="bg-white rounded-2xl shadow-md border border-border/40 overflow-hidden transition-all duration-300">
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader className="bg-slate-900 border-b-2 border-primary/20">
                                    <TableRow className="hover:bg-transparent border-none">
                                        <TableHead className="py-5 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em]">Profil Siswa</TableHead>
                                        <TableHead className="py-5 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em] text-center">Rombel & Walikelas</TableHead>
                                        <TableHead className="py-5 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em]">Tanggungan</TableHead>
                                        <TableHead className="py-5 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em] text-right">Saldo Dompet</TableHead>
                                        <TableHead className="py-5 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em] text-right text-rose-500 font-black">Sisa Tagihan</TableHead>
                                        <TableHead className="py-5 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em] text-center">Status</TableHead>
                                        {!isStudent && <TableHead className="py-5 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em] text-center">Aksi</TableHead>}
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {recapData.recap.map((item: any) => (
                                        <TableRow key={item.student.id} className="group hover:bg-primary/[0.02] border-primary/5 transition-all duration-200">
                                            <TableCell className="py-4 px-6">
                                                <StudentAvatar name={item.student.name} nis={item.student.nis} src={(item.student as any).photo} />
                                            </TableCell>
                                            <TableCell className="py-4 px-6 text-center">
                                                <div className="flex flex-col items-center gap-1.5">
                                                    <Badge variant="secondary" className="w-fit rounded-lg bg-indigo-50 text-indigo-700 border-indigo-100/50 px-2.5 py-0.5 text-[11px] font-bold shadow-sm mx-auto">
                                                        {item.student.rombel?.name || '-'}
                                                    </Badge>
                                                    <span className="text-[10px] text-muted-foreground font-medium flex items-center gap-1 justify-center">
                                                        <span className="opacity-70 italic">Wali:</span> {item.student.rombel?.homeroomTeacher?.name || '-'}
                                                    </span>
                                                </div>
                                            </TableCell>
                                            <TableCell className="py-4 px-6">
                                                {item.unpaidTitles.length > 0 ? (
                                                    <div className="flex flex-wrap gap-1.5 max-w-[200px]">
                                                        {item.unpaidTitles.slice(0, 2).map((t: string, i: number) => (
                                                            <Badge key={i} variant="outline" className="text-[10px] bg-rose-50 text-rose-600 border-rose-100 font-bold">
                                                                {t}
                                                            </Badge>
                                                        ))}
                                                        {item.unpaidTitles.length > 2 && (
                                                            <Badge variant="outline" className="text-[10px] bg-muted/30 border-none font-bold">
                                                                +{item.unpaidTitles.length - 2} items
                                                            </Badge>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <div className="flex items-center gap-1 text-emerald-600 text-[11px] font-black uppercase">
                                                        <CheckCircle size={14} />
                                                        Semua Lunas
                                                    </div>
                                                )}
                                            </TableCell>
                                            <TableCell className="py-4 px-6 text-right font-black text-foreground">
                                                Rp {item.totalAmount.toLocaleString('id-ID')}
                                            </TableCell>
                                            <TableCell className="py-4 px-6 text-right text-rose-600 font-extrabold text-base">
                                                Rp {item.totalRemaining.toLocaleString('id-ID')}
                                            </TableCell>
                                            <TableCell className="py-4 px-6 text-center">
                                                {item.hasOverdue ? (
                                                    <Badge variant="destructive" className="rounded-full px-3 py-0.5 font-black text-[10px] uppercase tracking-tighter shadow-lg shadow-destructive/20 animate-pulse">
                                                        Jatuh Tempo
                                                    </Badge>
                                                ) : (
                                                    item.totalRemaining === 0 ?
                                                        <Badge className="bg-emerald-500 text-white rounded-full border-none px-3 py-0.5 font-bold text-[10px] uppercase shadow-lg shadow-emerald-500/20">Lunas</Badge>
                                                        : <Badge variant="secondary" className="rounded-full px-3 py-0.5 font-bold text-[10px] uppercase">Tagihan Aktif</Badge>
                                                )}
                                            </TableCell>
                                            {!isStudent && (
                                                <TableCell className="py-4 px-6 text-center">
                                                    <div className="flex justify-center">
                                                        {item.totalRemaining > 0 ? (
                                                            <BulkPayDialog student={item.student} totalRemaining={item.totalRemaining} schoolProfile={schoolProfile} />
                                                        ) : (
                                                            <div className="h-8 w-8 rounded-full bg-slate-50 flex items-center justify-center">
                                                                <CheckCircle className="h-4 w-4 text-emerald-400" />
                                                            </div>
                                                        )}
                                                    </div>
                                                </TableCell>
                                            )}
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                        {recapData.recap.length === 0 && (
                            <div className="py-24 text-center">
                                <div className="flex flex-col items-center gap-3">
                                    <div className="h-16 w-16 rounded-full bg-muted/30 flex items-center justify-center">
                                        <AlertCircle className="h-8 w-8 text-muted-foreground/30" />
                                    </div>
                                    <p className="text-lg font-bold text-foreground">Gagal memuat rekap</p>
                                    <p className="text-sm text-muted-foreground max-w-xs mx-auto">Silahkan refresh halaman atau gunakan filter yang berbeda.</p>
                                </div>
                            </div>
                        )}

                        {/* Pagination for Recap */}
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
            </Tabs>
        </div>
    )
}
