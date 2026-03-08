"use client"

import { useState, useEffect, useMemo } from "react"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import {
    ChevronLeft,
    ChevronRight,
    Send,
    Timer,
    AlertCircle,
    ShieldAlert,
    Image as ImageIcon,
    Video,
    Camera
} from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { submitExam, updateHeartbeat } from "../../actions"
import { toast } from "sonner"
import { useRouter } from "next/navigation"

export function ExamInterface({ session, studentId, participationId }: { session: any, studentId: string, participationId: string }) {
    const router = useRouter()
    const [currentIdx, setCurrentIdx] = useState(0)
    const [answers, setAnswers] = useState<Record<string, { text: string, media?: string }>>({})
    const [timeLeft, setTimeLeft] = useState(session.duration * 60)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [isFullscreen, setIsFullscreen] = useState(false)
    const [exitCount, setExitCount] = useState(0)
    const [isBlocked, setIsBlocked] = useState(false)

    const questions = useMemo(() => {
        let qs = [...session.package.questions]
        if (session.isRandom) {
            // Seeded shuffle based on studentId + sessionId
            const seed = studentId + session.id
            return seededShuffle(qs, seed)
        }
        return qs
    }, [session, studentId])

    // Heartbeat & Tab Focus Tracking
    useEffect(() => {
        const checkStatus = async (isFocusLost: boolean = false) => {
            const res = await updateHeartbeat(participationId, isFocusLost)
            if (res.success) {
                if (res.isBlocked) setIsBlocked(true)
                if (res.tabFocusCount !== undefined) setExitCount(res.tabFocusCount)
            }
        }

        const interval = setInterval(() => checkStatus(), 30000)

        const handleVisibilityChange = () => {
            if (document.visibilityState === 'hidden') {
                checkStatus(true)
                toast.error("Peringatan: Jangan keluar dari halaman ujian!", {
                    description: "Tindakan ini tercatat di sistem pengawas."
                })
            }
        }

        const handleBeforeUnload = (e: BeforeUnloadEvent) => {
            if (!isSubmitting) {
                e.preventDefault()
                e.returnValue = ''
            }
        }

        const handleFullscreenChange = () => {
            const isFull = !!document.fullscreenElement
            setIsFullscreen(isFull)
            if (!isFull && !isSubmitting) {
                checkStatus(true)
            }
        }

        document.addEventListener('visibilitychange', handleVisibilityChange)
        window.addEventListener('beforeunload', handleBeforeUnload)
        document.addEventListener('fullscreenchange', handleFullscreenChange)

        return () => {
            clearInterval(interval)
            document.removeEventListener('visibilitychange', handleVisibilityChange)
            window.removeEventListener('beforeunload', handleBeforeUnload)
            document.removeEventListener('fullscreenchange', handleFullscreenChange)
        }
    }, [participationId, isSubmitting])

    const enterFullscreen = () => {
        const elem = document.documentElement
        if (elem.requestFullscreen) {
            elem.requestFullscreen().catch(() => {
                toast.error("Gagal masuk mode aman. Gunakan browser modern.")
            })
        }
    }

    // Timer logic
    useEffect(() => {
        if (timeLeft <= 0) {
            handleSubmit()
            return
        }
        const timer = setInterval(() => setTimeLeft(prev => prev - 1), 1000)
        return () => clearInterval(timer)
    }, [timeLeft])

    const formatTime = (seconds: number) => {
        const h = Math.floor(seconds / 3600)
        const m = Math.floor((seconds % 3600) / 60)
        const s = seconds % 60
        return `${h > 0 ? h + ':' : ''}${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
    }

    const currentQuestion = questions[currentIdx]
    const progress = ((currentIdx + 1) / questions.length) * 100

    const handleAnswer = (val: string) => {
        setAnswers(prev => ({
            ...prev,
            [currentQuestion.id]: { ...prev[currentQuestion.id], text: val }
        }))
    }

    async function handleSubmit() {
        if (isSubmitting) return
        setIsSubmitting(true)

        const formattedAnswers = Object.entries(answers).map(([qId, val]) => ({
            questionId: qId,
            answerText: val.text,
            mediaUrl: val.media
        }))

        const res = await submitExam(participationId, formattedAnswers)
        if (res.success) {
            toast.success("Ujian berhasil dikirim!")
            router.push("/dashboard/academic/assessment")
        } else {
            toast.error("Gagal mengirim ujian: " + res.error)
            setIsSubmitting(false)
        }
    }

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col relative">
            {/* Blocked Overlay */}
            {isBlocked && (
                <div className="fixed inset-0 z-[100000] bg-red-600 flex flex-col items-center justify-center p-8 text-center text-white">
                    <div className="bg-white/20 p-8 rounded-[40px] mb-8 animate-pulse">
                        <ShieldAlert size={100} />
                    </div>
                    <h2 className="text-4xl font-black mb-4 uppercase tracking-tighter">UJIAN ANDA TERKUNCI!</h2>
                    <p className="text-red-100 max-w-lg mb-10 text-xl font-medium leading-relaxed">
                        Sistem mendeteksi Anda keluar dari halaman ujian lebih dari 3 kali. Hubungi pengawas untuk membuka blokir agar dapat melanjutkan.
                    </p>
                    <div className="bg-black/20 p-6 rounded-3xl backdrop-blur-sm border border-white/10">
                        <p className="text-sm font-bold opacity-70 mb-1">DATA PELANGGARAN</p>
                        <p className="text-2xl font-black">Laporan Anomali: {exitCount} Kali Keluar</p>
                    </div>
                </div>
            )}

            {/* Security Overlay */}
            {!isFullscreen && !isSubmitting && !isBlocked && (
                <div className="fixed inset-0 z-[99999] bg-slate-900/95 backdrop-blur-md flex flex-col items-center justify-center p-8 text-center animate-in fade-in duration-500">
                    <div className="bg-white/10 p-6 rounded-[40px] mb-8">
                        <AlertCircle size={80} className="text-amber-400 animate-bounce" />
                    </div>
                    <h2 className="text-3xl font-black text-white mb-4">Mode Ujian Terkunci</h2>
                    <p className="text-slate-300 max-w-md mb-10 leading-relaxed font-medium">
                        Untuk menjaga integritas, ujian harus dilakukan dalam mode layar penuh. Klik tombol di bawah untuk masuk kembali.
                    </p>
                    <Button
                        onClick={enterFullscreen}
                        className="rounded-2xl h-16 px-12 bg-primary hover:bg-primary/90 text-white font-black text-xl shadow-2xl shadow-primary/40 hover:scale-105 active:scale-95 transition-all"
                    >
                        Masuk Mode Ujian Aman
                    </Button>
                    <p className="mt-8 text-slate-500 text-xs font-bold uppercase tracking-widest">
                        Keluar dari halaman ini akan dicatat sebagai pelanggaran
                    </p>
                </div>
            )}
            {/* Header */}
            <header className="sticky top-0 z-50 bg-white border-b border-slate-200 px-6 h-20 flex items-center justify-between shadow-sm">
                <div className="flex items-center gap-4">
                    <div className="p-2 bg-primary rounded-xl text-white">
                        <Timer size={24} />
                    </div>
                    <div>
                        <h1 className="font-black text-lg truncate max-w-[200px] md:max-w-md">{session.name}</h1>
                        <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-widest">{session.package.subject.name}</p>
                    </div>
                </div>

                <div className="flex items-center gap-6">
                    <div className={cn(
                        "flex flex-col items-end",
                        timeLeft < 300 ? "text-red-500 animate-pulse" : "text-slate-700"
                    )}>
                        <span className="text-[10px] font-black uppercase tracking-tighter">Sisa Waktu</span>
                        <span className="text-2xl font-black font-mono leading-none">{formatTime(timeLeft)}</span>
                    </div>
                    <Button
                        onClick={() => { if (confirm("Kirim ujian sekarang?")) handleSubmit() }}
                        disabled={isSubmitting}
                        className="rounded-2xl h-12 px-8 bg-emerald-600 hover:bg-emerald-700 text-white font-bold gap-2 shadow-lg shadow-emerald-500/20"
                    >
                        <Send size={18} /> Selesai
                    </Button>
                </div>
            </header>

            {/* Progress Bar */}
            <Progress value={progress} className="h-1.5 rounded-none bg-slate-100" />

            <main className="flex-1 p-6 md:p-10 flex flex-col items-center">
                <div className="w-full max-w-4xl space-y-8">
                    {/* Question Card */}
                    <Card className="rounded-[40px] border-none shadow-2xl shadow-primary/5 overflow-hidden">
                        <CardContent className="p-10 space-y-8">
                            <div className="flex items-center gap-3">
                                <span className="h-10 w-10 bg-primary/10 text-primary rounded-xl flex items-center justify-center font-black text-xl">
                                    {currentIdx + 1}
                                </span>
                                <span className="text-sm font-bold text-muted-foreground uppercase tracking-widest">Pertanyaan dari {questions.length}</span>
                            </div>

                            <div className="space-y-6">
                                <h2 className="text-2xl md:text-3xl font-bold leading-tight text-slate-800">
                                    {currentQuestion.text}
                                </h2>

                                {currentQuestion.mediaUrl && (
                                    <div className="rounded-3xl overflow-hidden border bg-slate-100 max-h-[400px] flex justify-center shadow-inner">
                                        {currentQuestion.mediaType === 'VIDEO' ? (
                                            <video src={currentQuestion.mediaUrl} controls className="w-full" />
                                        ) : (
                                            <img src={currentQuestion.mediaUrl} alt="Question media" className="max-h-[400px] w-auto object-contain" />
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* Options or Textarea */}
                            <div className="pt-6 border-t border-slate-100">
                                {currentQuestion.type === 'PG' ? (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {currentQuestion.options && JSON.parse(currentQuestion.options).map((opt: string, idx: number) => (
                                            <button
                                                key={idx}
                                                onClick={() => handleAnswer(String(idx))}
                                                className={cn(
                                                    "p-6 rounded-3xl border-2 text-left transition-all flex items-center gap-4 group",
                                                    answers[currentQuestion.id]?.text === String(idx)
                                                        ? "bg-primary/5 border-primary shadow-lg shadow-primary/5"
                                                        : "bg-white border-slate-100 hover:border-primary/20 hover:bg-slate-50"
                                                )}
                                            >
                                                <div className={cn(
                                                    "h-10 w-10 rounded-xl flex items-center justify-center font-black text-sm transition-colors",
                                                    answers[currentQuestion.id]?.text === String(idx)
                                                        ? "bg-primary text-white"
                                                        : "bg-slate-100 text-slate-400 group-hover:bg-primary/10 group-hover:text-primary"
                                                )}>
                                                    {['A', 'B', 'C', 'D'][idx]}
                                                </div>
                                                <span className="font-bold flex-1 text-lg">{opt}</span>
                                            </button>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        <textarea
                                            value={answers[currentQuestion.id]?.text || ""}
                                            onChange={(e) => handleAnswer(e.target.value)}
                                            placeholder="Ketik jawaban kamu di sini..."
                                            className="w-full min-h-[250px] p-8 rounded-[32px] border-2 border-slate-100 focus:border-primary focus:ring-4 focus:ring-primary/5 outline-none font-medium text-lg resize-none transition-all placeholder:text-slate-300"
                                        />
                                        <div className="flex gap-4">
                                            <Button variant="outline" className="rounded-2xl h-12 gap-2 font-bold border-dashed border-primary/20 text-primary">
                                                <Camera size={18} /> Ambil Foto Jawaban
                                            </Button>
                                            <Button variant="outline" className="rounded-2xl h-12 gap-2 font-bold border-dashed border-primary/20 text-primary">
                                                <ImageIcon size={18} /> Upload Media
                                            </Button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    {/* Navigation */}
                    <div className="flex justify-between items-center py-10">
                        <Button
                            variant="ghost"
                            disabled={currentIdx === 0}
                            onClick={() => setCurrentIdx(prev => prev - 1)}
                            className="rounded-2xl h-14 px-8 gap-2 font-black text-slate-400 hover:text-primary hover:bg-primary/5 transition-all disabled:opacity-0"
                        >
                            <ChevronLeft size={24} /> SEBELUMNYA
                        </Button>

                        <div className="hidden md:flex gap-2">
                            {questions.map((_: any, idx: number) => (
                                <button
                                    key={idx}
                                    onClick={() => setCurrentIdx(idx)}
                                    className={cn(
                                        "h-3 w-3 rounded-full transition-all",
                                        currentIdx === idx ? "bg-primary w-10" : "bg-slate-200 hover:bg-slate-300"
                                    )}
                                />
                            ))}
                        </div>

                        {currentIdx < questions.length - 1 ? (
                            <Button
                                onClick={() => setCurrentIdx(prev => prev + 1)}
                                className="rounded-2xl h-14 px-10 gap-2 font-black shadow-xl shadow-primary/10"
                            >
                                SELANJUTNYA <ChevronRight size={24} />
                            </Button>
                        ) : (
                            <Button
                                onClick={() => { if (confirm("Kirim ujian sekarang?")) handleSubmit() }}
                                disabled={isSubmitting}
                                className="rounded-2xl h-14 px-12 bg-emerald-600 hover:bg-emerald-700 font-black shadow-xl shadow-emerald-500/10"
                            >
                                KIRIM JAWABAN
                            </Button>
                        )}
                    </div>
                </div>
            </main>
        </div>
    )
}

function seededShuffle(array: any[], seed: string) {
    let m = array.length, t, i
    let seedNum = seed.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)

    while (m) {
        i = Math.floor(random(seedNum++) * m--)
        t = array[m]
        array[m] = array[i]
        array[i] = t
    }
    return array
}

function random(seed: number) {
    let x = Math.sin(seed) * 10000
    return x - Math.floor(x)
}
