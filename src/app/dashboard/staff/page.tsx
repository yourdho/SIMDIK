import { getStaff, getRoles, getTeachers } from "./actions"
import { StaffForm } from "./StaffForm"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import {
    Users,
    ShieldCheck,
    UserCog,
    Mail,
    Search,
    Calendar,
    MoreVertical,
    GraduationCap
} from "lucide-react"
import { format } from "date-fns"
import { id } from "date-fns/locale"
import { Button } from "@/components/ui/button"
import { DeleteStaffButton } from "./DeleteStaffButton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Metadata } from "next"

export const metadata: Metadata = {
    title: "Kepegawaian",
}

export default async function StaffPage() {
    const [staffList, teacherList, roles] = await Promise.all([
        getStaff(),
        getTeachers(),
        getRoles()
    ])

    const stats = [
        {
            title: "Total Pegawai",
            value: staffList.length,
            icon: Users,
            color: "text-primary",
            bg: "bg-primary/5"
        },
        {
            title: "Administrator",
            value: staffList.filter((s: any) => s.role.name.includes("ADMIN")).length,
            icon: ShieldCheck,
            color: "text-emerald-600",
            bg: "bg-emerald-50"
        },
        {
            title: "Tenaga Pengajar",
            value: teacherList.length,
            icon: UserCog,
            color: "text-amber-600",
            bg: "bg-amber-50"
        }
    ]

    return (
        <div className="space-y-8 max-w-[1600px] mx-auto animate-in fade-in duration-700 pb-10">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
                        <Users className="text-primary h-8 w-8" />
                        Kepegawaian & Staff
                    </h1>
                    <p className="text-sm text-muted-foreground mt-1 font-medium">
                        Pusat manajemen akun pengguna dan basis data guru.
                    </p>
                </div>
                <StaffForm roles={roles} />
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {stats.map((stat, i) => (
                    <Card key={i} className="border-none shadow-sm rounded-3xl overflow-hidden bg-white">
                        <CardContent className="p-6">
                            <div className="flex items-center gap-4">
                                <div className={`p-4 rounded-2xl ${stat.bg} ${stat.color}`}>
                                    <stat.icon size={28} />
                                </div>
                                <div>
                                    <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">{stat.title}</p>
                                    <h3 className="text-2xl font-black mt-1 text-foreground">{stat.value}</h3>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            <Tabs defaultValue="users" className="w-full">
                <div className="bg-white p-2 rounded-2xl shadow-sm border border-primary/5 flex items-center mb-8 inline-flex">
                    <TabsList className="bg-transparent gap-2 h-auto p-0 flex-nowrap">
                        <TabsTrigger
                            value="users"
                            className="rounded-xl px-4 py-2.5 data-[state=active]:bg-primary data-[state=active]:text-white font-bold transition-all flex items-center gap-2 group"
                        >
                            <Users size={16} />
                            Akun Pengguna
                        </TabsTrigger>
                        <TabsTrigger
                            value="teachers"
                            className="rounded-xl px-4 py-2.5 data-[state=active]:bg-primary data-[state=active]:text-white font-bold transition-all flex items-center gap-2 group"
                        >
                            <GraduationCap size={16} />
                            Basis Data Guru
                        </TabsTrigger>
                    </TabsList>
                </div>

                {/* Users Tab */}
                <TabsContent value="users" className="mt-0 focus-visible:ring-0">
                    <Card className="border-none shadow-sm rounded-3xl overflow-hidden bg-white">
                        <CardHeader className="bg-muted/30 border-b border-primary/5 flex flex-row items-center justify-between pb-4 space-y-0">
                            <CardTitle className="text-lg flex items-center gap-2">
                                <UserCog className="text-primary h-5 w-5" />
                                Daftar Akun
                            </CardTitle>
                            <div className="flex items-center gap-4">
                                <div className="relative hidden sm:block">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                    <input
                                        placeholder="Cari nama atau username..."
                                        className="pl-10 pr-4 py-2 rounded-full bg-slate-50 border-none shadow-sm text-sm focus:ring-2 focus:ring-primary/20 outline-none w-64"
                                    />
                                </div>
                                <Badge variant="secondary" className="bg-primary/10 text-primary border-none font-bold">
                                    {staffList.length} User
                                </Badge>
                            </div>
                        </CardHeader>
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow className="hover:bg-transparent border-none">
                                        <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Informasi Pegawai</TableHead>
                                        <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-center">Username</TableHead>
                                        <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-center">Jabatan / Role</TableHead>
                                        <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-center">Tgl Terdaftar</TableHead>
                                        <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-right">Opsi</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {staffList.map((staff: any) => (
                                        <TableRow key={staff.id} className="group hover:bg-muted/20 border-primary/5 transition-colors">
                                            <TableCell className="py-4 px-6">
                                                <div className="flex items-center gap-3">
                                                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                                                        {staff.name.charAt(0)}
                                                    </div>
                                                    <div>
                                                        <p className="font-bold text-sm text-foreground">{staff.name}</p>
                                                        <div className="flex items-center gap-2">
                                                            <span className="text-[11px] text-muted-foreground font-medium">{staff.username}@school.id</span>
                                                            {staff.teacher && (
                                                                <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 h-4 text-[9px] border-none font-black leading-none px-1.5">GURU</Badge>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell className="py-4 px-6 text-center">
                                                <code className="bg-muted px-2 py-1 rounded-md text-xs font-mono">{staff.username}</code>
                                            </TableCell>
                                            <TableCell className="py-4 px-6 text-center">
                                                <Badge
                                                    variant="outline"
                                                    className={`rounded-full border-none font-bold px-3 py-1 ${staff.role.name.includes("ADMIN") ? "bg-rose-100 text-rose-700" :
                                                        staff.role.name === "GURU" ? "bg-amber-100 text-amber-700" :
                                                            "bg-blue-100 text-blue-700"
                                                        }`}
                                                >
                                                    {staff.role.name}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="py-4 px-6 text-center text-muted-foreground text-sm">
                                                <div className="flex flex-col items-center">
                                                    <span className="font-medium text-foreground">{format(staff.createdAt, "dd MMM yyyy", { locale: id })}</span>
                                                    <span className="text-[10px] opacity-70">Jam {format(staff.createdAt, "HH:mm")}</span>
                                                </div>
                                            </TableCell>
                                            <TableCell className="py-4 px-6 text-right">
                                                <div className="flex justify-end gap-1">
                                                    <StaffForm roles={roles} staff={staff} />
                                                    <DeleteStaffButton id={staff.id} name={staff.name} />
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                    {staffList.length === 0 && (
                                        <TableRow>
                                            <TableCell colSpan={5} className="py-20 text-center text-muted-foreground italic">
                                                Belum ada data staff tercatat.
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                    </Card>
                </TabsContent>

                {/* Teachers Tab */}
                <TabsContent value="teachers" className="mt-0 focus-visible:ring-0">
                    <Card className="border-none shadow-sm rounded-3xl overflow-hidden bg-white">
                        <CardHeader className="bg-muted/30 border-b border-primary/5 flex flex-row items-center justify-between pb-4 space-y-0">
                            <CardTitle className="text-lg flex items-center gap-2">
                                <GraduationCap className="text-primary h-5 w-5" />
                                Basis Data Guru
                            </CardTitle>
                            <Badge variant="secondary" className="bg-primary/10 text-primary border-none font-bold">
                                {teacherList.length} Guru
                            </Badge>
                        </CardHeader>
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow className="hover:bg-transparent border-none">
                                        <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Informasi Guru</TableHead>
                                        <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-center">NIP</TableHead>
                                        <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-center">No. Telepon</TableHead>
                                        <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-center">Status Akun</TableHead>
                                        <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-right">Opsi</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {teacherList.map((t: any) => (
                                        <TableRow key={t.id} className="group hover:bg-muted/20 border-primary/5 transition-colors">
                                            <TableCell className="py-4 px-6">
                                                <div className="flex items-center gap-3">
                                                    <div className="h-10 w-10 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 font-bold">
                                                        {t.name.charAt(0)}
                                                    </div>
                                                    <div>
                                                        <p className="font-bold text-sm text-foreground">{t.name}</p>
                                                        <p className="text-[10px] text-muted-foreground">{t.address || "Alamat belum diisi"}</p>
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell className="py-4 px-6 text-center">
                                                <code className="bg-muted px-2 py-1 rounded-md text-xs font-mono">{t.nip || "-"}</code>
                                            </TableCell>
                                            <TableCell className="py-4 px-6 text-center text-sm text-muted-foreground">
                                                {t.phone || "-"}
                                            </TableCell>
                                            <TableCell className="py-4 px-6 text-center">
                                                {t.user ? (
                                                    <Badge variant="secondary" className="bg-emerald-50 text-emerald-700 font-bold rounded-full border-none px-3">
                                                        Aktif: {t.user.username}
                                                    </Badge>
                                                ) : (
                                                    <Badge variant="outline" className="text-muted-foreground font-medium rounded-full px-3">
                                                        Tanpa Akun
                                                    </Badge>
                                                )}
                                            </TableCell>
                                            <TableCell className="py-4 px-6 text-right">
                                                <Button variant="ghost" size="icon" className="rounded-full hover:bg-primary/10 hover:text-primary">
                                                    <MoreVertical size={16} />
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                    {teacherList.length === 0 && (
                                        <TableRow>
                                            <TableCell colSpan={5} className="py-20 text-center text-muted-foreground italic">
                                                Belum ada data guru tercatat.
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    )
}
