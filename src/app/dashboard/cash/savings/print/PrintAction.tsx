"use client"

import { useEffect } from "react"

export function PrintAction() {
    useEffect(() => {
        const timer = setTimeout(() => {
            window.print()
        }, 800)
        return () => clearTimeout(timer)
    }, [])

    return (
        <>
            <style dangerouslySetInnerHTML={{ __html: `
                @media print {
                    @page { margin: 2cm; }
                    body { -webkit-print-color-adjust: exact; }
                    .no-print { display: none !important; }
                }
            `}} />
            
            <div className="no-print mt-10 text-center flex flex-col items-center gap-4 bg-slate-50 p-6 rounded-2xl border border-slate-200">
                <p className="text-sm font-bold text-slate-500">Jika dialog cetak tidak otomatis muncul, silakan klik tombol di bawah:</p>
                <button 
                    onClick={() => window.print()} 
                    className="px-10 py-4 bg-slate-900 text-white rounded-xl font-black shadow-2xl hover:bg-slate-800 transition-all hover:scale-105 active:scale-95"
                >
                    CETAK SEKARANG
                </button>
            </div>
        </>
    )
}
