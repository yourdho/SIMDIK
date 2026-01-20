"use client"

import { useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { DateRange } from "react-day-picker"
import { DatePickerWithRange } from "@/components/ui/date-range-picker"
import { format } from "date-fns"

export function ReportDateFilter() {
    const router = useRouter()
    const searchParams = useSearchParams()

    const fromParam = searchParams.get("from")
    const toParam = searchParams.get("to")

    const [date, setDate] = useState<DateRange | undefined>({
        from: fromParam ? new Date(fromParam) : undefined,
        to: toParam ? new Date(toParam) : undefined
    })

    useEffect(() => {
        if (date?.from && date?.to) {
            const params = new URLSearchParams(searchParams)
            params.set("from", format(date.from, "yyyy-MM-dd"))
            params.set("to", format(date.to, "yyyy-MM-dd"))
            router.push(`/dashboard/reports?${params.toString()}`)
        } else if (!date?.from && !date?.to && (fromParam || toParam)) {
            const params = new URLSearchParams(searchParams)
            params.delete("from")
            params.delete("to")
            router.push(`/dashboard/reports?${params.toString()}`)
        }
    }, [date, router, searchParams, fromParam, toParam])

    return (
        <DatePickerWithRange
            date={date}
            setDate={setDate}
        />
    )
}
