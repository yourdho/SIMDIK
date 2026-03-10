"use client"

import React, { useState, useRef } from "react"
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
import { createStudent, updateStudent } from "@/app/dashboard/students/actions"
import { StudentSchema } from "@/lib/schemas"
import { Plus } from "lucide-react"
import { toast } from "sonner"

import {
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { StudentAvatar } from "@/components/students/StudentAvatar"

export function StudentForm({
    rombels,
    academicYears,
    student,
    children,
    isReadOnly = false
}: {
    rombels: any[],
    academicYears: any[],
    student?: any,
    children?: React.ReactNode,
    isReadOnly?: boolean
}) {
    const [open, setOpen] = useState(false)
    const [photoPreview, setPhotoPreview] = useState<string | null>(student?.photo || null)
    const fileInputRef = useRef<HTMLInputElement>(null)

    const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (file) {
            const reader = new FileReader()
            reader.onloadend = () => {
                const base64String = reader.result as string
                setPhotoPreview(base64String)
                form.setValue("photo", base64String)
            }
            reader.readAsDataURL(file)
        }
    }

    const form = useForm<z.infer<typeof StudentSchema>>({
        resolver: zodResolver(StudentSchema) as any,
        defaultValues: {
            name: student?.name || "",
            nis: student?.nis || "",
            nisn: student?.nisn || "",
            username: student?.user?.username || "",
            password: "",
            rombelId: student?.rombelId || "",
            academicYearId: student?.academicYearId || academicYears.find(y => y.isActive)?.id || "",
            gender: student?.gender || "LAKI_LAKI",
            pob: student?.pob || "",
            dob: student?.dob ? new Date(student.dob).toISOString().split('T')[0] : "" as any,
            religion: student?.religion || "ISLAM",
            nationality: student?.nationality || "WNI",
            address: student?.address || "",
            phone: student?.phone || "",
            email: student?.email || "",
            fatherName: student?.fatherName || "",
            motherName: student?.motherName || "",
            guardianName: student?.guardianName || "",
            parentJob: student?.parentJob || "",
            parentPhone: student?.parentPhone || "",
            parentAddress: student?.parentAddress || "",
            bloodType: student?.bloodType || "",
            healthHistory: student?.healthHistory || "",
            photo: student?.photo || "",
        },
    })

    const control = form.control as any

    async function onSubmit(values: z.infer<typeof StudentSchema>) {
        if (isReadOnly) return

        const res = student
            ? await updateStudent(student.id, values)
            : await createStudent(values)

        if (res?.error) {
            if (res.error.toLowerCase().includes("nis sudah terdaftar")) {
                form.setError("nis", { message: res.error })
            } else {
                toast.error(res.error)
            }
        } else {
            toast.success(student ? "Data siswa diperbarui" : "Siswa berhasil ditambahkan")
            setOpen(false)
            if (!student) form.reset()
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {children || (
                    <Button className="rounded-xl h-10 px-6 bg-primary hover:bg-primary/90 shadow-sm font-bold">
                        <Plus className="mr-2 h-4 w-4" /> Tambah Siswa
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent className="sm:max-w-xl md:max-w-2xl rounded-2xl p-0 overflow-hidden gap-0 bg-white max-h-[92vh] flex flex-col">
                <DialogHeader className="p-6 bg-slate-50 border-b relative z-20">
                    <DialogTitle className="text-xl font-black">
                        {isReadOnly ? `Detail Siswa: ${student?.name}` : (student ? `Edit Siswa: ${student.name}` : "Tambah Siswa Baru")}
                    </DialogTitle>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col flex-1 overflow-hidden">
                        <div className="p-6 overflow-y-auto flex-1 bg-white">
                            <Tabs defaultValue="pribadi" className="w-full">
                                <TabsList className="grid w-full grid-cols-3 mb-6 rounded-xl h-11 bg-slate-100/50 p-1 border border-slate-200">
                                    <TabsTrigger value="pribadi" className="rounded-lg font-bold data-[state=active]:bg-white data-[state=active]:shadow-sm data-[state=active]:text-primary">Identitas</TabsTrigger>
                                    <TabsTrigger value="keluarga" className="rounded-lg font-bold data-[state=active]:bg-white data-[state=active]:shadow-sm data-[state=active]:text-primary">Keluarga</TabsTrigger>
                                    <TabsTrigger value="lainnya" className="rounded-lg font-bold data-[state=active]:bg-white data-[state=active]:shadow-sm data-[state=active]:text-primary">Lainnya</TabsTrigger>
                                </TabsList>

                                <TabsContent value="pribadi" className="space-y-4 focus-visible:outline-none">
                                    <div className="flex flex-col md:flex-row gap-6">
                                        <div className="flex flex-col items-center gap-4 w-full md:w-1/3 p-4 bg-white rounded-2xl border border-slate-200 shadow-sm transition-all duration-300 hover:shadow-md h-fit self-start md:sticky md:top-0 relative z-10">
                                            <div className="relative group">
                                                <StudentAvatar
                                                    name={form.watch("name") || "Student"}
                                                    nis={form.watch("nis") || ""}
                                                    className="justify-center"
                                                    avatarClassName="h-32 w-32 border-4 border-white shadow-xl rounded-2xl"
                                                    src={photoPreview}
                                                    showDetails={false}
                                                />
                                                <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl flex items-center justify-center pointer-events-none">
                                                    <Plus className="text-white h-8 w-8 drop-shadow-md" />
                                                </div>
                                            </div>
                                            <div className="text-center space-y-1">
                                                <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Foto Siswa</p>
                                                <p className="text-[9px] text-slate-400 italic">Max 2MB, JPG/PNG</p>
                                            </div>
                                            {!isReadOnly && (
                                                <>
                                                    <input
                                                        type="file"
                                                        ref={fileInputRef}
                                                        className="hidden"
                                                        accept="image/*"
                                                        onChange={handlePhotoChange}
                                                    />
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="sm"
                                                        className="rounded-lg text-xs font-bold w-full border-slate-200 hover:bg-slate-50 transition-colors"
                                                        onClick={() => fileInputRef.current?.click()}
                                                    >
                                                        {photoPreview ? "Ganti Foto" : "Unggah Foto"}
                                                    </Button>
                                                </>
                                            )}
                                        </div>
                                        <div className="flex-1 space-y-4">
                                            <FormField
                                                control={control}
                                                name="name"
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel className="font-bold">Nama Lengkap</FormLabel>
                                                        <FormControl>
                                                            <Input placeholder="Budi Santoso" className="rounded-xl h-11" {...field} value={field.value || ""} disabled={isReadOnly} />
                                                        </FormControl>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />
                                            <FormField
                                                control={control}
                                                name="nis"
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel className="font-bold">NIS</FormLabel>
                                                        <FormControl>
                                                            <Input placeholder="123456" className="rounded-xl h-11" {...field} value={field.value || ""} disabled={isReadOnly} />
                                                        </FormControl>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />
                                            <FormField
                                                control={control}
                                                name="nisn"
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel className="font-bold">NISN</FormLabel>
                                                        <FormControl>
                                                            <Input placeholder="0012345678" className="rounded-xl h-11" {...field} value={field.value || ""} disabled={isReadOnly} />
                                                        </FormControl>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />

                                            {/* Credentials Section */}
                                            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-4 my-2">
                                                <div className="flex items-center gap-2 mb-2">
                                                    <div className="h-6 w-6 rounded-md bg-indigo-100 text-indigo-600 flex items-center justify-center">
                                                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                                                    </div>
                                                    <h4 className="text-sm font-black text-slate-700">Akses Pengguna</h4>
                                                </div>
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                    <FormField
                                                        control={control}
                                                        name="username"
                                                        render={({ field }) => (
                                                            <FormItem>
                                                                <FormLabel className="font-bold text-xs text-slate-500">Username <span className="text-muted-foreground/50 font-normal">(Opsional)</span></FormLabel>
                                                                <FormControl>
                                                                    <Input placeholder="Default: NIS" className="rounded-xl h-11 bg-white" {...field} value={field.value || ""} disabled={isReadOnly} />
                                                                </FormControl>
                                                                <FormMessage />
                                                            </FormItem>
                                                        )}
                                                    />
                                                    <FormField
                                                        control={control}
                                                        name="password"
                                                        render={({ field }) => (
                                                            <FormItem>
                                                                <FormLabel className="font-bold text-xs text-slate-500">Password {(student && !isReadOnly) ? 'Baru' : ''} <span className="text-muted-foreground/50 font-normal">(Opsional)</span></FormLabel>
                                                                <FormControl>
                                                                    <Input type="password" placeholder={student ? "Biarkan kosong..." : "Default: password123"} className="rounded-xl h-11 bg-white" {...field} value={field.value || ""} disabled={isReadOnly} />
                                                                </FormControl>
                                                                <FormMessage />
                                                            </FormItem>
                                                        )}
                                                    />
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-2 gap-4">
                                                <FormField
                                                    control={control}
                                                    name="gender"
                                                    render={({ field }) => (
                                                        <FormItem>
                                                            <FormLabel className="font-bold">Jenis Kelamin</FormLabel>
                                                            <Select onValueChange={field.onChange} defaultValue={field.value || undefined} disabled={isReadOnly}>
                                                                <FormControl>
                                                                    <SelectTrigger className="rounded-xl h-11">
                                                                        <SelectValue placeholder="Pilih Jenis Kelamin" />
                                                                    </SelectTrigger>
                                                                </FormControl>
                                                                <SelectContent className="rounded-xl">
                                                                    <SelectItem value="LAKI_LAKI">Laki-laki</SelectItem>
                                                                    <SelectItem value="PEREMPUAN">Perempuan</SelectItem>
                                                                </SelectContent>
                                                            </Select>
                                                            <FormMessage />
                                                        </FormItem>
                                                    )}
                                                />
                                                <FormField
                                                    control={control}
                                                    name="religion"
                                                    render={({ field }) => (
                                                        <FormItem>
                                                            <FormLabel className="font-bold">Agama</FormLabel>
                                                            <Select onValueChange={field.onChange} defaultValue={field.value || undefined} disabled={isReadOnly}>
                                                                <FormControl>
                                                                    <SelectTrigger className="rounded-xl h-11">
                                                                        <SelectValue placeholder="Pilih Agama" />
                                                                    </SelectTrigger>
                                                                </FormControl>
                                                                <SelectContent className="rounded-xl">
                                                                    <SelectItem value="ISLAM">Islam</SelectItem>
                                                                    <SelectItem value="KRISTEN">Kristen</SelectItem>
                                                                    <SelectItem value="KATOLIK">Katolik</SelectItem>
                                                                    <SelectItem value="HINDU">Hindu</SelectItem>
                                                                    <SelectItem value="BUDHA">Budha</SelectItem>
                                                                    <SelectItem value="KONGHUCU">Konghucu</SelectItem>
                                                                </SelectContent>
                                                            </Select>
                                                            <FormMessage />
                                                        </FormItem>
                                                    )}
                                                />
                                            </div>

                                            <div className="grid grid-cols-2 gap-4">
                                                <FormField
                                                    control={control}
                                                    name="pob"
                                                    render={({ field }) => (
                                                        <FormItem>
                                                            <FormLabel className="font-bold">Tempat Lahir</FormLabel>
                                                            <FormControl>
                                                                <Input placeholder="Jakarta" className="rounded-xl h-11" {...field} value={field.value || ""} disabled={isReadOnly} />
                                                            </FormControl>
                                                            <FormMessage />
                                                        </FormItem>
                                                    )}
                                                />
                                                <FormField
                                                    control={control}
                                                    name="dob"
                                                    render={({ field }) => (
                                                        <FormItem>
                                                            <FormLabel className="font-bold">Tanggal Lahir</FormLabel>
                                                            <FormControl>
                                                                <Input type="date" className="rounded-xl h-11" {...field} value={field.value as any || ""} disabled={isReadOnly} />
                                                            </FormControl>
                                                            <FormMessage />
                                                        </FormItem>
                                                    )}
                                                />
                                            </div>

                                            <div className="grid grid-cols-2 gap-4">
                                                <FormField
                                                    control={control}
                                                    name="phone"
                                                    render={({ field }) => (
                                                        <FormItem>
                                                            <FormLabel className="font-bold">Nomor Telepon</FormLabel>
                                                            <FormControl>
                                                                <Input placeholder="0812345678" className="rounded-xl h-11" {...field} value={field.value || ""} disabled={isReadOnly} />
                                                            </FormControl>
                                                            <FormMessage />
                                                        </FormItem>
                                                    )}
                                                />
                                                <FormField
                                                    control={control}
                                                    name="email"
                                                    render={({ field }) => (
                                                        <FormItem>
                                                            <FormLabel className="font-bold">Email</FormLabel>
                                                            <FormControl>
                                                                <Input placeholder="siswa@sekolah.com" className="rounded-xl h-11" {...field} value={field.value || ""} disabled={isReadOnly} />
                                                            </FormControl>
                                                            <FormMessage />
                                                        </FormItem>
                                                    )}
                                                />
                                            </div>

                                            <FormField
                                                control={control}
                                                name="address"
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel className="font-bold">Alamat Lengkap</FormLabel>
                                                        <FormControl>
                                                            <Textarea
                                                                placeholder="Jl. Raya No. 123..."
                                                                className="rounded-xl min-h-[100px] resize-none"
                                                                {...field}
                                                                value={field.value || ""}
                                                                disabled={isReadOnly}
                                                            />
                                                        </FormControl>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />

                                            <div className="grid grid-cols-2 gap-4">
                                                <FormField
                                                    control={control}
                                                    name="rombelId"
                                                    render={({ field }) => (
                                                        <FormItem>
                                                            <FormLabel className="font-bold">Rombel</FormLabel>
                                                            <Select onValueChange={field.onChange} defaultValue={field.value || undefined} disabled={isReadOnly}>
                                                                <FormControl>
                                                                    <SelectTrigger className="rounded-xl h-11">
                                                                        <SelectValue placeholder="Pilih Rombel" />
                                                                    </SelectTrigger>
                                                                </FormControl>
                                                                <SelectContent className="rounded-xl">
                                                                    {rombels.map((r) => (
                                                                        <SelectItem key={r.id} value={r.id}>
                                                                            {r.name}
                                                                        </SelectItem>
                                                                    ))}
                                                                </SelectContent>
                                                            </Select>
                                                            <FormMessage />
                                                        </FormItem>
                                                    )}
                                                />
                                                <div className="flex flex-col justify-center p-3 rounded-xl bg-primary/5 border border-primary/10">
                                                    <p className="text-[10px] uppercase font-black text-primary/60 tracking-wider mb-1">Tahun Ajaran</p>
                                                    <p className="text-sm font-bold text-slate-700">
                                                        {academicYears.find(y => y.id === form.watch("academicYearId"))?.name || "Belum Ada"}
                                                        <span className="ml-2 text-[10px] text-emerald-600">(Aktif)</span>
                                                    </p>
                                                    {/* Hidden input to keep form submission working */}
                                                    <input type="hidden" {...form.register("academicYearId")} />
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </TabsContent>

                                <TabsContent value="keluarga" className="space-y-4 focus-visible:outline-none">
                                    <div className="flex flex-col md:flex-row gap-6">
                                        <div className="hidden md:block w-1/3" />
                                        <div className="flex-1 space-y-4">
                                            <div className="grid grid-cols-2 gap-4">
                                                <FormField
                                                    control={control}
                                                    name="fatherName"
                                                    render={({ field }) => (
                                                        <FormItem>
                                                            <FormLabel className="font-bold">Nama Ayah</FormLabel>
                                                            <FormControl>
                                                                <Input placeholder="Nama Ayah" className="rounded-xl h-11" {...field} value={field.value || ""} disabled={isReadOnly} />
                                                            </FormControl>
                                                            <FormMessage />
                                                        </FormItem>
                                                    )}
                                                />
                                                <FormField
                                                    control={control}
                                                    name="motherName"
                                                    render={({ field }) => (
                                                        <FormItem>
                                                            <FormLabel className="font-bold">Nama Ibu</FormLabel>
                                                            <FormControl>
                                                                <Input placeholder="Nama Ibu" className="rounded-xl h-11" {...field} value={field.value || ""} disabled={isReadOnly} />
                                                            </FormControl>
                                                            <FormMessage />
                                                        </FormItem>
                                                    )}
                                                />
                                            </div>
                                            <FormField
                                                control={control}
                                                name="guardianName"
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel className="font-bold">Nama Wali (Opsional)</FormLabel>
                                                        <FormControl>
                                                            <Input placeholder="Nama Wali" className="rounded-xl h-11" {...field} value={field.value || ""} disabled={isReadOnly} />
                                                        </FormControl>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />
                                            <div className="grid grid-cols-2 gap-4">
                                                <FormField
                                                    control={control}
                                                    name="parentJob"
                                                    render={({ field }) => (
                                                        <FormItem>
                                                            <FormLabel className="font-bold">Pekerjaan Orang Tua</FormLabel>
                                                            <FormControl>
                                                                <Input placeholder="Pekerjaan" className="rounded-xl h-11" {...field} value={field.value || ""} disabled={isReadOnly} />
                                                            </FormControl>
                                                            <FormMessage />
                                                        </FormItem>
                                                    )}
                                                />
                                                <FormField
                                                    control={control}
                                                    name="parentPhone"
                                                    render={({ field }) => (
                                                        <FormItem>
                                                            <FormLabel className="font-bold">Nomor Telepon Orang Tua</FormLabel>
                                                            <FormControl>
                                                                <Input placeholder="0812345678" className="rounded-xl h-11" {...field} value={field.value || ""} disabled={isReadOnly} />
                                                            </FormControl>
                                                            <FormMessage />
                                                        </FormItem>
                                                    )}
                                                />
                                            </div>
                                            <FormField
                                                control={control}
                                                name="parentAddress"
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel className="font-bold">Alamat Orang Tua</FormLabel>
                                                        <FormControl>
                                                            <Textarea placeholder="Alamat orang tua..." className="rounded-xl min-h-[80px]" {...field} value={field.value || ""} disabled={isReadOnly} />
                                                        </FormControl>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />
                                        </div>
                                    </div>
                                </TabsContent>

                                <TabsContent value="lainnya" className="space-y-4 focus-visible:outline-none">
                                    <div className="flex flex-col md:flex-row gap-6">
                                        <div className="hidden md:block w-1/3" />
                                        <div className="flex-1 space-y-4">
                                            <div className="grid grid-cols-2 gap-4">
                                                <FormField
                                                    control={control}
                                                    name="nationality"
                                                    render={({ field }) => (
                                                        <FormItem>
                                                            <FormLabel className="font-bold">Kewarganegaraan</FormLabel>
                                                            <FormControl>
                                                                <Input placeholder="WNI" className="rounded-xl h-11" {...field} value={field.value || "WNI"} disabled={isReadOnly} />
                                                            </FormControl>
                                                            <FormMessage />
                                                        </FormItem>
                                                    )}
                                                />
                                                <FormField
                                                    control={control}
                                                    name="bloodType"
                                                    render={({ field }) => (
                                                        <FormItem>
                                                            <FormLabel className="font-bold">Golongan Darah</FormLabel>
                                                            <Select onValueChange={field.onChange} defaultValue={field.value || ""} disabled={isReadOnly}>
                                                                <FormControl>
                                                                    <SelectTrigger className="rounded-xl h-11">
                                                                        <SelectValue placeholder="Pilih Golongan Darah" />
                                                                    </SelectTrigger>
                                                                </FormControl>
                                                                <SelectContent className="rounded-xl">
                                                                    <SelectItem value="A">A</SelectItem>
                                                                    <SelectItem value="B">B</SelectItem>
                                                                    <SelectItem value="AB">AB</SelectItem>
                                                                    <SelectItem value="O">O</SelectItem>
                                                                </SelectContent>
                                                            </Select>
                                                            <FormMessage />
                                                        </FormItem>
                                                    )}
                                                />
                                            </div>
                                            <FormField
                                                control={control}
                                                name="healthHistory"
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel className="font-bold">Riwayat Kesehatan (Opsional)</FormLabel>
                                                        <FormControl>
                                                            <Textarea placeholder="Catatan riwayat kesehatan..." className="rounded-xl min-h-[100px]" {...field} value={field.value || ""} disabled={isReadOnly} />
                                                        </FormControl>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />
                                        </div>
                                    </div>
                                </TabsContent>
                            </Tabs>
                        </div>

                        {!isReadOnly ? (
                            <div className="p-6 border-t bg-slate-50 flex items-center justify-end gap-3 z-10">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setOpen(false)}
                                    className="rounded-xl h-11 px-6 font-bold border-slate-200 hover:bg-white"
                                >
                                    Batal
                                </Button>
                                <Button type="submit" className="rounded-xl h-11 px-8 font-black shadow-lg shadow-primary/20 bg-primary hover:bg-primary/90">
                                    {student ? "Simpan Perubahan" : "Tambah Siswa Baru"}
                                </Button>
                            </div>
                        ) : (
                            <div className="p-6 border-t bg-slate-50 flex items-center justify-end gap-3 z-10">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setOpen(false)}
                                    className="rounded-xl h-11 px-8 font-black text-slate-600 border-slate-200 hover:bg-white"
                                >
                                    Tutup Detail
                                </Button>
                            </div>
                        )}
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
