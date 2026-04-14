"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { Button } from "@/components/ui/button"
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { updateAttendanceTimeSettings } from "./actions"
import { toast } from "sonner"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Clock } from "lucide-react"

export function AttendanceTimeForm({ initialData }: { initialData: any }) {
    const [isLoading, setIsLoading] = useState(false)

    const form = useForm({
        defaultValues: {
            studentCheckInTime: initialData?.studentCheckInTime || "07:00",
            studentLateTime: initialData?.studentLateTime || "07:15",
            studentCheckOutTime: initialData?.studentCheckOutTime || "15:00",
            teacherCheckInTime: initialData?.teacherCheckInTime || "06:45",
            teacherLateTime: initialData?.teacherLateTime || "07:00",
            teacherCheckOutTime: initialData?.teacherCheckOutTime || "15:30",
        },
    })

    async function onSubmit(values: any) {
        setIsLoading(true)
        const formData = new FormData()
        Object.keys(values).forEach(key => {
            formData.append(key, values[key])
        })

        const result = await updateAttendanceTimeSettings(formData)

        if (result.error) {
            toast.error(result.error)
        } else {
            toast.success("Pengaturan jam absensi berhasil disimpan")
        }
        setIsLoading(false)
    }

    return (
        <Card className="border-none shadow-sm bg-white/50 backdrop-blur-xl">
            <CardHeader className="border-b bg-white/50 rounded-t-xl px-6 py-5">
                <CardTitle className="text-xl font-bold flex items-center gap-2">
                    <Clock className="w-5 h-5 text-primary" />
                    Pengaturan Jam Absensi
                </CardTitle>
                <CardDescription className="text-sm font-medium text-slate-500">
                    Atur jam masuk, jam telat, dan jam keluar untuk siswa dan guru/staff.
                </CardDescription>
            </CardHeader>
            <CardContent className="p-6">
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                        
                        {/* Section Siswa */}
                        <div>
                            <div className="mb-4">
                                <h3 className="text-lg font-bold text-slate-800">Siswa</h3>
                                <div className="h-1 w-10 bg-primary/20 rounded-full mt-1"></div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                <FormField
                                    control={form.control}
                                    name="studentCheckInTime"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className="text-xs font-bold text-slate-500 uppercase tracking-wider">Jam Masuk</FormLabel>
                                            <FormControl>
                                                <Input type="time" {...field} className="h-12 rounded-xl bg-slate-50 border-slate-200 font-medium" />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="studentLateTime"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className="text-xs font-bold text-slate-500 uppercase tracking-wider">Batas Telat</FormLabel>
                                            <FormControl>
                                                <Input type="time" {...field} className="h-12 rounded-xl bg-slate-50 border-slate-200 font-medium" />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="studentCheckOutTime"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className="text-xs font-bold text-slate-500 uppercase tracking-wider">Jam Keluar (Pulang)</FormLabel>
                                            <FormControl>
                                                <Input type="time" {...field} className="h-12 rounded-xl bg-slate-50 border-slate-200 font-medium" />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
                        </div>

                        {/* Section Guru/Staff */}
                        <div>
                            <div className="mb-4">
                                <h3 className="text-lg font-bold text-slate-800">Guru & Staff</h3>
                                <div className="h-1 w-10 bg-purple-500/20 rounded-full mt-1"></div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                <FormField
                                    control={form.control}
                                    name="teacherCheckInTime"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className="text-xs font-bold text-slate-500 uppercase tracking-wider">Jam Masuk</FormLabel>
                                            <FormControl>
                                                <Input type="time" {...field} className="h-12 rounded-xl bg-slate-50 border-slate-200 font-medium" />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="teacherLateTime"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className="text-xs font-bold text-slate-500 uppercase tracking-wider">Batas Telat</FormLabel>
                                            <FormControl>
                                                <Input type="time" {...field} className="h-12 rounded-xl bg-slate-50 border-slate-200 font-medium" />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="teacherCheckOutTime"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className="text-xs font-bold text-slate-500 uppercase tracking-wider">Jam Keluar (Pulang)</FormLabel>
                                            <FormControl>
                                                <Input type="time" {...field} className="h-12 rounded-xl bg-slate-50 border-slate-200 font-medium" />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
                        </div>

                        <div className="flex justify-end pt-4 border-t border-slate-100">
                            <Button
                                type="submit"
                                disabled={isLoading}
                                className="h-12 px-8 rounded-xl font-bold bg-primary hover:bg-primary/90 text-white shadow-lg shadow-primary/20"
                            >
                                {isLoading ? "Menyimpan..." : "Simpan Pengaturan"}
                            </Button>
                        </div>
                    </form>
                </Form>
            </CardContent>
        </Card>
    )
}
