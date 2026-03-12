"use client"

import { useState, useEffect, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
    Plus,
    Trash2,
    LayoutList,
    MessageSquareText,
    ChevronLeft,
    Save,
    Smartphone,
    X,
    CheckCircle2,
    AlertCircle,
    Copy,
    ChevronRight,
    Search,
    Printer,
    FileText,
    Pencil
} from "lucide-react"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { saveQuestion, deleteQuestion, bulkUpdateQuestionPoints } from "../../../actions"
import { getSchoolProfile } from "@/app/dashboard/settings/actions"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import Link from "next/link"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { RichTextEditor } from "@/components/RichTextEditor"
import { useSidebar } from "@/components/layout/SidebarContext"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useReactToPrint } from "react-to-print"
import { useRef } from "react"
import { PrintPreview } from "@/app/dashboard/academic/assessment/PrintPreview"
import "katex/dist/katex.min.css"

export function QuestionEditor({ package: pkg }: { package: any }) {
    const { close, open } = useSidebar()
    const router = useRouter()
    const componentRef = useRef<HTMLDivElement>(null)
    const [schoolProfile, setSchoolProfile] = useState<any>(null)

    useEffect(() => {
        const fetchProfile = async () => {
            const profile = await getSchoolProfile()
            setSchoolProfile(profile)
        }
        fetchProfile()
    }, [])

    // Auto-hide sidebar to focus on editing
    useEffect(() => {
        close()
        return () => {
            // Restore sidebar if not unmounting due to navigation away
        }
    }, [close])

    const [questions, setQuestions] = useState(pkg.questions || [])
    const [loading, setLoading] = useState(false)
    const [activeIndex, setActiveIndex] = useState<number>(questions.length > 0 ? 0 : -1)
    const [searchQuery, setSearchQuery] = useState("")
    const [filterType, setFilterType] = useState<string>("ALL")

    // Editor States
    const [id, setId] = useState<string | undefined>()
    const [type, setType] = useState<'PG' | 'ESSAY'>('PG')
    const [text, setText] = useState("")
    const [weight, setWeight] = useState(1)

    // Scroll active card into view
    useEffect(() => {
        if (activeIndex !== -1 && questions[activeIndex]) {
            const id = questions[activeIndex].id
            const el = document.getElementById(`question-${id}`)
            if (el) {
                el.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
            }
        }
    }, [activeIndex, questions])
    const [options, setOptions] = useState<string[]>(['', '', '', ''])
    const [correctAnswer, setCorrectAnswer] = useState<string>("0")
    const [mediaUrl, setMediaUrl] = useState("")
    const cleanText = (str: string) => {
        if (!str || typeof str !== 'string') return str || ""
        if (str.includes('â')) {
            try {
                return str
                    .replace(/â†’/g, "→")
                    .replace(/â€¦/g, "…")
                    .replace(/â€“/g, "–")
                    .replace(/â€”/g, "—")
                    .replace(/â€™/g, "’")
                    .replace(/â€˜/g, "‘")
                    .replace(/â€œ/g, "“")
                    .replace(/â€ /g, "”")
                    .replace(/â€¢/g, "•")
                    .replace(/âœ“/g, "✓")
                    .replace(/âœ/g, "✗")
                    .replace(/â–/g, "□")
                    .replace(/â–¶/g, "▶")
                    .replace(/â—/g, "○")
                    .replace(/â—‹/g, "○")
                    .replace(/â— /g, "●")
                    .replace(/â€/g, "")
            } catch (e) { return str }
        }
        return str
    }

    // Load question into editor
    const loadQuestion = useCallback((index: number) => {
        if (index === -1) {
            setId(undefined)
            setType('PG')
            setText("")
            setWeight(1)
            setOptions(['', '', '', ''])
            setCorrectAnswer("0")
            setMediaUrl("")
            setActiveIndex(-1)
            return
        }

        const q = questions[index]
        setId(q.id)
        setType(q.type as any)
        setText(cleanText(q.text || ""))
        setWeight(q.weight || 1)
        setMediaUrl(q.mediaUrl || "")
        setCorrectAnswer(q.correctAnswer || "0")

        if (q.type === 'PG' && q.options) {
            try {
                const parsed = JSON.parse(q.options)
                setOptions(Array.isArray(parsed) ? parsed.map((o: any) => cleanText(String(o))) : ['', '', '', ''])
            } catch {
                setOptions(['', '', '', ''])
            }
        } else {
            setOptions(['', '', '', ''])
        }

        setActiveIndex(index)
    }, [questions])

    // Load initial question
    useEffect(() => {
        if (questions.length > 0 && activeIndex === 0) {
            loadQuestion(0)
        }
    }, [questions.length])

    const handleSave = async () => {
        setLoading(true)
        const cleanedText = cleanText(text)
        const cleanedOptions = options.map(o => cleanText(o))

        const data: any = {
            id,
            packageId: pkg.id,
            text: cleanedText,
            type,
            weight,
            mediaUrl,
            correctAnswer,
            options: type === 'PG' ? JSON.stringify(cleanedOptions) : undefined,
            order: id ? undefined : questions.length + 1
        }

        const res = await (saveQuestion as any)(data)
        setLoading(false)

        if (res?.success) {
            toast.success(id ? "Soal diperbarui" : "Soal ditambahkan")

            // Perbarui state lokal secara langsung tanpa reload penuh
            if (id) {
                setQuestions((prev: any[]) => prev.map((q: any) => q.id === id ? { ...q, ...data } : q));
                router.refresh()
            } else {
                // Untuk penambahan, sebaiknya kita minta data terbaru dariserver
                // Tapi untuk UI cepat, reload router cukup tanpa refresh halaman browser
                window.location.reload();
            }
        } else {
            toast.error(res?.error || "Gagal menyimpan")
        }
    }

    const handleDelete = async (qid: string) => {
        if (!confirm("Hapus soal ini?")) return
        const res = await (deleteQuestion as any)(qid, pkg.id)
        if (res?.success) {
            toast.success("Soal dihapus")
            setQuestions((prev: any[]) => prev.filter((q: any) => q.id !== qid));
            if (id === qid) {
                loadQuestion(-1);
            }
            router.refresh()
        }
    }

    const addOption = () => {
        if (options.length >= 6) return
        setOptions(prev => [...prev, ''])
    }

    const removeOption = (idx: number) => {
        if (options.length <= 2) return
        const newOpts = [...options]
        newOpts.splice(idx, 1)
        setOptions(newOpts)
        if (correctAnswer === String(idx)) setCorrectAnswer("0")
        else if (parseInt(correctAnswer) > idx) setCorrectAnswer(String(parseInt(correctAnswer) - 1))
    }

    const isComplete = (q: any) => {
        if (!q.text || q.text === '<p><br></p>') return false
        if (q.type === 'PG') {
            let opts = []
            if (Array.isArray(q.options)) {
                opts = q.options
            } else {
                try {
                    opts = q.options ? JSON.parse(q.options) : []
                } catch (e) {
                    opts = []
                }
            }
            if (!opts || opts.filter((o: any) => o && String(o).trim()).length < 2) return false
        } else {
            if (!q.correctAnswer || !q.correctAnswer.trim()) return false
        }
        return true
    }

    const filteredQuestions = questions.filter((q: any) => {
        const matchesSearch = q.text?.toLowerCase().includes(searchQuery.toLowerCase())
        const matchesType = filterType === "ALL" || q.type === filterType
        return matchesSearch && matchesType
    })

    const handlePrint = useReactToPrint({
        contentRef: componentRef,
        documentTitle: `Ujian-${pkg.title || 'Sekolah'}`,
    });

    return (
        <div className="fixed inset-0 bg-[#F8FAFC] z-50 flex flex-col">
            {/* Top Bar */}
            <div className="h-16 bg-white border-b px-6 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-4">
                    <Link href="/dashboard/academic/assessment">
                        <Button variant="ghost" size="icon" className="rounded-full hover:bg-slate-100" onClick={() => open()}>
                            <ChevronLeft />
                        </Button>
                    </Link>
                    <div className="h-8 w-px bg-slate-200 mx-2" />
                    <div>
                        <h1 className="font-bold text-slate-800">{pkg.title}</h1>
                        <p className="text-[10px] uppercase font-black tracking-widest text-slate-400">{pkg.subject?.name} • {pkg.schoolLevel?.name} {pkg.grade}</p>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <div className="hidden md:flex items-center bg-slate-50 border rounded-full px-4 h-10 gap-2 focus-within:ring-2 ring-primary/20 transition-all">
                        <Search size={16} className="text-slate-400" />
                        <input
                            placeholder="Cari soal..."
                            className="bg-transparent border-none outline-none text-sm w-48"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                    <Button variant="outline" className="rounded-full gap-2 font-bold text-slate-600" onClick={() => toast.info("Edit detail segera hadir")}>
                        <Pencil size={16} /> Edit Detail
                    </Button>
                    <Button onClick={handlePrint} variant="outline" className="rounded-full gap-2 font-bold text-slate-600">
                        <Printer size={16} /> Cetak / PDF
                    </Button>
                    <Button
                        onClick={handleSave}
                        disabled={loading || !text || text === '<p><br></p>'}
                        className="rounded-full gap-2 font-bold bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-200 px-6"
                    >
                        <Save size={18} /> {id ? "Perbarui" : "Simpan Soal"}
                    </Button>
                </div>
            </div>

            <div className="flex-1 flex overflow-hidden">
                {/* Left Sidebar: Question List */}
                <div className="w-80 bg-white border-r flex flex-col shrink-0 h-full min-h-0">
                    <div className="p-4 border-b space-y-3 shrink-0">
                        <div className="flex gap-1 p-1 bg-slate-100 rounded-xl">
                            <button
                                onClick={() => setFilterType("ALL")}
                                className={cn("flex-1 text-[10px] font-bold uppercase py-2 rounded-lg transition-all", filterType === "ALL" ? "bg-white shadow text-primary" : "text-slate-400 hover:text-slate-600")}
                            >Semua</button>
                            <button
                                onClick={() => setFilterType("PG")}
                                className={cn("flex-1 text-[10px] font-bold uppercase py-2 rounded-lg transition-all", filterType === "PG" ? "bg-white shadow text-primary" : "text-slate-400 hover:text-slate-600")}
                            >Ganda</button>
                            <button
                                onClick={() => setFilterType("ESSAY")}
                                className={cn("flex-1 text-[10px] font-bold uppercase py-2 rounded-lg transition-all", filterType === "ESSAY" ? "bg-white shadow text-primary" : "text-slate-400 hover:text-slate-600")}
                            >Essay</button>
                        </div>
                        <div className="flex gap-2">
                            <Button
                                variant="outline"
                                className="flex-1 rounded-xl border-dashed border-2 hover:border-primary hover:text-primary transition-all h-12 gap-2"
                                onClick={() => loadQuestion(-1)}
                            >
                                <Plus size={18} /> Tambah Soal
                            </Button>
                            <Button
                                variant="outline"
                                title="Bulk update poin untuk tipe yang dipilih"
                                className="rounded-xl border-dashed border-2 hover:border-indigo-600 hover:text-indigo-600 transition-all h-12 w-12 p-0"
                                onClick={async () => {
                                    const points = prompt(`Masukkan poin baru untuk SEMUA soal ${filterType === 'ALL' ? 'ini' : filterType === 'PG' ? 'Pilihan Ganda' : 'Essay'}:`, "1");
                                    if (points !== null) {
                                        const pVal = parseFloat(points);
                                        if (!isNaN(pVal)) {
                                            setLoading(true);
                                            const res = await bulkUpdateQuestionPoints(pkg.id, filterType, pVal);
                                            setLoading(false);
                                            if (res.success) {
                                                toast.success("Poin berhasil diperbarui massal");
                                                window.location.reload();
                                            } else {
                                                toast.error(res.error || "Gagal memperbarui poin");
                                            }
                                        }
                                    }
                                }}
                            >
                                <div className="flex flex-col items-center leading-none">
                                    <span className="text-[10px] font-black underline">Bulk</span>
                                    <span className="text-[10px] font-black">PTS</span>
                                </div>
                            </Button>
                        </div>
                    </div>

                    <ScrollArea className="flex-1 min-h-0">
                        <div className="p-4 space-y-3 pb-24">
                            {filteredQuestions.map((q: any) => {
                                const questionsOfType = questions.filter((item: any) => item.type === q.type)
                                const typeIndex = questionsOfType.findIndex((item: any) => item.id === q.id)
                                const originalIdx = questions.findIndex((orig: any) => orig.id === q.id)
                                const complete = isComplete(q)
                                const active = activeIndex === originalIdx

                                const getTextPreview = (html: string) => {
                                    if (!html) return ""
                                    return cleanText(html
                                        .replace(/<[^>]*>/g, ' ')
                                        .replace(/&nbsp;/g, ' ')
                                        .replace(/\s+/g, ' ')
                                        .trim())
                                }

                                return (
                                    <div
                                        key={q.id}
                                        id={`question-${q.id}`}
                                        onClick={() => loadQuestion(originalIdx)}
                                        className={cn(
                                            "group p-4 rounded-[1.5rem] cursor-pointer transition-all relative border-2 w-full overflow-hidden",
                                            active
                                                ? "bg-white border-indigo-500 shadow-xl shadow-indigo-100/50 ring-4 ring-indigo-50/50"
                                                : "bg-[#F8FAFC]/50 border-transparent hover:bg-white hover:border-slate-200"
                                        )}
                                    >
                                        <div className="flex justify-between items-center mb-3">
                                            <div className="flex items-center gap-2">
                                                <div className={cn(
                                                    "w-2 h-2 rounded-full shadow-sm",
                                                    complete ? "bg-emerald-500" : "bg-amber-400"
                                                )} />
                                                <span className={cn("text-[10px] font-black uppercase tracking-widest", active ? "text-indigo-600" : "text-slate-400")}>
                                                    {q.type === 'PG' ? 'PG' : 'Essay'} • {typeIndex + 1}
                                                </span>
                                            </div>
                                            {active && (
                                                <div className="h-6 w-1 bg-indigo-500 rounded-full absolute -left-[2px] top-1/2 -translate-y-1/2" />
                                            )}
                                        </div>

                                        <div className="h-[32px] overflow-hidden mb-3">
                                            <p className={cn(
                                                "text-xs leading-[16px] line-clamp-2 font-bold",
                                                active ? "text-slate-800" : "text-slate-500"
                                            )}>
                                                {getTextPreview(q.text) || "Belum ada teks pertanyaan..."}
                                            </p>
                                        </div>

                                        <div className="flex items-center justify-between pt-2 border-t border-slate-100/50">
                                            <div className="flex items-center gap-1.5">
                                                <Badge variant="secondary" className="bg-slate-100 text-slate-500 text-[8px] h-4 px-1.5 font-black uppercase border-none">
                                                    {q.weight} PTS
                                                </Badge>
                                            </div>

                                            <button
                                                onClick={(e) => { e.stopPropagation(); handleDelete(q.id) }}
                                                className="opacity-0 group-hover:opacity-100 p-1.5 rounded-xl text-slate-300 hover:text-red-500 hover:bg-red-50 transition-all"
                                            >
                                                <Trash2 size={13} />
                                            </button>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    </ScrollArea>
                </div>

                {/* Main Editor Area */}
                <div className="flex-1 overflow-y-auto bg-slate-50/50 p-8 custom-scrollbar">
                    <div className="max-w-4xl mx-auto space-y-8">
                        {/* Quick Navigation Tabs - Premium Version */}
                        <div className="p-1.5 bg-slate-200/50 backdrop-blur-md rounded-2xl flex flex-wrap gap-1.5 border border-white/50 shadow-inner">
                            {filteredQuestions.map((q: any, idx: number) => {
                                const originalIdx = questions.findIndex((orig: any) => orig.id === q.id)
                                const complete = isComplete(q)
                                const active = activeIndex === originalIdx
                                return (
                                    <button
                                        key={q.id}
                                        onClick={() => loadQuestion(originalIdx)}
                                        className={cn(
                                            "min-w-[40px] h-10 px-3 rounded-xl flex items-center justify-center text-xs font-black transition-all relative overflow-hidden",
                                            active
                                                ? "bg-white text-indigo-600 shadow-md shadow-indigo-100 ring-1 ring-white"
                                                : complete
                                                    ? "bg-emerald-50 text-emerald-600 hover:bg-emerald-100"
                                                    : "bg-white/40 text-slate-400 hover:bg-white/60"
                                        )}
                                    >
                                        {idx + 1}
                                        {!active && (
                                            <div className={cn(
                                                "absolute bottom-1 w-1 h-1 rounded-full",
                                                complete ? "bg-emerald-500" : "bg-amber-400"
                                            )} />
                                        )}
                                        {active && <div className="absolute bottom-0 left-0 right-0 h-1 bg-indigo-500" />}
                                    </button>
                                )
                            })}
                        </div>

                        {/* Editor Toolbar/Settings */}
                        <div className="flex items-center justify-between bg-white p-4 rounded-3xl border shadow-sm">
                            <div className="flex items-center gap-4">
                                <div className="space-y-1">
                                    <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Tipe Pertanyaan</Label>
                                    <Select value={type} onValueChange={(v: any) => setType(v)}>
                                        <SelectTrigger className="w-40 h-10 rounded-xl border-none bg-slate-100 font-bold focus:ring-0">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="PG" className="font-bold">Pilihan Ganda</SelectItem>
                                            <SelectItem value="ESSAY" className="font-bold">Essay / Isian</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="h-10 w-px bg-slate-100" />
                                <div className="space-y-1">
                                    <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Bobot (Poin)</Label>
                                    <Input
                                        type="number"
                                        value={isNaN(weight) ? "" : weight}
                                        onChange={(e) => {
                                            const val = parseFloat(e.target.value);
                                            setWeight(isNaN(val) ? 0 : val);
                                        }}
                                        className="w-24 h-10 rounded-xl bg-slate-100 border-none font-bold text-center"
                                    />
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                <Button variant="ghost" size="icon" className="rounded-xl text-slate-400 hover:text-primary">
                                    <Copy size={20} />
                                </Button>
                                {id && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => handleDelete(id!)}
                                        className="rounded-xl text-slate-400 hover:text-red-500"
                                    >
                                        <Trash2 size={20} />
                                    </Button>
                                )}
                            </div>
                        </div>

                        {/* Question Input */}
                        <Card className="rounded-[40px] border-none shadow-xl shadow-slate-200/50 overflow-hidden">
                            <div className="p-8 space-y-6">
                                <div className="space-y-4">
                                    <div className="flex justify-between items-end px-2">
                                        <Label className="text-[10px] font-black uppercase tracking-widest text-indigo-500">Isi Pertanyaan</Label>
                                        <span className="text-[10px] font-bold text-slate-400 opacity-60">Mendukung Gambar & Video</span>
                                    </div>
                                    <RichTextEditor
                                        value={text}
                                        onChange={setText}
                                        placeholder="Tuliskan pertanyaan Anda di sini..."
                                    />
                                </div>

                                {type === 'PG' ? (
                                    <div className="space-y-8 pt-4">
                                        <div className="flex justify-between items-end px-2">
                                            <Label className="text-[10px] font-black uppercase tracking-widest text-indigo-500">Pilihan Jawaban</Label>
                                            <span className="text-[10px] font-bold text-slate-400 opacity-60">Klik huruf untuk memilih jawaban benar</span>
                                        </div>
                                        <div className="space-y-5">
                                            {options.map((opt, idx) => (
                                                <div key={idx} className="flex gap-5 items-center group/opt p-2 rounded-[2rem] hover:bg-slate-50/50 transition-all">
                                                    <label className="cursor-pointer shrink-0">
                                                        <input
                                                            type="radio"
                                                            name="correct"
                                                            checked={correctAnswer === String(idx)}
                                                            onChange={() => setCorrectAnswer(String(idx))}
                                                            className="peer hidden"
                                                        />
                                                        <div className="h-12 w-12 rounded-2xl border-2 border-slate-100 flex items-center justify-center font-black transition-all peer-checked:bg-emerald-500 peer-checked:border-emerald-500 peer-checked:text-white peer-checked:shadow-lg peer-checked:shadow-emerald-200 peer-hover:border-emerald-400">
                                                            {String.fromCharCode(65 + idx)}
                                                        </div>
                                                    </label>
                                                    <div className="flex-1 relative">
                                                        <RichTextEditor
                                                            placeholder={`Opsi ${String.fromCharCode(65 + idx)}...`}
                                                            value={opt}
                                                            onChange={(val) => {
                                                                const n = [...options]
                                                                n[idx] = val
                                                                setOptions(n)
                                                            }}
                                                            className={cn(
                                                                "rich-editor-option min-h-[100px]",
                                                                correctAnswer === String(idx) ? "ring-2 ring-emerald-200 rounded-[1.5rem]" : ""
                                                            )}
                                                        />
                                                        {options.length > 2 && (
                                                            <button
                                                                onClick={() => removeOption(idx)}
                                                                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 hover:text-red-500 opacity-0 group-hover/opt:opacity-100 transition-all p-2 rounded-xl hover:bg-white"
                                                            >
                                                                <X size={16} />
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}

                                            {options.length < 6 && (
                                                <Button
                                                    variant="ghost"
                                                    onClick={addOption}
                                                    className="w-full h-14 rounded-3xl border-2 border-dashed border-slate-200 text-slate-400 hover:border-indigo-400 hover:text-indigo-500 hover:bg-white transition-all font-black uppercase text-[10px] tracking-widest gap-2 mt-4"
                                                >
                                                    <Plus size={18} /> Tambah Opsi Jawaban
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                ) : (
                                    <div className="space-y-6 p-8 bg-indigo-50/50 rounded-[2.5rem] border border-indigo-100/50 mt-4 shadow-inner">
                                        <div className="space-y-4">
                                            <Label className="text-[10px] font-black uppercase tracking-widest text-indigo-500">Kata Kunci Jawaban (AI Grading)</Label>
                                            <RichTextEditor
                                                value={correctAnswer}
                                                onChange={(val) => setCorrectAnswer(val)}
                                                placeholder="Contoh: Jawaban ideal atau kata kunci..."
                                                className="rich-editor-option min-h-[120px]"
                                            />
                                            <p className="text-[10px] text-slate-400 font-bold leading-relaxed opacity-60 px-2">*AI akan memberikan skor otomatis berdasarkan kata kunci yang Anda masukkan di atas.</p>
                                        </div>
                                    </div>
                                )}

                                <div className="pt-4 border-t flex items-center justify-between">
                                    <div className="space-y-1">
                                        <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Media Pendukung (URL)</Label>
                                        <Input
                                            value={mediaUrl}
                                            onChange={(e) => setMediaUrl(e.target.value)}
                                            placeholder="URL Gambar atau Video"
                                            className="h-10 rounded-xl bg-slate-50 border-none transition-all focus:bg-white w-80"
                                        />
                                    </div>
                                </div>
                            </div>
                        </Card>
                    </div>
                </div>

                {/* Right Area: Mobile Preview */}
                <div className="w-[380px] bg-white border-l p-8 hidden xl:flex flex-col items-center gap-6 shrink-0 overflow-y-auto">
                    <div className="text-center space-y-1">
                        <Label className="text-xs font-black uppercase tracking-widest text-slate-400">Pratinjau Siswa</Label>
                        <p className="text-[10px] text-slate-400 font-medium">Tampilan soal di layar smartphone</p>
                    </div>

                    <div className="relative w-[320px] h-[640px] bg-[#0A0A0B] rounded-[3.5rem] p-3 shadow-[0_20px_50px_-20px_rgba(79,70,229,0.3)] border-[8px] border-[#1A1A1E] flex shrink-0">
                        {/* Hardware Notch */}
                        <div className="absolute top-0 left-1/2 -translate-x-1/2 h-7 w-40 bg-[#1A1A1E] rounded-b-[2rem] z-20 flex items-center justify-center gap-4">
                            <div className="w-10 h-1 bg-[#2A2A2E] rounded-full" />
                            <div className="w-2 h-2 bg-[#2A2A2E] rounded-full" />
                        </div>

                        {/* Software Screen Overlay */}
                        <div className="w-full h-full bg-[#F8FAFF] rounded-[2.8rem] overflow-hidden flex flex-col relative">
                            {/* Fake Status Bar */}
                            <div className="h-12 px-8 flex justify-between items-end pb-3 shrink-0 z-20 bg-[#F8FAFF]/95 backdrop-blur-md">
                                <span className="text-[11px] font-black text-slate-900 tracking-tight">9:41</span>
                                <div className="flex items-center gap-1.5 pb-0.5">
                                    <div className="flex gap-[1.5px] items-end h-[9px]">
                                        <div className="w-[2.5px] h-[30%] bg-slate-900 rounded-full" />
                                        <div className="w-[2.5px] h-[55%] bg-slate-900 rounded-full" />
                                        <div className="w-[2.5px] h-[80%] bg-slate-900 rounded-full" />
                                        <div className="w-[2.5px] h-[100%] bg-slate-400 rounded-full" />
                                    </div>
                                    <div className="w-5 h-2.5 border-[1.5px] border-slate-900/20 rounded-[3px] relative p-[1px] flex items-center">
                                        <div className="bg-slate-900 h-full w-[75%] rounded-[0.5px]" />
                                        <div className="absolute -right-[3.5px] w-[2px] h-1 bg-slate-900/20 rounded-r-full" />
                                    </div>
                                </div>
                            </div>

                            <div className="flex-1 overflow-y-auto px-6 py-6 custom-scrollbar relative">
                                <div className="space-y-6 pb-24">
                                    <div className="flex justify-between items-center bg-white p-3 rounded-2xl border border-slate-100 shadow-sm">
                                        <Badge variant="secondary" className="bg-indigo-50 text-indigo-600 text-[8px] font-black px-2 py-0.5 rounded-lg border-none uppercase tracking-widest">
                                            {activeIndex !== -1 ? (
                                                `SOAL ${questions.filter((item: any) => item.type === questions[activeIndex].type).findIndex((item: any) => item.id === questions[activeIndex].id) + 1}`
                                            ) : (
                                                "BARU"
                                            )}
                                        </Badge>
                                        <div className="flex items-center gap-1 bg-slate-50 px-2 py-1 rounded-lg">
                                            <span className="text-[10px] font-black text-slate-700">{weight}</span>
                                            <span className="text-[7px] font-black text-slate-400 uppercase tracking-widest">Poin</span>
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        <div
                                            className="text-[15px] font-bold text-slate-800 leading-relaxed ql-preview"
                                            dangerouslySetInnerHTML={{ __html: cleanText(text) || '<p class="text-slate-300 italic">Isi pertanyaan belum diatur...</p>' }}
                                            dir="auto"
                                        />

                                        {mediaUrl && (
                                            <div className="rounded-3xl overflow-hidden shadow-2xl shadow-indigo-100 border-4 border-white ring-1 ring-slate-100">
                                                <img src={mediaUrl} className="w-full h-auto object-cover" alt="Media" />
                                            </div>
                                        )}
                                    </div>

                                    <div className="space-y-3 pt-4">
                                        <Label className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-400 pl-1">Opsi Jawaban</Label>
                                        {type === 'PG' ? (
                                            options.map((opt, i) => (
                                                <div key={i} className={cn(
                                                    "p-4 rounded-[1.25rem] border-2 text-[12px] font-bold flex items-center gap-4 transition-all",
                                                    correctAnswer === String(i)
                                                        ? "bg-white border-indigo-500 shadow-xl shadow-indigo-100 text-indigo-700 ring-2 ring-indigo-50 translate-x-1"
                                                        : "bg-white border-slate-50 text-slate-400"
                                                )}>
                                                    <span className={cn(
                                                        "h-8 w-8 rounded-xl flex items-center justify-center text-[11px] font-black shadow-inner shrink-0 transition-colors",
                                                        correctAnswer === String(i) ? "bg-indigo-600 text-white" : "bg-slate-50 text-slate-300"
                                                    )}>{String.fromCharCode(65 + i)}</span>
                                                    <span className="flex-1 leading-snug" dir="auto">{cleanText(opt) || `Opsi ${String.fromCharCode(65 + i)}...`}</span>
                                                </div>
                                            ))
                                        ) : (
                                            <div className="p-10 rounded-[2.5rem] bg-white border-2 border-dashed border-slate-100 flex flex-col items-center justify-center gap-4 shadow-sm">
                                                <div className="w-16 h-16 rounded-full bg-slate-50 flex items-center justify-center text-slate-200">
                                                    <MessageSquareText size={32} />
                                                </div>
                                                <p className="text-[9px] text-slate-300 font-bold uppercase tracking-[0.3em] text-center px-4">Jawaban Siswa</p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Home Indicator */}
                            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-32 h-1.5 bg-slate-200 rounded-full z-20" />
                        </div>
                    </div>

                    <div className="flex flex-col items-center gap-2 pt-4 border-t w-full mt-4">
                        <div className="flex gap-2">
                            <CheckCircle2 size={14} className={cn(isComplete({ text, type, options, correctAnswer }) ? "text-green-500" : "text-slate-300")} />
                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-tighter">Status Soal: {isComplete({ text, type, options, correctAnswer }) ? "SIAP DIGUNAKAN" : "BELUM LENGKAP"}</span>
                        </div>
                    </div>
                </div>
            </div>

            <style jsx global>{`
                .custom-scrollbar::-webkit-scrollbar { width: 4px; }
                .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
                .custom-scrollbar::-webkit-scrollbar-thumb { background: #E2E8F0; border-radius: 2px; }
                .ql-preview {
                    word-break: break-word;
                    overflow-wrap: break-word;
                    max-width: 100%;
                }
                .ql-preview img {
                    max-width: 100% !important;
                    height: auto !important;
                    border-radius: 1.25rem;
                    margin: 1.25rem 0;
                    box-shadow: 0 10px 30px -10px rgba(79,70,229,0.2);
                    border: 2px solid white;
                }
                .ql-preview p {
                    margin-bottom: 0.75rem;
                    line-height: 1.6;
                    font-size: 14px;
                }
                .ql-preview b, .ql-preview strong {
                    font-weight: 800;
                }
                .ql-preview sub {
                    vertical-align: sub;
                    font-size: smaller;
                }
                .ql-preview sup {
                    vertical-align: super;
                    font-size: smaller;
                }
                .rich-editor-option .ql-container {
                    min-height: 80px !important;
                }
                .rich-editor-option .ql-editor {
                    min-height: 80px !important;
                    padding: 0.75rem 1.25rem !important;
                }
                .rich-editor-option .ql-toolbar {
                    padding: 4px 8px !important;
                }
            `}</style>

            <div className="hidden">
                <PrintPreview
                    ref={componentRef}
                    pkg={pkg}
                    questions={questions}
                    schoolProfile={schoolProfile}
                />
            </div>
        </div>
    )
}
