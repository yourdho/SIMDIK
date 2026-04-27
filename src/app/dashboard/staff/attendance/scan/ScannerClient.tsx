"use client"

import { useState, useEffect, useRef } from "react"
import { submitTeacherAttendanceScan } from "./scan-actions"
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
    RefreshCw,
    Keyboard,
    X
} from "lucide-react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"


interface ScanResult {
    success: boolean
    message: string
    teacherName?: string
    jabatan?: string
    type?: string
    status?: string
    photo?: string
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
    const [manualNip, setManualNip] = useState("")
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

    // Auto-submit after a brief pause in typing
    useEffect(() => {
        if (!scannedText) return

        const timer = setTimeout(() => {
            if (scannedText.length > 2) { 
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
        if (!manualNip.trim() || isScanning) return

        setIsManualOpen(false)
        const nip = manualNip.trim()
        setManualNip("")
        
        setIsScanning(true)
        const result = await submitTeacherAttendanceScan(nip)
        
        const newScan: ScanResult = {
            success: result.success || false,
            message: result.message || "Terjadi kesalahan",
            teacherName: result.teacherName,
            status: result.status,
            jabatan: result.jabatan,
            type: result.type,
            photo: result.photo,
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
        const nip = scannedText.trim()
        setScannedText("") 

        const result = await submitTeacherAttendanceScan(nip)
        
        const newScan: ScanResult = {
            success: result.success || false,
            message: result.message || "Terjadi kesalahan",
            teacherName: result.teacherName,
            status: result.status,
            jabatan: result.jabatan,
            type: result.type,
            photo: result.photo,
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
                "bg-[#0a0c10] text-white font-sans transition-all duration-500 flex flex-col overflow-hidden",
                isFullscreen ? "fixed inset-0 z-[9999] p-12" : "min-h-screen p-4 md:p-8"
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
            <div className="flex justify-between items-start mb-8 no-print">
                <div className="flex items-center gap-6">
                    {!isFullscreen && (
                        <button 
                            onClick={() => router.push("/dashboard/staff/attendance")} 
                            className="p-3 bg-white/5 hover:bg-white/10 rounded-2xl transition-all border border-white/5 cursor-pointer"
                        >
                            <ArrowLeft className="w-6 h-6 text-slate-400" />
                        </button>
                    )}

                    <div>
                        <h1 className={cn(
                            "font-black tracking-tight flex items-center gap-4 transition-all duration-500",
                            isFullscreen ? "text-5xl" : "text-3xl"
                        )}>
                            <div className="w-12 h-12 rounded-2xl bg-indigo-600 flex items-center justify-center shadow-2xl shadow-indigo-500/20">
                                <Barcode className="w-7 h-7 text-white" />
                            </div>
                            Presensi Staff
                        </h1>
                        <p className="text-slate-500 font-bold uppercase tracking-[0.2em] text-[10px] mt-2 ml-1 opacity-80">Teacher & Staff Intelligence System</p>
                    </div>
                </div>

                <div className="flex items-center gap-6">
                    <div className="flex items-center gap-4">
                        {scannedText && (
                            <div className="px-5 py-2.5 bg-indigo-500/10 border border-indigo-500/20 rounded-2xl animate-pulse flex items-center gap-3">
                                <RefreshCw className="w-4 h-4 text-indigo-500 animate-spin" />
                                <span className="text-xs font-mono text-indigo-400 tracking-widest">{scannedText}</span>
                            </div>
                        )}
                        
                        <div className="flex gap-2">
                            <button 
                                onClick={() => setAudioEnabled(!audioEnabled)}
                                className={cn(
                                    "p-4 rounded-2xl border transition-all duration-300 flex items-center gap-3 font-black text-[10px] uppercase tracking-[0.15em]",
                                    audioEnabled 
                                        ? "bg-indigo-500/10 border-indigo-500/20 text-indigo-400" 
                                        : "bg-slate-900 border-slate-800 text-slate-600 shadow-inner"
                                )}
                            >
                                {audioEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                                {audioEnabled ? "Voice Enabled" : "Mute"}
                            </button>

                            <button 
                                onClick={toggleFullscreen}
                                className="p-4 rounded-2xl border border-white/5 bg-white/5 hover:bg-white/10 text-slate-400 transition-all flex items-center gap-3 font-black text-[10px] uppercase tracking-[0.15em]"
                            >
                                <Monitor className="w-4 h-4" />
                                {isFullscreen ? "Exit Kiosk" : "Kiosk Mode"}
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
                    <div className="absolute inset-0 bg-black/80 backdrop-blur-md" onClick={() => setIsManualOpen(false)} />
                    <div className="bg-[#0f1115] border border-white/5 p-10 rounded-[4rem] w-full max-w-2xl relative z-10 shadow-[0_40px_100px_rgba(0,0,0,0.8)] animate-in zoom-in-95 duration-300">
                        <button 
                            onClick={() => setIsManualOpen(false)}
                            className="absolute top-8 right-8 p-3 text-slate-500 hover:text-white hover:bg-white/5 rounded-2xl transition-all"
                        >
                            <X size={28} />
                        </button>

                        <div className="space-y-10">
                            <div className="flex items-center gap-6">
                                <div className="w-20 h-20 bg-indigo-600 rounded-[2rem] flex items-center justify-center shadow-xl shadow-indigo-500/20">
                                    <Keyboard className="w-10 h-10 text-white" />
                                </div>
                                <div>
                                    <h2 className="text-4xl font-black tracking-tight text-white">Presensi Manual</h2>
                                    <p className="text-slate-500 font-bold uppercase tracking-[0.4em] text-[10px] mt-2 opacity-80">Masukkan NIP / ID Pegawai</p>
                                </div>
                            </div>

                            <form onSubmit={handleManualSubmit} className="space-y-8">
                                <div className="space-y-4">
                                    <Input 
                                        value={manualNip}
                                        onChange={(e) => setManualNip(e.target.value)}
                                        placeholder="Ketik NIP / ID..."
                                        className="bg-black/40 border-white/5 text-white h-24 text-5xl font-black text-center rounded-[2.5rem] focus:ring-4 focus:ring-indigo-500/20 border-2 transition-all placeholder:text-slate-800"
                                        autoFocus
                                    />
                                </div>
                                <Button 
                                    type="submit" 
                                    className="w-full h-24 rounded-[2.5rem] bg-indigo-600 hover:bg-indigo-500 text-white font-black text-2xl shadow-2xl shadow-indigo-600/30 transition-all active:scale-95 flex items-center justify-center gap-4"
                                    disabled={!manualNip.trim() || isScanning}
                                >
                                    KONFIRMASI KEHADIRAN
                                </Button>
                            </form>
                        </div>
                    </div>
                </div>
            )}


            <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
                <div className={cn(
                    "lg:col-span-12 flex flex-col items-center justify-center space-y-12 transition-all duration-700",
                    isFullscreen ? "py-0" : "py-4"
                )}>
                    {/* Standby Digital Clock */}
                    {isMounted && !lastResult && !isScanning && currentTime && (
                        <div className="text-center space-y-4 mb-4 animate-in fade-in slide-in-from-top-4 duration-1000">
                             <h2 className={cn(
                                "font-black tracking-tighter text-white/90 font-mono",
                                isFullscreen ? "text-[12rem] leading-none" : "text-8xl"
                             )}>
                                {currentTime.toLocaleTimeString('id-ID', { hour12: false, hour: '2-digit', minute: '2-digit' })}
                                <span className="text-indigo-500 animate-pulse">:</span>
                                <span className="text-slate-600 text-[0.5em]">{currentTime.toLocaleTimeString('id-ID', { second: '2-digit' })}</span>
                             </h2>
                             <p className="text-slate-500 font-bold uppercase tracking-[0.6em] text-sm">
                                {currentTime.toLocaleDateString('id-ID', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })}
                             </p>
                        </div>
                    )}

                    <div className={cn(
                        "transition-all duration-700 relative flex flex-col items-center justify-center",
                        isFullscreen ? "w-full max-w-5xl h-[600px]" : "aspect-[16/8] w-full max-w-4xl"
                    )}>
                        <div className={cn(
                            "absolute inset-0 rounded-[4rem] border-4 border-dashed transition-all duration-500 overflow-hidden shadow-[0_0_80px_rgba(0,0,0,0.5)]",
                            lastResult 
                                ? (lastResult.success ? "border-emerald-500 bg-emerald-950/10" : "border-rose-500 bg-rose-950/10")
                                : "border-indigo-500/10 bg-slate-900/30 backdrop-blur-xl"
                        )}>
                            <div className="absolute top-0 left-0 w-full h-[3px] bg-indigo-500 shadow-[0_0_25px_#6366f1] animate-[scan_3s_linear_infinite]" />
                            
                            <div className="absolute inset-0 flex flex-col items-center justify-center p-12">
                                {lastResult ? (
                                    <div className="w-full flex flex-col md:flex-row items-center gap-12 animate-in zoom-in duration-500">
                                        {/* Photo Section */}
                                        <div className="relative group">
                                            <div className={cn(
                                                "absolute -inset-4 rounded-[3rem] blur-2xl opacity-20 group-hover:opacity-30 transition-opacity",
                                                lastResult.success ? "bg-emerald-500" : "bg-rose-500"
                                            )} />
                                            <div className="w-64 h-64 rounded-[2.5rem] bg-slate-800 border-4 border-white/5 overflow-hidden flex items-center justify-center relative shadow-2xl">
                                                {lastResult.photo ? (
                                                    <img src={lastResult.photo} className="w-full h-full object-cover" alt="Profile" />
                                                ) : (
                                                    <User className="w-24 h-24 text-slate-700" />
                                                )}
                                                <div className={cn(
                                                    "absolute top-4 right-4 w-10 h-10 rounded-2xl flex items-center justify-center shadow-lg",
                                                    lastResult.success ? "bg-emerald-500 text-white" : "bg-rose-500 text-white"
                                                )}>
                                                    {lastResult.success ? <CheckCircle2 className="w-6 h-6" /> : <XCircle className="w-6 h-6" />}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Info Section */}
                                        <div className="flex-1 text-center md:text-left space-y-6">
                                            <div className="space-y-1">
                                                <h2 className={cn(
                                                    "text-5xl font-black uppercase tracking-tight",
                                                    lastResult.success ? "text-emerald-400" : "text-rose-400"
                                                )}>
                                                    {lastResult.success ? "ABSEN BERHASIL" : "ABSEN GAGAL"}
                                                </h2>
                                                <p className="text-xl font-bold text-white max-w-md leading-tight opacity-70">{lastResult.message}</p>
                                            </div>
                                            
                                            {lastResult.teacherName && (
                                                <div className="pt-8 border-t border-white/5 space-y-1">
                                                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em]">Detail Pegawai</p>
                                                    <p className={cn(
                                                        "text-4xl font-black tracking-tight",
                                                        lastResult.status === 'LATE' ? 'text-amber-400' : 'text-white'
                                                    )}>
                                                        {lastResult.teacherName}
                                                        {lastResult.status === 'LATE' && <span className="text-xs ml-3 bg-amber-500/20 text-amber-500 px-3 py-1 rounded-full border border-amber-500/30 uppercase tracking-widest font-black">LATE</span>}
                                                    </p>
                                                    <p className="text-lg font-bold text-indigo-400 opacity-80 uppercase tracking-widest">{lastResult.jabatan}</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ) : (
                                    <div className="text-center space-y-8">
                                        <div className="relative">
                                            <div className="absolute inset-0 bg-indigo-500/10 blur-[120px] rounded-full" />
                                            <div className="w-40 h-40 bg-slate-800/20 backdrop-blur-3xl rounded-[3rem] border border-white/5 flex items-center justify-center shadow-[0_30px_60px_rgba(0,0,0,0.5)] mx-auto">
                                                <Barcode className="w-24 h-24 text-indigo-500 animate-pulse" />
                                            </div>
                                        </div>
                                        <div className="space-y-4">
                                            <h2 className="text-5xl font-black text-slate-200 tracking-tight">Scanner Pegawai</h2>
                                            <p className="text-slate-500 font-bold uppercase tracking-[0.4em] text-xs opacity-70">Arahkan Kode QR / Barcode Kartu Ke Lensa</p>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {isScanning && (
                                <div className="absolute inset-0 bg-slate-950/80 flex items-center justify-center backdrop-blur-2xl z-50">
                                    <div className="flex flex-col items-center gap-8">
                                        <div className="w-24 h-24 border-[10px] border-indigo-600 border-t-transparent rounded-full animate-spin" />
                                        <p className="font-black text-indigo-400 tracking-[0.6em] uppercase text-2xl animate-pulse">Memproses Data...</p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {!isFullscreen && (
                    <div className="lg:col-span-12 px-8">
                        <div className="flex items-center justify-between mb-8">
                            <h3 className="text-[10px] font-black tracking-[0.3em] text-slate-500 flex items-center gap-3 uppercase">
                                <Clock className="w-4 h-4 opacity-50" />
                                Histori Presensi Guru / Staff
                            </h3>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
                            {history.slice(0, 5).map((item, idx) => (
                                <div 
                                    key={idx}
                                    className={cn(
                                        "p-6 rounded-[2.5rem] border animate-in slide-in-from-bottom-2 duration-300 flex flex-col justify-between h-44 transition-all group scale-100 hover:scale-[1.02]",
                                        item.success 
                                            ? "bg-[#11141a] border-emerald-500/10 hover:border-emerald-500/30" 
                                            : "bg-[#11141a] border-rose-500/10 hover:border-rose-500/30"
                                    )}
                                >
                                    <div className="flex justify-between items-start">
                                        <div className={cn(
                                            "w-12 h-12 rounded-[1.2rem] flex items-center justify-center shadow-lg",
                                            item.success ? "bg-emerald-500/10 text-emerald-500" : "bg-rose-500/10 text-rose-500"
                                        )}>
                                            {item.success ? <CheckCircle2 className="w-6 h-6" /> : <XCircle className="w-6 h-6" />}
                                        </div>
                                        <span className="text-[10px] font-black text-slate-600 bg-black/40 px-3 py-1.5 rounded-xl border border-white/5">
                                            {item.timestamp.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                                        </span>
                                    </div>
                                    <div className="mt-4">
                                        <p className="text-sm font-black text-white group-hover:text-indigo-400 transition-colors uppercase tracking-tight truncate">
                                            {item.teacherName || "Undefined"}
                                        </p>
                                        <p className={cn(
                                            "text-[10px] font-black uppercase tracking-widest mt-1",
                                            item.success ? "text-emerald-600" : "text-rose-600"
                                        )}>
                                            Absen {item.type || "Error"}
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

                * { box-sizing: border-box; }
                body { background: #0a0c10; cursor: crosshair; }
            `}</style>
        </div>
    )
}
