"use client"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import {
    BookCheck,
    ChevronLeft,
    CheckCircle2,
    Loader2,
    Users,
    ClipboardCheck,
    Search,
    UserCheck,
    Award,
    Wand2,
    MessageSquareText,
    PanelLeftClose,
    PanelLeftOpen,
    Menu
} from "lucide-react"
import { upsertStudentAnswerScore, gradeWithAI, gradeBulkWithAI, gradeWithGroq, gradeBulkWithGroq, bulkGradeParticipations, publishExamResult } from "../../actions"
import { toast } from "sonner"
import Link from "next/link"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { useSidebar } from "@/components/layout/SidebarContext"

import { useSearchParams, useRouter } from "next/navigation"

export function GradingClient({ initialParticipation, siblings }: { initialParticipation: any, siblings: any[] }) {
    const { close: closeMainSidebar, open: openMainSidebar } = useSidebar()
    const searchParams = useSearchParams()
    const router = useRouter()

    // Check if sidebar was open from URL
    const isSidebarOpenParam = searchParams.get('sidebar') === 'open'
    const [current, setCurrent] = useState(initialParticipation)
    const [gradingScores, setGradingScores] = useState<Record<string, number>>({})
    const [isSaving, setIsSaving] = useState(false)
    const [isAIGradingAll, setIsAIGradingAll] = useState(false)
    const [isBulkGradingSiblings, setIsBulkGradingSiblings] = useState(false)
    const [searchStudent, setSearchStudent] = useState("")
    const [gradingAI, setGradingAI] = useState<Record<string, boolean>>({})
    const [aiFeedbacks, setAiFeedbacks] = useState<Record<string, string>>({})
    const [isSidebarOpen, setIsSidebarOpen] = useState(isSidebarOpenParam)
    const [selectedAgent, setSelectedAgent] = useState<'gemini' | 'groq'>('groq')
    const [questionFilter, setQuestionFilter] = useState<'ALL' | 'PG' | 'ESSAY'>('ESSAY')
    const questionRefs = useRef<Record<string, HTMLTableRowElement | null>>({})

    // Sync sidebar state with URL dynamically
    useEffect(() => {
        const open = searchParams.get('sidebar') === 'open'
        setIsSidebarOpen(open)
    }, [searchParams])

    // Sync current state when initialParticipation changes (e.g., after router.refresh())
    useEffect(() => {
        setCurrent(initialParticipation)
    }, [initialParticipation])

    useEffect(() => {
        const scores: any = {}
        const pkgQuestions = current.session?.package?.questions || []
        pkgQuestions.forEach((q: any) => {
            const ans = current.answers?.find((a: any) => a.questionId === q.id)
            if (q.type !== 'PG') {
                scores[q.id] = ans?.score || 0
            }
            if (ans?.aiFeedback) {
                setAiFeedbacks(prev => ({ ...prev, [q.id]: ans.aiFeedback }))
            }
        })
        setGradingScores(scores)
    }, [current.id]) // Depend on current.id to re-initialize ONLY when student changes

    const handleSave = async () => {
        setIsSaving(true)
        try {
            let lastScore = current.score
            for (const [qId, score] of Object.entries(gradingScores)) {
                const res = await upsertStudentAnswerScore(current.id, qId, score, aiFeedbacks[qId])
                if (res.success) {
                    lastScore = res.score
                }
            }
            
            // Update local state for immediate feedback
            setCurrent((prev: any) => ({ ...prev, score: lastScore }))
            
            toast.success("Penilaian berhasil disimpan")
            router.refresh()
        } catch (error: any) {
            toast.error("Gagal menyimpan penilaian: " + error.message)
        } finally {
            setIsSaving(false)
        }
    }

    const handleBulkAIGradeSiblings = async () => {
        const studentIds = siblings.map(s => s.id)
        if (studentIds.length === 0) return

        if (!confirm(`Mulai pemeriksaan AI untuk SEMUA (${studentIds.length}) siswa di sesi ini? Progres akan otomatis tersimpan.`)) return

        setIsBulkGradingSiblings(true)
        toast.info(`Memulai pemeriksaan massal via ${selectedAgent.toUpperCase()}...`)

        try {
            const res = await bulkGradeParticipations(studentIds, selectedAgent)
            if (res.success) {
                toast.success(`Selesai! Berhasil memeriksa ${res.count} siswa.`)
                router.refresh()
            } else {
                toast.error(res.error)
            }
        } catch (error: any) {
            toast.error(error.message)
        } finally {
            setIsBulkGradingSiblings(false)
        }
    }

    const handleAIGrade = async (questionId: string, questionText: string, studentAnswer: string, maxScore: number) => {
        setGradingAI(prev => ({ ...prev, [questionId]: true }))
        try {
            const result = selectedAgent === 'gemini'
                ? await gradeWithAI(questionText, studentAnswer, maxScore)
                : await gradeWithGroq(questionText, studentAnswer, maxScore)

            if (result.success) {
                setGradingScores(prev => ({ ...prev, [questionId]: result.score }))
                setAiFeedbacks(prev => ({ ...prev, [questionId]: result.feedback }))
                toast.success(`${selectedAgent === 'gemini' ? 'Gemini' : 'Groq'} berhasil menilai`)
            } else {
                toast.error(`AI gagal menilai: ${result.error}`)
            }
        } catch (error) {
            toast.error("Terjadi kesalahan sistem")
        } finally {
            setGradingAI(prev => ({ ...prev, [questionId]: false }))
        }
    }


    const filteredSiblings = siblings.filter(s =>
        s.student?.name?.toLowerCase().includes(searchStudent.toLowerCase()) ||
        s.student?.nis?.includes(searchStudent)
    )

    const allQuestions = (current.session?.package?.questions || []).sort((a: any, b: any) => a.order - b.order)
    const essayQuestions = allQuestions.filter((q: any) => q.type !== 'PG')
    const pgQuestions = allQuestions.filter((q: any) => q.type === 'PG')

    const filteredQuestionsTable = allQuestions.filter((q: any) => {
        if (questionFilter === 'ALL') return true
        if (questionFilter === 'PG') return q.type === 'PG'
        if (questionFilter === 'ESSAY') return q.type !== 'PG'
        return true
    })

    const handleAIGradeAll = async () => {
        if (essayQuestions.length === 0) return

        const itemsToGrade = essayQuestions
            .map((q: any) => {
                const ans = current.answers?.find((a: any) => a.questionId === q.id)
                return {
                    questionId: q.id,
                    questionText: q.text,
                    studentAnswer: ans?.answerText || "",
                    maxScore: q.weight
                }
            })
            .filter((item: any) => item.studentAnswer.trim() !== "")

        if (itemsToGrade.length === 0) {
            toast.warning("Tidak ada jawaban essay untuk diperiksa.")
            return
        }

        setIsAIGradingAll(true)
        toast.info(`Memulai pemeriksaan ${selectedAgent === 'gemini' ? 'Gemini' : 'Groq'} untuk ${itemsToGrade.length} soal sekaligus...`)

        try {
            const result = selectedAgent === 'gemini'
                ? await gradeBulkWithAI(itemsToGrade)
                : await gradeBulkWithGroq(itemsToGrade)

            if (result.success && result.results) {
                const newScores = { ...gradingScores }
                const newFeedbacks = { ...aiFeedbacks }

                result.results.forEach((res: any) => {
                    newScores[res.id] = res.score
                    newFeedbacks[res.id] = res.feedback
                })

                setGradingScores(newScores)
                setAiFeedbacks(newFeedbacks)
                toast.success("Pemeriksaan AI untuk semua soal selesai!")
            } else {
                toast.error(`Gagal memeriksa semua: ${result.error || 'Terjadi kesalahan'}`)
            }
        } catch (error) {
            console.error(error)
            toast.error("Terjadi kesalahan saat memeriksa semua soal.")
        } finally {
            setIsAIGradingAll(false)
        }
    }

    // PG Calculations for summary
    const pgSummary = pgQuestions.reduce((acc: any, q: any) => {
        const ans = current.answers?.find((a: any) => a.questionId === q.id)
        const isCorrect = ans?.isCorrect === true
        const orderNum = allQuestions.findIndex((aq: any) => aq.id === q.id) + 1
        return {
            correct: acc.correct + (isCorrect ? 1 : 0),
            score: acc.score + (ans?.score || 0),
            totalWeight: acc.totalWeight + q.weight,
            results: [...acc.results, { id: q.id, isCorrect, num: orderNum }]
        }
    }, { correct: 0, score: 0, totalWeight: 0, results: [] })

    // Handler to scroll to question
    const scrollToQuestion = (id: string) => {
        const el = questionRefs.current[id]
        if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' })
            el.classList.add('bg-indigo-50/50')
            setTimeout(() => el.classList.remove('bg-indigo-50/50'), 2000)
        } else {
            toast.info("Soal ini adalah Pilihan Ganda (PG).")
        }
    }

    // Handler for sidebar toggle with URL sync
    const toggleSidebar = (open: boolean) => {
        setIsSidebarOpen(open)
        const params = new URLSearchParams(searchParams.toString())
        if (open) {
            params.set('sidebar', 'open')
        } else {
            params.delete('sidebar')
        }
        router.replace(`${window.location.pathname}?${params.toString()}`, { scroll: false })
    }

    return (
        <div className="flex h-[calc(100vh-4rem)] bg-slate-50 overflow-hidden relative">
            {/* Sidebar Toggle Button (Hidden when sidebar open) */}
            {!isSidebarOpen && (
                <div className="absolute left-4 top-4 z-40 animate-in fade-in zoom-in slide-in-from-left-4">
                    <Button
                        size="icon"
                        variant="secondary"
                        className="h-10 w-10 bg-white border border-slate-200 shadow-md text-slate-600 hover:bg-slate-50 rounded-xl"
                        onClick={() => toggleSidebar(true)}
                    >
                        <PanelLeftOpen size={20} />
                    </Button>
                </div>
            )}

            {/* Sidebar: Student List */}
            <div className={cn(
                "bg-white border-r flex flex-col shrink-0 transition-all duration-300 ease-in-out relative z-30",
                isSidebarOpen ? "w-80" : "w-0 overflow-hidden"
            )}>
                <div className="p-4 border-b space-y-3 bg-white/50 backdrop-blur-sm sticky top-0 z-10">
                    <div className="flex items-center justify-between">
                        <Link href="/dashboard/academic/assessment?tab=monitoring">
                            <Button variant="ghost" size="sm" className="h-8 px-2 gap-2 text-slate-500 font-bold hover:bg-slate-100">
                                <ChevronLeft size={14} /> Kembali
                            </Button>
                        </Link>
                        <div className="flex items-center gap-1">
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-slate-400 hover:text-indigo-600"
                                onClick={() => openMainSidebar()}
                                title="Buka Sidebar Utama"
                            >
                                <Menu size={18} />
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-slate-400"
                                onClick={() => toggleSidebar(false)}
                                title="Tutup Daftar Siswa"
                            >
                                <PanelLeftClose size={18} />
                            </Button>
                        </div>
                    </div>
                    <div className="space-y-0.5">
                        <h2 className="text-lg font-black text-slate-800 leading-none">Daftar Siswa</h2>
                        <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 truncate">Sesi: {current.session?.name}</p>
                    </div>
                    <div className="flex gap-2">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                            <Input
                                placeholder="Cari Nama / NIS..."
                                className="pl-9 h-9 rounded-xl border-slate-100 bg-slate-50/50 text-[11px]"
                                value={searchStudent}
                                onChange={(e) => setSearchStudent(e.target.value)}
                            />
                        </div>
                        <Button
                            variant="outline"
                            size="icon"
                            className="h-9 w-9 shrink-0 rounded-xl border-purple-200 bg-purple-50 text-purple-600 hover:bg-purple-100 shadow-sm"
                            onClick={handleBulkAIGradeSiblings}
                            disabled={isBulkGradingSiblings || siblings.length === 0}
                            title="Periksa AI Semua Siswa"
                        >
                            {isBulkGradingSiblings ? <Loader2 size={14} className="animate-spin" /> : <Wand2 size={14} />}
                        </Button>
                    </div>

                </div>

                <div className="flex-1 overflow-y-auto p-2 space-y-1 bg-slate-50/30">
                    {filteredSiblings.map((s) => {
                        const totalEssays = essayQuestions.length;
                        const gradedEssaysCount = (s.answers || []).filter((a: any) => a.question.type !== 'PG' && (a.score > 0 || (a.aiFeedback && a.aiFeedback.trim() !== ""))).length;
                        const hasEssays = totalEssays > 0;
                        const isGraded = hasEssays && gradedEssaysCount > 0;

                        return (
                            <Link
                                key={s.id}
                                href={`/dashboard/academic/assessment/grading/${s.id}${isSidebarOpen ? '?sidebar=open' : ''}`}
                                scroll={false}
                            >
                                <div className={cn(
                                    "p-3 rounded-xl transition-all cursor-pointer group flex items-center gap-3",
                                    s.id === current.id
                                        ? "bg-indigo-600 shadow-lg shadow-indigo-100 ring-2 ring-indigo-50"
                                        : "hover:bg-white hover:shadow-sm border border-transparent"
                                )}>
                                    <div className={cn(
                                        "h-8 w-8 rounded-lg flex items-center justify-center font-black text-xs shrink-0",
                                        s.id === current.id ? "bg-white/20 text-white" : "bg-slate-200 text-slate-500 group-hover:bg-indigo-50 group-hover:text-indigo-600"
                                    )}>
                                        {s.student?.name?.[0].toUpperCase()}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <div className={cn("font-black text-xs truncate block", s.id === current.id ? "text-white" : "text-slate-700")}>
                                            {s.student?.name}
                                        </div>
                                        <div className={cn("text-[9px] font-bold uppercase tracking-wider", s.id === current.id ? "text-indigo-100/70" : "text-slate-400")}>
                                            NIS: {s.student?.nis}
                                        </div>
                                        {hasEssays && (
                                            <div className="mt-1">
                                                <Badge variant="outline" className={cn(
                                                    "text-[8px] font-black uppercase tracking-wider px-1.5 h-3.5 border-none",
                                                    isGraded 
                                                        ? (s.id === current.id ? "bg-emerald-400/30 text-emerald-100" : "bg-emerald-100 text-emerald-600")
                                                        : (s.id === current.id ? "bg-white/20 text-white" : "bg-rose-100 text-rose-500")
                                                )}>
                                                    {isGraded ? '✓ Sudah Diperiksa' : '✗ Belum Diperiksa'}
                                                </Badge>
                                            </div>
                                        )}
                                    </div>
                                    {s.score > 0 && !hasEssays && (
                                        <CheckCircle2 size={12} className={s.id === current.id ? "text-indigo-200 shrink-0" : "text-emerald-500 shrink-0"} />
                                    )}
                                </div>
                            </Link>
                        )
                    })}
                </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 overflow-y-auto w-full transition-all duration-300">
                <div className="w-full p-4 lg:p-6 space-y-6">

                    {/* Header Section */}
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                        {/* Informasi Ujian */}
                        <div className="bg-white rounded-[20px] p-4 border border-slate-100 shadow-sm flex items-center justify-between gap-4">
                            <div className="flex items-center gap-3">
                                <div className="h-10 w-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600 shrink-0">
                                    <Award size={20} />
                                </div>
                                <div className="grid grid-cols-1 gap-y-0.5">
                                    <div className="space-y-0.5">
                                        <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest leading-none">Mata Pelajaran</div>
                                        <div className="font-black text-xs text-slate-700 whitespace-nowrap">{current.session?.package?.subject?.name}</div>
                                    </div>
                                    <div className="space-y-0.5">
                                        <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest leading-none">Paket Soal</div>
                                        <div className="font-black text-[10px] text-slate-500 truncate max-w-[150px]">{current.session?.package?.title}</div>
                                    </div>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 pr-2 border-l border-slate-100 pl-4">
                                <div className="text-right">
                                    <div className="text-[8px] font-bold text-slate-400 uppercase tracking-tighter">PG / Essay</div>
                                    <div className="font-black text-[10px] text-slate-600">{pgQuestions.length} / {essayQuestions.length}</div>
                                </div>
                            </div>
                        </div>

                        {/* Hasil Jawaban Ganda (PG) */}
                        <div className="bg-white rounded-[20px] p-4 border border-slate-100 shadow-sm flex flex-col gap-3">
                            <div className="flex items-center justify-between gap-4">
                                <div className="flex items-center gap-3">
                                    <div className="h-10 w-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600 shrink-0">
                                        <ClipboardCheck size={20} />
                                    </div>
                                    <div className="space-y-0.5">
                                        <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest leading-none">Hasil Pilihan Ganda</div>
                                        <div className="font-black text-xs text-emerald-600">{pgSummary.correct} Benar <span className="text-slate-300 font-medium mx-1">/</span> {pgQuestions.length} Soal</div>
                                    </div>
                                </div>
                                <div className="bg-emerald-50/50 rounded-xl px-3 py-1.5 border border-emerald-100/50 text-right min-w-[60px]">
                                    <span className="block text-[8px] uppercase font-black text-emerald-600/60 leading-none mb-0.5">Skor PG</span>
                                    <div className="text-sm font-black text-emerald-700">{pgSummary.score.toFixed(1)}</div>
                                </div>
                            </div>

                            {/* Question Grid */}
                            <div className="flex flex-wrap gap-1 mt-1">
                                {allQuestions.map((q: any, idx: number) => {
                                    const ans = current.answers?.find((a: any) => a.questionId === q.id)
                                    const isPG = q.type === 'PG'
                                    if (isPG) {
                                        const isCorrect = ans?.isCorrect === true
                                        return (
                                            <button
                                                key={q.id}
                                                onClick={() => scrollToQuestion(q.id)}
                                                className={cn(
                                                    "w-5 h-5 rounded-md flex items-center justify-center text-[8px] font-black border transition-all",
                                                    isCorrect
                                                        ? "bg-emerald-500 border-emerald-600 text-white shadow-sm shadow-emerald-100"
                                                        : "bg-rose-500 border-rose-600 text-white shadow-sm shadow-rose-100"
                                                )}
                                            >
                                                {idx + 1}
                                            </button>
                                        )
                                    } else {
                                        const hasScore = gradingScores[q.id] > 0 || (ans?.score > 0)
                                        return (
                                            <button
                                                key={q.id}
                                                onClick={() => scrollToQuestion(q.id)}
                                                className={cn(
                                                    "w-5 h-5 rounded-md flex items-center justify-center text-[8px] font-black border transition-all",
                                                    hasScore
                                                        ? "bg-indigo-500 border-indigo-600 text-white shadow-sm"
                                                        : "bg-slate-100 border-slate-200 text-slate-400 hover:border-indigo-400 hover:text-indigo-600"
                                                )}
                                            >
                                                {idx + 1}
                                            </button>
                                        )
                                    }
                                })}
                            </div>
                        </div>

                        {/* Student Card */}
                        <div className="bg-indigo-600 rounded-[20px] p-4 px-6 text-white shadow-lg shadow-indigo-100/30 flex justify-between items-center gap-4 relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-24 h-24 bg-white/5 rounded-full -mr-12 -mt-12" />
                            <div className="flex items-center gap-4 relative z-10 min-w-0 flex-1">
                                <div className="h-10 w-10 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center font-black text-lg border border-white/20 shrink-0">
                                    {current.student?.name?.[0]}
                                </div>
                                <div className="min-w-0">
                                    <h1 className="text-base font-black flex items-center gap-2 truncate">
                                        {current.student?.name}
                                        <Badge className="bg-white/20 text-[8px] font-black uppercase tracking-tighter px-1.5 h-4 border-none">Siswa</Badge>
                                    </h1>
                                    <p className="text-[9px] font-bold opacity-70 uppercase tracking-widest truncate">NIS: {current.student?.nis} • {current.student?.rombel?.name}</p>
                                </div>
                            </div>
                            <div className="bg-white/10 backdrop-blur-md border border-white/10 rounded-xl p-2 px-6 text-center shrink-0 relative z-10 flex flex-col items-center gap-1 group/score">
                                <span className="block text-[8px] uppercase font-black opacity-60">Total Skor</span>
                                <div className="text-xl font-black">{current.score?.toFixed(1) || '0.0'}</div>
                                <Button 
                                    size="sm" 
                                    variant="ghost" 
                                    className="h-6 w-full mt-1 bg-emerald-500/20 hover:bg-emerald-500/40 text-emerald-100 border-none rounded-lg text-[8px] font-black uppercase flex gap-1 items-center justify-center p-0"
                                    onClick={async () => {
                                        toast.promise(publishExamResult(current.id), {
                                            loading: 'Mengirim WA...',
                                            success: 'Berhasil terkirim!',
                                            error: 'Gagal mengirim'
                                        })
                                    }}
                                >
                                    <MessageSquareText size={10} /> Kirim Hasil
                                </Button>
                            </div>
                        </div>
                    </div>

                    {/* Grading Area */}
                    <div className="bg-white rounded-[24px] border border-slate-100 shadow-sm overflow-hidden flex flex-col">
                        <div className="p-4 px-6 border-b border-slate-50 flex justify-between items-center bg-slate-50/20">
                            <div className="flex items-center gap-2">
                                <BookCheck className="text-purple-500" size={20} />
                                <span className="font-black text-slate-700 uppercase tracking-widest text-[11px]">Daftar Soal & Detail Penilaian</span>
                            </div>

                            <div className="flex items-center gap-3">
                                {/* Question Type Filter */}
                                <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200 shadow-sm mr-2">
                                    <button
                                        onClick={() => setQuestionFilter('ALL')}
                                        className={cn(
                                            "px-2.5 py-1 rounded-md text-[9px] font-black uppercase tracking-widest transition-all",
                                            questionFilter === 'ALL'
                                                ? "bg-white text-indigo-600 shadow-sm border border-slate-100"
                                                : "text-slate-400 hover:text-slate-600"
                                        )}
                                    >
                                        Semua
                                    </button>
                                    <button
                                        onClick={() => setQuestionFilter('PG')}
                                        className={cn(
                                            "px-2.5 py-1 rounded-md text-[9px] font-black uppercase tracking-widest transition-all",
                                            questionFilter === 'PG'
                                                ? "bg-white text-emerald-600 shadow-sm border border-slate-100"
                                                : "text-slate-400 hover:text-slate-600"
                                        )}
                                    >
                                        Ganda
                                    </button>
                                    <button
                                        onClick={() => setQuestionFilter('ESSAY')}
                                        className={cn(
                                            "px-2.5 py-1 rounded-md text-[9px] font-black uppercase tracking-widest transition-all",
                                            questionFilter === 'ESSAY'
                                                ? "bg-white text-purple-600 shadow-sm border border-slate-100"
                                                : "text-slate-400 hover:text-slate-600"
                                        )}
                                    >
                                        Essay
                                    </button>
                                </div>

                                {/* Agent Selection & AI Periksa Semua - Only show for ALL or ESSAY */}
                                {questionFilter !== 'PG' && (
                                    <>
                                        <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200 shadow-sm mr-2 animate-in fade-in slide-in-from-right-2">
                                            <button
                                                onClick={() => setSelectedAgent('gemini')}
                                                className={cn(
                                                    "px-2.5 py-1 rounded-md text-[9px] font-black uppercase tracking-widest transition-all",
                                                    selectedAgent === 'gemini'
                                                        ? "bg-white text-indigo-600 shadow-sm border border-slate-100"
                                                        : "text-slate-400 hover:text-slate-600"
                                                )}
                                            >
                                                Gemini
                                            </button>
                                            <button
                                                onClick={() => setSelectedAgent('groq')}
                                                className={cn(
                                                    "px-2.5 py-1 rounded-md text-[9px] font-black uppercase tracking-widest transition-all",
                                                    selectedAgent === 'groq'
                                                        ? "bg-white text-orange-600 shadow-sm border border-slate-100"
                                                        : "text-slate-400 hover:text-slate-600"
                                                )}
                                            >
                                                Groq
                                            </button>
                                        </div>

                                        <Button
                                            onClick={handleAIGradeAll}
                                            disabled={isAIGradingAll || essayQuestions.length === 0}
                                            variant="outline"
                                            className="border-purple-200 bg-purple-50 text-purple-600 hover:bg-purple-100 rounded-xl font-black px-4 shadow-sm h-9 text-xs gap-2 animate-in fade-in slide-in-from-right-2"
                                        >
                                            {isAIGradingAll ? <Loader2 className="animate-spin" size={16} /> : <Wand2 size={16} />}
                                            AI Periksa Semua
                                        </Button>
                                    </>
                                )}
                                <Button
                                    onClick={handleSave}
                                    disabled={isSaving || essayQuestions.length === 0}
                                    className="bg-indigo-600 hover:bg-indigo-700 rounded-xl font-black px-6 shadow-md shadow-indigo-100 h-9 text-xs"
                                >
                                    {isSaving ? <Loader2 className="animate-spin mr-2" /> : <CheckCircle2 className="mr-2" size={16} />}
                                    Simpan Semua Nilai
                                </Button>
                            </div>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse min-w-[1000px]">
                                <thead>
                                    <tr className="bg-slate-50/10 border-b border-slate-100 font-bold">
                                        <th className="p-4 px-6 text-[10px] text-slate-400 uppercase tracking-widest w-16 text-center">No</th>
                                        <th className="p-4 px-6 text-[10px] text-slate-400 uppercase tracking-widest">Detail Pertanyaan & Jawaban Siswa</th>
                                        <th className="p-4 px-6 text-[10px] text-slate-400 uppercase tracking-widest w-80">Koreksi & Skor</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50">
                                    {filteredQuestionsTable.map((q: any) => {
                                        const ans = current.answers?.find((a: any) => a.questionId === q.id)
                                        const isPG = q.type === 'PG'
                                        // Find original index from allQuestions for consistent numbering
                                        const originalIdx = allQuestions.findIndex((aq: any) => aq.id === q.id)
                                        return (
                                            <tr
                                                key={q.id}
                                                ref={el => { questionRefs.current[q.id] = el }}
                                                className={cn(
                                                    "hover:bg-slate-50/5 transition-all duration-200 group scroll-mt-20",
                                                    isPG && "bg-slate-50/10"
                                                )}
                                            >
                                                <td className="p-6 px-6 align-top text-center">
                                                    <div className={cn(
                                                        "h-8 w-8 rounded-lg flex items-center justify-center font-black text-xs mx-auto transition-colors",
                                                        isPG ? "bg-slate-200 text-slate-500" : "bg-slate-100 text-slate-500 group-hover:bg-indigo-600 group-hover:text-white"
                                                    )}>
                                                        {(originalIdx + 1)}
                                                    </div>
                                                    {isPG && (
                                                        <Badge variant="outline" className="mt-2 text-[8px] font-black uppercase tracking-widest border-slate-200 text-slate-400 bg-white">PG</Badge>
                                                    )}
                                                </td>
                                                <td className="p-6 px-6 align-top space-y-4">
                                                    <div className="space-y-1.5">
                                                        <div className="flex items-center gap-1.5">
                                                            <div className="h-1 w-1 rounded-full bg-slate-300" />
                                                            <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Pertanyaan</div>
                                                        </div>
                                                        <div className="text-slate-600 font-medium leading-relaxed pr-6 text-sm"
                                                            dangerouslySetInnerHTML={{ __html: q.text }} />
                                                    </div>

                                                    <div className="space-y-2">
                                                        <div className="flex items-center gap-1.5">
                                                            <div className={cn("h-1 w-1 rounded-full", isPG ? "bg-emerald-400" : "bg-indigo-400")} />
                                                            <div className={cn("text-[9px] font-black uppercase tracking-widest", isPG ? "text-emerald-500" : "text-indigo-400")}>Jawaban Siswa</div>
                                                        </div>
                                                        <div className={cn(
                                                            "p-4 border rounded-xl font-bold leading-relaxed whitespace-pre-wrap text-[14px]",
                                                            isPG
                                                                ? (ans?.isCorrect ? "bg-emerald-50 border-emerald-100 text-emerald-700" : "bg-rose-50 border-rose-100 text-rose-700")
                                                                : "bg-indigo-50/30 border-indigo-100/30 text-slate-800"
                                                        )}>
                                                            {isPG ? (
                                                                <div className="flex items-center justify-between">
                                                                    <span>Opsi: <span className="text-lg ml-1">{ans?.answerText || "-"}</span></span>
                                                                    <Badge variant="outline" className={cn(
                                                                        "font-black uppercase tracking-[0.2em] text-[11px] border-none shadow-sm h-6 px-3 bg-white",
                                                                        ans?.isCorrect ? "text-emerald-600" : "text-rose-600"
                                                                    )}>
                                                                        {ans?.isCorrect ? "✓ BENAR" : "✗ SALAH"}
                                                                    </Badge>
                                                                </div>
                                                            ) : (
                                                                ans?.answerText || <span className="italic opacity-30 font-medium">Siswa tidak memberikan jawaban.</span>
                                                            )}
                                                        </div>

                                                        {!isPG && (
                                                            <div className="p-3 bg-white border-l-4 border-l-purple-400 rounded-r-xl shadow-sm border border-slate-100 text-[11px] font-medium text-slate-700 animate-in fade-in slide-in-from-top-1">
                                                                <div className="flex items-center gap-1.5 font-black uppercase text-purple-600 mb-2 px-1">
                                                                    <MessageSquareText size={14} /> Feedback / Bahasan Guru
                                                                </div>
                                                                <Textarea
                                                                    placeholder="Tulis feedback atau bahasan untuk jawaban siswa di sini..."
                                                                    className="text-xs min-h-[80px] bg-slate-50/50 border-slate-100 focus:bg-white transition-all font-medium leading-relaxed"
                                                                    value={aiFeedbacks[q.id] || ""}
                                                                    onChange={(e) => setAiFeedbacks(prev => ({ ...prev, [q.id]: e.target.value }))}
                                                                />
                                                                <p className="text-[9px] text-slate-400 mt-2 italic">* Feedback ini akan tersimpan saat Anda menekan tombol "Simpan Semua Nilai".</p>
                                                            </div>
                                                        )}
                                                        {ans?.mediaUrl && (
                                                            <div className="pt-1">
                                                                <a
                                                                    href={ans.mediaUrl}
                                                                    target="_blank"
                                                                    className="inline-flex items-center gap-1.5 text-[9px] font-black text-indigo-500 hover:text-indigo-700 underline uppercase tracking-widest transition-colors"
                                                                >
                                                                    Lihat Lampiran Gambar/Video
                                                                </a>
                                                            </div>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="p-6 px-6 align-top">
                                                    {isPG ? (
                                                        <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100 space-y-3 flex flex-col items-center justify-center h-full min-h-[120px]">
                                                            <div className="text-[10px] font-black uppercase text-emerald-600/70 tracking-widest">Skor Otomatis</div>
                                                            <div className="text-4xl font-black text-emerald-700">{ans?.score || 0}</div>
                                                            <div className="text-[10px] font-bold text-emerald-600/50 uppercase">Maks: {q.weight} Poin</div>
                                                        </div>
                                                    ) : (
                                                        <div className="bg-slate-50/50 p-4 rounded-xl border border-slate-100 space-y-3 group-hover:border-indigo-100 group-hover:bg-white transition-all">
                                                            <div className="flex items-center justify-between gap-3">
                                                                <div className="space-y-1 flex-1">
                                                                    <Label className="text-[9px] font-black uppercase text-slate-400 tracking-widest">Berikan Skor</Label>
                                                                    <div className="relative">
                                                                        <Input
                                                                            type="number"
                                                                            step="0.1"
                                                                            max={q.weight}
                                                                            className="h-9 rounded-lg font-black text-base border-slate-100 bg-white transition-all pl-3"
                                                                            value={gradingScores[q.id] || 0}
                                                                            onChange={(e) => {
                                                                                const val = parseFloat(e.target.value)
                                                                                setGradingScores(prev => ({ ...prev, [q.id]: isNaN(val) ? 0 : val }))
                                                                            }}
                                                                        />
                                                                        <div className="absolute right-2 top-1/2 -translate-y-1/2 text-[9px] font-black text-slate-300">
                                                                            / {q.weight}
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                                <Button
                                                                    variant="outline"
                                                                    size="sm"
                                                                    disabled={gradingAI[q.id] || !ans?.answerText}
                                                                    className="h-9 shrink-0 bg-purple-50 hover:bg-purple-100 text-purple-600 border-purple-200 font-black text-[9px] uppercase gap-2 rounded-lg mt-auto"
                                                                    onClick={() => handleAIGrade(q.id, q.text, ans?.answerText || "", q.weight)}
                                                                >
                                                                    {gradingAI[q.id] ? (
                                                                        <Loader2 size={12} className="animate-spin" />
                                                                    ) : (
                                                                        <Wand2 size={12} />
                                                                    )}
                                                                    AI
                                                                </Button>
                                                            </div>

                                                            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100">
                                                                <Button
                                                                    variant="ghost"
                                                                    size="sm"
                                                                    className="h-7 rounded-lg font-black text-[9px] uppercase tracking-tighter hover:bg-emerald-50 hover:text-emerald-600"
                                                                    onClick={() => setGradingScores(prev => ({ ...prev, [q.id]: q.weight }))}
                                                                >
                                                                    Full
                                                                </Button>
                                                                <Button
                                                                    variant="ghost"
                                                                    size="sm"
                                                                    className="h-7 rounded-lg font-black text-[9px] uppercase tracking-tighter hover:bg-rose-50 hover:text-rose-600"
                                                                    onClick={() => setGradingScores(prev => ({ ...prev, [q.id]: 0 }))}
                                                                >
                                                                    Nol
                                                                </Button>
                                                            </div>
                                                        </div>
                                                    )}
                                                </td>
                                            </tr>
                                        )
                                    })}
                                </tbody>
                            </table>

                            {filteredQuestionsTable.length === 0 && (
                                <div className="py-24 text-center px-10">
                                    <div className="h-20 w-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-slate-100">
                                        <BookCheck size={40} className="text-slate-200" />
                                    </div>
                                    <h4 className="text-slate-400 font-black uppercase tracking-widest text-sm mb-2">
                                        {questionFilter === 'PG' ? 'Tidak Ada Soal PG' : questionFilter === 'ESSAY' ? 'Tidak Ada Soal Essay' : 'Tidak Ada Soal'}
                                    </h4>
                                    <p className="text-slate-300 text-xs italic">
                                        {questionFilter === 'PG' ? 'Paket soal ini tidak berisi pertanyaan pilihan ganda.' : questionFilter === 'ESSAY' ? 'Paket soal ini tidak berisi pertanyaan essay.' : 'Paket soal ini kosong.'}
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
