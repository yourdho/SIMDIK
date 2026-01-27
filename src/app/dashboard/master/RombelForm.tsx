"use client"

import { useState, useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { RombelSchema } from "@/lib/schemas"
import { createRombel } from "./actions"
import { Button } from "@/components/ui/button"
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { toast } from "sonner"
import { Loader2 } from "lucide-react"

export function RombelForm({
    classes,
    semesters,
    teachers,
    majors
}: {
    classes: any[],
    semesters: any[],
    teachers: any[],
    majors: any[]
}) {
    const [loading, setLoading] = useState(false)

    // Note: We need to update Zod schema for RombelSchema to include majorId if we want validation there.
    // Assuming we'll receive string for now or use "any" for values temporarily if schema mismatches.
    const form = useForm<any>({
        resolver: zodResolver(RombelSchema),
        defaultValues: {
            name: "",
            classId: "",
            semesterId: "",
            majorId: "",
            homeroomTeacherId: null,
        },
    })

    const classId = form.watch("classId")
    const semesterId = form.watch("semesterId")
    const majorId = form.watch("majorId")

    // Otomatis men-generate nama Rombel
    useEffect(() => {
        if (classId && semesterId) {
            const selectedClass = classes.find(c => c.id === classId)
            const selectedSemester = semesters.find(s => s.id === semesterId)
            const selectedMajor = majors.find(m => m.id === majorId)

            if (selectedClass && selectedSemester) {
                // Example: Kelas X - RPL - Ganjil (2024/2025)
                let name = `Kelas ${selectedClass.name}`
                if (selectedMajor) name += ` ${selectedMajor.code}`
                name += ` - ${selectedSemester.name} (${selectedSemester.academicYear.name})`

                form.setValue("name", name)
            }
        }
    }, [classId, semesterId, majorId, classes, semesters, majors, form])

    async function onSubmit(values: any) {
        setLoading(true)
        try {
            const res = await createRombel(values)
            if (res.success) {
                toast.success("Rombel berhasil dibuat")
                form.reset()
            }
        } catch (error) {
            toast.error("Gagal membuat Rombel")
        } finally {
            setLoading(false)
        }
    }

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 bg-white p-6 rounded-lg border shadow-sm">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                        control={form.control}
                        name="classId"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Pilih Kelas</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                    <FormControl>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Pilih kelas" />
                                        </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                        {classes.map(c => (
                                            <SelectItem key={c.id} value={c.id}>
                                                {c.name} ({c.schoolLevel.name})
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
                        name="majorId"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Pilih Jurusan</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                    <FormControl>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Pilih jurusan" />
                                        </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                        {majors?.map(m => (
                                            <SelectItem key={m.id} value={m.id}>
                                                {m.name} ({m.code})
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
                        name="semesterId"
                        render={({ field }) => (
                            <FormItem className="col-span-1 md:col-span-2">
                                <FormLabel>Pilih Semester</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                    <FormControl>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Pilih semester" />
                                        </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                        {semesters.map(s => (
                                            <SelectItem key={s.id} value={s.id}>
                                                {s.name} - {s.academicYear.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                </div>

                <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Nama Rombel (Otomatis)</FormLabel>
                            <FormControl>
                                <Input {...field} readOnly className="bg-gray-50 font-medium" />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <FormField
                    control={form.control}
                    name="homeroomTeacherId"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Wali Kelas (Opsional)</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value || undefined}>
                                <FormControl>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Pilih wali kelas" />
                                    </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                    {teachers.map(t => (
                                        <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <Button type="submit" disabled={loading} className="w-full">
                    {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Simpan Rombel
                </Button>
            </form>
        </Form>
    )
}
