import { getSchoolLevels, getClasses, getAcademicYears, getSemesters, getRombels, getTeachers, getSubjects } from "./actions"
import { getMajors } from "../settings/actions"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { RombelForm } from "./RombelForm"
import { RombelList } from "./RombelList"
import { RombelActions } from "./RombelActions"
import { ClassForm } from "./ClassForm"
import { ClassActions } from "./ClassActions"
import { SchoolLevelForm } from "./SchoolLevelForm"
import { SchoolLevelActions } from "./SchoolLevelActions"
import { AcademicYearForm } from "./AcademicYearForm"
import { AcademicYearActions } from "./AcademicYearActions"
import { SemesterForm } from "./SemesterForm"
import { SemesterActions } from "./SemesterActions"
import {
    Settings2,
    BookOpen,
    Layers,
    Calendar,
    GraduationCap,
    School,
    Users2,
    Plus,
    MoreHorizontal,
    Pencil,
    Trash2,
    Briefcase,
    Tag
} from "lucide-react"
import { MajorManager } from "../settings/MajorManager"
import { SubjectManager } from "./SubjectManager"
import { Button } from "@/components/ui/button"
import { Metadata } from "next"
import { SemesterStatusToggle } from "./SemesterStatusToggle"
import { YearStatusToggle } from "./YearStatusToggle"
import Link from "next/link"


export const metadata: Metadata = {
    title: "Master Data Sekolah",
}

interface PageProps {
    searchParams: Promise<{ tab?: string }>;
}

export default async function MasterDataPage({ searchParams }: PageProps) {
    const { tab = "rombel" } = await searchParams;
    
    // Data variables
    let schoolLevels: any[] = []
    let classes: any[] = []
    let academicYears: any[] = []
    let semesters: any[] = []
    let rombels: any[] = []
    let teachers: any[] = []
    let majors: any[] = []
    let subjects: any[] = []

    // Conditional fetching based on active tab
    if (tab === "rombel") {
        [rombels, classes, semesters, teachers, majors] = await Promise.all([
            getRombels(),
            getClasses(),
            getSemesters(),
            getTeachers(),
            getMajors()
        ])
    } else if (tab === "kelas") {
        [classes, schoolLevels, majors] = await Promise.all([
            getClasses(),
            getSchoolLevels(),
            getMajors()
        ])
    } else if (tab === "jurusan") {
        majors = await getMajors()
    } else if (tab === "tingkat") {
        schoolLevels = await getSchoolLevels()
    } else if (tab === "akademik") {
        academicYears = await getAcademicYears()
    } else if (tab === "semester") {
        [semesters, academicYears] = await Promise.all([
            getSemesters(),
            getAcademicYears()
        ])
    } else if (tab === "mapel") {
        subjects = await getSubjects()
    }


    return (
        <div className="space-y-8 max-w-[1600px] mx-auto animate-in fade-in duration-500">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
                        <Settings2 className="text-primary h-8 w-8" />
                        Master Data
                    </h1>
                    <p className="text-sm text-muted-foreground mt-1 font-medium">
                        Konfigurasi dasar struktur sekolah, kelas, dan tahun akademik.
                    </p>
                </div>
            </div>

            <Tabs defaultValue={tab} className="w-full">

                <div className="bg-white p-2 rounded-2xl shadow-sm border border-primary/5 flex items-center mb-8">
                    <TabsList className="bg-transparent gap-2 h-auto p-0 flex-wrap">
                        <TabItem value="rombel" icon={Users2} label="Set Rombel" />
                        <TabItem value="kelas" icon={School} label="Kelas" />
                        <TabItem value="jurusan" icon={Briefcase} label="Jurusan" />
                        <TabItem value="tingkat" icon={Layers} label="Tingkatan" />
                        <TabItem value="akademik" icon={Calendar} label="Tahun Ajaran" />
                        <TabItem value="semester" icon={BookOpen} label="Semester" />
                        <TabItem value="mapel" icon={BookOpen} label="Mata Pelajaran" />
                    </TabsList>
                </div>

                {/* --- Rombel Content --- */}
                <TabsContent value="rombel" className="mt-0 focus-visible:ring-0">
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        <div className="lg:col-span-1">
                            <Card className="border-none shadow-sm rounded-3xl overflow-hidden bg-white">
                                <CardHeader className="bg-muted/30 border-b border-primary/5">
                                    <CardTitle className="text-lg flex items-center gap-2">
                                        <Plus className="h-5 w-5 text-primary" />
                                        Buat Rombel Baru
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="p-6">
                                    <p className="text-xs text-muted-foreground mb-6 font-medium">
                                        Pilih kelas dan semester untuk membuat rombongan belajar secara otomatis.
                                    </p>
                                    <RombelForm
                                        classes={classes}
                                        semesters={semesters}
                                        teachers={teachers}
                                        majors={majors}
                                    />
                                </CardContent>
                            </Card>
                        </div>
                        <div className="lg:col-span-2">
                            <RombelList
                                rombels={rombels}
                                classes={classes}
                                semesters={semesters}
                                teachers={teachers}
                                majors={majors}
                            />
                        </div>
                    </div>
                </TabsContent>

                {/* --- Kelas Content --- */}
                <TabsContent value="kelas" className="mt-0 focus-visible:ring-0">
                    <Card className="border-none shadow-sm rounded-3xl overflow-hidden bg-white">
                        <CardHeader className="bg-muted/30 border-b border-primary/5 flex flex-row items-center justify-between py-4">
                            <CardTitle className="text-lg">Daftar Kelas Tersedia</CardTitle>
                            <ClassForm schoolLevels={schoolLevels} majors={majors} />
                        </CardHeader>
                        <Table>
                            <TableHeader>
                                <TableRow className="hover:bg-transparent border-none">
                                    <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Nama Kelas</TableHead>
                                    <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Tingkatan</TableHead>
                                    <TableHead className="py-4 px-6 text-right"></TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {classes.map((c) => (
                                    <TableRow key={c.id} className="group hover:bg-muted/20 border-primary/5">
                                        <TableCell className="py-4 px-6 font-bold text-foreground">{c.name}</TableCell>
                                        <TableCell className="py-4 px-6">
                                            <Badge variant="outline" className="rounded-full border-primary/20 text-primary font-bold text-[10px] px-3">
                                                {c.schoolLevel.name}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="py-4 px-6 text-right">
                                            <ClassActions classItem={c} schoolLevels={schoolLevels} majors={majors} />
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </Card>
                </TabsContent>

                {/* --- Jurusan Content --- */}
                <TabsContent value="jurusan" className="mt-0 focus-visible:ring-0">
                    <MajorManager majors={majors} />
                </TabsContent>

                {/* --- Tingkat Content --- */}
                <TabsContent value="tingkat" className="mt-0 focus-visible:ring-0">
                    <Card className="border-none shadow-sm rounded-3xl overflow-hidden bg-white">
                        <CardHeader className="bg-muted/30 border-b border-primary/5 flex flex-row items-center justify-between py-4">
                            <CardTitle className="text-lg">Struktur Tingkatan Sekolah</CardTitle>
                            <SchoolLevelForm />
                        </CardHeader>
                        <Table>
                            <TableHeader>
                                <TableRow className="hover:bg-transparent border-none">
                                    <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Nama</TableHead>
                                    <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Deskripsi</TableHead>
                                    <TableHead className="py-4 px-6 text-right"></TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {schoolLevels.map((l) => (
                                    <TableRow key={l.id} className="group hover:bg-muted/20 border-primary/5">
                                        <TableCell className="py-4 px-6 font-bold text-foreground">{l.name}</TableCell>
                                        <TableCell className="py-4 px-6 text-sm text-muted-foreground">{l.description || "-"}</TableCell>
                                        <TableCell className="py-4 px-6 text-right">
                                            <SchoolLevelActions level={l} />
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </Card>
                </TabsContent>

                {/* --- Akademik Content --- */}
                <TabsContent value="akademik" className="mt-0 focus-visible:ring-0">
                    <div className="grid grid-cols-1 gap-8">
                        <Card className="border-none shadow-sm rounded-3xl overflow-hidden bg-white">
                            <CardHeader className="bg-muted/30 border-b border-primary/5 flex flex-row items-center justify-between py-4">
                                <CardTitle className="text-lg">Tahun Ajaran</CardTitle>
                                <AcademicYearForm />
                            </CardHeader>
                            <Table>
                                <TableHeader>
                                    <TableRow className="hover:bg-transparent border-none">
                                        <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Nama</TableHead>
                                        <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-right">Status Aktif</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {academicYears.map((y) => (
                                        <TableRow key={y.id} className="group hover:bg-muted/20 border-primary/5">
                                            <TableCell className="py-4 px-6 font-bold text-foreground">{y.name}</TableCell>
                                            <TableCell className="py-4 px-6 text-right flex items-center justify-end gap-2">
                                                <YearStatusToggle id={y.id} isActive={y.isActive} />
                                                <AcademicYearActions year={y} />
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </Card>
                    </div>
                </TabsContent>

                {/* --- Semester Content --- */}
                <TabsContent value="semester" className="mt-0 focus-visible:ring-0">
                    <Card className="border-none shadow-sm rounded-3xl overflow-hidden bg-white">
                        <CardHeader className="bg-muted/30 border-b border-primary/5 flex flex-row items-center justify-between py-4">
                            <CardTitle className="text-lg">Daftar Semester</CardTitle>
                            <SemesterForm academicYears={academicYears} />
                        </CardHeader>
                        <Table>
                            <TableHeader>
                                <TableRow className="hover:bg-transparent border-none">
                                    <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Semester</TableHead>
                                    <TableHead className="py-4 px-6 text-right font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Status Aktif</TableHead>
                                    <TableHead className="py-4 px-6 text-right"></TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {semesters.map((s) => (
                                    <TableRow key={s.id} className="group hover:bg-muted/20 border-primary/5">
                                        <TableCell className="py-4 px-6 font-bold text-foreground">
                                            {s.name}
                                            <span className="ml-2 text-[10px] font-medium text-muted-foreground">({s.academicyear.name})</span>
                                        </TableCell>
                                        <TableCell className="py-4 px-6 text-right">
                                            <SemesterStatusToggle id={s.id} isActive={s.isActive} />
                                        </TableCell>
                                        <TableCell className="py-4 px-6 text-right">
                                            <SemesterActions semester={s} academicYears={academicYears} />
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </Card>
                </TabsContent>
                {/* --- Mapel Content --- */}
                <TabsContent value="mapel" className="mt-0 focus-visible:ring-0">
                    <SubjectManager subjects={subjects} />
                </TabsContent>
            </Tabs>
        </div>
    )
}

function TabItem({ value, icon: Icon, label }: { value: string, icon: any, label: string }) {
    return (
        <TabsTrigger
            value={value}
            asChild
            className="rounded-xl px-6 py-2.5 data-[state=active]:bg-primary data-[state=active]:text-white font-bold transition-all flex items-center gap-2 group cursor-pointer"
        >
            <Link href={`?tab=${value}`}>
                <Icon size={18} className="group-data-[state=active]:text-white text-muted-foreground" />
                {label}
            </Link>
        </TabsTrigger>

    )
}
