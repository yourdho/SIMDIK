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
import { createStaff, updateStaff } from "./actions"
import { UserSchema } from "@/lib/schemas"
import { Plus, UserPlus, Pencil, Eye, EyeOff } from "lucide-react"
import { toast } from "sonner"

type StaffFormValues = z.infer<typeof UserSchema>

interface StaffFormProps {
    roles: any[]
    staff?: any // For edit mode
}

export function StaffForm({ roles, staff }: StaffFormProps) {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)
    const [showPassword, setShowPassword] = useState(false)

    const isEdit = !!staff

    const form = useForm<StaffFormValues>({
        resolver: zodResolver(UserSchema),
        defaultValues: {
            username: staff?.username || "",
            password: "",
            name: staff?.name || "",
            roleId: staff?.roleId || "",
            nip: staff?.teacher?.nip || "",
            phone: staff?.teacher?.phone || "",
            address: staff?.teacher?.address || "",
        },
    })

    async function onSubmit(values: StaffFormValues) {
        setLoading(true)
        try {
            const res = isEdit
                ? await updateStaff(staff.id, values)
                : await createStaff(values)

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
                        <UserPlus className="mr-2 h-4 w-4" /> Tambah Staff
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px] rounded-3xl border-none shadow-2xl">
                <DialogHeader>
                    <DialogTitle className="text-2xl font-bold text-center">
                        {isEdit ? "Edit Data Staff" : "Tambah Staff Baru"}
                    </DialogTitle>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
                        <FormField
                            control={form.control}
                            name="name"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="font-bold text-xs uppercase tracking-wider text-muted-foreground">Nama Lengkap</FormLabel>
                                    <FormControl>
                                        <Input
                                            placeholder="Masukkan nama lengkap"
                                            className="rounded-2xl h-12 bg-muted/30 border-none focus-visible:ring-primary/20"
                                            {...field}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="username"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="font-bold text-xs uppercase tracking-wider text-muted-foreground">Username</FormLabel>
                                    <FormControl>
                                        <Input
                                            placeholder="Masukkan username"
                                            className="rounded-2xl h-12 bg-muted/30 border-none focus-visible:ring-primary/20"
                                            {...field}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="password"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="font-bold text-xs uppercase tracking-wider text-muted-foreground">
                                        Password {isEdit && "(Kosongkan jika tidak diubah)"}
                                    </FormLabel>
                                    <FormControl>
                                        <div className="relative">
                                            <Input
                                                type={showPassword ? "text" : "password"}
                                                placeholder={isEdit ? "••••••" : "Masukkan password"}
                                                className="rounded-2xl h-12 bg-muted/30 border-none focus-visible:ring-primary/20 pr-10"
                                                {...field}
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowPassword(!showPassword)}
                                                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                            >
                                                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                            </button>
                                        </div>
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="roleId"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="font-bold text-xs uppercase tracking-wider text-muted-foreground">Hak Akses (Role)</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                            <SelectTrigger className="rounded-2xl h-12 bg-muted/30 border-none">
                                                <SelectValue placeholder="Pilih Role" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent className="rounded-2xl border-none shadow-lg">
                                            {roles.map(role => (
                                                <SelectItem key={role.id} value={role.id}>{role.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        {/* Teacher Specific Fields */}
                        {roles.find(r => r.id === form.watch("roleId"))?.name === "GURU" && (
                            <div className="space-y-4 pt-2 border-t border-dashed">
                                <p className="text-[10px] font-black text-primary uppercase tracking-widest">Data Tambahan Guru</p>
                                <div className="grid grid-cols-2 gap-4">
                                    <FormField
                                        control={form.control}
                                        name="nip"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="font-bold text-[10px] uppercase text-muted-foreground">NIP</FormLabel>
                                                <FormControl>
                                                    <Input placeholder="NIP Guru" className="rounded-xl bg-muted/20 border-none h-10" {...field} value={field.value || ""} />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="phone"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="font-bold text-[10px] uppercase text-muted-foreground">No. HP</FormLabel>
                                                <FormControl>
                                                    <Input placeholder="08..." className="rounded-xl bg-muted/20 border-none h-10" {...field} value={field.value || ""} />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                                <FormField
                                    control={form.control}
                                    name="address"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className="font-bold text-[10px] uppercase text-muted-foreground">Alamat</FormLabel>
                                            <FormControl>
                                                <Input placeholder="Alamat Lengkap" className="rounded-xl bg-muted/20 border-none h-10" {...field} value={field.value || ""} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
                        )}

                        <Button type="submit" disabled={loading} className="w-full rounded-2xl py-7 mt-4 bg-primary text-white font-bold text-lg shadow-primary/20 shadow-xl hover:shadow-primary/40 transition-all">
                            {loading ? "Menyimpan..." : (isEdit ? "Simpan Perubahan" : "Tambah Staff")}
                        </Button>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
