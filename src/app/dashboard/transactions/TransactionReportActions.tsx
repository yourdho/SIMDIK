"use client"

import { Button } from "@/components/ui/button"
import { FileDown, Printer } from "lucide-react"
import { useSearchParams } from "next/navigation"

export function TransactionReportActions() {
    const searchParams = useSearchParams()

    const handlePrint = () => {
        const params = new URLSearchParams(searchParams.toString())
        params.set("pageSize", "1000")
        window.open(`/dashboard/transactions/print?${params.toString()}`, '_blank')
    }

    const handleExport = () => {
        const params = new URLSearchParams(searchParams.toString())
        params.set("pageSize", "1000")
        // Note: You'll need to implement the export API for transactions if not already present
        window.open(`/api/transactions/export?${params.toString()}`, '_blank')
    }

    return (
        <div className="flex items-center gap-2">
            <Button
                variant="outline"
                size="sm"
                className="h-10 rounded-xl border-emerald-100 bg-emerald-50/30 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800 gap-2 font-bold text-xs px-4"
                onClick={handleExport}
            >
                <FileDown className="h-4 w-4" />
                EXCEL
            </Button>
            <Button
                variant="outline"
                size="sm"
                className="h-10 rounded-xl border-blue-100 bg-blue-50/30 text-blue-700 hover:bg-blue-50 hover:text-blue-800 gap-2 font-bold text-xs px-4"
                onClick={handlePrint}
            >
                <Printer className="h-4 w-4" />
                CETAK
            </Button>
        </div>
    )
}

