import { Metadata } from "next"
import { getUsers, getRoles, getPermissions } from "./actions"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { 
    Users, 
    ShieldCheck, 
    Lock, 
    UserPlus, 
    ShieldPlus,
    Key,
    MoreVertical,
    CheckCircle2,
    ShieldAlert
} from "lucide-react"
import { 
    Table, 
    TableBody, 
    TableCell, 
    TableHead, 
    TableHeader, 
    TableRow 
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { 
    DropdownMenu, 
    DropdownMenuContent, 
    DropdownMenuItem, 
    DropdownMenuLabel, 
    DropdownMenuSeparator, 
    DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu"
import { UserForm } from "./UserForm"
import { RoleForm } from "./RoleForm"
import { PermissionForm } from "./PermissionForm"
import { RolePermissionManager } from "./RolePermissionManager"
import { UserTable } from "./UserTable"
import { SyncMenuButton } from "./SyncMenuButton"

export const metadata: Metadata = {
    title: "Manajemen Akses",
}

export const dynamic = 'force-dynamic'

export default async function AccessControlPage() {
    const [users, roles, permissions] = await Promise.all([
        getUsers(),
        getRoles(),
        getPermissions()
    ])

    return (
        <div className="space-y-8 max-w-[1600px] mx-auto pb-10 animate-in fade-in duration-700">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-1">
                    <h1 className="text-3xl font-black tracking-tight text-slate-900 flex items-center gap-3">
                        <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center border border-primary/20 shadow-sm">
                            <ShieldCheck className="h-6 w-6 text-primary outline-none" />
                        </div>
                        Manajemen Akses
                    </h1>
                    <p className="text-sm text-slate-500 font-medium ml-1">
                        Kelola pengguna, peran, dan izin akses sistem secara terpusat.
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <SyncMenuButton />
                </div>
            </div>

            <Tabs defaultValue="users" className="w-full">
                <div className="bg-white p-2 rounded-2xl shadow-sm border border-slate-200/60 mb-8 inline-flex items-center">
                    <TabsList className="bg-transparent gap-1">
                        <TabsTrigger value="users" className="rounded-xl px-5 py-2.5 data-[state=active]:bg-primary data-[state=active]:text-white font-bold transition-all flex items-center gap-2">
                            <Users size={16} /> Pengguna
                        </TabsTrigger>
                        <TabsTrigger value="roles" className="rounded-xl px-5 py-2.5 data-[state=active]:bg-primary data-[state=active]:text-white font-bold transition-all flex items-center gap-2">
                            <Lock size={16} /> Peran & Hak Akses
                        </TabsTrigger>
                        <TabsTrigger value="permissions" className="rounded-xl px-5 py-2.5 data-[state=active]:bg-primary data-[state=active]:text-white font-bold transition-all flex items-center gap-2">
                            <Key size={16} /> Daftar Permission
                        </TabsTrigger>
                    </TabsList>
                </div>

                <TabsContent value="users" className="mt-0 outline-none">
                    <div className="space-y-6">
                        <Card className="border-none shadow-xl shadow-slate-200/50 rounded-[2rem] overflow-hidden bg-white ring-1 ring-slate-200/60">
                            <CardHeader className="flex flex-row items-center justify-between bg-slate-50/50 border-b border-slate-100 py-6 px-8">
                                <div className="space-y-1">
                                    <CardTitle className="text-xl font-bold">Daftar Pengguna</CardTitle>
                                    <CardDescription>Total {users.length} pengguna terdaftar</CardDescription>
                                </div>
                                <UserForm roles={roles} />
                            </CardHeader>
                            <UserTable users={users} roles={roles} />
                        </Card>
                    </div>
                </TabsContent>

                <TabsContent value="roles" className="mt-0 outline-none">
                   {/* Roles Table */}
                   <div className="grid grid-cols-1 lg:grid-cols-1 gap-6">
                        <Card className="border-none shadow-xl shadow-slate-200/50 rounded-[2rem] overflow-hidden bg-white ring-1 ring-slate-200/60">
                            <CardHeader className="flex flex-row items-center justify-between bg-slate-50/50 border-b border-slate-100 py-6 px-8">
                                <div className="space-y-1">
                                    <CardTitle className="text-xl font-bold">Daftar Peran (Roles)</CardTitle>
                                    <CardDescription>Atur hak akses berdasarkan kelompok peran.</CardDescription>
                                </div>
                                <RoleForm />
                            </CardHeader>
                            <div className="overflow-x-auto">
                                <Table>
                                    <TableHeader className="bg-slate-50 border-none">
                                        <TableRow className="hover:bg-transparent border-none">
                                            <TableHead className="py-4 px-8 font-black text-slate-500 uppercase text-[10px] tracking-widest">Nama Role</TableHead>
                                            <TableHead className="py-4 px-8 font-black text-slate-500 uppercase text-[10px] tracking-widest">Deskripsi</TableHead>
                                            <TableHead className="py-4 px-8 font-black text-slate-500 uppercase text-[10px] tracking-widest text-center">Izin Akses</TableHead>
                                            <TableHead className="py-4 px-8 font-black text-slate-500 uppercase text-[10px] tracking-widest text-center">User</TableHead>
                                            <TableHead className="py-4 px-8 text-right"></TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {roles.map((role: any) => (
                                            <TableRow key={role.id} className="group hover:bg-slate-50/80 border-slate-100">
                                                <TableCell className="py-5 px-8 font-bold text-slate-900 uppercase tracking-tight">{role.name}</TableCell>
                                                <TableCell className="py-5 px-8 text-sm text-slate-500 font-medium">{role.description || "-"}</TableCell>
                                                <TableCell className="py-5 px-8 text-center">
                                                    <Badge variant="secondary" className="bg-slate-100 text-slate-600 border-none font-bold">
                                                        {role.permission.length} Izin
                                                    </Badge>
                                                </TableCell>
                                                <TableCell className="py-5 px-8 text-center font-bold text-slate-600">
                                                    {role._count.user}
                                                </TableCell>
                                                <TableCell className="py-5 px-8 text-right">
                                                    <RolePermissionManager 
                                                        role={role} 
                                                        permissions={permissions} 
                                                    />
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                        </Card>
                   </div>
                </TabsContent>

                <TabsContent value="permissions" className="mt-0 outline-none">
                    <Card className="border-none shadow-xl shadow-slate-200/50 rounded-[2rem] overflow-hidden bg-white ring-1 ring-slate-200/60">
                        <CardHeader className="flex flex-row items-center justify-between bg-slate-50/50 border-b border-slate-100 py-6 px-8">
                            <div className="space-y-1">
                                <CardTitle className="text-xl font-bold">Daftar Izin (Permissions)</CardTitle>
                                <CardDescription>Daftar semua kunci akses yang tersedia dalam sistem.</CardDescription>
                            </div>
                            <PermissionForm />
                        </CardHeader>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-1 p-8">
                            {permissions.map((perm) => (
                                <div key={perm.id} className="flex items-start gap-4 p-4 rounded-2xl hover:bg-slate-50 transition-all border border-transparent hover:border-slate-100 group">
                                    <div className="h-10 w-10 flex-shrink-0 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                                        <CheckCircle2 size={18} />
                                    </div>
                                    <div className="space-y-0.5">
                                        <h4 className="text-sm font-bold text-slate-900 uppercase tracking-tight">{perm.name}</h4>
                                        <p className="text-xs text-slate-400 line-clamp-2">{perm.description || "Tidak ada deskripsi."}</p>
                                    </div>
                                </div>
                            ))}
                            {permissions.length === 0 && (
                                <div className="col-span-full py-20 text-center">
                                    <div className="h-16 w-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                                        <ShieldAlert className="h-8 w-8 text-slate-300" />
                                    </div>
                                    <h3 className="font-bold text-slate-900">Belum ada permission</h3>
                                    <p className="text-sm text-slate-400 max-w-xs mx-auto mt-1">Gunakan tombol tambah untuk membuat kunci akses baru bagi sistem.</p>
                                </div>
                            )}
                        </div>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    )
}
