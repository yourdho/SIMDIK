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
    Monitor,
    Keyboard,
    X
} from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"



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

    const [currentTime, setCurrentTime] = useState<Date | null>(null)
    const [isMounted, setIsMounted] = useState(false)
    const [isFullscreen, setIsFullscreen] = useState(false)
    const [manualNis, setManualNis] = useState("")
    const [isManualOpen, setIsManualOpen] = useState(false)
    const containerRef = useRef<HTMLDivElement>(null)
    const router = useRouter()


    // Handle mounting to prevent hydration errors
    useEffect(() => {
        setIsMounted(true)
        setCurrentTime(new Date())
        const timer = setInterval(() => setCurrentTime(new Date()), 1000)
        return () => clearInterval(timer)
    }, [])

    // Fullscreen listener
    useEffect(() => {
        const handleFSChange = () => {
            setIsFullscreen(!!document.fullscreenElement)
        }
        document.addEventListener('fullscreenchange', handleFSChange)
        return () => document.removeEventListener('fullscreenchange', handleFSChange)
    }, [])

    const toggleFullscreen = () => {
        if (!document.fullscreenElement) {
            containerRef.current?.requestFullscreen().catch(err => {
                console.error(`Error attempting to enable full-screen mode: ${err.message}`)
            })
        } else {
            document.exitFullscreen()
        }
    }

    // Auto-reset last result after 5 seconds to standby
    useEffect(() => {
        if (lastResult) {
            const timer = setTimeout(() => setLastResult(null), 5000)
            return () => clearTimeout(timer)
        }
    }, [lastResult])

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

    const handleManualSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!manualNis.trim() || isScanning) return

        setIsManualOpen(false)
        const nis = manualNis.trim()
        setManualNis("")
        
        setIsScanning(true)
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
        <div 
            ref={containerRef}
            className={cn(
                "bg-slate-950 text-white font-sans transition-all duration-500 flex flex-col",
                isFullscreen ? "fixed inset-0 z-[9999] p-12 overflow-hidden" : "min-h-screen p-4 md:p-8"
            )}
        >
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

            {/* Header / Kiosk Info */}
            <div className="flex justify-between items-start mb-12 no-print">
                <div className="flex items-center gap-6">
                    {!isFullscreen && (
                        <button 
                            onClick={() => router.push("/dashboard/academic/attendance")} 
                            className="p-3 bg-white/5 hover:bg-white/10 rounded-2xl transition-all border border-white/5 cursor-pointer"
                        >
                            <ArrowLeft className="w-6 h-6" />
                        </button>
                    )}

                    <div>
                        <h1 className={cn(
                            "font-black tracking-tight flex items-center gap-4 transition-all duration-500",
                            isFullscreen ? "text-5xl" : "text-3xl"
                        )}>
                            <div className="w-12 h-12 rounded-2xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
                                <Barcode className="w-7 h-7 text-white" />
                            </div>
                            Scanner Absensi
                        </h1>
                        <p className="text-slate-400 font-bold uppercase tracking-[0.2em] text-xs mt-2 ml-1">Sistem Kehadiran Digital</p>
                    </div>
                </div>

                <div className="flex items-center gap-6">
                    {/* Character Debug View */}
                    <div className="flex items-center gap-4">
                        {scannedText && (
                            <div className="px-4 py-2 bg-indigo-500/10 border border-indigo-500/20 rounded-xl animate-pulse flex items-center gap-3">
                                <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-ping" />
                                <span className="text-xs font-mono text-indigo-400 tracking-widest">{scannedText}</span>
                            </div>
                        )}
                        
                        <div className="flex gap-2">
                            <button 
                                onClick={() => setAudioEnabled(!audioEnabled)}
                                className={cn(
                                    "p-4 rounded-2xl border transition-all duration-300 flex items-center gap-3 font-black text-[10px] uppercase tracking-[0.15em]",
                                    audioEnabled 
                                        ? "bg-indigo-500/20 border-indigo-500/50 text-indigo-300" 
                                        : "bg-slate-800 border-slate-700 text-slate-500 shadow-inner"
                                )}
                            >
                                {audioEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                                {audioEnabled ? "Suara Aktif" : "Mute"}
                            </button>

                            <button 
                                onClick={toggleFullscreen}
                                title="Kiosk Mode (Fullscreen)"
                                className="p-4 rounded-2xl border border-white/10 bg-white/5 hover:bg-white/10 text-slate-400 transition-all flex items-center gap-3 font-black text-[10px] uppercase tracking-[0.15em]"
                            >
                                <Monitor className="w-4 h-4" />
                                {isFullscreen ? "Keluar" : "Fillscreen"}
                            </button>

                            <button 
                                onClick={() => setIsManualOpen(true)}
                                className="p-4 rounded-2xl border border-indigo-500/30 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 transition-all flex items-center gap-3 font-black text-[10px] uppercase tracking-[0.15em]"
                            >
                                <Keyboard className="w-4 h-4" />
                                Input Manual
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Custom Manual Input Overlay (Works in Fullscreen) */}
            {isManualOpen && (
                <div className="fixed inset-0 z-[10000] flex items-center justify-center p-6 animate-in fade-in duration-300">
                    <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-md" onClick={() => setIsManualOpen(false)} />
                    <div className="bg-slate-900 border border-white/10 p-8 rounded-[3rem] w-full max-w-xl relative z-10 shadow-2xl shadow-black/50 animate-in zoom-in-95 duration-300">
                        <button 
                            onClick={() => setIsManualOpen(false)}
                            className="absolute top-6 right-6 p-2 text-slate-500 hover:text-white transition-colors"
                        >
                            <X size={24} />
                        </button>

                        <div className="space-y-8">
                            <div className="flex items-center gap-4">
                                <div className="p-4 bg-indigo-600 rounded-3xl shadow-lg shadow-indigo-500/20">
                                    <Keyboard className="w-8 h-8 text-white" />
                                </div>
                                <div>
                                    <h2 className="text-3xl font-black tracking-tight text-white">Input NIS Manual</h2>
                                    <p className="text-slate-400 font-bold uppercase tracking-widest text-xs mt-1">Gunakan keyboard jika scan gagal</p>
                                </div>
                            </div>

                            <form onSubmit={handleManualSubmit} className="space-y-6">
                                <div className="space-y-3">
                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] ml-2">Nomor Induk Siswa</label>
                                    <Input 
                                        value={manualNis}
                                        onChange={(e) => setManualNis(e.target.value)}
                                        placeholder="Ketik NIS di sini..."
                                        className="bg-white/5 border-white/10 text-white h-20 text-4xl font-black text-center rounded-3xl focus:ring-indigo-500/50 border-2"
                                        autoFocus
                                    />
                                </div>
                                <Button 
                                    type="submit" 
                                    className="w-full h-20 rounded-3xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-2xl shadow-xl shadow-indigo-600/30 transition-all active:scale-95"
                                    disabled={!manualNis.trim() || isScanning}
                                >
                                    PROSES KEHADIRAN
                                </Button>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">

                {/* Scanner Area */}
                <div className={cn(
                    "lg:col-span-12 flex flex-col items-center justify-center space-y-12 transition-all duration-700",
                    isFullscreen ? "py-0" : "py-8"
                )}>
                    {/* Standby Digital Clock */}
                    {isMounted && !lastResult && !isScanning && currentTime && (
                        <div className="text-center space-y-4 mb-8 animate-in fade-in slide-in-from-top-4 duration-1000">
                             <h2 className={cn(
                                "font-black tracking-tighter text-white/90 font-mono",
                                isFullscreen ? "text-9xl" : "text-7xl"
                             )}>
                                {currentTime.toLocaleTimeString('id-ID', { hour12: false, hour: '2-digit', minute: '2-digit' })}
                                <span className="text-indigo-500 animate-pulse">:</span>
                                <span className="text-slate-500 text-[0.6em]">{currentTime.toLocaleTimeString('id-ID', { second: '2-digit' })}</span>
                             </h2>
                             <p className="text-slate-500 font-black uppercase tracking-[0.4em] text-sm">
                                {currentTime.toLocaleDateString('id-ID', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })}
                             </p>
                        </div>
                    )}

                    <div className={cn(
                        "transition-all duration-700 relative flex flex-col items-center justify-center",
                        isFullscreen ? "w-[800px] min-h-[500px]" : "aspect-[16/9] w-full max-w-2xl"
                    )}>
                        <div className={cn(
                            "absolute inset-0 rounded-[3.5rem] border-4 border-dashed transition-all duration-500 overflow-hidden shadow-2xl",
                            lastResult 
                                ? (lastResult.success ? "border-emerald-500 bg-emerald-950/20 shadow-emerald-500/40" : "border-rose-500 bg-rose-950/20 shadow-rose-500/40")
                                : "border-indigo-500/20 bg-slate-900/50 shadow-indigo-500/10"
                        )}>
                            {/* Scanning Animation */}
                            <div className="absolute top-0 left-0 w-full h-[3px] bg-indigo-500 shadow-[0_0_25px_#6366f1] animate-[scan_2.5s_linear_infinite]" />
                            
                            <div className="absolute inset-0 flex flex-col items-center justify-center p-8">
                                {lastResult ? (
                                    <div className="text-center space-y-6 animate-in zoom-in duration-500">
                                        {lastResult.success ? (
                                            <div className="relative">
                                                <div className="absolute inset-0 bg-emerald-500 blur-3xl opacity-20 animate-pulse" />
                                                <CheckCircle2 className="w-24 h-24 text-emerald-500 mx-auto relative z-10" />
                                            </div>
                                        ) : (
                                            <div className="relative">
                                                <div className="absolute inset-0 bg-rose-500 blur-3xl opacity-20 animate-pulse" />
                                                <XCircle className="w-24 h-24 text-rose-500 mx-auto relative z-10" />
                                            </div>
                                        )}
                                        <div className="space-y-2">
                                            <h2 className={cn(
                                                "text-4xl font-black uppercase tracking-tight",
                                                lastResult.success ? "text-emerald-400" : "text-rose-400"
                                            )}>
                                                {lastResult.success ? "BERHASIL" : "GAGAL"}
                                            </h2>
                                            <p className="text-lg font-bold text-white max-w-md mx-auto leading-tight">{lastResult.message}</p>
                                            
                                            {lastResult.studentName && (
                                                <div className="mt-6 pt-6 border-t border-white/10 space-y-1">
                                                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">Profil Siswa</p>
                                                    <p className="text-3xl font-black text-white tracking-tight">{lastResult.studentName}</p>
                                                    <p className="text-sm font-bold text-indigo-400 opacity-80">{lastResult.rombel}</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ) : (
                                    <div className="text-center space-y-10">
                                        <div className="relative">
                                            <div className="absolute inset-0 bg-indigo-500/10 blur-[100px] rounded-full" />
                                            <div className="w-32 h-32 bg-slate-800/80 backdrop-blur-md rounded-[2.5rem] border border-white/5 flex items-center justify-center shadow-2xl mx-auto">
                                                <Barcode className="w-20 h-20 text-indigo-500 animate-pulse" />
                                            </div>
                                        </div>
                                        <div className="space-y-4">
                                            <h2 className="text-4xl font-black text-slate-200 tracking-tight">Silakan Scan Kartu</h2>
                                            <p className="text-slate-400 font-bold uppercase tracking-[0.2em] text-sm">Dekatkan Barcode/QR Ke Scanner</p>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {isScanning && (
                                <div className="absolute inset-0 bg-slate-950/90 flex items-center justify-center backdrop-blur-xl z-50">
                                    <div className="flex flex-col items-center gap-6">
                                        <div className="w-20 h-20 border-8 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                                        <p className="font-black text-indigo-400 tracking-[0.5em] uppercase text-xl">Memproses...</p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Compact Recent Events (Visible only if not in ultra-standby) */}
                {!isFullscreen && (
                    <div className="lg:col-span-12">
                        <div className="flex items-center justify-between mb-6">
                            <h3 className="text-sm font-black tracking-[0.2em] text-slate-500 flex items-center gap-3 uppercase">
                                <Clock className="w-4 h-4" />
                                Log Aktivitas Terakhir
                            </h3>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                            {history.slice(0, 5).map((item, idx) => (
                                <div 
                                    key={idx}
                                    className={cn(
                                        "p-5 rounded-[2rem] border animate-in slide-in-from-bottom-2 duration-300 flex flex-col justify-between h-40 transition-all",
                                        item.success 
                                            ? "bg-slate-900 border-emerald-500/20 hover:border-emerald-500/40" 
                                            : "bg-slate-900 border-rose-500/20 hover:border-rose-500/40"
                                    )}
                                >
                                    <div className="flex justify-between items-start">
                                        <div className={cn(
                                            "w-10 h-10 rounded-2xl flex items-center justify-center",
                                            item.success ? "bg-emerald-500/10 text-emerald-400" : "bg-rose-500/10 text-rose-400"
                                        )}>
                                            {item.success ? <CheckCircle2 className="w-6 h-6" /> : <XCircle className="w-6 h-6" />}
                                        </div>
                                        <span className="text-[10px] font-black text-slate-600 bg-slate-950 px-2 py-1 rounded-lg">
                                            {item.timestamp.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                                        </span>
                                    </div>
                                    <div className="mt-4">
                                        <p className="text-xs font-black text-white line-clamp-1 uppercase tracking-tight">
                                            {item.studentName || "Tidak Dikenal"}
                                        </p>
                                        <p className={cn(
                                            "text-[10px] font-black uppercase tracking-widest mt-1",
                                            item.success ? "text-emerald-500" : "text-rose-500"
                                        )}>
                                            {item.type || "Error"}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            <style jsx global>{`
                @keyframes scan {
                    0% { top: 0; opacity: 0; }
                    10% { opacity: 1; }
                    90% { opacity: 1; }
                    100% { top: 100%; opacity: 0; }
                }
            `}</style>
        </div>
    )
}
