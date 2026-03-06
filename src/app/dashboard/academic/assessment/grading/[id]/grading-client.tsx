"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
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
    Award
} from "lucide-react"
import { upsertStudentAnswerScore } from "../../actions"
import { toast } from "sonner"
import Link from "next/link"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

export function GradingClient({ initialParticipation, siblings }: { initialParticipation: any, siblings: any[] }) {
    const [current, setCurrent] = useState(initialParticipation)
    const [gradingScores, setGradingScores] = useState<Record<string, number>>({})
    const [isSaving, setIsSaving] = useState(false)
    const [searchStudent, setSearchStudent] = useState("")

    // Initialize scores when current participation changes
    useEffect(() => {
        const scores: any = {}
        const pkgQuestions = current.session?.package?.questions || []
        pkgQuestions.forEach((q: any) => {
            if (q.type !== 'PG') {
                const ans = current.answers?.find((a: any) => a.questionId === q.id)
                scores[q.id] = ans?.score || 0
            }
        })
        setGradingScores(scores)
    }, [current])

    const handleSave = async () => {
        setIsSaving(true)
        try {
            const promises = Object.entries(gradingScores).map(([qId, score]) => 
                upsertStudentAnswerScore(current.id, qId, score)
            )
            await Promise.all(promises)
            toast.success("Penilaian berhasil disimpan")
            
            // Re-fetch or locally update current score? For now let's just show success.
            // In a real app, maybe fetch updated results. 
        } catch (error: any) {
            toast.error("Gagal menyimpan penilaian: " + error.message)
        } finally {
            setIsSaving(false)
        }
    }

    const filteredSiblings = siblings.filter(s => 
        s.student?.name?.toLowerCase().includes(searchStudent.toLowerCase()) || 
        s.student?.nis?.includes(searchStudent)
    )

    const essayQuestions = (current.session?.package?.questions || []).filter((q: any) => q.type !== 'PG')
    const pgQuestions = (current.session?.package?.questions || []).filter((q: any) => q.type === 'PG')

    return (
        <div className="flex h-[calc(100vh-4rem)] bg-slate-50 overflow-hidden">
            {/* Sidebar: Student List */}
            <div className="w-80 bg-white border-r flex flex-col shrink-0">
                <div className="p-6 border-b space-y-4 bg-white/50 backdrop-blur-sm sticky top-0 z-10">
                    <Link href="/dashboard/academic/assessment?tab=monitoring">
                        <Button variant="ghost" size="sm" className="gap-2 text-slate-500 font-bold -ml-2 mb-2">
                            <ChevronLeft size={16} /> Kembali
                        </Button>
                    </Link>
                    <div className="space-y-1">
                        <h2 className="text-xl font-black text-slate-800">Daftar Siswa</h2>
                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Sesi: {current.session?.name}</p>
                    </div>
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                        <Input 
                            placeholder="Cari Nama / NIS..." 
                            className="pl-10 h-10 rounded-xl border-slate-100 bg-slate-50/50"
                            value={searchStudent}
                            onChange={(e) => setSearchStudent(e.target.value)}
                        />
                    </div>
                </div>
                
                <div className="flex-1 overflow-y-auto p-3 space-y-1 bg-slate-50/30">
                    {filteredSiblings.map((s) => (
                        <Link key={s.id} href={`/dashboard/academic/assessment/grading/${s.id}`}>
                            <div className={cn(
                                "p-4 rounded-2xl transition-all cursor-pointer group flex items-center gap-3",
                                s.id === current.id 
                                    ? "bg-indigo-600 shadow-lg shadow-indigo-100 ring-4 ring-indigo-50" 
                                    : "hover:bg-white hover:shadow-md border border-transparent"
                            )}>
                                <div className={cn(
                                    "h-10 w-10 rounded-xl flex items-center justify-center font-black",
                                    s.id === current.id ? "bg-white/20 text-white" : "bg-slate-100 text-slate-400 group-hover:bg-indigo-50 group-hover:text-indigo-600"
                                )}>
                                    {s.student?.name?.[0].toUpperCase()}
                                </div>
                                <div className="min-w-0 flex-1">
                                    <div className={cn("font-black truncate block", s.id === current.id ? "text-white" : "text-slate-700")}>
                                        {s.student?.name}
                                    </div>
                                    <div className={cn("text-[10px] font-bold uppercase tracking-wider", s.id === current.id ? "text-indigo-100/70" : "text-slate-400")}>
                                        NIS: {s.student?.nis}
                                    </div>
                                </div>
                                {s.score > 0 && (
                                    <CheckCircle2 size={16} className={s.id === current.id ? "text-indigo-200" : "text-emerald-500"} />
                                )}
                            </div>
                        </Link>
                    ))}
                </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 overflow-y-auto">
                <div className="max-w-5xl mx-auto p-8 lg:p-12 space-y-8">
                    
                    {/* Header Card */}
                    <div className="bg-indigo-600 rounded-[40px] p-8 lg:p-10 text-white shadow-2xl shadow-indigo-100 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-8 relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-32 -mt-32" />
                        <div className="relative z-10 space-y-4">
                            <div className="flex items-center gap-4">
                                <div className="h-16 w-16 rounded-[24px] bg-white/20 backdrop-blur-md flex items-center justify-center border border-white/20 shadow-xl">
                                    <Users size={32} />
                                </div>
                                <div>
                                    <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 backdrop-blur-md border border-white/10 rounded-full text-[10px] font-black uppercase tracking-widest mb-2">
                                        Periksa Jawaban
                                    </span>
                                    <h1 className="text-3xl lg:text-4xl font-black">{current.student?.name}</h1>
                                </div>
                            </div>
                        </div>

                        <div className="flex gap-4 relative z-10">
                            <div className="bg-white/10 backdrop-blur-md border border-white/10 rounded-3xl p-6 px-10 flex-1 lg:flex-none text-center shadow-xl">
                                <span className="block text-[10px] uppercase font-black opacity-60 mb-2">Skor Saat Ini</span>
                                <div className="text-4xl lg:text-5xl font-black">{current.score?.toFixed(1) || '0.0'}</div>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        {/* Summary Column */}
                        <div className="lg:col-span-1 space-y-6">
                            <div className="bg-white rounded-[32px] p-8 border border-slate-100 shadow-sm space-y-6">
                                <h3 className="text-sm font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
                                    <Award size={18} className="text-indigo-500" /> Informasi Ujian
                                </h3>
                                
                                <div className="space-y-4">
                                    <div className="space-y-1">
                                        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Mata Pelajaran</div>
                                        <div className="font-black text-slate-700">{current.session?.package?.subject?.name}</div>
                                    </div>
                                    <div className="space-y-1">
                                        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Paket Soal</div>
                                        <div className="font-black text-slate-700">{current.session?.package?.title}</div>
                                    </div>
                                </div>

                                <div className="pt-6 border-t border-dashed border-slate-100 space-y-4">
                                    <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400">Ringkasan Pilihan Ganda ({pgQuestions.length} Soal)</h4>
                                    <div className="grid grid-cols-4 gap-2">
                                        {pgQuestions.map((q: any, idx: number) => {
                                            const ans = current.answers?.find((a: any) => a.questionId === q.id)
                                            return (
                                                <div 
                                                    key={idx} 
                                                    title={`No ${idx+1}: Answer ${ans?.answerText || '-'}`}
                                                    className={cn(
                                                        "h-8 rounded-lg flex items-center justify-center font-black text-xs",
                                                        ans ? (ans.isCorrect ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600") : "bg-slate-50 text-slate-300"
                                                    )}
                                                >
                                                    {idx + 1}
                                                </div>
                                            )
                                        })}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Grading Area */}
                        <div className="lg:col-span-2 space-y-6">
                            <div className="flex justify-between items-center bg-white p-6 px-10 rounded-[32px] border border-slate-100 shadow-sm sticky top-0 z-20">
                                <div className="flex items-center gap-3">
                                    <BookCheck className="text-purple-500" />
                                    <span className="font-black text-slate-700 uppercase tracking-widest text-sm">Jawaban Essay ({essayQuestions.length})</span>
                                </div>
                                <Button 
                                    onClick={handleSave} 
                                    disabled={isSaving || essayQuestions.length === 0}
                                    className="bg-indigo-600 hover:bg-indigo-700 rounded-2xl font-black px-8 shadow-lg shadow-indigo-100"
                                >
                                    {isSaving ? <Loader2 className="animate-spin" /> : "Simpan Nilai"}
                                </Button>
                            </div>

                            <div className="space-y-6">
                                {essayQuestions.map((q: any, idx: number) => {
                                    const ans = current.answers?.find((a: any) => a.questionId === q.id)
                                    return (
                                        <div key={idx} className="bg-white rounded-[40px] border border-slate-100 shadow-sm overflow-hidden group hover:shadow-xl hover:shadow-indigo-500/5 transition-all duration-300">
                                            <div className="p-8 lg:p-10 space-y-6">
                                                <div className="flex justify-between items-start">
                                                    <Badge className="bg-purple-50 text-purple-700 px-4 py-1.5 rounded-full font-black uppercase text-[10px] border-none">
                                                        Essay Soal #{idx + 1}
                                                    </Badge>
                                                    <div className="flex items-center gap-4 bg-slate-50 p-2 pl-4 rounded-2xl border border-slate-100 group-hover:border-indigo-200 group-hover:bg-indigo-50 transition-colors">
                                                        <Label className="text-[10px] font-black uppercase text-slate-400 group-hover:text-indigo-400">Poin (Max: {q.weight})</Label>
                                                        <Input
                                                            type="number"
                                                            step="0.1"
                                                            max={q.weight}
                                                            className="w-24 h-10 rounded-xl text-center font-black border-none bg-white shadow-sm ring-1 ring-slate-100"
                                                            value={gradingScores[q.id] || 0}
                                                            onChange={(e) => {
                                                                const val = parseFloat(e.target.value)
                                                                setGradingScores(prev => ({ ...prev, [q.id]: isNaN(val) ? 0 : val }))
                                                            }}
                                                        />
                                                    </div>
                                                </div>

                                                <div className="space-y-4">
                                                    <div className="space-y-2">
                                                        <div className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Pertanyaan</div>
                                                        <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100 text-slate-500 font-medium italic text-sm leading-relaxed" 
                                                            dangerouslySetInnerHTML={{ __html: q.text }} />
                                                    </div>

                                                    <div className="space-y-2">
                                                        <div className="text-[10px] font-black uppercase text-indigo-400 tracking-wider">Jawaban Siswa</div>
                                                        <div className="p-8 bg-white border-2 border-indigo-50 rounded-3xl text-slate-800 font-bold leading-relaxed whitespace-pre-wrap shadow-inner min-h-[100px]">
                                                            {ans?.answerText || "(Siswa tidak menjawab)"}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    )
                                })}

                                {essayQuestions.length === 0 && (
                                    <div className="py-20 text-center bg-white rounded-[40px] border border-dashed text-slate-400 font-bold italic shadow-inner">
                                        Tidak ada pertanyaan essay dalam paket ini.
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
