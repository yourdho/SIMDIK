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

export function StaffFilters({
    jabatans
}: {
    jabatans: any[]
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
            <div className="w-full lg:flex-1 space-y-1.5">
                <label className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground ml-1">Cari Pegawai</label>
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Cari nama, NIP, atau username..."
                        className="pl-10 h-11 lg:h-10 rounded-xl border-border/50 bg-white hover:border-primary/30 transition-colors shadow-none focus-visible:ring-primary/20"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-row items-end gap-3 w-full lg:w-auto">
                <div className="space-y-1.5 w-full lg:w-auto">
                    <label className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground ml-1">Jabatan</label>
                    <Select
                        defaultValue={searchParams.get("jabatanId") || "all"}
                        onValueChange={(val) => updateFilters({ jabatanId: val })}
                    >
                        <SelectTrigger className="w-full lg:w-[180px] h-11 lg:h-10 rounded-xl border-border/50 bg-white hover:border-primary/30 transition-colors shadow-none">
                            <SelectValue placeholder="Semua Jabatan" />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl shadow-xl">
                            <SelectItem value="all">Semua Jabatan</SelectItem>
                            {jabatans.map((j) => (
                                <SelectItem key={j.id} value={j.id}>{j.name}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <div className="space-y-1.5 w-full lg:w-auto">
                    <label className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground ml-1">Tampilkan</label>
                    <Select
                        defaultValue={searchParams.get("pageSize") || "10"}
                        onValueChange={(val) => updateFilters({ pageSize: val })}
                    >
                        <SelectTrigger className="w-full lg:w-[120px] h-11 lg:h-10 rounded-xl border-border/50 bg-white hover:border-primary/30 transition-colors shadow-none text-xs font-medium">
                            <SelectValue placeholder="10 Baris" />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl shadow-xl">
                            <SelectItem value="10">10 Baris</SelectItem>
                            <SelectItem value="20">20 Baris</SelectItem>
                            <SelectItem value="50">50 Baris</SelectItem>
                            <SelectItem value="100">100 Baris</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>
        </div>
    )
}
