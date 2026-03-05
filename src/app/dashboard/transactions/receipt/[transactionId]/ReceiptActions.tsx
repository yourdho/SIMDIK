"use client"

import { useRouter } from "next/navigation"

export function ReceiptActions() {
    const router = useRouter()
    
    return (
        <div className="flex flex-col items-center gap-4">
            <button
                onClick={() => window.print()}
                className="bg-black text-white px-10 py-3 rounded-xl font-bold hover:bg-gray-800 transition-all cursor-pointer shadow-lg active:scale-95"
            >
                CETAK SEKARANG
            </button>
            <button 
                onClick={() => router.back()}
                className="text-xs font-bold text-slate-500 hover:text-slate-700 underline uppercase tracking-widest"
            >
                Kembali ke Transaksi
            </button>
        </div>
    )
}
