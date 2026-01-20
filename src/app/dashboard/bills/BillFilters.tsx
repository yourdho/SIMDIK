"use client"

import { useEffect, useState } from "react"
import { Search } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useRouter, useSearchParams, usePathname } from "next/navigation"

interface BillFiltersProps {
    classes: any[]
    semesters: any[]
    academicYears: any[]
    isStudent?: boolean
}

export function BillFilters({ classes, semesters, academicYears, isStudent }: BillFiltersProps) {
    const router = useRouter()
    const pathname = usePathname()
    const searchParams = useSearchParams()

    const initialSearch = searchParams.get("search") || ""
    const [searchTerm, setSearchTerm] = useState(initialSearch)

    // Debounce Search
    useEffect(() => {
        const handler = setTimeout(() => {
            if (searchTerm !== initialSearch) {
                updateUrl("search", searchTerm)
            }
        }, 500)
        return () => clearTimeout(handler)
    }, [searchTerm, initialSearch])

    const updateUrl = (key: string, value: string) => {
        const params = new URLSearchParams(searchParams.toString())
        if (value && value !== 'all') {
            params.set(key, value)
        } else {
            params.delete(key)
        }
        params.set("page", "1")
        router.push(`${pathname}?${params.toString()}`)
    }

    return (
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-primary/5">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                {/* Search */}
                <div className={isStudent ? "md:col-span-12 space-y-1.5" : "md:col-span-4 space-y-1.5"}>
                    <label className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground ml-1">Cari Tagihan</label>
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Cari nama siswa, NIS, atau judul..."
                            className="pl-10 h-10 rounded-xl border-primary/10 bg-white shadow-sm"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>

                {!isStudent && (
                    <>
                        {/* Status */}
                        <div className="md:col-span-2 space-y-1.5">
                            <label className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground ml-1">Status</label>
                            <Select
                                value={searchParams.get("status") || "all"}
                                onValueChange={(v) => updateUrl("status", v)}
                            >
                                <SelectTrigger className="w-full h-10 rounded-xl border-primary/10 bg-white shadow-sm text-xs">
                                    <SelectValue placeholder="Status" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Semua</SelectItem>
                                    <SelectItem value="PAID">Lunas</SelectItem>
                                    <SelectItem value="UNPAID">Belum Lunas</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Academic Year */}
                        <div className="md:col-span-2 space-y-1.5">
                            <label className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground ml-1">Tahun Ajaran</label>
                            <Select
                                value={searchParams.get("academicYearId") || "all"}
                                onValueChange={(v) => updateUrl("academicYearId", v)}
                            >
                                <SelectTrigger className="w-full h-10 rounded-xl border-primary/10 bg-white shadow-sm text-xs">
                                    <SelectValue placeholder="Tahun Ajaran" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Semua</SelectItem>
                                    {academicYears.map((ay) => (
                                        <SelectItem key={ay.id} value={ay.id}>{ay.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Semester */}
                        <div className="md:col-span-2 space-y-1.5">
                            <label className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground ml-1">Semester</label>
                            <Select
                                value={searchParams.get("semesterId") || "all"}
                                onValueChange={(v) => updateUrl("semesterId", v)}
                            >
                                <SelectTrigger className="w-full h-10 rounded-xl border-primary/10 bg-white shadow-sm text-xs">
                                    <SelectValue placeholder="Semester" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Semua</SelectItem>
                                    {semesters.map((s) => (
                                        <SelectItem key={s.id} value={s.id}>
                                            {s.name} {s.academicYear ? `(${s.academicYear.name})` : ''}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Class */}
                        <div className="md:col-span-2 space-y-1.5">
                            <label className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground ml-1">Kelas</label>
                            <Select
                                value={searchParams.get("classId") || "all"}
                                onValueChange={(v) => updateUrl("classId", v)}
                            >
                                <SelectTrigger className="w-full h-10 rounded-xl border-primary/10 bg-white shadow-sm text-xs">
                                    <SelectValue placeholder="Kelas" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Semua</SelectItem>
                                    {classes.map((c) => (
                                        <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </>
                )}
            </div>
        </div>
    )
}
