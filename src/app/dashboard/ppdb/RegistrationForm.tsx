"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { PpdbSchema } from "@/lib/schemas"
import { createRegistration } from "./actions"
import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"
import { UserPlus, Loader2 } from "lucide-react"

export function RegistrationForm() {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)

    const form = useForm<z.infer<typeof PpdbSchema>>({
        resolver: zodResolver(PpdbSchema),
        defaultValues: {
            registrationNumber: `REG-${Date.now()}`,
            name: "",
            gender: "Laki-laki",
            status: "PENDING",
            email: "",
            phone: "",
            address: "",
            previousSchool: "",
            fatherName: "",
            motherName: "",
            parentPhone: "",
            note: ""
        }
    })

    async function onSubmit(values: z.infer<typeof PpdbSchema>) {
        setLoading(true)
        const res = await createRegistration(values)
        setLoading(false)

        if (res.error) {
            toast.error(res.error)
        } else {
            toast.success("Data pendaftaran berhasil disimpan")
            setOpen(false)
            form.reset({
                registrationNumber: `REG-${Date.now()}`,
                name: "",
                gender: "Laki-laki",
                status: "PENDING",
                email: "",
                phone: "",
                address: "",
                previousSchool: "",
                fatherName: "",
                motherName: "",
                parentPhone: "",
                note: ""
            })
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button className="rounded-xl shadow-lg shadow-primary/20 gap-2">
                    <UserPlus className="h-4 w-4" />
                    Tambah Pendaftar
                </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-[2rem]">
                <DialogHeader>
                    <DialogTitle className="text-2xl font-black">Pendaftaran Baru</DialogTitle>
                    <DialogDescription>
                        Isi formulir pendaftaran peserta didik baru di bawah ini.
                    </DialogDescription>
                </DialogHeader>

                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 py-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="registrationNumber"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="font-bold">Nomor Registrasi</FormLabel>
                                        <FormControl>
                                            <Input {...field} readOnly className="bg-slate-50 font-mono" />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="name"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="font-bold">Nama Lengkap</FormLabel>
                                        <FormControl>
                                            <Input placeholder="Nama calon siswa" {...field} />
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
                                        <FormLabel className="font-bold">Jenis Kelamin</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value || undefined}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Pilih jenis kelamin" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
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
                                name="phone"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="font-bold">No. HP / WA</FormLabel>
                                        <FormControl>
                                            <Input placeholder="0812..." {...field} value={field.value || ""} />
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
                                    <FormLabel className="font-bold">Alamat</FormLabel>
                                    <FormControl>
                                        <Textarea placeholder="Alamat lengkap" {...field} value={field.value || ""} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="previousSchool"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="font-bold">Asal Sekolah</FormLabel>
                                        <FormControl>
                                            <Input placeholder="SMP/MTs Asal" {...field} value={field.value || ""} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="parentPhone"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="font-bold">No. HP Orang Tua</FormLabel>
                                        <FormControl>
                                            <Input placeholder="0812..." {...field} value={field.value || ""} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <DialogFooter>
                            <Button type="submit" disabled={loading} className="w-full md:w-auto rounded-xl px-8">
                                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Simpan Pendaftaran
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
