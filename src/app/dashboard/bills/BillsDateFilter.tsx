"use client"

import * as React from "react"
import { Calendar as CalendarIcon } from "lucide-react"
import { useSearchParams, useRouter, usePathname } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { cn } from "@/lib/utils"

export function BillsDateFilter() {
    const router = useRouter()
    const pathname = usePathname()
    const searchParams = useSearchParams()

    const currentYear = new Date().getFullYear()

    const yearParam = searchParams.get('year')
    const monthParam = searchParams.get('month')

    const selectedYear = yearParam ? parseInt(yearParam) : undefined
    const selectedMonth = monthParam ? parseInt(monthParam) : undefined

    const months = [
        "Januari", "Februari", "Maret", "April", "Mei", "Juni",
        "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ]

    // Generate years: Current year +/- 2
    const years = Array.from({ length: 5 }, (_, i) => currentYear - 2 + i)

    const handleUpdate = (key: string, value: string) => {
        const params = new URLSearchParams(searchParams.toString())
        if (value === 'all') {
            params.delete(key)
        } else {
            params.set(key, value)
        }
        params.set('page', '1') // Reset page
        router.replace(`${pathname}?${params.toString()}`)
    }

    // Label logic
    let displayLabel = "Semua Periode"
    if (selectedYear) {
        if (selectedMonth) {
            displayLabel = `${months[selectedMonth - 1]} ${selectedYear}`
        } else {
            displayLabel = `Tahun ${selectedYear}`
        }
    } else if (selectedMonth) {
        displayLabel = `Bulan ${months[selectedMonth - 1]}`
    }

    const hasFilter = !!(selectedYear || selectedMonth)

    return (
        <Popover>
            <PopoverTrigger asChild>
                <Button variant="outline" className={cn(
                    "rounded-full border-primary/10 bg-white shadow-sm h-9 px-4 text-xs font-medium gap-2 hover:bg-muted/50 transition-colors uppercase tracking-wider",
                    hasFilter ? "text-primary border-primary/20" : "text-muted-foreground"
                )}>
                    <CalendarIcon className="h-4 w-4" />
                    <span>{displayLabel}</span>
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-4" align="end">
                <div className="flex flex-col gap-4">
                    <div className="space-y-2">
                        <h4 className="font-medium leading-none text-sm text-center">Filter Periode</h4>
                        <p className="text-[10px] text-muted-foreground text-center">
                            Setel bulan dan tahun tagihan
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <Select
                            value={selectedMonth?.toString() || 'all'}
                            onValueChange={(v) => handleUpdate('month', v)}
                        >
                            <SelectTrigger className="w-[120px]">
                                <SelectValue placeholder="Bulan" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Semua Bulan</SelectItem>
                                {months.map((m, i) => (
                                    <SelectItem key={i + 1} value={(i + 1).toString()}>
                                        {m}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        <Select
                            value={selectedYear?.toString() || 'all'}
                            onValueChange={(v) => handleUpdate('year', v)}
                        >
                            <SelectTrigger className="w-[100px]">
                                <SelectValue placeholder="Tahun" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Semua Tahun</SelectItem>
                                {years.map((y) => (
                                    <SelectItem key={y} value={y.toString()}>
                                        {y}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    {hasFilter && (
                        <Button
                            variant="ghost"
                            size="sm"
                            className="text-xs h-7 text-muted-foreground hover:text-foreground"
                            onClick={() => {
                                const params = new URLSearchParams(searchParams.toString())
                                params.delete('month')
                                params.delete('year')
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
