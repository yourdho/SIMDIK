
import { getSchoolProfile, getMajors } from "./actions"
import { getSchoolLevels, getClasses, getAcademicYears, getSemesters, getRombels, getTeachers } from "../master/actions"
import { SettingsForm } from "./SettingsForm"
import { MajorManager } from "./MajorManager"
import { SettingsTableActions } from "./SettingsTableActions"
import { RombelForm } from "../master/RombelForm"
import { ClassForm } from "../master/ClassForm"
import { AcademicYearForm } from "../master/AcademicYearForm"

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
import { Button } from "@/components/ui/button"
import {
    Settings2,
    BookOpen,
    Layers,
    Calendar,
    School,
    Users2,
    Plus,
    MoreHorizontal,
    Building2,
    GraduationCap
} from "lucide-react"

export default async function SettingsPage() {
    const [
        profile,
        schoolLevels,
        classes,
        academicYears,
        semesters,
        rombels,
        teachers,
        majors
    ] = await Promise.all([
        getSchoolProfile(),
        getSchoolLevels(),
        getClasses(),
        getAcademicYears(),
        getSemesters(),
        getRombels(),
        getTeachers(),
        getMajors()
    ])

    return (
        <div className="space-y-8 max-w-[1600px] mx-auto animate-in fade-in duration-500 pb-10">
            {/* Header */}
            <div>
                <h1 className="text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
                    <Settings2 className="text-primary h-8 w-8" />
                    Pengaturan
                </h1>
                <p className="text-sm text-muted-foreground mt-1 font-medium">
                    Pusat konfigurasi aplikasi, profil sekolah, dan master data akademik.
                </p>
            </div>

            <Tabs defaultValue="profile" className="w-full">
                <div className="bg-white p-2 rounded-2xl shadow-sm border border-primary/5 flex items-center mb-8 overflow-x-auto">
                    <TabsList className="bg-transparent gap-2 h-auto p-0 flex-nowrap md:flex-wrap">
                        <TabItem value="profile" icon={Building2} label="Profil Sekolah" />
                        <TabItem value="rombel" icon={Users2} label="Rombel" />
                        <TabItem value="jurusan" icon={GraduationCap} label="Jurusan" />
                        <TabItem value="akademik" icon={Calendar} label="Tahun Ajaran" />
                        <TabItem value="kelas" icon={School} label="Kelas & Data" />
                        <TabItem value="tingkat" icon={Layers} label="Tingkatan" />
                    </TabsList>
                </div>

                {/* --- Profile Content --- */}
                <TabsContent value="profile" className="mt-0 focus-visible:ring-0">
                    <SettingsForm initialData={profile} />
                </TabsContent>

                {/* --- Jurusan Content --- */}
                <TabsContent value="jurusan" className="mt-0 focus-visible:ring-0">
                    <MajorManager majors={majors} />
                </TabsContent>

                {/* --- Akademik Content --- */}
                <TabsContent value="akademik" className="mt-0 focus-visible:ring-0 space-y-8">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <Card className="border-none shadow-sm rounded-3xl overflow-hidden bg-white">
                            <CardHeader className="bg-muted/30 border-b border-primary/5 flex flex-row items-center justify-between py-4">
                                <CardTitle className="text-lg">Tahun Ajaran</CardTitle>
                                <AcademicYearForm />
                            </CardHeader>
                            <Table>
                                <TableHeader>
                                    <TableRow className="hover:bg-transparent border-none">
                                        <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Nama</TableHead>
                                        <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Status</TableHead>
                                        <TableHead className="py-4 px-6 text-right"></TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {academicYears.map((y) => (
                                        <TableRow key={y.id} className="group hover:bg-muted/20 border-primary/5">
                                            <TableCell className="py-4 px-6 font-bold text-foreground">{y.name}</TableCell>
                                            <TableCell className="py-4 px-6 text-sm">
                                                {y.isActive ?
                                                    <Badge className="rounded-full bg-emerald-50 text-emerald-700 border-none font-bold px-3">Aktif</Badge> :
                                                    <Badge variant="secondary" className="rounded-full bg-slate-100 text-slate-500 border-none font-bold px-3">Non-aktif</Badge>
                                                }
                                            </TableCell>
                                            <TableCell className="py-4 px-6 text-right">
                                                <SettingsTableActions id={y.id} type="academicYear" initialData={y} />
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </Card>

                        <Card className="border-none shadow-sm rounded-3xl overflow-hidden bg-white">
                            <CardHeader className="bg-muted/30 border-b border-primary/5 py-4">
                                <CardTitle className="text-lg">Daftar Semester</CardTitle>
                            </CardHeader>
                            <Table>
                                <TableHeader>
                                    <TableRow className="hover:bg-transparent border-none">
                                        <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Semester</TableHead>
                                        <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Tahun Ajaran</TableHead>
                                        <TableHead className="py-4 px-6 text-right">Status</TableHead>
                                        <TableHead className="py-4 px-6 text-right"></TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {semesters.map((s) => (
                                        <TableRow key={s.id} className="group hover:bg-muted/20 border-primary/5">
                                            <TableCell className="py-4 px-6 font-bold text-foreground">{s.name}</TableCell>
                                            <TableCell className="py-4 px-6 text-sm text-muted-foreground">{s.academicYear.name}</TableCell>
                                            <TableCell className="py-4 px-6 text-center">
                                                {s.isActive ?
                                                    <Badge className="rounded-full bg-emerald-50 text-emerald-700 border-none font-bold px-3">Aktif</Badge> :
                                                    <Badge variant="secondary" className="rounded-full bg-slate-100 text-slate-500 border-none font-bold px-3">Non-aktif</Badge>
                                                }
                                            </TableCell>
                                            <TableCell className="py-4 px-6 text-right">
                                                <SettingsTableActions id={s.id} type="semester" initialData={s} />
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </Card>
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
                                        <TableCell className="py-4 px-6 text-right font-medium text-primary hover:underline cursor-pointer">
                                            <SettingsTableActions
                                                id={c.id}
                                                type="class"
                                                initialData={c}
                                                propArgs={{ schoolLevels, majors }}
                                            />
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </Card>
                </TabsContent>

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
                            <Card className="border-none shadow-sm rounded-3xl overflow-hidden bg-white">
                                <CardHeader className="bg-muted/30 border-b border-primary/5">
                                    <CardTitle className="text-lg">Daftar Rombel Aktif</CardTitle>
                                </CardHeader>
                                <Table>
                                    <TableHeader>
                                        <TableRow className="hover:bg-transparent border-none">
                                            <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-left">Nama Rombel</TableHead>
                                            <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-left">Jurusan</TableHead>
                                            <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-left">Wali Kelas</TableHead>
                                            <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-left">Semester</TableHead>
                                            <TableHead className="py-4 px-6"></TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {rombels.map((r: any) => {
                                            const majorName = r.major?.name || "-"

                                            return (
                                                <TableRow key={r.id} className="group hover:bg-muted/20 border-primary/5">
                                                    <TableCell className="py-4 px-6 font-bold text-foreground">{r.name}</TableCell>
                                                    <TableCell className="py-4 px-6 text-sm font-medium text-muted-foreground">
                                                        {majorName === "-" ? <span className="opacity-50">-</span> : <Badge variant="outline" className="border-primary/20 text-primary">{majorName}</Badge>}
                                                    </TableCell>
                                                    <TableCell className="py-4 px-6 text-sm">
                                                        <div className="flex items-center gap-2">
                                                            <div className="w-8 h-8 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 font-bold text-[10px]">
                                                                {r.homeroomTeacher?.name?.split(' ').map((n: string) => n[0]).join('') || '-'}
                                                            </div>
                                                            {r.homeroomTeacher?.name || <span className="text-muted-foreground italic text-xs">Belum diatur</span>}
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="py-4 px-6">
                                                        <Badge variant="secondary" className="rounded-full bg-indigo-50 text-indigo-700 font-bold text-[10px] border-none px-3">
                                                            {r.semester.name}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell className="py-4 px-6 text-right">
                                                        <SettingsTableActions id={r.id} type="rombel" initialData={r} />
                                                    </TableCell>
                                                </TableRow>
                                            )
                                        })}
                                    </TableBody>
                                </Table>
                            </Card>
                        </div>
                    </div>
                </TabsContent>

                {/* --- Tingkat Content --- */}
                <TabsContent value="tingkat" className="mt-0 focus-visible:ring-0">
                    <Card className="border-none shadow-sm rounded-3xl overflow-hidden bg-white">
                        <CardHeader className="bg-muted/30 border-b border-primary/5 py-4">
                            <CardTitle className="text-lg">Struktur Tingkatan Sekolah</CardTitle>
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
                                            <SettingsTableActions id={l.id} type="schoolLevel" initialData={l} />
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </Card>
                </TabsContent>

            </Tabs>
        </div>
    )
}

function TabItem({ value, icon: Icon, label }: { value: string, icon: any, label: string }) {
    return (
        <TabsTrigger
            value={value}
            className="rounded-xl px-4 py-2.5 data-[state=active]:bg-primary data-[state=active]:text-white font-bold transition-all flex items-center gap-2 group whitespace-nowrap"
        >
            <Icon size={16} className="group-data-[state=active]:text-white text-muted-foreground" />
            {label}
        </TabsTrigger>
    )
}
