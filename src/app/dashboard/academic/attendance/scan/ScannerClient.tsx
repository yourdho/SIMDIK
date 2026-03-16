"use client"

import { useState, useEffect, useRef } from "react"
import { submitAttendanceScan } from "../scan-actions"
import { 
    Barcode, 
    CheckCircle2, 
    XCircle, 
    Volume2, 
    VolumeX, 
    Clock, 
    User,
    ArrowLeft,
    Monitor
} from "lucide-react"
import Link from "next/link"
import { cn } from "@/lib/utils"

interface ScanResult {
    success: boolean
    message: string
    studentName?: string
    rombel?: string
    type?: string
    timestamp: Date
}

export function ScannerClient() {
    const [lastResult, setLastResult] = useState<ScanResult | null>(null)
    const [history, setHistory] = useState<ScanResult[]>([])
    const [isScanning, setIsScanning] = useState(false)
    const [scannedText, setScannedText] = useState("")
    const [audioEnabled, setAudioEnabled] = useState(true)
    const inputRef = useRef<HTMLInputElement>(null)

    // Focus input on mount and keep it focused
    useEffect(() => {
        const interval = setInterval(() => {
            if (document.activeElement !== inputRef.current) {
                inputRef.current?.focus()
            }
        }, 500)
        
        return () => clearInterval(interval)
    }, [])

    // Auto-submit after a brief pause in typing (useful if scanner doesn't send Enter)
    useEffect(() => {
        if (!scannedText) return

        const timer = setTimeout(() => {
            if (scannedText.length > 3) { // Minimum NIS length
                submitButtonRef.current?.click()
            }
        }, 300)

        return () => clearTimeout(timer)
    }, [scannedText])

    const submitButtonRef = useRef<HTMLButtonElement>(null)

    const playVoice = (text: string) => {
        if (!audioEnabled || !('speechSynthesis' in window)) return

        window.speechSynthesis.cancel()
        const utterance = new SpeechSynthesisUtterance(text)
        utterance.lang = 'id-ID'
        utterance.rate = 1.0
        utterance.pitch = 1.0
        window.speechSynthesis.speak(utterance)
    }

    const handleScan = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!scannedText.trim() || isScanning) return

        setIsScanning(true)
        const nis = scannedText.trim()
        setScannedText("") 

        const result = await submitAttendanceScan(nis)
        
        const newScan: ScanResult = {
            success: result.success || false,
            message: result.message || "Terjadi kesalahan",
            studentName: result.studentName,
            rombel: result.rombel,
            type: result.type,
            timestamp: new Date()
        }

        setLastResult(newScan)
        setHistory(prev => [newScan, ...prev].slice(0, 10))
        setIsScanning(false)

        if (result.voiceCommand) {
            playVoice(String(result.voiceCommand))
        }
    }

    return (
        <div className="min-h-screen bg-slate-950 text-white p-4 md:p-8 flex flex-col font-sans">
            {/* Hidden Input Layer */}
            <form onSubmit={handleScan} className="fixed opacity-0 -z-50">
                <input
                    ref={inputRef}
                    type="text"
                    value={scannedText}
                    onChange={(e) => setScannedText(e.target.value)}
                    autoComplete="off"
                    autoFocus
                />
                <button ref={submitButtonRef} type="submit">Submit</button>
            </form>

            {/* Header */}
            <div className="flex justify-between items-center mb-8 no-print">
                <div className="flex items-center gap-4">
                    <Link href="/dashboard/academic/attendance" className="p-2 hover:bg-white/10 rounded-full transition-colors">
                        <ArrowLeft className="w-6 h-6" />
                    </Link>
                    <div>
                        <h1 className="text-2xl md:text-3xl font-black tracking-tight flex items-center gap-3">
                            <Barcode className="w-8 h-8 text-indigo-400" />
                            Scanner Absensi
                        </h1>
                        <p className="text-slate-400 text-sm font-medium">Dekatkan kartu siswa ke area scanner</p>
                    </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                    {/* Character Debug View */}
                    <div className="flex gap-2">
                        {scannedText && (
                            <div className="px-3 py-1 bg-white/5 border border-white/10 rounded-lg animate-pulse flex items-center gap-2">
                                <span className="text-[10px] font-black text-slate-500 uppercase">Input:</span>
                                <span className="text-xs font-mono text-indigo-400">{scannedText}</span>
                            </div>
                        )}
                        <button 
                            onClick={() => setAudioEnabled(!audioEnabled)}
                            className={cn(
                                "p-3 rounded-2xl border transition-all duration-300 flex items-center gap-2 font-bold text-xs uppercase tracking-widest",
                                audioEnabled 
                                    ? "bg-indigo-500/20 border-indigo-500/50 text-indigo-300" 
                                    : "bg-slate-800 border-slate-700 text-slate-500"
                            )}
                        >
                            {audioEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                            {audioEnabled ? "Suara Aktif" : "Suara Mati"}
                        </button>
                    </div>
                    <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-3">
                        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                        <span className="text-xs font-black text-emerald-400 uppercase tracking-widest">Sistem Ready</span>
                    </div>
                </div>
            </div>

            <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Scanner Area */}
                <div className="lg:col-span-12 flex flex-col items-center justify-center space-y-8 py-12">
                    <div className={cn(
                        "aspect-[4/3] w-full max-w-md mx-auto rounded-[3rem] border-4 border-dashed relative flex flex-col items-center justify-center transition-all duration-500 overflow-hidden shadow-2xl shadow-indigo-500/10",
                        lastResult 
                            ? (lastResult.success ? "border-emerald-500 bg-emerald-950/20 shadow-emerald-500/20" : "border-rose-500 bg-rose-950/20 shadow-rose-500/20")
                            : "border-indigo-500/30 bg-slate-900 shadow-indigo-500/5 group-hover:border-indigo-500/60"
                    )}>
                            {/* Scanning Animation */}
                            <div className="absolute top-0 left-0 w-full h-[2px] bg-indigo-400 shadow-[0_0_15px_#818cf8] animate-[scan_2s_linear_infinite]" />
                            
                            {lastResult ? (
                                <div className="text-center space-y-4 animate-in zoom-in duration-300">
                                    {lastResult.success ? (
                                        <CheckCircle2 className="w-24 h-24 text-emerald-500 mx-auto" />
                                    ) : (
                                        <XCircle className="w-24 h-24 text-rose-500 mx-auto" />
                                    )}
                                    <div className="space-y-1">
                                        <h2 className={cn(
                                            "text-3xl font-black uppercase tracking-tight",
                                            lastResult.success ? "text-emerald-400" : "text-rose-400"
                                        )}>
                                            {lastResult.success ? "BERHASIL" : "GAGAL"}
                                        </h2>
                                        <p className="text-xl font-bold text-white">{lastResult.message}</p>
                                        {lastResult.studentName && (
                                            <div className="mt-4 pt-4 border-t border-white/10">
                                                <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">Siswa</p>
                                                <p className="text-2xl font-black text-indigo-300">{lastResult.studentName}</p>
                                                <p className="text-sm font-bold text-slate-500">{lastResult.rombel}</p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ) : (
                                <div className="text-center space-y-6">
                                    <div className="relative">
                                        <Monitor className="w-32 h-32 text-slate-700" />
                                        <Barcode className="w-16 h-16 text-indigo-500 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                                    </div>
                                    <div className="space-y-2">
                                        <p className="text-2xl font-black text-slate-200">Menunggu Scan...</p>
                                        <p className="text-slate-500 font-medium">Gunakan barcode scanner pada kartu pelajar</p>
                                    </div>
                                </div>
                            )}

                            {isScanning && (
                                <div className="absolute inset-0 bg-slate-950/80 flex items-center justify-center backdrop-blur-sm">
                                    <div className="flex flex-col items-center gap-4">
                                        <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                                        <p className="font-bold text-indigo-400 tracking-widest uppercase">Memproses...</p>
                                    </div>
                                </div>
                            )}
                        </div>
                </div>

                {/* History Section */}
                <div className="lg:col-span-12 mt-8">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-black tracking-tight text-slate-300 flex items-center gap-2">
                            <Clock className="w-5 h-5 text-slate-500" />
                            Scan Terbaru
                        </h3>
                        <span className="px-3 py-1 bg-slate-800 rounded-full text-[10px] font-black text-slate-400 uppercase tracking-widest">
                            {history.length} Scan Terdeteksi
                        </span>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                        {history.length > 0 ? (
                            history.map((item, idx) => (
                                <div 
                                    key={idx}
                                    className={cn(
                                        "p-4 rounded-3xl border animate-in slide-in-from-bottom-2 duration-300 flex flex-col justify-between h-32",
                                        item.success 
                                            ? "bg-emerald-500/5 border-emerald-500/20 hover:border-emerald-500/40" 
                                            : "bg-rose-500/5 border-rose-500/20 hover:border-rose-500/40"
                                    )}
                                >
                                    <div className="flex justify-between items-start">
                                        <div className={cn(
                                            "w-8 h-8 rounded-xl flex items-center justify-center",
                                            item.success ? "bg-emerald-500/20 text-emerald-400" : "bg-rose-500/20 text-rose-400"
                                        )}>
                                            {item.success ? <CheckCircle2 className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
                                        </div>
                                        <span className="text-[10px] font-bold text-slate-500">
                                            {item.timestamp.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                                        </span>
                                    </div>
                                    <div className="mt-2">
                                        <p className="text-xs font-black text-white line-clamp-1 uppercase tracking-tight">
                                            {item.studentName || "Siswa Tidak Dikenal"}
                                        </p>
                                        <p className={cn(
                                            "text-[10px] font-bold uppercase tracking-widest mt-0.5",
                                            item.success ? "text-emerald-500" : "text-rose-500"
                                        )}>
                                            {item.type || "Error"}
                                        </p>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="col-span-full py-12 flex flex-col items-center justify-center bg-slate-900/50 border border-slate-800 border-dashed rounded-[2rem]">
                                <User className="w-12 h-12 text-slate-800 mb-3" />
                                <p className="text-slate-600 font-bold uppercase tracking-widest text-xs">Belum ada aktivitas scan hari ini</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <style jsx global>{`
                @keyframes scan {
                    0% { top: 0; }
                    100% { top: 100%; }
                }
            `}</style>
        </div>
    )
}
