"use client"

import { FileDown, Printer } from "lucide-react"
import { useSearchParams } from "next/navigation"

export function CashReportButton() {
    const searchParams = useSearchParams()

    const handleDownload = () => {
        const params = new URLSearchParams(searchParams.toString())
        // Support common export API
        window.open(`/api/transactions/export?${params.toString()}`, '_blank')
    }

    const handlePrint = () => {
        const params = new URLSearchParams(searchParams.toString())
        window.open(`/dashboard/transactions/print?${params.toString()}`, '_blank')
    }

    return (
        <div className="grid grid-cols-1 gap-3">
            <button 
                onClick={handleDownload}
                className="p-4 rounded-2xl bg-muted/30 border border-primary/5 flex items-center justify-between group hover:bg-primary transition-all cursor-pointer w-full text-left"
            >
                <span className="font-bold text-sm text-foreground group-hover:text-white transition-colors">Unduh Laporan Kas (Excel)</span>
                <div className="h-8 w-8 rounded-lg bg-white shadow-sm flex items-center justify-center">
                    <FileDown className="h-4 w-4 text-primary" />
                </div>
            </button>
            <button 
                onClick={handlePrint}
                className="p-4 rounded-2xl bg-muted/30 border border-primary/5 flex items-center justify-between group hover:bg-primary transition-all cursor-pointer w-full text-left"
            >
                <span className="font-bold text-sm text-foreground group-hover:text-white transition-colors">Cetak Laporan Kas (PDF/Print)</span>
                <div className="h-8 w-8 rounded-lg bg-white shadow-sm flex items-center justify-center">
                    <Printer className="h-4 w-4 text-primary" />
                </div>
            </button>
        </div>
    )
}
