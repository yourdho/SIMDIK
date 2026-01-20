"use client"

import { Button } from "@/components/ui/button"
import { Printer, FileSpreadsheet } from "lucide-react"
import { useSearchParams } from "next/navigation"

export function ReportActions() {
    const searchParams = useSearchParams()

    const handlePrint = () => {
        const params = new URLSearchParams(searchParams.toString())
        // Ensure we load all data for print if needed, currently defaults to page 1/10 limit in logic. 
        // Usually reports should show ALL data.
        // We might want to pass `pageSize=1000` for export/print.
        params.set("pageSize", "1000")
        window.open(`/dashboard/bills/print?${params.toString()}`, '_blank')
    }

    const handleExport = () => {
        const params = new URLSearchParams(searchParams.toString())
        params.set("pageSize", "1000") // Export all (limit 1000 for safety)
        window.open(`/api/bills/export?${params.toString()}`, '_blank')
    }

    return (
        <div className="flex gap-2">
            <Button variant="outline" onClick={handleExport} className="gap-2 h-10 rounded-xl bg-white border-primary/10 hover:bg-emerald-50 hover:text-emerald-600 hover:border-emerald-200 transaction-all cursor-pointer">
                <FileSpreadsheet className="h-4 w-4" />
                <span className="hidden sm:inline">Excel</span>
            </Button>
            <Button variant="outline" onClick={handlePrint} className="gap-2 h-10 rounded-xl bg-white border-primary/10 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 transaction-all cursor-pointer">
                <Printer className="h-4 w-4" />
                <span className="hidden sm:inline">Cetak</span>
            </Button>
        </div>
    )
}
