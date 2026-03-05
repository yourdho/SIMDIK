"use client"

import { Input } from "@/components/ui/input"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { useEffect, useState } from "react"
import { Search } from "lucide-react"
import { useRouter, useSearchParams, usePathname } from "next/navigation"

import { FileText, Printer, FileDown } from "lucide-react"
import { TransactionDateFilter } from "./TransactionDateFilter"
import { Button } from "@/components/ui/button"

interface TransactionFiltersProps {
    // Academic props removed as transactions are now general
}

export function TransactionFilters({ }: TransactionFiltersProps) {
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
                    <label className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground ml-1 font-black">Cari Transaksi</label>
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Cari kategori atau keterangan..."
                            className="pl-10 h-10 rounded-xl border-border/50 bg-white hover:border-primary/30 transition-colors shadow-none focus-visible:ring-primary/20"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>

                <div className="flex flex-wrap items-end gap-3 w-full lg:w-auto">
                    {/* Status / Type */}
                    <div className="space-y-1.5 w-full sm:w-auto">
                        <label className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground ml-1 font-black">Jenis</label>
                        <Select
                            value={searchParams.get("type") || "all"}
                            onValueChange={(v) => updateUrl({ type: v })}
                        >
                            <SelectTrigger className="w-full sm:w-[150px] h-10 rounded-xl border-border/50 bg-white hover:border-primary/30 transition-colors shadow-none">
                                <SelectValue placeholder="Semua Tipe" />
                            </SelectTrigger>
                            <SelectContent className="rounded-xl shadow-xl">
                                <SelectItem value="all">Semua Tipe</SelectItem>
                                <SelectItem value="IN">Pemasukan</SelectItem>
                                <SelectItem value="OUT">Pengeluaran</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Category */}
                    <div className="space-y-1.5 w-full sm:w-auto">
                        <label className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground ml-1 font-black">Kategori</label>
                        <Select
                            value={searchParams.get("category") || "all"}
                            onValueChange={(v) => updateUrl({ category: v })}
                        >
                            <SelectTrigger className="w-full sm:w-[150px] h-10 rounded-xl border-border/50 bg-white hover:border-primary/30 transition-colors shadow-none">
                                <SelectValue placeholder="Kategori" />
                            </SelectTrigger>
                            <SelectContent className="rounded-xl shadow-xl">
                                <SelectItem value="all">Semua Kategori</SelectItem>
                                <SelectItem value="SPP">SPP</SelectItem>
                                <SelectItem value="BOS">Dana BOS</SelectItem>
                                <SelectItem value="SERAGAM">Seragam</SelectItem>
                                <SelectItem value="GAJI">Gaji</SelectItem>
                                <SelectItem value="LAINNYA">Lainnya</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Pagination Size */}
                    <div className="space-y-1.5 w-full sm:w-auto">
                        <label className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground ml-1 font-black">Tampilkan</label>
                        <Select
                            value={searchParams.get("pageSize") || "10"}
                            onValueChange={(v) => updateUrl({ pageSize: v })}
                        >
                            <SelectTrigger className="w-full sm:w-[120px] h-10 rounded-xl border-border/50 bg-white hover:border-primary/30 transition-colors shadow-none text-xs font-medium">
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
            </div>
        </div>
    )
}

