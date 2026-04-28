import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { getStudents, getRombels, getAcademicYears, getSemesters, getTeachers, getOnlineStudents, getRecentActivities } from "./actions"
import { StudentForm } from "@/components/students/StudentForm"
import { Metadata } from "next"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Activity, Circle, ExternalLink, MessageSquare, MapPin, Clock, Bell, Fingerprint, LayoutDashboard, Camera, MoreVertical, GraduationCap, User, Users, CheckCircle, Settings, Trash2, BellOff, ShieldAlert, Key, FileDown } from "lucide-react"
import { cn } from "@/lib/utils"
import { formatDistanceToNowStrict, isToday } from "date-fns"
import { id } from "date-fns/locale"
import { prisma } from "@/lib/prisma"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import ActivityFeed from "./ActivityFeed"

export const metadata: Metadata = {
    title: "Data Siswa",
}
import { StudentFilters } from "./StudentFilters"
import { StudentAvatar } from "@/components/students/StudentAvatar"
import { StudentActions } from "@/components/students/StudentActions"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"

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

    const params = await searchParams
    const activeTab = typeof params.tab === 'string' ? params.tab : 'database'

    // Essential data for filters and student list
    const [rombelsData, semesters, academicYears, teachersData] = await Promise.all([
        getRombels(),
        getSemesters(),
        getAcademicYears(),
        getTeachers()
    ])

    // Conditional data based on tab
    let onlineStudents: any[] = []
    let activities: any[] = []

    if (activeTab === 'online') {
        onlineStudents = await getOnlineStudents()
    } else if (activeTab === 'activities') {
        activities = await getRecentActivities()
    }

    const userRoleUpper = userRole?.toUpperCase() || ''
    const isSuperAdmin = userRoleUpper === 'SUPER_ADMIN' || userRoleUpper === 'ADMIN'
    const isStaff = userRoleUpper === 'STAFF'
    const readonlyRoles = ['WALI_KELAS', 'WALI KELAS', 'WALIKELAS', 'KEPALA_SEKOLAH', 'KEPALA SEKOLAH', 'WAKASEK', 'YAYASAN', 'KETUA YAYASAN']
    const isReadonly = readonlyRoles.includes(userRoleUpper)
    const isGuruOnly = userRoleUpper !== '' && !isSuperAdmin && !isStaff && !isReadonly && userRoleUpper !== 'SISWA'

    let rombels = rombelsData
    let teachers = teachersData

    if (isGuruOnly) {
        const currentTeacher = teachersData.find(t => t.userId === currentUserId)
        if (currentTeacher) {
            // Get rombels where they are homeroom teacher OR they have schedules
            // We need to check schedules for this teacher
            const teacherSchedules = await prisma.schedule.findMany({
                where: { teacherId: currentTeacher.id },
                select: { rombelId: true }
            })
            const scheduledRombelIds = new Set(teacherSchedules.map(s => s.rombelId))
            
            rombels = rombelsData.filter(r => 
                r.homeroomTeacherId === currentTeacher.id || 
                scheduledRombelIds.has(r.id)
            )
            teachers = [currentTeacher]
        } else {
            rombels = []
            teachers = []
        }
    }

    const activeYear = academicYears.find(y => y.isActive)
    const activeSemester = semesters.find(s => s.isActive)

    const search = typeof params.search === 'string' ? params.search : undefined
    const rombelId = typeof params.rombelId === 'string' ? params.rombelId : undefined
    const academicYearId = typeof params.academicYearId === 'string' ? params.academicYearId : (activeYear?.id || undefined)
    const teacherId = typeof params.teacherId === 'string' ? params.teacherId : undefined
    const page = typeof params.page === 'string' ? parseInt(params.page) : 1
    const pageSizeParam = typeof params.pageSize === 'string' ? params.pageSize : '10'
    const pageSize = pageSizeParam === 'all' ? 100 : parseInt(pageSizeParam) // Limit 'all' to 100 for safety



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
                    <Button variant="outline" className="rounded-xl font-bold gap-2 border-primary/20 hover:bg-primary/5 text-primary" asChild>
                        <a href={`/api/students/export-logins-pdf?${new URLSearchParams({
                            rombelId: typeof params.rombelId === 'string' ? params.rombelId : '',
                            academicYearId: typeof params.academicYearId === 'string' ? params.academicYearId : '',
                            search: typeof params.search === 'string' ? params.search : '',
                            teacherId: typeof params.teacherId === 'string' ? params.teacherId : ''
                        }).toString()}`}>
                            <FileDown className="h-4 w-4" />
                            Cetak Info Login (PDF)
                        </a>
                    </Button>
                    <StudentForm rombels={rombels} academicYears={academicYears} />
                </div>
            </div>

            <Tabs defaultValue={activeTab} className="w-full space-y-8">
                <TabsList className="bg-white/50 border border-border/40 p-1 rounded-2xl h-14 shadow-sm w-fit">
                    <TabsTrigger value="database" asChild>
                        <Link 
                            href={`?${new URLSearchParams({ ...Object.fromEntries(Object.entries(params).filter(([k, v]) => v !== undefined && k !== 'page')), tab: 'database' }).toString()}`}
                            className="rounded-xl px-6 h-11 font-bold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-lg data-[state=active]:shadow-primary/20 transition-all duration-300 gap-2 flex items-center"
                        >
                            <Users className="h-4 w-4" />
                            Database Siswa
                        </Link>
                    </TabsTrigger>
                    <TabsTrigger value="online" asChild>
                        <Link 
                            href={`?${new URLSearchParams({ ...Object.fromEntries(Object.entries(params).filter(([k, v]) => v !== undefined && k !== 'page')), tab: 'online' }).toString()}`}
                            className="rounded-xl px-6 h-11 font-bold data-[state=active]:bg-emerald-500 data-[state=active]:text-white data-[state=active]:shadow-lg data-[state=active]:shadow-emerald-500/20 transition-all duration-300 gap-2 flex items-center"
                        >
                            <div className="relative">
                                <Circle className="h-4 w-4 fill-current" />
                                <span className="absolute -top-1 -right-1 h-2 w-2 bg-white rounded-full animate-ping" />
                            </div>
                            Siswa Online
                            {onlineStudents.length > 0 && (
                                <Badge variant="secondary" className="ml-1 bg-white/20 text-current border-none h-5 px-1.5 min-w-[20px] justify-center font-black">
                                    {onlineStudents.length}
                                </Badge>
                            )}
                        </Link>
                    </TabsTrigger>
                    {['ADMIN', 'SUPER_ADMIN', 'STAFF'].includes(userRole || '') && (
                        <TabsTrigger value="activities" asChild>
                            <Link 
                                href={`?${new URLSearchParams({ ...Object.fromEntries(Object.entries(params).filter(([k, v]) => v !== undefined && k !== 'page')), tab: 'activities' }).toString()}`}
                                className="rounded-xl px-6 h-11 font-bold data-[state=active]:bg-indigo-500 data-[state=active]:text-white data-[state=active]:shadow-lg data-[state=active]:shadow-indigo-500/20 transition-all duration-300 gap-2 flex items-center"
                            >
                                <Activity className="h-4 w-4" />
                                Aktivitas Terbaru
                            </Link>
                        </TabsTrigger>
                    )}
                </TabsList>


                <TabsContent value="database" className="space-y-8 focus-visible:outline-none">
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
                                <TableHead className="w-[80px] py-4 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em]">Foto</TableHead>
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
                                    <TableCell className="py-4 px-6">
                                        <Link href={`/dashboard/students/${student.id}`} className="block group/avatar relative">
                                            <StudentAvatar 
                                                name={student.name} 
                                                nis={student.nis} 
                                                src={student.photo} 
                                                showDetails={false}
                                                avatarClassName="h-14 w-14 rounded-2xl border-2 border-white shadow-md transition-all duration-300 group-hover/avatar:scale-105 group-hover/avatar:shadow-xl group-hover/avatar:border-primary/20"
                                            />
                                            <div className="absolute inset-0 bg-primary/10 opacity-0 group-hover/avatar:opacity-100 transition-opacity rounded-2xl flex items-center justify-center">
                                                <User className="h-5 w-5 text-primary" />
                                            </div>
                                        </Link>
                                    </TableCell>
                                    <TableCell className="py-4 px-6 font-mono text-xs text-muted-foreground font-bold">
                                        <span className="bg-muted/50 px-2 py-1 rounded-md border border-primary/10">{student.nis}</span>
                                    </TableCell>
                                    <TableCell className="py-4 px-6">
                                        <div className="flex flex-col">
                                            <span className="font-bold text-foreground group-hover:text-primary transition-colors leading-tight text-sm">
                                                {student.name}
                                            </span>
                                            <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-tighter mt-1">
                                                ID: {student.id.substring(0, 8)}...
                                            </span>
                                        </div>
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
                                    <TableCell colSpan={8} className="text-center py-32">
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
                            <Link href={`?${new URLSearchParams({ ...Object.fromEntries(Object.entries(params).filter(([_, v]) => v !== undefined)), tab: activeTab, page: '1' }).toString()}`}>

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
                            <Link href={`?${new URLSearchParams({ ...Object.fromEntries(Object.entries(params).filter(([_, v]) => v !== undefined)), tab: activeTab, page: (pagination.page - 1).toString() }).toString()}`}>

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
                                            <Link href={`?${new URLSearchParams({ ...Object.fromEntries(Object.entries(params).filter(([_, v]) => v !== undefined)), tab: activeTab, page: pageNum.toString() }).toString()}`}>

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
                            <Link href={`?${new URLSearchParams({ ...Object.fromEntries(Object.entries(params).filter(([_, v]) => v !== undefined)), tab: activeTab, page: (pagination.page + 1).toString() }).toString()}`}>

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
                            <Link href={`?${new URLSearchParams({ ...Object.fromEntries(Object.entries(params).filter(([_, v]) => v !== undefined)), tab: activeTab, page: pagination.totalPages.toString() }).toString()}`}>

                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m13 17 5-5-5-5" /><path d="m6 17 5-5-5-5" /></svg>
                            </Link>
                        </Button>
                    </div>
                </div>
            </div>
        </TabsContent>

                <TabsContent value="online" className="focus-visible:outline-none">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {onlineStudents.map((student: any) => (
                            <div key={student.id} className="bg-white rounded-3xl p-6 border border-border/40 shadow-sm hover:shadow-md transition-all duration-300 relative group overflow-hidden">
                                <div className="absolute top-0 right-0 p-4">
                                    <div className="flex h-3 w-3 relative">
                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                        <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                                    </div>
                                </div>
                                <div className="flex flex-col items-center text-center space-y-4">
                                    <Link href={`/dashboard/students/${student.id}`}>
                                        <StudentAvatar 
                                            name={student.name} 
                                            nis={student.nis} 
                                            src={student.photo} 
                                            showDetails={false}
                                            avatarClassName="h-20 w-20 rounded-2xl border-4 border-emerald-50 shadow-inner group-hover:scale-105 transition-transform duration-500"
                                        />
                                    </Link>
                                    <div>
                                        <h4 className="font-black text-foreground group-hover:text-primary transition-colors">{student.name}</h4>
                                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">{student.rombelName || "Tanpa Rombel"}</p>
                                    </div>
                                    <Badge variant="outline" className="rounded-full bg-emerald-50 text-emerald-600 border-emerald-100 font-bold text-[10px] gap-1.5 px-3">
                                        <Clock className="h-3 w-3" />
                                        Aktif {new Date(student.lastActive).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                                    </Badge>
                                    <Button variant="ghost" size="sm" asChild className="w-full rounded-xl hover:bg-primary/5 hover:text-primary font-bold text-xs mt-2 border border-border/40 group-hover:border-primary/20">
                                        <Link href={`/dashboard/students/${student.id}`}>
                                            Lihat Profil
                                            <ExternalLink className="ml-2 h-3.5 w-3.5 opacity-50" />
                                        </Link>
                                    </Button>
                                </div>
                            </div>
                        ))}
                        {onlineStudents.length === 0 && (
                            <div className="col-span-full py-32 bg-white rounded-3xl border border-dashed border-border/60 flex flex-col items-center justify-center text-center">
                                <div className="h-20 w-20 rounded-full bg-muted/20 flex items-center justify-center mb-4">
                                    <Circle className="h-10 w-10 text-muted-foreground/30" />
                                </div>
                                <h4 className="text-xl font-black text-foreground/70">Tidak Ada Siswa Online</h4>
                                <p className="text-sm text-muted-foreground max-w-xs mt-2">Saat ini belum ada siswa yang sedang aktif di aplikasi mobile.</p>
                            </div>
                        )}
                    </div>
                </TabsContent>

                <TabsContent value="activities" className="focus-visible:outline-none">
                    {['ADMIN', 'SUPER_ADMIN', 'STAFF'].includes(userRole || '') ? (
                        <div className="max-w-4xl mx-auto mb-12">
                            <ActivityFeed initialActivities={activities} />
                        </div>
                    ) : (
                        <div className="text-center py-20 text-muted-foreground">
                            Akses dibatasi.
                        </div>
                    )}
                </TabsContent>
            </Tabs>
        </div>
    )
}
