import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { getStudents, getRombels, getAcademicYears, getSemesters, getTeachers } from "./actions"
import { StudentForm } from "./StudentForm"
import { StudentFilters } from "./StudentFilters"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { Badge } from "@/components/ui/badge"
import { MoreHorizontal } from "lucide-react"

export default async function StudentsPage({
    searchParams
}: {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
    const [rombels, semesters, academicYears, teachers] = await Promise.all([
        getRombels(),
        getSemesters(),
        getAcademicYears(),
        getTeachers()
    ])

    const activeYear = academicYears.find(y => y.isActive)
    const activeSemester = semesters.find(s => s.isActive)

    const params = await searchParams
    const search = typeof params.search === 'string' ? params.search : undefined
    const rombelId = typeof params.rombelId === 'string' ? params.rombelId : undefined
    const semesterId = typeof params.semesterId === 'string' ? params.semesterId : (activeSemester?.id || undefined)
    const academicYearId = typeof params.academicYearId === 'string' ? params.academicYearId : (activeYear?.id || undefined)
    const teacherId = typeof params.teacherId === 'string' ? params.teacherId : undefined
    const page = typeof params.page === 'string' ? parseInt(params.page) : 1

    const { students, pagination } = await getStudents({
        search,
        rombelId,
        semesterId,
        academicYearId,
        teacherId,
        page
    })

    return (
        <div className="space-y-8 max-w-[1600px] mx-auto">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-foreground">Daftar Siswa</h1>
                    <p className="text-sm text-muted-foreground mt-1">
                        Total {pagination.total} siswa ditemukan dalam sistem
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    {/* Date Picker Placeholder to match image layout */}
                    <div className="hidden sm:flex items-center bg-white border border-primary/10 rounded-full px-4 py-2 text-sm shadow-sm gap-2">
                        <span className="text-muted-foreground">01/01/2026</span>
                        <span className="text-muted-foreground">-</span>
                        <span className="text-muted-foreground">19/01/2026</span>
                    </div>
                    <StudentForm rombels={rombels} academicYears={academicYears} />
                </div>
            </div>

            {/* Filter Section Container */}
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-primary/5">
                <StudentFilters
                    rombels={rombels}
                    semesters={semesters}
                    academicYears={academicYears}
                    teachers={teachers}
                />
            </div>

            {/* Table Section */}
            <div className="bg-white rounded-3xl shadow-sm border border-primary/5 overflow-hidden">
                <Table>
                    <TableHeader className="bg-muted/30">
                        <TableRow className="hover:bg-transparent border-none">
                            <TableHead className="w-[100px] py-4 px-6 font-bold text-muted-foreground uppercase text-[11px] tracking-wider">ID / NIS</TableHead>
                            <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[11px] tracking-wider">Nama</TableHead>
                            <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[11px] tracking-wider">Rombel</TableHead>
                            <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[11px] tracking-wider">Wali Kelas</TableHead>
                            <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[11px] tracking-wider">Status</TableHead>
                            <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[11px] tracking-wider text-right">Aksi</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {students.map((student: any) => (
                            <TableRow key={student.id} className="group hover:bg-muted/20 border-primary/5 transition-colors">
                                <TableCell className="py-4 px-6 font-mono text-xs text-muted-foreground">
                                    {student.nis}
                                </TableCell>
                                <TableCell className="py-4 px-6">
                                    <div className="flex flex-col">
                                        <span className="font-semibold text-foreground group-hover:text-primary transition-colors">{student.name}</span>
                                        <span className="text-[10px] text-muted-foreground">{student.nis}</span>
                                    </div>
                                </TableCell>
                                <TableCell className="py-4 px-6">
                                    <Badge variant="secondary" className="rounded-full bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border-none px-3 font-medium">
                                        {student.rombel.name} - {student.rombel.semester.name}
                                    </Badge>
                                </TableCell>
                                <TableCell className="py-4 px-6 text-sm text-foreground/80">
                                    {student.rombel.homeroomTeacher?.name || "-"}
                                </TableCell>
                                <TableCell className="py-4 px-6">
                                    <Badge className="rounded-full bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border-none px-3 font-medium">
                                        Aktif
                                    </Badge>
                                </TableCell>
                                <TableCell className="py-4 px-6 text-right">
                                    <Button variant="ghost" size="icon" className="rounded-full hover:bg-primary/10 hover:text-primary">
                                        <MoreHorizontal size={18} />
                                    </Button>
                                </TableCell>
                            </TableRow>
                        ))}
                        {students.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={6} className="text-center py-20 text-muted-foreground">
                                    Data siswa tidak ditemukan.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>

                {/* Pagination */}
                <div className="flex items-center justify-between px-6 py-6 border-t border-primary/5 bg-muted/10">
                    <div className="text-sm text-muted-foreground font-medium">
                        Menampilkan <span className="text-foreground">{(pagination.page - 1) * pagination.pageSize + 1}</span> sampai <span className="text-foreground">{Math.min(pagination.page * pagination.pageSize, pagination.total)}</span> dari <span className="text-foreground">{pagination.total}</span> data
                    </div>
                    <div className="flex items-center gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            className="rounded-full px-4 border-primary/10 shadow-sm"
                            disabled={pagination.page <= 1}
                            asChild
                        >
                            <Link href={`?page=${pagination.page - 1}`}>Sebelumnya</Link>
                        </Button>
                        <div className="flex items-center px-4 h-9 bg-white border border-primary/10 rounded-full text-sm font-bold text-primary shadow-sm">
                            {pagination.page}
                        </div>
                        <Button
                            variant="outline"
                            size="sm"
                            className="rounded-full px-4 border-primary/10 shadow-sm"
                            disabled={pagination.page >= pagination.totalPages}
                            asChild
                        >
                            <Link href={`?page=${pagination.page + 1}`}>Selanjutnya</Link>
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    )
}
