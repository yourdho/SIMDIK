"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import {
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from "@/components/ui/tabs"
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { format } from "date-fns"
import { id as localeId } from "date-fns/locale"
import { createStaff, updateStaff } from "./actions"
import { UserSchema } from "@/lib/schemas"
import { Plus, UserPlus, Pencil, Eye, EyeOff, CalendarIcon, Briefcase, UserCircle, CreditCard } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

type StaffFormValues = z.infer<typeof UserSchema>

interface StaffFormProps {
    roles: any[]
    jabatans: any[]
    availableUsers?: any[]
    staff?: any // For edit mode
    defaultDomain?: string
}

export function StaffForm({ roles, jabatans, availableUsers = [], staff, defaultDomain = "@sekolah.id" }: StaffFormProps) {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)
    const [showPassword, setShowPassword] = useState(false)
    const [userMode, setUserMode] = useState<"none" | "create" | "link">(
        staff?.userId ? "link" : "none"
    )
    const [localDomain, setLocalDomain] = useState(defaultDomain)

    const userOptions = [...availableUsers]
    if (staff?.user && !userOptions.find(u => u.id === staff.userId)) {
        userOptions.unshift({
            ...staff.user,
            name: staff.user.name || staff.name
        })
    }

    const isEdit = !!staff

    const form = useForm<StaffFormValues>({
        resolver: zodResolver(UserSchema),
        defaultValues: {
            username: staff?.user?.username || "",
            password: "",
            name: staff?.name || "",
            roleId: staff?.user?.roleId || "",
            jabatanId: staff?.jabatanId || "",
            nip: staff?.nip || "",
            nik: staff?.nik || "",
            gender: staff?.gender || "",
            pob: staff?.pob || "",
            dob: staff?.dob ? new Date(staff.dob) : undefined,
            religion: staff?.religion || "",
            nationality: staff?.nationality || "WNI",
            phone: staff?.phone || "",
            address: staff?.address || "",
            maritalStatus: staff?.maritalStatus || "",
            existingUserId: staff?.userId || "",
        },
    })

    async function onSubmit(values: StaffFormValues) {
        setLoading(true)
        try {
            const submissionData = { ...values }
            if (userMode === "none") {
                submissionData.username = null
                submissionData.password = null
                submissionData.existingUserId = null
                submissionData.roleId = null
            } else if (userMode === "link") {
                // Keep username, roleId, password if they were edited
                // existingUserId is already in submissionData
                if (!submissionData.username) submissionData.username = null
                if (!submissionData.password) submissionData.password = null // Skip password if empty
            } else if (userMode === "create") {
                submissionData.existingUserId = null
            }

            const res = isEdit
                ? await updateStaff(staff.id, submissionData)
                : await createStaff(submissionData)

            if (res.success) {
                toast.success(isEdit ? "Data staff diperbarui" : "Staff berhasil ditambahkan")
                setOpen(false)
                if (!isEdit) form.reset()
            } else {
                toast.error(res.error || "Terjadi kesalahan")
            }
        } catch (error) {
            toast.error("Terjadi kesalahan sistem")
        } finally {
            setLoading(false)
        }
    }

    const renderUsernameField = (field: any, bgClass: string = "bg-muted/30") => {
        const value = field.value || "";
        const hasAt = value.includes('@');
        const prefix = hasAt ? value.substring(0, value.lastIndexOf('@')) : value;
        const currentDomain = hasAt ? value.substring(value.lastIndexOf('@')) : localDomain;

        return (
            <FormItem>
                <FormLabel className="text-[10px] font-bold uppercase text-muted-foreground">Username / Email</FormLabel>
                <FormControl>
                    <div className="flex gap-2">
                        <Input 
                            placeholder="username" 
                            className={cn(`rounded-xl h-11 border-none px-4 shadow-sm flex-1`, bgClass)} 
                            value={prefix}
                            onChange={(e) => {
                                const newPrefix = e.target.value;
                                if (!newPrefix) field.onChange("");
                                else field.onChange(newPrefix + currentDomain);
                            }}
                        />
                        <Input 
                            placeholder="@domain.com" 
                            className={cn(`rounded-xl h-11 border-none px-4 shadow-sm w-[140px]`, bgClass)} 
                            value={currentDomain}
                            onChange={(e) => {
                                let newDomain = e.target.value;
                                if (newDomain && !newDomain.startsWith('@')) newDomain = '@' + newDomain;
                                setLocalDomain(newDomain);
                                if (prefix) field.onChange(prefix + newDomain);
                            }}
                        />
                    </div>
                </FormControl>
                <FormMessage />
            </FormItem>
        )
    }

    return (
        <Dialog open={open} onOpenChange={(v) => {
            setOpen(v)
            if (!v && !isEdit) form.reset()
        }}>
            <DialogTrigger asChild>
                {isEdit ? (
                    <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full hover:bg-primary/10 hover:text-primary">
                        <Pencil className="h-4 w-4" />
                    </Button>
                ) : (
                    <Button className="rounded-full px-6 bg-primary hover:bg-primary/90 shadow-lg transition-all active:scale-95">
                        <Plus className="mr-2 h-4 w-4" /> Tambah Staff
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent className="sm:max-w-[700px] rounded-3xl border-none shadow-2xl p-0 overflow-hidden">
                <div className="bg-primary/5 p-6 border-b border-primary/10">
                    <DialogHeader>
                        <DialogTitle className="text-2xl font-black flex items-center gap-3">
                            <div className="h-10 w-10 rounded-2xl bg-primary text-white flex items-center justify-center shadow-lg shadow-primary/20">
                                {isEdit ? <Pencil size={20} /> : <UserPlus size={20} />}
                            </div>
                            {isEdit ? "Edit Data Staff" : "Tambah Staff Baru"}
                        </DialogTitle>
                    </DialogHeader>
                </div>

                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-0">
                        <Tabs defaultValue="ktp" className="w-full">
                            <TabsList className="w-full justify-start rounded-none bg-transparent border-b h-14 px-6 gap-6">
                                <TabsTrigger value="ktp" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary border-transparent rounded-none h-full font-bold px-0 text-sm">
                                    Biodata (KTP)
                                </TabsTrigger>
                                <TabsTrigger value="job" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary border-transparent rounded-none h-full font-bold px-0 text-sm">
                                    Akun & Jabatan
                                </TabsTrigger>
                            </TabsList>

                            <div className="p-8 max-h-[60vh] overflow-y-auto">
                                <TabsContent value="ktp" className="space-y-6 mt-0">
                                    <div className="grid grid-cols-2 gap-6">
                                        <FormField
                                            control={form.control}
                                            name="name"
                                            render={({ field }) => (
                                                <FormItem className="col-span-2">
                                                    <FormLabel className="font-bold text-[10px] uppercase text-muted-foreground tracking-widest">Nama Lengkap (Sesuai KTP)</FormLabel>
                                                    <FormControl>
                                                        <Input placeholder="Contoh: Asep Saepudin, S.Pd" className="rounded-xl h-11 bg-muted/30 border-none px-4" {...field} />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />

                                        <FormField
                                            control={form.control}
                                            name="nik"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel className="font-bold text-[10px] uppercase text-muted-foreground tracking-widest">NIK (No. KTP)</FormLabel>
                                                    <FormControl>
                                                        <Input placeholder="16 digit NIK" className="rounded-xl h-11 bg-muted/30 border-none px-4" {...field} value={field.value || ""} />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />

                                        <FormField
                                            control={form.control}
                                            name="gender"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel className="font-bold text-[10px] uppercase text-muted-foreground tracking-widest">Jenis Kelamin</FormLabel>
                                                    <Select onValueChange={field.onChange} value={field.value || undefined}>
                                                        <FormControl>
                                                            <SelectTrigger className="rounded-xl h-11 bg-muted/30 border-none px-4">
                                                                <SelectValue placeholder="Pilih Gender" />
                                                            </SelectTrigger>
                                                        </FormControl>
                                                        <SelectContent className="rounded-xl border-none shadow-xl">
                                                            <SelectItem value="Laki-laki">Laki-laki</SelectItem>
                                                            <SelectItem value="Perempuan">Perempuan</SelectItem>
                                                        </SelectContent>
                                                    </Select>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />

                                        <FormField
                                            control={form.control}
                                            name="pob"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel className="font-bold text-[10px] uppercase text-muted-foreground tracking-widest">Tempat Lahir</FormLabel>
                                                    <FormControl>
                                                        <Input placeholder="Kota Lahir" className="rounded-xl h-11 bg-muted/30 border-none px-4" {...field} value={field.value || ""} />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />

                                        <FormField
                                            control={form.control}
                                            name="dob"
                                            render={({ field }) => (
                                                <FormItem className="flex flex-col">
                                                    <FormLabel className="font-bold text-[10px] uppercase text-muted-foreground tracking-widest">Tanggal Lahir</FormLabel>
                                                    <Popover>
                                                        <PopoverTrigger asChild>
                                                            <FormControl>
                                                                <Button
                                                                    variant={"outline"}
                                                                    className={cn(
                                                                        "w-full rounded-xl h-11 bg-muted/30 border-none font-normal text-left px-3",
                                                                        !field.value && "text-muted-foreground"
                                                                    )}
                                                                >
                                                                    {field.value ? (
                                                                        format(field.value, "PPP", { locale: localeId })
                                                                    ) : (
                                                                        <span>Pilih Tanggal</span>
                                                                    )}
                                                                    <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                                                </Button>
                                                            </FormControl>
                                                        </PopoverTrigger>
                                                        <PopoverContent className="w-auto p-0 border-none shadow-2xl rounded-2xl" align="start">
                                                            <Calendar
                                                                mode="single"
                                                                selected={field.value || undefined}
                                                                onSelect={field.onChange}
                                                                disabled={(date) =>
                                                                    date > new Date() || date < new Date("1900-01-01")
                                                                }
                                                                initialFocus
                                                                captionLayout="dropdown"
                                                                fromYear={1950}
                                                                toYear={new Date().getFullYear()}
                                                            />
                                                        </PopoverContent>
                                                    </Popover>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />

                                        <FormField
                                            control={form.control}
                                            name="religion"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel className="font-bold text-[10px] uppercase text-muted-foreground tracking-widest">Agama</FormLabel>
                                                    <Select onValueChange={field.onChange} value={field.value || undefined}>
                                                        <FormControl>
                                                            <SelectTrigger className="rounded-xl h-11 bg-muted/30 border-none px-4">
                                                                <SelectValue placeholder="Pilih Agama" />
                                                            </SelectTrigger>
                                                        </FormControl>
                                                        <SelectContent className="rounded-xl border-none shadow-xl">
                                                            <SelectItem value="Islam">Islam</SelectItem>
                                                            <SelectItem value="Kristen">Kristen</SelectItem>
                                                            <SelectItem value="Katolik">Katolik</SelectItem>
                                                            <SelectItem value="Hindu">Hindu</SelectItem>
                                                            <SelectItem value="Budha">Budha</SelectItem>
                                                            <SelectItem value="Khonghucu">Khonghucu</SelectItem>
                                                        </SelectContent>
                                                    </Select>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />

                                        <FormField
                                            control={form.control}
                                            name="maritalStatus"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel className="font-bold text-[10px] uppercase text-muted-foreground tracking-widest">Status Perkawinan</FormLabel>
                                                    <Select onValueChange={field.onChange} value={field.value || undefined}>
                                                        <FormControl>
                                                            <SelectTrigger className="rounded-xl h-11 bg-muted/30 border-none px-4">
                                                                <SelectValue placeholder="Pilih Status" />
                                                            </SelectTrigger>
                                                        </FormControl>
                                                        <SelectContent className="rounded-xl border-none shadow-xl">
                                                            <SelectItem value="Belum Kawin">Belum Kawin</SelectItem>
                                                            <SelectItem value="Kawin">Kawin</SelectItem>
                                                            <SelectItem value="Cerai Hidup">Cerai Hidup</SelectItem>
                                                            <SelectItem value="Cerai Mati">Cerai Mati</SelectItem>
                                                        </SelectContent>
                                                    </Select>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />

                                        <FormField
                                            control={form.control}
                                            name="phone"
                                            render={({ field }) => (
                                                <FormItem className="col-span-2">
                                                    <FormLabel className="font-bold text-[10px] uppercase text-muted-foreground tracking-widest">No. WhatsApp / HP</FormLabel>
                                                    <FormControl>
                                                        <Input placeholder="Contoh: 081234567890" className="rounded-xl h-11 bg-muted/30 border-none px-4" {...field} value={field.value || ""} />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />

                                        <FormField
                                            control={form.control}
                                            name="address"
                                            render={({ field }) => (
                                                <FormItem className="col-span-2">
                                                    <FormLabel className="font-bold text-[10px] uppercase text-muted-foreground tracking-widest">Alamat Domisili</FormLabel>
                                                    <FormControl>
                                                        <Input placeholder="Alamat Lengkap" className="rounded-xl h-11 bg-muted/30 border-none px-4" {...field} value={field.value || ""} />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                    </div>
                                </TabsContent>

                                <TabsContent value="job" className="space-y-6 mt-0">
                                    <div className="grid grid-cols-2 gap-6">
                                        <FormField
                                            control={form.control}
                                            name="jabatanId"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel className="font-bold text-[10px] uppercase text-muted-foreground tracking-widest">Jabatan Struktural</FormLabel>
                                                    <Select onValueChange={field.onChange} value={field.value || undefined}>
                                                        <FormControl>
                                                            <SelectTrigger className="rounded-xl h-11 bg-muted/30 border-none shadow-sm px-4">
                                                                <div className="flex items-center gap-2">
                                                                    <Briefcase size={14} className="text-primary/60" />
                                                                    <SelectValue placeholder="Pilih Jabatan" />
                                                                </div>
                                                            </SelectTrigger>
                                                        </FormControl>
                                                        <SelectContent className="rounded-xl border-none shadow-xl">
                                                            {jabatans.map(j => (
                                                                <SelectItem key={j.id} value={j.id}>{j.name}</SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />

                                        <FormField
                                            control={form.control}
                                            name="nip"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel className="font-bold text-[10px] uppercase text-muted-foreground tracking-widest">NIP / Kode Pegawai</FormLabel>
                                                    <FormControl>
                                                        <Input placeholder="NIP (Opsional)" className="rounded-xl h-11 bg-muted/30 border-none px-4" {...field} value={field.value || ""} />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />

                                        <div className="col-span-2 space-y-4 pt-4 border-t border-dashed">
                                            <FormLabel className="font-black text-[11px] uppercase text-primary tracking-[0.2em] mb-2 block">Konfigurasi Akun Pengguna</FormLabel>
                                            
                                            <div className="flex gap-2 p-1 bg-muted/30 rounded-2xl">
                                                <Button 
                                                    type="button" 
                                                    variant={userMode === "none" ? "default" : "ghost"}
                                                    onClick={() => setUserMode("none")}
                                                    className="flex-1 rounded-xl h-10 text-xs font-bold"
                                                >
                                                    Tanpa Akun
                                                </Button>
                                                <Button 
                                                    type="button"
                                                    variant={userMode === "link" ? "default" : "ghost"}
                                                    onClick={() => setUserMode("link")}
                                                    className="flex-1 rounded-xl h-10 text-xs font-bold"
                                                >
                                                    Link User Ada
                                                </Button>
                                                <Button 
                                                    type="button"
                                                    variant={userMode === "create" ? "default" : "ghost"}
                                                    onClick={() => setUserMode("create")}
                                                    className="flex-1 rounded-xl h-10 text-xs font-bold"
                                                >
                                                    Buat Baru
                                                </Button>
                                            </div>

                                            {userMode === "link" && (
                                                <div className="space-y-4 animate-in fade-in slide-in-from-top-1">
                                                    <FormField
                                                        control={form.control}
                                                        name="existingUserId"
                                                        render={({ field }) => (
                                                            <FormItem>
                                                                <FormLabel className="text-[10px] font-bold uppercase text-muted-foreground">Pilih User Existing</FormLabel>
                                                                <Select 
                                                                    onValueChange={(val) => {
                                                                        field.onChange(val);
                                                                        const selectedUser = userOptions.find(u => u.id === val);
                                                                        if (selectedUser) {
                                                                            form.setValue("username", selectedUser.username);
                                                                            form.setValue("roleId", selectedUser.roleId);
                                                                        }
                                                                    }} 
                                                                    value={field.value || undefined}
                                                                >
                                                                    <FormControl>
                                                                        <SelectTrigger className="rounded-xl h-12 border-primary/20 bg-primary/5 px-4 text-left">
                                                                            <SelectValue placeholder="Pilih akun user yang tersedia" />
                                                                        </SelectTrigger>
                                                                    </FormControl>
                                                                    <SelectContent className="rounded-xl border-none shadow-2xl">
                                                                        {userOptions.length === 0 ? (
                                                                            <div className="p-4 text-center text-xs italic text-muted-foreground">Tidak ada user tersedia</div>
                                                                        ) : (
                                                                            userOptions.map((u: any) => (
                                                                                <SelectItem key={u.id} value={u.id}>
                                                                                    <div className="flex flex-col text-left">
                                                                                        <span className="font-bold">{u.name} {u.id === staff?.userId && " (Saat Ini)"}</span>
                                                                                        <span className="text-[10px] opacity-60">@{u.username} | {u.role?.name}</span>
                                                                                    </div>
                                                                                </SelectItem>
                                                                            ))
                                                                        )}
                                                                    </SelectContent>
                                                                </Select>
                                                                <FormMessage />
                                                            </FormItem>
                                                        )}
                                                    />

                                                    {form.watch("existingUserId") && (
                                                        <div className="grid grid-cols-2 gap-4 p-4 bg-primary/5 rounded-2xl border border-primary/10">
                                                            <div className="col-span-2">
                                                                <p className="text-[10px] font-black text-primary uppercase tracking-[0.2em] mb-2">Edit Akun Terpilih</p>
                                                            </div>
                                                            <FormField
                                                                control={form.control}
                                                                name="username"
                                                                render={({ field }) => renderUsernameField(field, "bg-white")}
                                                            />
                                                            <FormField
                                                                control={form.control}
                                                                name="roleId"
                                                                render={({ field }) => (
                                                                    <FormItem>
                                                                        <FormLabel className="text-[10px] font-bold uppercase text-muted-foreground">Role / Akses</FormLabel>
                                                                        <Select onValueChange={field.onChange} value={field.value || undefined}>
                                                                            <FormControl>
                                                                                <SelectTrigger className="rounded-xl h-11 bg-white border-none px-4 shadow-sm">
                                                                                    <SelectValue placeholder="Pilih Role" />
                                                                                </SelectTrigger>
                                                                            </FormControl>
                                                                            <SelectContent className="rounded-xl border-none shadow-xl">
                                                                                {roles.map(r => (
                                                                                    <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>
                                                                                ))}
                                                                            </SelectContent>
                                                                        </Select>
                                                                        <FormMessage />
                                                                    </FormItem>
                                                                )}
                                                            />
                                                            <FormField
                                                                control={form.control}
                                                                name="password"
                                                                render={({ field }) => (
                                                                    <FormItem className="col-span-2">
                                                                        <FormLabel className="text-[10px] font-bold uppercase text-muted-foreground">Password (Kosongkan jika tetap)</FormLabel>
                                                                        <FormControl>
                                                                            <div className="relative">
                                                                                <Input 
                                                                                    type={showPassword ? "text" : "password"} 
                                                                                    placeholder="••••••" 
                                                                                    className="rounded-xl h-11 bg-white border-none pr-10 px-4 shadow-sm" 
                                                                                    {...field} 
                                                                                    value={field.value || ""} 
                                                                                />
                                                                                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 opacity-50">
                                                                                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                                                                </button>
                                                                            </div>
                                                                        </FormControl>
                                                                        <FormMessage />
                                                                    </FormItem>
                                                                )}
                                                            />
                                                        </div>
                                                    )}
                                                </div>
                                            )}

                                            {userMode === "create" && (
                                                <div className="grid grid-cols-2 gap-4 animate-in fade-in slide-in-from-top-1">
                                                    <FormField
                                                        control={form.control}
                                                        name="username"
                                                        render={({ field }) => renderUsernameField(field, "bg-muted/30")}
                                                    />
                                                    <FormField
                                                        control={form.control}
                                                        name="roleId"
                                                        render={({ field }) => (
                                                            <FormItem>
                                                                <FormLabel className="text-[10px] font-bold uppercase text-muted-foreground">Role / Akses</FormLabel>
                                                                <Select onValueChange={field.onChange} value={field.value || undefined}>
                                                                    <FormControl>
                                                                        <SelectTrigger className="rounded-xl h-11 bg-muted/30 border-none px-4">
                                                                            <SelectValue placeholder="Pilih Role" />
                                                                        </SelectTrigger>
                                                                    </FormControl>
                                                                    <SelectContent className="rounded-xl border-none shadow-xl">
                                                                        {roles.map(r => (
                                                                            <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>
                                                                        ))}
                                                                    </SelectContent>
                                                                </Select>
                                                                <FormMessage />
                                                            </FormItem>
                                                        )}
                                                    />
                                                    <FormField
                                                        control={form.control}
                                                        name="password"
                                                        render={({ field }) => (
                                                            <FormItem className="col-span-2">
                                                                <FormLabel className="text-[10px] font-bold uppercase text-muted-foreground">Password</FormLabel>
                                                                <FormControl>
                                                                    <div className="relative">
                                                                        <Input 
                                                                            type={showPassword ? "text" : "password"} 
                                                                            placeholder="••••••" 
                                                                            className="rounded-xl h-11 bg-muted/30 border-none pr-10 px-4" 
                                                                            {...field} 
                                                                            value={field.value || ""} 
                                                                        />
                                                                        <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 opacity-50">
                                                                            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                                                        </button>
                                                                    </div>
                                                                </FormControl>
                                                                <FormMessage />
                                                            </FormItem>
                                                        )}
                                                    />
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </TabsContent>
                            </div>
                        </Tabs>

                        <div className="p-8 bg-muted/30 border-t flex items-center justify-end gap-3">
                            <Button variant="ghost" type="button" onClick={() => setOpen(false)} className="rounded-xl font-bold">Batal</Button>
                            <Button type="submit" disabled={loading} className="rounded-xl bg-primary text-white font-black px-10 shadow-lg shadow-primary/20">
                                {loading ? "Menyimpan..." : (isEdit ? "Simpan Perubahan" : "Konfirmasi Data")}
                            </Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
