"use client"

import { Input } from "@/components/ui/input"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { useEffect, useState, useTransition } from "react"
import { Search } from "lucide-react"
import { useRouter, useSearchParams } from "next/navigation"

export function StudentFilters({
    rombels,
    semesters,
    academicYears,
    teachers,
}: {
    rombels: any[],
    semesters: any[],
    academicYears: any[],
    teachers: any[],
}) {
    const router = useRouter()
    const searchParams = useSearchParams()
    const [isPending, startTransition] = useTransition()

    const [search, setSearch] = useState(searchParams.get("search") || "")

    useEffect(() => {
        const timeoutId = setTimeout(() => {
            if (search !== (searchParams.get("search") || "")) {
                updateFilters({ search })
            }
        }, 500)
        return () => clearTimeout(timeoutId)
    }, [search])

    function updateFilters(updates: Record<string, string>) {
        const params = new URLSearchParams(searchParams.toString())
        Object.entries(updates).forEach(([key, value]) => {
            if (value && value !== "all") {
                params.set(key, value)
            } else {
                params.delete(key)
            }
        })
        params.set("page", "1")

        startTransition(() => {
            router.push(`?${params.toString()}`)
        })
    }

    return (
        <div className="flex flex-col lg:flex-row items-end gap-4 w-full">
            <div className="flex-1 w-full space-y-1.5">
                <label className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground ml-1">Cari Siswa</label>
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Cari nama, NIS, atau email..."
                        className="pl-10 h-11 rounded-full border-primary/10 bg-white shadow-sm focus-visible:ring-primary/20"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
                <div className="space-y-1.5">
                    <label className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground ml-1">Semester</label>
                    <Select
                        defaultValue={searchParams.get("semesterId") || "all"}
                        onValueChange={(val) => updateFilters({ semesterId: val })}
                    >
                        <SelectTrigger className="w-[140px] h-11 rounded-full border-primary/10 bg-white shadow-sm">
                            <SelectValue placeholder="Semua Semester" />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl">
                            <SelectItem value="all">Semua Semester</SelectItem>
                            {semesters.map((s) => (
                                <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <div className="space-y-1.5">
                    <label className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground ml-1">Rombel</label>
                    <Select
                        defaultValue={searchParams.get("rombelId") || "all"}
                        onValueChange={(val) => updateFilters({ rombelId: val })}
                    >
                        <SelectTrigger className="w-[160px] h-11 rounded-full border-primary/10 bg-white shadow-sm">
                            <SelectValue placeholder="Semua Rombel" />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl">
                            <SelectItem value="all">Semua Rombel</SelectItem>
                            {rombels.map((r) => (
                                <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <div className="space-y-1.5">
                    <label className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground ml-1">Wali Kelas</label>
                    <Select
                        defaultValue={searchParams.get("teacherId") || "all"}
                        onValueChange={(val) => updateFilters({ teacherId: val })}
                    >
                        <SelectTrigger className="w-[160px] h-11 rounded-full border-primary/10 bg-white shadow-sm">
                            <SelectValue placeholder="Semua Wali" />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl">
                            <SelectItem value="all">Semua Wali</SelectItem>
                            {teachers.map((t) => (
                                <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>
        </div>
    )
}
