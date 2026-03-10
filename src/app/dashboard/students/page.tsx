import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { getStudents, getRombels, getAcademicYears, getSemesters, getTeachers } from "./actions"
import { StudentForm } from "@/components/students/StudentForm"
import { Metadata } from "next"

export const metadata: Metadata = {
    title: "Data Siswa",
}
import { StudentFilters } from "./StudentFilters"
import { StudentAvatar } from "@/components/students/StudentAvatar"
import { StudentActions } from "@/components/students/StudentActions"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { GraduationCap, Users } from "lucide-react"
import Link from "next/link"
import { Suspense } from "react"
import { auth } from "@/auth"

export default async function StudentsPage({
    searchParams
}: {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
    const session = await auth()
    const userRole = session?.user?.role
    const currentUserId = session?.user?.id

    const [rombelsData, semesters, academicYears, teachersData] = await Promise.all([
        getRombels(),
        getSemesters(),
        getAcademicYears(),
        getTeachers()
    ])

    let rombels = rombelsData
    let teachers = teachersData

    if (userRole === "GURU") {
        const currentTeacher = teachersData.find(t => t.userId === currentUserId)
        if (currentTeacher) {
            rombels = rombelsData.filter(r => r.homeroomTeacherId === currentTeacher.id)
            teachers = [currentTeacher]
        }
    }

    const activeYear = academicYears.find(y => y.isActive)
    const activeSemester = semesters.find(s => s.isActive)

    const params = await searchParams
    const search = typeof params.search === 'string' ? params.search : undefined
    const rombelId = typeof params.rombelId === 'string' ? params.rombelId : undefined
    const academicYearId = typeof params.academicYearId === 'string' ? params.academicYearId : (activeYear?.id || undefined)
    const teacherId = typeof params.teacherId === 'string' ? params.teacherId : undefined
    const page = typeof params.page === 'string' ? parseInt(params.page) : 1
    const pageSizeParam = typeof params.pageSize === 'string' ? params.pageSize : '10'
    const pageSize = pageSizeParam === 'all' ? 10000 : parseInt(pageSizeParam)

    const { students, pagination } = await getStudents({
        search,
        rombelId,
        academicYearId,
        teacherId,
        page,
        pageSize
    })

    return (
        <div className="space-y-8 max-w-[1600px] mx-auto pb-10">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-2xl font-black tracking-tight text-foreground flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
                            <Users className="h-5 w-5 text-primary" />
                        </div>
                        Daftar Siswa
                    </h1>
                    <p className="text-sm text-muted-foreground mt-2 flex items-center gap-2">
                        <span className="flex h-2 w-2 rounded-full bg-emerald-500" />
                        Total <span className="font-bold text-foreground">{pagination.total}</span> siswa terdaftar aktif
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <StudentForm rombels={rombels} academicYears={academicYears} />
                </div>
            </div>

            {/* Filter Section Container */}
            <div className="bg-white p-5 rounded-2xl shadow-md border border-border/40">
                <Suspense fallback={<div className="h-11 w-full bg-muted animate-pulse rounded-2xl" />}>
                    <StudentFilters
                        rombels={rombels}
                        academicYears={academicYears}
                        teachers={teachers}
                        userRole={userRole}
                        defaultAcademicYearId={activeYear?.id}
                    />
                </Suspense>
            </div>

            {/* Table Section */}
            {/* Table Section */}
            <div className="bg-white rounded-2xl shadow-md border border-border/40 overflow-hidden">
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader className="bg-slate-900 border-b-2 border-primary/20">
                            <TableRow className="hover:bg-transparent border-none">
                                <TableHead className="w-[60px] py-4 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em]">No</TableHead>
                                <TableHead className="w-[120px] py-4 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em]">ID / NIS</TableHead>
                                <TableHead className="min-w-[250px] py-5 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em]">Profil Siswa</TableHead>
                                <TableHead className="py-5 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em]">Kelas & Rombel</TableHead>
                                <TableHead className="py-5 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em]">
                                    <span className="flex items-center gap-2">
                                        <GraduationCap className="h-3.5 w-3.5 text-primary-foreground/70" />
                                        Wali Kelas
                                    </span>
                                </TableHead>
                                <TableHead className="py-5 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em]">Status</TableHead>
                                <TableHead className="py-5 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em] text-right">Aksi</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {students.map((student: any, index: number) => (
                                <TableRow key={student.id} className="group hover:bg-primary/[0.02] border-primary/5 transition-all duration-200">
                                    <TableCell className="py-4 px-6 font-bold text-muted-foreground/60 text-xs">
                                        {(pagination.page - 1) * pagination.pageSize + index + 1}
                                    </TableCell>
                                    <TableCell className="py-4 px-6 font-mono text-xs text-muted-foreground font-bold">
                                        <span className="bg-muted/50 px-2 py-1 rounded-md border border-primary/10">{student.nis}</span>
                                    </TableCell>
                                    <TableCell className="py-4 px-6">
                                        <StudentAvatar name={student.name} nis={student.nis} src={student.photo} />
                                    </TableCell>
                                    <TableCell className="py-4 px-6">
                                        <div className="flex flex-col gap-1">
                                            <Badge variant="secondary" className="w-fit rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border-indigo-100/50 px-2.5 py-1 text-[11px] font-black shadow-sm">
                                                {student.rombel?.name || "Tanpa Rombel"}
                                            </Badge>
                                            <span className="text-[10px] text-muted-foreground font-bold px-1 uppercase tracking-tighter">
                                                {student.rombel?.semester?.name || "-"}
                                            </span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="py-4 px-6">
                                        <div className="flex items-center gap-3">
                                            <div className="h-8 w-8 rounded-xl bg-slate-100 flex items-center justify-center text-[10px] font-black text-slate-500 border border-slate-200 shadow-sm">
                                                {student.rombel?.homeroomTeacher?.name?.split(" ").map((n: any) => n[0]).join("").substring(0, 2) || "-"}
                                            </div>
                                            <span className="text-sm font-bold text-foreground/80">
                                                {student.rombel?.homeroomTeacher?.name || "-"}
                                            </span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="py-4 px-6">
                                        <Badge className="rounded-full bg-emerald-500/10 text-emerald-600 border-none px-3 py-1 font-black text-[10px] uppercase tracking-wider">
                                            Aktif
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="py-4 px-6 text-right">
                                        <div className="flex justify-end">
                                            <StudentActions
                                                student={student}
                                                rombels={rombels}
                                                academicYears={academicYears}
                                            />
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {students.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={6} className="text-center py-32">
                                        <div className="flex flex-col items-center gap-3">
                                            <div className="h-16 w-16 rounded-full bg-muted/30 flex items-center justify-center">
                                                <Users className="h-8 w-8 text-muted-foreground/50" />
                                            </div>
                                            <div className="space-y-1">
                                                <p className="text-lg font-bold text-foreground">Data siswa tidak ditemukan</p>
                                                <p className="text-sm text-muted-foreground max-w-xs mx-auto">
                                                    Coba sesuaikan filter atau cari dengan kata kunci lain untuk menemukan siswa yang Anda cari.
                                                </p>
                                            </div>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>

                {/* Pagination */}
                <div className="flex flex-col md:flex-row items-center justify-between px-8 py-6 border-t border-primary/5 bg-muted/20 gap-4">
                    <div className="text-sm text-muted-foreground font-medium flex items-center gap-2">
                        Menampilkan <span className="text-foreground font-bold">{(pagination.page - 1) * pagination.pageSize + 1} - {Math.min(pagination.page * pagination.pageSize, pagination.total)}</span> dari <span className="text-primary font-bold">{pagination.total}</span> data
                    </div>

                    <div className="flex items-center gap-1.5">
                        {/* First Page */}
                        <Button
                            variant="outline"
                            size="icon"
                            className="h-9 w-9 rounded-xl border-primary/10 shadow-sm bg-background hover:bg-primary/5"
                            disabled={pagination.page <= 1}
                            asChild
                        >
                            <Link href={`?${new URLSearchParams({ ...Object.fromEntries(Object.entries(params).filter(([_, v]) => v !== undefined)), page: '1' }).toString()}`}>
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m11 17-5-5 5-5" /><path d="m18 17-5-5 5-5" /></svg>
                            </Link>
                        </Button>

                        {/* Prev Page */}
                        <Button
                            variant="outline"
                            size="icon"
                            className="h-9 w-9 rounded-xl border-primary/10 shadow-sm bg-background hover:bg-primary/5"
                            disabled={pagination.page <= 1}
                            asChild
                        >
                            <Link href={`?${new URLSearchParams({ ...Object.fromEntries(Object.entries(params).filter(([_, v]) => v !== undefined)), page: (pagination.page - 1).toString() }).toString()}`}>
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
                            </Link>
                        </Button>

                        {/* Page Numbers */}
                        <div className="flex items-center gap-1.5 mx-1">
                            {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                                // Show pages around current page
                                let pageNum = pagination.page;
                                if (pagination.page <= 3) pageNum = i + 1;
                                else if (pagination.page >= pagination.totalPages - 2) pageNum = pagination.totalPages - 4 + i;
                                else pageNum = pagination.page - 2 + i;

                                if (pageNum < 1 || pageNum > pagination.totalPages) return null;

                                const isActive = pagination.page === pageNum;

                                return (
                                    <Button
                                        key={pageNum}
                                        variant={isActive ? "default" : "outline"}
                                        size="icon"
                                        className={`h-9 w-9 rounded-xl font-bold shadow-sm transition-all duration-200 ${isActive
                                            ? "bg-primary text-primary-foreground shadow-primary/20 scale-110 z-10"
                                            : "border-primary/10 bg-background hover:bg-primary/5"
                                            }`}
                                        asChild={!isActive}
                                    >
                                        {isActive ? (
                                            <span>{pageNum}</span>
                                        ) : (
                                            <Link href={`?${new URLSearchParams({ ...Object.fromEntries(Object.entries(params).filter(([_, v]) => v !== undefined)), page: pageNum.toString() }).toString()}`}>
                                                {pageNum}
                                            </Link>
                                        )}
                                    </Button>
                                );
                            })}
                        </div>

                        {/* Next Page */}
                        <Button
                            variant="outline"
                            size="icon"
                            className="h-9 w-9 rounded-xl border-primary/10 shadow-sm bg-background hover:bg-primary/5"
                            disabled={pagination.page >= pagination.totalPages}
                            asChild
                        >
                            <Link href={`?${new URLSearchParams({ ...Object.fromEntries(Object.entries(params).filter(([_, v]) => v !== undefined)), page: (pagination.page + 1).toString() }).toString()}`}>
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
                            </Link>
                        </Button>

                        {/* Last Page */}
                        <Button
                            variant="outline"
                            size="icon"
                            className="h-9 w-9 rounded-xl border-primary/10 shadow-sm bg-background hover:bg-primary/5"
                            disabled={pagination.page >= pagination.totalPages}
                            asChild
                        >
                            <Link href={`?${new URLSearchParams({ ...Object.fromEntries(Object.entries(params).filter(([_, v]) => v !== undefined)), page: pagination.totalPages.toString() }).toString()}`}>
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m13 17 5-5-5-5" /><path d="m6 17 5-5-5-5" /></svg>
                            </Link>
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    )
}
