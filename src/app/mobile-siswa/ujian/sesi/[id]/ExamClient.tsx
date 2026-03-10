'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { saveAnswer, submitExam, updateTabFocus } from '../../actions'
import { toast } from 'sonner'

type Question = {
    id: string
    text: string
    type: string
    options: string | null
    mediaUrl: string | null
    mediaType: string | null
    weight: number
    order: number
}

type ExamData = {
    session: {
        id: string
        name: string
        duration: number
        endTime: string | Date
        status: string
        packageTitle: string
    }
    participation: { id: string; status: string; startedAt: string | Date }
    questions: Question[]
    existingAnswers: { questionId: string; answerText: string | null }[]
}

export default function ExamClient({ sessionId, data, studentName }: {
    sessionId: string
    data: ExamData
    studentName: string
}) {
    const router = useRouter()
    const { session, existingAnswers } = data

    // Sort: all PG first (by order), then all Essay (by order)
    const sortedQuestions: Question[] = [
        ...data.questions.filter(q => q.type === 'PG').sort((a, b) => a.order - b.order),
        ...data.questions.filter(q => q.type !== 'PG').sort((a, b) => a.order - b.order),
    ]

    const pgQuestions = sortedQuestions.filter(q => q.type === 'PG')
    const essayQuestions = sortedQuestions.filter(q => q.type !== 'PG')
    const pgStartIndex = 0
    const essayStartIndex = pgQuestions.length

    // Initialize answers from existing
    const initAnswers: Record<string, string> = {}
    existingAnswers.forEach(a => { if (a.answerText) initAnswers[a.questionId] = a.answerText })

    const [answers, setAnswers] = useState<Record<string, string>>(initAnswers)
    const [currentIndex, setCurrentIndex] = useState(0)
    const [activeSection, setActiveSection] = useState<'PG' | 'ESSAY'>('PG')
    const [submitting, setSubmitting] = useState(false)
    const [showConfirm, setShowConfirm] = useState(false)
    const [timeLeft, setTimeLeft] = useState(0)
    const [saving, setSaving] = useState(false)
    const [isFocused, setIsFocused] = useState(true)
    const saveTimer = useRef<NodeJS.Timeout | null>(null)

    const currentQuestion = sortedQuestions[currentIndex]

    // Switch section tab → jump to first question of that section
    const switchSection = (section: 'PG' | 'ESSAY') => {
        setActiveSection(section)
        setCurrentIndex(section === 'PG' ? pgStartIndex : essayStartIndex)
    }

    // Keep activeSection in sync when navigating via prev/next/dots
    useEffect(() => {
        setActiveSection(currentIndex < essayStartIndex ? 'PG' : 'ESSAY')
    }, [currentIndex, essayStartIndex])

    // Countdown timer based on endTime
    useEffect(() => {
        const calcTime = () => {
            const end = new Date(session.endTime).getTime()
            const remaining = Math.max(0, Math.floor((end - Date.now()) / 1000))
            setTimeLeft(remaining)

            // Only auto-submit if they had time and now it's gone
            // This prevents an immediate kick-out if they enter exactly at or after end time 
            // after a reset, allowing them to at least see the page or wait for an admin time extension refresh.
            if (remaining === 0 && timeLeft > 0) {
                handleAutoSubmit()
            }
        }

        calcTime()
        const t = setInterval(calcTime, 1000)

        // Background sync: Refresh page state every 10s to catch admin actions (block/stop)
        const syncInterval = setInterval(() => {
            router.refresh()
        }, 10000)

        return () => {
            clearInterval(t)
            clearInterval(syncInterval)
        }
    }, [router, session.endTime, timeLeft]) // eslint-disable-line

    // Security: Tab tracking & beforeunload
    useEffect(() => {
        const handleBeforeUnload = (e: BeforeUnloadEvent) => {
            e.preventDefault()
            e.returnValue = ''
        }

        const handleVisibilityChange = async () => {
            if (document.hidden) {
                // Sudent left the tab
                setIsFocused(false)
                toast.warning('Peringatan: Kamu meninggalkan halaman ujian!', {
                    description: 'Aksi ini tercatat di sistem monitoring.',
                    duration: 5000,
                })
                const res = await updateTabFocus(sessionId)
                if (res?.blocked) {
                    router.refresh()
                }
            } else {
                // Student came back
                setIsFocused(true)
            }
        }

        const handleBlur = () => {
            setIsFocused(false)
        }

        const handleFocus = () => {
            setIsFocused(true)
        }

        window.addEventListener('beforeunload', handleBeforeUnload)
        document.addEventListener('visibilitychange', handleVisibilityChange)
        window.addEventListener('blur', handleBlur)
        window.addEventListener('focus', handleFocus)

        return () => {
            window.removeEventListener('beforeunload', handleBeforeUnload)
            document.removeEventListener('visibilitychange', handleVisibilityChange)
            window.removeEventListener('blur', handleBlur)
            window.removeEventListener('focus', handleFocus)
        }
    }, [sessionId])

    const formatTime = (secs: number) => {
        const h = Math.floor(secs / 3600)
        const m = Math.floor((secs % 3600) / 60)
        const s = secs % 60
        if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
        return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
    }

    const timerColor = timeLeft < 300 ? (timeLeft < 60 ? 'text-red-400' : 'text-amber-400') : 'text-white'

    const handleAnswer = useCallback(async (questionId: string, value: string) => {
        setAnswers(prev => ({ ...prev, [questionId]: value }))
        setSaving(true)
        if (saveTimer.current) clearTimeout(saveTimer.current)
        saveTimer.current = setTimeout(async () => {
            await saveAnswer(sessionId, questionId, value)
            setSaving(false)
        }, 800)
    }, [sessionId])

    const handleAutoSubmit = useCallback(async () => {
        await submitExam(sessionId)
        router.push(`/mobile-siswa/ujian/hasil/${sessionId}`)
    }, [sessionId, router])

    const handleSubmit = async () => {
        setSubmitting(true)
        const res = await submitExam(sessionId)
        if (res.success) router.push(`/mobile-siswa/ujian/hasil/${sessionId}`)
        else {
            alert('Gagal submit. Coba lagi.')
            setSubmitting(false)
        }
    }

    const answeredCount = Object.keys(answers).length
    const pgAnswered = pgQuestions.filter(q => answers[q.id]).length
    const essayAnswered = essayQuestions.filter(q => answers[q.id]).length
    const progress = (answeredCount / sortedQuestions.length) * 100

    // Navigation dots — only show current section
    const sectionQuestions = activeSection === 'PG' ? pgQuestions : essayQuestions
    const sectionOffset = activeSection === 'PG' ? pgStartIndex : essayStartIndex

    const parseOptions = (raw: string | null): { key: string; text: string }[] => {
        if (!raw) return []
        try {
            const parsed = JSON.parse(raw)
            if (Array.isArray(parsed)) return parsed.map((o: any, i: number) => ({
                key: String.fromCharCode(65 + i),
                text: typeof o === 'string' ? o : o.text || o
            }))
        } catch { }
        return []
    }

    return (
        <div className="min-h-screen flex flex-col overflow-x-hidden relative">

            {/* ── Security Overlay when Blurred ── */}
            {!isFocused && (
                <div
                    className="fixed inset-0 z-[100] bg-indigo-950/60 backdrop-blur-xl flex items-center justify-center p-6 text-center"
                    onClick={() => setIsFocused(true)}
                >
                    <div className="bg-indigo-900 border border-white/20 rounded-[40px] p-10 max-w-sm shadow-2xl animate-in fade-in zoom-in duration-300">
                        <div className="text-7xl mb-6">🚫</div>
                        <h2 className="text-white font-black text-3xl mb-3">Fokus Terputus!</h2>
                        <p className="text-white/60 text-base leading-relaxed mb-8">
                            Kamu dilarang meninggalkan halaman ujian. Aktivitas mencurigakan ini telah dilaporkan ke sistem monitoring.
                        </p>
                        <button
                            className="w-full py-4 rounded-2xl bg-white text-indigo-900 font-black text-lg shadow-xl active:scale-95 transition-all"
                            onClick={(e) => {
                                e.stopPropagation();
                                setIsFocused(true);
                                // Request fullscreen if supported and not already in it
                                if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
                                    document.documentElement.requestFullscreen().catch(() => { });
                                }
                            }}
                        >
                            Klik untuk Lanjutkan
                        </button>
                        <p className="mt-4 text-white/30 text-[10px] uppercase font-bold tracking-widest">
                            Terdeteksi: {new Date().toLocaleTimeString()}
                        </p>
                    </div>
                </div>
            )}

            {/* ── Header ── */}
            <header className="sticky top-0 z-20 bg-indigo-950/80 backdrop-blur-xl border-b border-white/10 px-4 py-3">
                <div className="flex items-center justify-between">
                    <div className="flex-1">
                        <p className="text-white/50 text-[10px] font-bold uppercase tracking-widest">{session.name}</p>
                        <p className="text-white font-black text-sm truncate">{session.packageTitle}</p>
                    </div>
                    <div className="text-center mx-3">
                        <div className={`font-black text-2xl tabular-nums ${timerColor}`}>{formatTime(timeLeft)}</div>
                        <p className="text-white/30 text-[9px] uppercase tracking-widest">sisa waktu</p>
                    </div>
                    <div className="flex-1 text-right">
                        <p className="text-white/50 text-xs">{saving ? '⏳ menyimpan...' : '✓ tersimpan'}</p>
                        <p className="text-white/30 text-[10px]">{answeredCount}/{sortedQuestions.length} dijawab</p>
                    </div>
                </div>
                <div className="mt-2 h-1 bg-white/10 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-indigo-400 to-purple-400 rounded-full transition-all duration-500" style={{ width: `${progress}%` }} />
                </div>
            </header>

            {/* ── Section Tabs ── */}
            <div className="flex border-b border-white/10 bg-indigo-950/60 backdrop-blur-sm">
                <button
                    onClick={() => switchSection('PG')}
                    className={`flex-1 py-3 flex flex-col items-center gap-0.5 transition-all ${activeSection === 'PG' ? 'border-b-2 border-indigo-400 text-white' : 'text-white/40 hover:text-white/60'}`}
                >
                    <span className="text-[10px] font-black uppercase tracking-widest">📝 Pilihan Ganda</span>
                    <span className="text-xs font-bold">
                        <span className={pgAnswered === pgQuestions.length && pgQuestions.length > 0 ? 'text-emerald-400' : 'text-white/70'}>{pgAnswered}</span>
                        <span className="text-white/30">/{pgQuestions.length}</span>
                    </span>
                </button>
                {essayQuestions.length > 0 && (
                    <button
                        onClick={() => switchSection('ESSAY')}
                        className={`flex-1 py-3 flex flex-col items-center gap-0.5 transition-all ${activeSection === 'ESSAY' ? 'border-b-2 border-purple-400 text-white' : 'text-white/40 hover:text-white/60'}`}
                    >
                        <span className="text-[10px] font-black uppercase tracking-widest">✍️ Essay</span>
                        <span className="text-xs font-bold">
                            <span className={essayAnswered === essayQuestions.length && essayQuestions.length > 0 ? 'text-emerald-400' : 'text-white/70'}>{essayAnswered}</span>
                            <span className="text-white/30">/{essayQuestions.length}</span>
                        </span>
                    </button>
                )}
            </div>

            {/* ── Question Area ── */}
            <div className="flex-1 px-5 py-6 overflow-y-auto">
                <div className="flex items-center gap-2 mb-5">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center border ${activeSection === 'PG' ? 'bg-indigo-500/20 border-indigo-400/30' : 'bg-purple-500/20 border-purple-400/30'}`}>
                        <span className="text-white font-black text-sm">{currentIndex + 1}</span>
                    </div>
                    <div>
                        <p className="text-white/40 text-xs uppercase tracking-widest">Soal {currentIndex + 1} dari {sortedQuestions.length}</p>
                        <p className="text-white/60 text-[10px]">
                            {currentQuestion?.type === 'PG' ? '📝 Pilihan Ganda' : '✍️ Essay'} • Bobot {currentQuestion?.weight}
                        </p>
                    </div>
                </div>

                <div className="bg-white/10 border border-white/15 rounded-2xl p-5 mb-5 overflow-hidden">
                    <div
                        className="text-white text-base leading-relaxed font-medium break-words overflow-wrap-anywhere"
                        style={{ wordBreak: 'break-word', overflowWrap: 'anywhere' }}
                        dangerouslySetInnerHTML={{ __html: currentQuestion?.text || '' }}
                    />
                    {currentQuestion?.mediaUrl && (
                        <img src={currentQuestion.mediaUrl} alt="Media soal" className="mt-3 rounded-xl w-full object-cover max-h-48" />
                    )}
                </div>

                {currentQuestion?.type === 'PG' ? (
                    <div className="flex flex-col gap-3">
                        {parseOptions(currentQuestion.options).map(opt => {
                            const isSelected = answers[currentQuestion.id] === opt.key
                            return (
                                <button
                                    key={opt.key}
                                    onClick={() => handleAnswer(currentQuestion.id, opt.key)}
                                    className={`w-full text-left rounded-2xl px-5 py-4 border transition-all active:scale-[0.98] flex items-start gap-4 ${isSelected
                                        ? 'bg-white text-indigo-900 border-white shadow-xl shadow-white/10'
                                        : 'bg-white/10 text-white border-white/15 hover:bg-white/15'
                                        }`}
                                >
                                    <span className={`w-7 h-7 rounded-lg flex-shrink-0 flex items-center justify-center font-black text-sm mt-0.5 ${isSelected ? 'bg-indigo-600 text-white' : 'bg-white/10 text-white/60'}`}>
                                        {opt.key}
                                    </span>
                                    <span className="text-sm leading-relaxed font-medium pt-0.5 break-words min-w-0 flex-1" style={{ wordBreak: 'break-word' }}>{opt.text}</span>
                                </button>
                            )
                        })}
                    </div>
                ) : (
                    <textarea
                        value={answers[currentQuestion?.id] || ''}
                        onChange={e => handleAnswer(currentQuestion.id, e.target.value)}
                        placeholder="Tulis jawabanmu di sini..."
                        rows={6}
                        className="w-full rounded-2xl bg-white/10 border border-white/15 px-5 py-4 text-white placeholder-white/30 text-sm leading-relaxed resize-none focus:outline-none focus:border-white/40 focus:bg-white/15 transition-all"
                    />
                )}
            </div>

            {/* ── Navigation & Dots ── */}
            <div className="sticky bottom-0 bg-indigo-950/80 backdrop-blur-xl border-t border-white/10 px-4 py-4">
                <div className="flex gap-3 mb-3">
                    <button
                        onClick={() => setCurrentIndex(i => Math.max(0, i - 1))}
                        disabled={currentIndex === 0}
                        className="flex-1 h-12 rounded-xl bg-white/10 border border-white/15 text-white font-bold disabled:opacity-30 hover:bg-white/15 active:scale-95 transition-all"
                    >
                        ← Sebelumnya
                    </button>
                    {currentIndex < sortedQuestions.length - 1 ? (
                        <button
                            onClick={() => setCurrentIndex(i => Math.min(sortedQuestions.length - 1, i + 1))}
                            className="flex-1 h-12 rounded-xl bg-white text-indigo-900 font-black hover:bg-white/90 active:scale-95 transition-all"
                        >
                            Selanjutnya →
                        </button>
                    ) : (
                        <button
                            onClick={() => setShowConfirm(true)}
                            className="flex-1 h-12 rounded-xl bg-emerald-500 text-white font-black hover:bg-emerald-400 active:scale-95 transition-all shadow-xl shadow-emerald-500/20"
                        >
                            Selesai ✓
                        </button>
                    )}
                </div>

                {/* Dots — only for current section */}
                <div className="flex flex-wrap gap-1.5 justify-center">
                    {sectionQuestions.map((q, i) => {
                        const gi = sectionOffset + i
                        const isActive = gi === currentIndex
                        const isAnswered = !!answers[q.id]
                        const activeCls = activeSection === 'PG' ? 'bg-indigo-400 text-white' : 'bg-purple-400 text-white'
                        const answeredCls = activeSection === 'PG' ? 'bg-indigo-400/40 text-white border border-indigo-400/30' : 'bg-purple-400/40 text-white border border-purple-400/30'
                        return (
                            <button
                                key={q.id}
                                onClick={() => setCurrentIndex(gi)}
                                className={`w-8 h-8 rounded-lg text-xs font-bold transition-all ${isActive ? `${activeCls} scale-110 shadow-lg` : isAnswered ? answeredCls : 'bg-white/10 text-white/50 border border-white/10'}`}
                            >
                                {gi + 1}
                            </button>
                        )
                    })}
                </div>
            </div>

            {/* ── Confirm Submit Dialog ── */}
            {showConfirm && (
                <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-indigo-900 border border-white/20 rounded-3xl p-7 w-full max-w-sm shadow-2xl">
                        <div className="text-4xl text-center mb-4">📤</div>
                        <h3 className="text-white font-black text-xl text-center mb-3">Kumpulkan Jawaban?</h3>
                        <div className="flex gap-4 justify-center mb-3 bg-white/5 rounded-2xl p-4">
                            <div className="text-center flex-1">
                                <div className="text-xl font-black text-indigo-300">{pgAnswered}<span className="text-white/30 font-normal text-sm">/{pgQuestions.length}</span></div>
                                <div className="text-[10px] uppercase text-white/40 font-bold mt-0.5">📝 PG</div>
                            </div>
                            <div className="w-px bg-white/10" />
                            <div className="text-center flex-1">
                                <div className="text-xl font-black text-purple-300">{essayAnswered}<span className="text-white/30 font-normal text-sm">/{essayQuestions.length}</span></div>
                                <div className="text-[10px] uppercase text-white/40 font-bold mt-0.5">✍️ Essay</div>
                            </div>
                        </div>
                        {answeredCount < sortedQuestions.length && (
                            <p className="text-amber-400 text-xs text-center font-medium">⚠️ Masih ada {sortedQuestions.length - answeredCount} soal belum dijawab!</p>
                        )}
                        <div className="flex gap-3 mt-5">
                            <button onClick={() => setShowConfirm(false)} className="flex-1 py-3 rounded-2xl bg-white/10 border border-white/15 text-white font-bold hover:bg-white/20 transition-all">
                                Kembali
                            </button>
                            <button
                                onClick={handleSubmit}
                                disabled={submitting}
                                className="flex-[2] py-3 rounded-2xl bg-emerald-500 text-white font-black shadow-xl hover:bg-emerald-400 active:scale-95 transition-all disabled:opacity-60"
                            >
                                {submitting ? 'Mengumpulkan...' : 'Ya, Kumpulkan ✓'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
