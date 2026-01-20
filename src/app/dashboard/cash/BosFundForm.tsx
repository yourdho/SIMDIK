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
import { createBosFund } from "./actions"
import { BosFundSchema } from "@/lib/schemas"
import { Plus, Calendar as CalendarIcon } from "lucide-react"
import { toast } from "sonner"
import { format } from "date-fns"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"

type BosFundFormValues = z.infer<typeof BosFundSchema>

export function BosFundForm({ academicYears }: { academicYears: any[] }) {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)

    const form = useForm<BosFundFormValues>({
        resolver: zodResolver(BosFundSchema),
        defaultValues: {
            amount: 0,
            stage: "",
            academicYearId: "",
            description: ""
        },
    })

    async function onSubmit(values: BosFundFormValues) {
        setLoading(true)
        try {
            const res = await createBosFund(values)
            if (res.success) {
                toast.success("Dana BOS berhasil dicatat")
                setOpen(false)
                form.reset()
            } else {
                toast.error(res.error || "Gagal mencatat dana BOS")
            }
        } catch (error) {
            toast.error("Terjadi kesalahan")
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button className="rounded-full px-6 bg-primary hover:bg-primary/90 shadow-lg transition-all active:scale-95">
                    <Plus className="mr-2 h-4 w-4" /> Catat Dana BOS
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px] rounded-3xl border-none shadow-2xl">
                <DialogHeader>
                    <DialogTitle className="text-2xl font-bold text-center">Dana BOS Masuk</DialogTitle>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
                        <FormField
                            control={form.control}
                            name="amount"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="font-bold text-xs uppercase tracking-wider text-muted-foreground">Jumlah Dana (Rp)</FormLabel>
                                    <FormControl>
                                        <Input
                                            type="number"
                                            placeholder="0"
                                            className="rounded-2xl h-12 bg-muted/30 border-none focus-visible:ring-primary/20 text-lg font-bold"
                                            {...field}
                                            onChange={(e) => field.onChange(Number(e.target.value))}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="receivedDate"
                            render={({ field }) => (
                                <FormItem className="flex flex-col">
                                    <FormLabel className="font-bold text-xs uppercase tracking-wider text-muted-foreground">Tanggal Terima</FormLabel>
                                    <Popover>
                                        <PopoverTrigger asChild>
                                            <FormControl>
                                                <Button
                                                    variant={"outline"}
                                                    className={cn(
                                                        "w-full h-12 rounded-2xl bg-muted/30 border-none pl-3 text-left font-normal",
                                                        !field.value && "text-muted-foreground"
                                                    )}
                                                >
                                                    {field.value ? (
                                                        format(field.value, "PPP")
                                                    ) : (
                                                        <span>Pilih tanggal</span>
                                                    )}
                                                    <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                                </Button>
                                            </FormControl>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-auto p-0 rounded-2xl border-none shadow-xl" align="start">
                                            <Calendar
                                                mode="single"
                                                selected={field.value}
                                                onSelect={field.onChange}
                                                disabled={(date) =>
                                                    date > new Date() || date < new Date("1900-01-01")
                                                }
                                                initialFocus
                                            />
                                        </PopoverContent>
                                    </Popover>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="stage"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="font-bold text-xs uppercase tracking-wider text-muted-foreground">Tahap</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl>
                                                <SelectTrigger className="rounded-2xl h-12 bg-muted/30 border-none">
                                                    <SelectValue placeholder="Pilih Tahap" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent className="rounded-2xl border-none shadow-lg">
                                                <SelectItem value="Tahap 1">Tahap 1</SelectItem>
                                                <SelectItem value="Tahap 2">Tahap 2</SelectItem>
                                                <SelectItem value="Tahap 3">Tahap 3</SelectItem>
                                                <SelectItem value="Tambahan">Tambahan</SelectItem>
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
                                        <FormLabel className="font-bold text-xs uppercase tracking-wider text-muted-foreground">Tahun Ajaran</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl>
                                                <SelectTrigger className="rounded-2xl h-12 bg-muted/30 border-none">
                                                    <SelectValue placeholder="Pilih TA" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent className="rounded-2xl border-none shadow-lg">
                                                {academicYears.map(ta => (
                                                    <SelectItem key={ta.id} value={ta.id}>{ta.name}</SelectItem>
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
                            name="description"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="font-bold text-xs uppercase tracking-wider text-muted-foreground">Keterangan (Opsional)</FormLabel>
                                    <FormControl>
                                        <Input placeholder="Catatan tambahan..." className="rounded-2xl h-12 bg-muted/30 border-none focus-visible:ring-primary/20" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <Button type="submit" disabled={loading} className="w-full rounded-2xl py-7 mt-4 bg-primary text-white font-bold text-lg shadow-primary/20 shadow-xl hover:shadow-primary/40 transition-all">
                            {loading ? "Menyimpan..." : "Simpan Data"}
                        </Button>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
