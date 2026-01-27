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
import { createStudent } from "./actions"
import { StudentSchema } from "@/lib/schemas"
import { Plus } from "lucide-react"
import { toast } from "sonner"

export function StudentForm({
    rombels,
    academicYears,
    children
}: {
    rombels: any[],
    academicYears: any[],
    children?: React.ReactNode
}) {
    const [open, setOpen] = useState(false)

    const form = useForm<z.infer<typeof StudentSchema>>({
        resolver: zodResolver(StudentSchema),
        defaultValues: {
            name: "",
            nis: "",
            rombelId: "",
            academicYearId: academicYears.find(y => y.isActive)?.id || ""
        },
    })

    async function onSubmit(values: z.infer<typeof StudentSchema>) {
        const res = await createStudent(values)
        if (res?.error) {
            form.setError("nis", { message: res.error })
        } else {
            toast.success("Siswa berhasil ditambahkan")
            setOpen(false)
            form.reset()
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {children || (
                    <Button className="rounded-full px-6 bg-primary hover:bg-primary/90 shadow-md">
                        <Plus className="mr-2 h-4 w-4" /> Tambah
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Tambah Siswa Baru</DialogTitle>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="name"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Nama Lengkap</FormLabel>
                                    <FormControl>
                                        <Input placeholder="Budi Santoso" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="nis"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>NIS</FormLabel>
                                    <FormControl>
                                        <Input placeholder="123456" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="rombelId"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Rombel</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                            <SelectTrigger className="w-full">
                                                <SelectValue placeholder="Pilih Rombel" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {rombels.map((r) => (
                                                <SelectItem key={r.id} value={r.id}>
                                                    {r.name} - {r.semester.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="academicYearId"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Tahun Ajaran</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                            <SelectTrigger className="w-full">
                                                <SelectValue placeholder="Pilih Tahun" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {academicYears.map((y) => (
                                                <SelectItem key={y.id} value={y.id}>
                                                    {y.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <Button type="submit" className="w-full rounded-xl py-6">Simpan Siswa</Button>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
