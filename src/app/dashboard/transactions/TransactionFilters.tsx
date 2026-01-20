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

export function TransactionFilters({
    rombels
}: {
    rombels: any[]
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
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-primary/5 flex flex-col lg:flex-row items-end gap-4">
            <div className="flex-1 w-full space-y-1.5">
                <label className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground ml-1">Cari Transaksi</label>
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Cari kategori atau keterangan..."
                        className="pl-10 h-11 rounded-full border-primary/10 bg-white shadow-sm focus-visible:ring-primary/20"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
                <div className="space-y-1.5">
                    <label className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground ml-1">Jenis</label>
                    <Select
                        defaultValue={searchParams.get("type") || "all"}
                        onValueChange={(val) => updateFilters({ type: val })}
                    >
                        <SelectTrigger className="w-[140px] h-11 rounded-full border-primary/10 bg-white shadow-sm">
                            <SelectValue placeholder="Semua" />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl">
                            <SelectItem value="all">Semua Tipe</SelectItem>
                            <SelectItem value="IN">Pemasukan</SelectItem>
                            <SelectItem value="OUT">Pengeluaran</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                <div className="space-y-1.5">
                    <label className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground ml-1">Kategori</label>
                    <Select
                        defaultValue={searchParams.get("category") || "all"}
                        onValueChange={(val) => updateFilters({ category: val })}
                    >
                        <SelectTrigger className="w-[140px] h-11 rounded-full border-primary/10 bg-white shadow-sm">
                            <SelectValue placeholder="Semua" />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl">
                            <SelectItem value="all">Semua Kategori</SelectItem>
                            <SelectItem value="SPP">SPP</SelectItem>
                            <SelectItem value="BOS">Dana BOS</SelectItem>
                            <SelectItem value="SERAGAM">Seragam</SelectItem>
                            <SelectItem value="GAJI">Gaji</SelectItem>
                            <SelectItem value="LAINNYA">Lainnya</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                <div className="space-y-1.5">
                    <label className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground ml-1">Rombel Siswa</label>
                    <Select
                        defaultValue={searchParams.get("rombelId") || "all"}
                        onValueChange={(val) => updateFilters({ rombelId: val })}
                    >
                        <SelectTrigger className="w-[160px] h-11 rounded-full border-primary/10 bg-white shadow-sm">
                            <SelectValue placeholder="Semua Rombel" />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl">
                            <SelectItem value="all">Semua Rombel</SelectItem>
                            {(rombels || []).map((r) => (
                                <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>
        </div>
    )
}
