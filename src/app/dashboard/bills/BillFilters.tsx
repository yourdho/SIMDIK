"use client"

import { useEffect, useState } from "react"
import { Search } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useRouter, useSearchParams, usePathname } from "next/navigation"

interface BillFiltersProps {
    rombels: any[]
    semesters: any[]
    teachers: any[]
    isStudent?: boolean
}

export function BillFilters({ rombels, semesters, teachers, isStudent }: BillFiltersProps) {
    const router = useRouter()
    const pathname = usePathname()
    const searchParams = useSearchParams()

    const initialSearch = searchParams.get("search") || ""
    const [searchTerm, setSearchTerm] = useState(initialSearch)

    // Debounce Search
    useEffect(() => {
        const handler = setTimeout(() => {
            if (searchTerm !== initialSearch) {
                updateUrl({ search: searchTerm })
            }
        }, 500)
        return () => clearTimeout(handler)
    }, [searchTerm, initialSearch])

    const updateUrl = (updates: Record<string, string>) => {
        const params = new URLSearchParams(searchParams.toString())
        Object.entries(updates).forEach(([key, value]) => {
            if (value && value !== 'all') {
                params.set(key, value)
            } else {
                params.delete(key)
            }
        })
        params.set("page", "1")
        router.push(`${pathname}?${params.toString()}`)
    }

    return (
        <div className="bg-white p-5 rounded-2xl shadow-md border border-border/40">
            <div className="flex flex-col lg:flex-row items-end gap-4 w-full">
                {/* Search */}
                <div className="w-full lg:flex-1 space-y-1.5">
                    <label className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground ml-1">Cari Tagihan</label>
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Cari nama siswa, NIS, atau judul..."
                            className="pl-10 h-10 rounded-xl border-border/50 bg-white hover:border-primary/30 transition-colors shadow-none focus-visible:ring-primary/20"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>

                {!isStudent && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-row items-end gap-3 w-full lg:w-auto">
                        {/* Status */}
                        <div className="space-y-1.5 w-full lg:w-auto">
                            <label className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground ml-1">Status</label>
                            <Select
                                value={searchParams.get("status") || "all"}
                                onValueChange={(v) => updateUrl({ status: v })}
                            >
                                <SelectTrigger className="w-full lg:w-[130px] h-11 lg:h-10 rounded-xl border-border/50 bg-white hover:border-primary/30 transition-colors shadow-none">
                                    <SelectValue placeholder="Semua Status" />
                                </SelectTrigger>
                                <SelectContent className="rounded-xl shadow-xl">
                                    <SelectItem value="all">Semua Status</SelectItem>
                                    <SelectItem value="PAID">Lunas</SelectItem>
                                    <SelectItem value="UNPAID">Belum Lunas</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Jatuh Tempo */}
                        <div className="space-y-1.5 w-full lg:w-auto">
                            <label className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground ml-1">Jatuh Tempo</label>
                            <Select
                                value={searchParams.get("dueFilter") || "all"}
                                onValueChange={(v) => updateUrl({ dueFilter: v })}
                            >
                                <SelectTrigger className="w-full lg:w-[150px] h-11 lg:h-10 rounded-xl border-border/50 bg-white hover:border-primary/30 transition-colors shadow-none">
                                    <SelectValue placeholder="Semua" />
                                </SelectTrigger>
                                <SelectContent className="rounded-xl shadow-xl">
                                    <SelectItem value="all">Semua</SelectItem>
                                    <SelectItem value="overdue">Sudah Lewat</SelectItem>
                                    <SelectItem value="today">Hari Ini</SelectItem>
                                    <SelectItem value="this_week">Minggu Ini</SelectItem>
                                    <SelectItem value="this_month">Bulan Ini</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Semester */}
                        <div className="space-y-1.5 w-full lg:w-auto">
                            <label className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground ml-1">Semester</label>
                            <Select
                                value={searchParams.get("semesterId") || "all"}
                                onValueChange={(v) => updateUrl({ semesterId: v })}
                            >
                                <SelectTrigger className="w-full lg:w-[140px] h-11 lg:h-10 rounded-xl border-border/50 bg-white hover:border-primary/30 transition-colors shadow-none">
                                    <SelectValue placeholder="Semua Semester" />
                                </SelectTrigger>
                                <SelectContent className="rounded-xl shadow-xl">
                                    <SelectItem value="all">Semua Semester</SelectItem>
                                    {semesters.map((s) => (
                                        <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Rombel */}
                        <div className="space-y-1.5 w-full lg:w-auto">
                            <label className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground ml-1">Rombel</label>
                            <Select
                                value={searchParams.get("rombelId") || "all"}
                                onValueChange={(v) => updateUrl({ rombelId: v })}
                            >
                                <SelectTrigger className="w-full lg:w-[160px] h-11 lg:h-10 rounded-xl border-border/50 bg-white hover:border-primary/30 transition-colors shadow-none">
                                    <SelectValue placeholder="Semua Rombel" />
                                </SelectTrigger>
                                <SelectContent className="rounded-xl shadow-xl">
                                    <SelectItem value="all">Semua Rombel</SelectItem>
                                    {rombels.map((r) => (
                                        <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Wali Kelas */}
                        <div className="space-y-1.5 w-full lg:w-auto">
                            <label className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground ml-1">Wali Kelas</label>
                            <Select
                                value={searchParams.get("teacherId") || "all"}
                                onValueChange={(v) => updateUrl({ teacherId: v })}
                            >
                                <SelectTrigger className="w-full lg:w-[160px] h-11 lg:h-10 rounded-xl border-border/50 bg-white hover:border-primary/30 transition-colors shadow-none">
                                    <SelectValue placeholder="Semua Wali" />
                                </SelectTrigger>
                                <SelectContent className="rounded-xl shadow-xl">
                                    <SelectItem value="all">Semua Wali</SelectItem>
                                    {teachers.map((t) => (
                                        <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Pagination Size */}
                        <div className="space-y-1.5 w-full lg:w-auto">
                            <label className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground ml-1">Tampilkan</label>
                            <Select
                                value={searchParams.get("pageSize") || "10"}
                                onValueChange={(v) => updateUrl({ pageSize: v })}
                            >
                                <SelectTrigger className="w-full lg:w-[120px] h-11 lg:h-10 rounded-xl border-border/50 bg-white hover:border-primary/30 transition-colors shadow-none text-xs font-medium">
                                    <SelectValue placeholder="10 Baris" />
                                </SelectTrigger>
                                <SelectContent className="rounded-xl shadow-xl">
                                    <SelectItem value="10">10 Baris</SelectItem>
                                    <SelectItem value="20">20 Baris</SelectItem>
                                    <SelectItem value="50">50 Baris</SelectItem>
                                    <SelectItem value="100">100 Baris</SelectItem>
                                    <SelectItem value="all">Semua Data</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}
