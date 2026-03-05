"use client"

import * as React from "react"
import { Calendar as CalendarIcon } from "lucide-react"
import { useSearchParams, useRouter, usePathname } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { cn } from "@/lib/utils"

export function TransactionDateFilter() {
    const router = useRouter()
    const pathname = usePathname()
    const searchParams = useSearchParams()

    const currentYear = new Date().getFullYear()

    const yearParam = searchParams.get('year')
    const monthParam = searchParams.get('month')
    const periodParam = searchParams.get('period') || 'all'

    const selectedYear = yearParam ? parseInt(yearParam) : undefined
    const selectedMonth = monthParam ? parseInt(monthParam) : undefined

    const months = [
        "Januari", "Februari", "Maret", "April", "Mei", "Juni",
        "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ]

    const periods = [
        { label: "Semua", value: "all" },
        { label: "Hari Ini", value: "today" },
        { label: "Minggu Ini", value: "this_week" },
        { label: "Bulan Ini", value: "this_month" },
        { label: "Tahun Ini", value: "this_year" },
        { label: "Periode", value: "custom" },
    ]

    // Generate years: Current year +/- 2
    const years = Array.from({ length: 5 }, (_, i) => currentYear - 2 + i)

    const handleUpdate = (updates: Record<string, string>) => {
        const params = new URLSearchParams(searchParams.toString())
        Object.entries(updates).forEach(([key, value]) => {
            if (value === 'all') {
                params.delete(key)
            } else {
                params.set(key, value)
            }
        })
        params.set('page', '1') // Reset page
        router.replace(`${pathname}?${params.toString()}`)
    }

    const handlePeriodChange = (value: string) => {
        const params = new URLSearchParams(searchParams.toString())
        params.delete('month')
        params.delete('year')
        params.set('period', value)
        params.set('page', '1')
        router.replace(`${pathname}?${params.toString()}`)
    }

    // Label logic
    let displayLabel = "Semua Periode"
    const currentPeriod = periods.find(p => p.value === periodParam)

    if (periodParam === 'custom') {
        if (selectedYear) {
            if (selectedMonth) {
                displayLabel = `${months[selectedMonth - 1]} ${selectedYear}`
            } else {
                displayLabel = `Tahun ${selectedYear}`
            }
        } else if (selectedMonth) {
            displayLabel = `Bulan ${months[selectedMonth - 1]}`
        } else {
            displayLabel = "Pilih Bulan/Tahun"
        }
    } else if (currentPeriod && periodParam !== 'all') {
        displayLabel = currentPeriod.label
    }

    const hasFilter = periodParam !== 'all' || !!(selectedYear || selectedMonth)

    return (
        <Popover>
            <PopoverTrigger asChild>
                <Button variant="outline" className={cn(
                    "rounded-full border-primary/10 bg-white shadow-sm h-10 px-4 text-xs font-medium gap-2 hover:bg-muted/50 transition-colors uppercase tracking-wider",
                    hasFilter ? "text-primary border-primary/20" : "text-muted-foreground border-border/50"
                )}>
                    <CalendarIcon className="h-4 w-4" />
                    <span>{displayLabel}</span>
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[280px] p-4" align="end">
                <div className="flex flex-col gap-4">
                    <div className="space-y-2 text-center">
                        <h4 className="font-bold leading-none text-sm">Filter Periode</h4>
                        <p className="text-[10px] text-muted-foreground">
                            Pilih rentang waktu transaksi
                        </p>
                    </div>

                    <div className="space-y-3">
                        <div className="space-y-1.5">
                            <span className="text-[10px] font-bold uppercase text-muted-foreground ml-1">Rentang Waktu</span>
                            <Select
                                value={periodParam}
                                onValueChange={handlePeriodChange}
                            >
                                <SelectTrigger className="w-full h-9 text-xs rounded-xl">
                                    <SelectValue placeholder="Pilih Periode" />
                                </SelectTrigger>
                                <SelectContent>
                                    {periods.map(p => (
                                        <SelectItem key={p.value} value={p.value} className="text-xs">
                                            {p.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {periodParam === 'custom' && (
                            <div className="flex gap-2 pt-1 animate-in fade-in slide-in-from-top-2">
                                <Select
                                    value={selectedMonth?.toString() || 'all'}
                                    onValueChange={(v) => handleUpdate({ 'month': v })}
                                >
                                    <SelectTrigger className="flex-1 h-9 text-xs rounded-xl">
                                        <SelectValue placeholder="Bulan" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Bulan</SelectItem>
                                        {months.map((m, i) => (
                                            <SelectItem key={i + 1} value={(i + 1).toString()}>
                                                {m}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>

                                <Select
                                    value={selectedYear?.toString() || 'all'}
                                    onValueChange={(v) => handleUpdate({ 'year': v })}
                                >
                                    <SelectTrigger className="w-[90px] h-9 text-xs rounded-xl">
                                        <SelectValue placeholder="Tahun" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Tahun</SelectItem>
                                        {years.map((y) => (
                                            <SelectItem key={y} value={y.toString()}>
                                                {y}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        )}
                    </div>

                    {hasFilter && (
                        <Button
                            variant="ghost"
                            size="sm"
                            className="text-[10px] h-7 font-bold text-rose-500 hover:text-rose-600 hover:bg-rose-50 rounded-full uppercase tracking-tighter"
                            onClick={() => {
                                const params = new URLSearchParams(searchParams.toString())
                                params.delete('month')
                                params.delete('year')
                                params.delete('period')
                                params.set('page', '1')
                                router.replace(`${pathname}?${params.toString()}`)
                            }}
                        >
                            Reset Filter
                        </Button>
                    )}
                </div>
            </PopoverContent>
        </Popover>
    )
}
