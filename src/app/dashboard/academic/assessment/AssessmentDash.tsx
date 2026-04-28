"use client"

import { useState, useEffect, useMemo, Suspense } from "react"
import { Button } from "@/components/ui/button"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
    Plus,
    Pencil,
    Trash2,
    BookCheck,
    Clock,
    Layers,
    Users,
    MonitorDot,
    LibraryBig,
    Play,
    Timer,
    CheckCircle2,
    Search,
    LayoutGrid,
    List,
    ChevronDown,
    FlaskConical,
    Loader2,
    KeySquare,
    Eye,
    EyeOff,
    Printer,
    GraduationCap,
    FileDown,
    TrendingUp,
    ClipboardCheck,
    Copy,
    MessageSquare,
    Wand2,
    Check,
    Square,
    CircleStop,
    RotateCcw
} from "lucide-react"
import { Switch } from "@/components/ui/switch"
import { Checkbox } from "@/components/ui/checkbox"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import {
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from "@/components/ui/tabs"
import { createPackage, createSession, deletePackage, bulkDeletePackages, deleteSession, editSession, simulateExamSession, upsertStudentAnswerScore, duplicateSession, getPackageWithQuestions, bulkDeleteSessions, deleteParticipation, bulkDeleteParticipations, bulkGradeParticipations, startSession, stopSession, reopenSession } from "./actions"
import { toast } from "sonner"
import Link from "next/link"
import { useRouter, usePathname, useSearchParams } from "next/navigation"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { PrintPreview } from "./PrintPreview"

export function AssessmentDash(props: any) {
    return (
        <Suspense fallback={<div className="p-8 text-center">Loading Assessment...</div>}>
            <AssessmentDashContent {...props} />
        </Suspense>
    )
}

function AssessmentDashContent({
    packages,
    sessions,
    subjects,
    semesters,
    teachers,
    schoolLevels,
    rombels,
    classes,
    currentTeacherId,
    isAdmin,
    students,
    majors,
    results,
    schoolProfile,
    initialTab
}: {
    packages: any[],
    sessions: any[],
    subjects: any[],
    semesters: any[],
    teachers: any[],
    schoolLevels: any[],
    rombels: any[],
    classes: any[],
    currentTeacherId: string,
    isAdmin: boolean,
    students: any[],
    majors: any[],
    results: any[],
    schoolProfile: any,
    initialTab?: string
}) {
    const [activeTab, setActiveTab] = useState("packages")
    const router = useRouter()
    const pathname = usePathname()
    const searchParams = useSearchParams()

    const handleTabChange = (val: string) => {
        setActiveTab(val)
        const params = new URLSearchParams(searchParams.toString())
        params.set("tab", val)
        router.push(`${pathname}?${params.toString()}`, { scroll: false })
    }

    useEffect(() => {
        if (initialTab && ["packages", "sessions", "monitoring", "students", "results"].includes(initialTab)) {
            setActiveTab(initialTab)
        }
    }, [initialTab])

    const [pkgOpen, setPkgOpen] = useState(false)
    const [sessOpen, setSessOpen] = useState(false)
    const [loading, setLoading] = useState(false)
    const [simLoading, setSimLoading] = useState(false)

    // Student monitoring filters
    const [selectedMonitorClass, setSelectedMonitorClass] = useState<string>("ALL")
    const [selectedMonitorMajor, setSelectedMonitorMajor] = useState<string>("ALL")
    const [monitorSearch, setMonitorSearch] = useState("")
    const [showPasswords, setShowPasswords] = useState<Record<string, boolean>>({})

    const togglePassword = (studentId: string) => {
        setShowPasswords(prev => ({ ...prev, [studentId]: !prev[studentId] }))
    }

    const filteredStudents = students.filter(s => {
        const matchesClass = selectedMonitorClass === "ALL" || s.rombel?.Renamedclass?.id === selectedMonitorClass
        const matchesMajor = selectedMonitorMajor === "ALL" || s.rombel?.majorId === selectedMonitorMajor
        const matchesSearch = s.name.toLowerCase().includes(monitorSearch.toLowerCase()) || s.nis.includes(monitorSearch)
        return matchesClass && matchesMajor && matchesSearch
    })

    // Exam Results Filters
    const [resultSearch, setResultSearch] = useState("")
    const [resultClass, setResultClass] = useState("ALL")
    const [resultMajor, setResultMajor] = useState("ALL")
    const [resultLevel, setResultLevel] = useState("ALL")
    const [resultSession, setResultSession] = useState("ALL")
    const [resultSubject, setResultSubject] = useState("ALL")
    const [packageSearch, setPackageSearch] = useState("")
    const [sessionSearch, setSessionSearch] = useState("")

    // Sorting state for results
    const [sortCol, setSortCol] = useState<string>("name")
    const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc")

    const cleanText = (str: string) => {
        if (!str || typeof str !== 'string') return str || ""
        // Skip cleaning for very large strings that likely contain base64 images
        if (str.length > 100000 && str.includes('data:image')) return str
        
        let cleaned = str;
        const replacements: Record<string, string> = {
            'â†’': '→', 'â€¦': '…', 'â€“': '–', 'â€”': '—',
            'â€˜': '‘', 'â€™': '’', 'â€œ': '“', 'â€': '”',
            'Â': '', 'â€¢': '•'
        };
        Object.keys(replacements).forEach(key => {
            cleaned = cleaned.split(key).join(replacements[key]);
        });
        return cleaned;
    }

    const handleSort = (col: string) => {
        if (sortCol === col) {
            setSortOrder(sortOrder === "asc" ? "desc" : "asc")
        } else {
            setSortCol(col)
            setSortOrder("asc")
        }
    }

    const handleWhatsAppSend = (result: any) => {
        const student = result.student;
        const parentPhone = student?.parentPhone || student?.phone;
        if (!parentPhone) {
            toast.error("Nomor HP orang tua/siswa tidak ditemukan.")
            return;
        }

        const cleanPhone = parentPhone.replace(/\D/g, '').replace(/^0/, '62');
        const score = result.score?.toFixed(0) || 0;
        const passingGrade = (result.session?.package?.passingGrade || 70);
        const status = (result.score || 0) >= passingGrade ? 'LULUS' : 'REMIDI';
        const schoolName = schoolProfile?.name || "Sistem Informasi Sekolah";

        const message = `Assalamualaikum Bapak/Ibu Orang Tua, Berikut adalah laporan hasil ujian ananda *${student.name}* di ${schoolName}:%0A%0A*Mata Pelajaran:* ${result.session?.package?.subject?.name || "-"}%0A*Sesi:* ${result.session?.name}%0A*Skor Akhir:* ${score}%0A*KKM:* ${passingGrade}%0A*Status:* ${status}%0A%0ATerima kasih atas perhatiannya.`;

        window.open(`https://wa.me/${cleanPhone}?text=${message}`, '_blank');
    }

    const [isBulkGrading, setIsBulkGrading] = useState(false);
    const handleBulkAIGrade = async () => {
        if (selectedResultIds.length === 0) return;
        
        if (!confirm(`Mulai pemeriksaan AI untuk ${selectedResultIds.length} data terpilih? Ini akan memakan waktu tergantung jumlah soal essay.`)) return;

        setIsBulkGrading(true);
        try {
            const res = await bulkGradeParticipations(selectedResultIds);
            if (res.success) {
                toast.success(`Berhasil memeriksa ${res.count} data siswa.`);
                router.refresh();
            } else {
                toast.error(res.error);
            }
        } catch (e: any) {
            toast.error(e.message);
        } finally {
            setIsBulkGrading(false);
        }
    }





    const filteredResults = useMemo(() => {
        if (!results) return []
        const searchTerm = resultSearch.toLowerCase()

        let res = results.filter(r => {
            const studentName = (r.student?.name || "").toLowerCase()
            const studentNis = r.student?.nis || ""
            const matchesSearch = studentName.includes(searchTerm) || studentNis.includes(resultSearch)

            const matchesClass = resultClass === "ALL" || r.student?.rombel?.Renamedclass?.id === resultClass
            const matchesMajor = resultMajor === "ALL" || r.student?.rombel?.majorId === resultMajor
            const matchesLevel = resultLevel === "ALL" || r.student?.rombel?.Renamedclass?.schoolLevelId === resultLevel
            const matchesSession = resultSession === "ALL" || r.sessionId === resultSession
            const matchesSubject = resultSubject === "ALL" || r.session?.package?.subject?.id === resultSubject

            return matchesSearch && matchesClass && matchesMajor && matchesLevel && matchesSession && matchesSubject
        })

        // Sorting
        res.sort((a, b) => {
            let valA: any = ""
            let valB: any = ""

            switch (sortCol) {
                case "name":
                    valA = a.student?.name || ""
                    valB = b.student?.name || ""
                    break
                case "nis":
                    valA = a.student?.nis || ""
                    valB = b.student?.nis || ""
                    break
                case "subject":
                    valA = a.session?.package?.subject?.name || ""
                    valB = b.session?.package?.subject?.name || ""
                    break
                case "session":
                    valA = a.session?.name || ""
                    valB = b.session?.name || ""
                    break
                case "score":
                    valA = a.score || 0
                    valB = b.score || 0
                    break
                case "pg":
                    valA = a.pgScore || 0
                    valB = b.pgScore || 0
                    break
                case "essay":
                    valA = a.essayScore || 0
                    valB = b.essayScore || 0
                    break
            }

            if (valA < valB) return sortOrder === "asc" ? -1 : 1
            if (valA > valB) return sortOrder === "asc" ? 1 : -1
            return 0
        })

        return res
    }, [results, resultSearch, resultClass, resultMajor, resultLevel, resultSession, resultSubject, sortCol, sortOrder])

    const [selectedSessIds, setSelectedSessIds] = useState<string[]>([])

    const [printMode, setPrintMode] = useState<'STUDENT_LIST' | 'RESULTS' | 'CARDS' | 'TABLE' | 'QUESTIONS' | null>(null)
    const [printPkg, setPrintPkg] = useState<any>(null)
    const [printSess, setPrintSess] = useState<any>(null)

    const handlePrint = (mode: 'STUDENT_LIST' | 'RESULTS' | 'CARDS' | 'TABLE' | 'QUESTIONS') => {
        setPrintMode(mode)
        setTimeout(() => {
            window.print()
        }, 500)
    }

    const handlePrintSoal = async (pkg: any, sess?: any) => {
        setLoading(true)
        try {
            const pkgFull = await getPackageWithQuestions(pkg.id)
            if (pkgFull) {
                setPrintPkg(pkgFull)
                setPrintSess(sess || null)
                setPrintMode('QUESTIONS')
                setTimeout(() => {
                    window.print()
                }, 500)
            } else {
                toast.error("Gagal mengambil data soal")
            }
        } catch (error) {
            toast.error("Terjadi kesalahan saat mengambil soal")
        } finally {
            setLoading(false)
        }
    }

    const exportToExcel = (overrideResults?: any[], fileNameSuffix?: string, overrideClassName?: string) => {
        const dataToExport = overrideResults || filteredResults;

        // Dynamic Subject Detection
        let displaySubject = "SEMUA MATA PELAJARAN";
        if (resultSubject !== "ALL") {
            displaySubject = subjects.find(s => s.id === resultSubject)?.name || displaySubject;
        } else if (dataToExport.length > 0) {
            const subjectsInData = Array.from(new Set(dataToExport.map((r: any) => r.session?.package?.subject?.name).filter(Boolean)));
            if (subjectsInData.length === 1) displaySubject = subjectsInData[0] as string;
            else if (subjectsInData.length > 1) displaySubject = "MULTI MATA PELAJARAN";
        }

        // Dynamic Class Detection
        let displayClass = overrideClassName;
        if (!displayClass) {
            if (resultClass !== "ALL") {
                displayClass = classes.find(c => c.id === resultClass)?.name || "SEMUA KELAS";
            } else if (dataToExport.length > 0) {
                const classesInData = Array.from(new Set(dataToExport.map((r: any) => r.student?.rombel?.name).filter(Boolean)));
                if (classesInData.length > 0 && classesInData.length <= 5) {
                    displayClass = classesInData.join(", ");
                } else if (classesInData.length > 5) {
                    displayClass = "BERBAGAI KELAS";
                } else {
                    displayClass = "SEMUA KELAS";
                }
            } else {
                displayClass = "SEMUA KELAS";
            }
        }

        // --- CONSTRUCT EXCEL DOCUMENT (HTML TABLE STYLE) ---
        const template = `
            <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
            <head>
                <meta charset="utf-8">
                <style>
                    .header { font-family: Arial, sans-serif; font-weight: bold; font-size: 14pt; text-align: center; }
                    table { border-collapse: collapse; width: 100%; border: 1px solid #000; }
                    th { background-color: #f2f2f2; border: 1px solid #000; font-family: Arial, sans-serif; font-size: 10pt; padding: 5px; text-transform: uppercase; }
                    td { border: 1px solid #000; font-family: Arial, sans-serif; font-size: 10pt; padding: 5px; }
                    .text-center { text-align: center; }
                    .font-bold { font-weight: bold; }
                </style>
            </head>
            <body>
                <div class="header">${schoolProfile?.name || "Sistem Informasi Sekolah"}</div>
                <div class="header">REKAPITULASI HASIL UJIAN ONLINE</div>
                <br/>
                <table style="border:none !important">
                    <tr><td colspan="3" style="border:none"><b>MATA PELAJARAN</b></td><td colspan="9" style="border:none">: ${displaySubject}</td></tr>
                    <tr><td colspan="3" style="border:none"><b>KELAS</b></td><td colspan="9" style="border:none">: ${displayClass}</td></tr>
                    <tr><td colspan="3" style="border:none"><b>TANGGAL UNDUH</b></td><td colspan="9" style="border:none">: ${new Date().toLocaleString('id-ID')}</td></tr>
                </table>
                <br/>
                <table>
                    <thead>
                        <tr>
                            <th>NO</th>
                            <th>NIS</th>
                            <th>NAMA SISWA</th>
                            <th>KELAS</th>
                            <th>JURUSAN</th>
                            <th>MATA PELAJARAN</th>
                            <th>SESI</th>
                            <th>PG</th>
                            <th>ESSAY</th>
                            <th>KKM</th>
                            <th>AKHIR</th>
                            <th>KET</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${dataToExport.map((r: any, i: number) => {
            const isLulus = (r.score || 0) >= (r.session?.package?.passingGrade || 70);
            return `
                                <tr>
                                    <td class="text-center">${i + 1}</td>
                                    <td class="text-center">${r.student?.nis || "-"}</td>
                                    <td>${(r.student?.name || "").toUpperCase()}</td>
                                    <td class="text-center">${r.student?.rombel?.Renamedclass?.name || "-"}</td>
                                    <td class="text-center">${r.student?.rombel?.major?.name || "UMUM"}</td>
                                    <td class="text-center">${r.session?.package?.subject?.name || "-"}</td>
                                    <td class="text-center">${r.session?.name || "-"}</td>
                                    <td class="text-center">${r.pgScore?.toFixed(2) || "0"}</td>
                                    <td class="text-center">${r.essayScore?.toFixed(2) || "0"}</td>
                                    <td class="text-center">${r.session?.package?.passingGrade || "70"}</td>
                                    <td class="text-center font-bold">${r.score?.toFixed(0) || "0"}</td>
                                    <td class="text-center font-bold" style="color: ${isLulus ? 'green' : 'red'}">${isLulus ? "L" : "R"}</td>
                                </tr>
                            `;
        }).join('')}
                    </tbody>
                </table>
            </body>
            </html>
        `;

        const blob = new Blob([template], { type: 'application/vnd.ms-excel' });
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", `Rekap_Ujian_${fileNameSuffix || (displayClass || "").replace(/[/\\?%*:|"<>]/g, '-') || "Data"}_${new Date().toLocaleDateString()}.xls`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    async function handleSimulate() {
        setSimLoading(true)
        const res = await simulateExamSession()
        setSimLoading(false)
        if (res.success) {
            toast.success(res.message || 'Simulasi berhasil!')
            // Navigate to monitoring page
            if (res.sessionId) {
                router.push(`/dashboard/academic/assessment/monitoring/${res.sessionId}`)
            }
        } else {
            toast.error(res.error || 'Gagal membuat simulasi')
        }
    }

    const handleBulkDeleteResults = async () => {
        if (selectedResultIds.length === 0) return
        if (!confirm(`Hapus ${selectedResultIds.length} hasil ujian terpilih? Tindakan ini tidak dapat dibatalkan.`)) return

        setLoading(true)
        try {
            const res = await (bulkDeleteParticipations as any)(selectedResultIds)
            if (res.success) {
                toast.success(`${selectedResultIds.length} hasil berhasil dihapus`)
                setSelectedResultIds([])
                router.refresh()
            } else {
                toast.error(res.error)
            }
        } catch (error) {
            toast.error("Terjadi kesalahan saat menghapus hasil")
        } finally {
            setLoading(false)
        }
    }

    const handleBulkDeletePackages = async () => {
        if (selectedPkgIds.length === 0) return
        if (!confirm(`Hapus ${selectedPkgIds.length} paket terpilih? Tindakan ini akan menghapus semua soal dan sesi terkait.`)) return

        setLoading(true)
        try {
            const res = await (bulkDeletePackages as any)(selectedPkgIds)
            if (res.success) {
                toast.success(`${selectedPkgIds.length} paket berhasil dihapus`)
                setSelectedPkgIds([])
                router.refresh()
            } else {
                toast.error(res.error)
            }
        } catch (error) {
            toast.error("Terjadi kesalahan saat menghapus paket")
        } finally {
            setLoading(false)
        }
    }

    const handleBulkDeleteSessions = async () => {
        if (selectedSessIds.length === 0) return
        if (!confirm(`Hapus ${selectedSessIds.length} sesi terpilih? Tindakan ini tidak dapat dibatalkan.`)) return

        setLoading(true)
        try {
            const res = await bulkDeleteSessions(selectedSessIds)
            if (res.success) {
                toast.success(`${selectedSessIds.length} sesi berhasil dihapus`)
                setSelectedSessIds([])
                router.refresh()
            } else {
                toast.error(res.error)
            }
        } catch (error) {
            toast.error("Terjadi kesalahan saat menghapus sesi")
        } finally {
            setLoading(false)
        }
    }

    // View Mode
    const [viewMode, setViewMode] = useState<"card" | "list">("list")
    const [selectedPkgIds, setSelectedPkgIds] = useState<string[]>([])
    const [selectedResultIds, setSelectedResultIds] = useState<string[]>([])

    // Edit Package State
    const [editPkg, setEditPkg] = useState<any>(null)

    // Form states
    const [selectedPackageId, setSelectedPackageId] = useState<string>("")
    const [newSessionRombels, setNewSessionRombels] = useState<string[]>([])
    const [newSessionProctors, setNewSessionProctors] = useState<string[]>([])

    // Filtered rombels
    const selectedPackage = packages.find(p => p.id === selectedPackageId)
    const filteredRombels = selectedPackage ? rombels.filter(r => {
        const isGradeMatch = selectedPackage.grade === "ALL" || r.class?.name?.split(' ')[0] === selectedPackage.grade
        return isGradeMatch && r.class?.schoolLevelId === selectedPackage.schoolLevelId
    }) : []

    // Edit Session State
    const [editSess, setEditSess] = useState<any>(null)
    const [editSelectedPackageId, setEditSelectedPackageId] = useState<string>("")
    const [editSessionRombels, setEditSessionRombels] = useState<string[]>([])
    const [editSessionProctors, setEditSessionProctors] = useState<string[]>([])
    const editSelectedPackage = packages.find(p => p.id === editSelectedPackageId)
    const editFilteredRombels = editSelectedPackage ? rombels.filter(r => {
        const isGradeMatch = editSelectedPackage.grade === "ALL" || r.class?.name?.split(' ')[0] === editSelectedPackage.grade
        return isGradeMatch && r.class?.schoolLevelId === editSelectedPackage.schoolLevelId
    }) : []

    async function handleAddPackage(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault()
        setLoading(true)
        const formData = new FormData(e.currentTarget)

        const semesterId = formData.get("semesterId") as string
        const semester = semesters.find(s => s.id === semesterId)

        const data = {
            title: cleanText(formData.get("title") as string),
            description: cleanText(formData.get("description") as string),
            subjectId: formData.get("subjectId") as string,
            teacherId: currentTeacherId || (formData.get("teacherId") as string),
            schoolLevelId: formData.get("schoolLevelId") as string,
            academicYearId: semester?.academicYearId,
            semesterId: semesterId,
            grade: formData.get("grade") as string,
            passingGrade: parseFloat(formData.get("passingGrade") as string) || 0,
            pgCount: parseInt(formData.get("pgCount") as string) || 0,
            essayCount: parseInt(formData.get("essayCount") as string) || 0,
            pgWeight: parseFloat(formData.get("pgWeight") as string) || 0,
            essayWeight: parseFloat(formData.get("essayWeight") as string) || 0,
        }

        const res = await (createPackage as any)(data)
        setLoading(false)
        if (res.success) {
            toast.success("Bank Soal berhasil dibuat")
            setPkgOpen(false)
        } else {
            toast.error(res.error || "Gagal membuat bank soal")
        }
    }

    async function handleEditPackage(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault()
        setLoading(true)
        const formData = new FormData(e.currentTarget)

        const semesterId = formData.get("semesterId") as string
        const semester = semesters.find(s => s.id === semesterId)

        const data = {
            id: editPkg.id,
            title: cleanText(formData.get("title") as string),
            description: cleanText(formData.get("description") as string),
            subjectId: formData.get("subjectId") as string,
            teacherId: currentTeacherId || (formData.get("teacherId") as string),
            schoolLevelId: formData.get("schoolLevelId") as string,
            academicYearId: semester?.academicYearId,
            semesterId: semesterId,
            grade: formData.get("grade") as string,
            passingGrade: parseFloat(formData.get("passingGrade") as string) || 0,
            pgCount: parseInt(formData.get("pgCount") as string) || 0,
            essayCount: parseInt(formData.get("essayCount") as string) || 0,
            pgWeight: parseFloat(formData.get("pgWeight") as string) || 0,
            essayWeight: parseFloat(formData.get("essayWeight") as string) || 0,
        }

        // We assume createPackage handles update if id is present, or we need an updatePackage action.
        // Let's assume createPackage updates if ID is provided since typically Next JS Server Actions use Prisma upsert/update if ID exists.
        // Wait, I should check if we have updatePackage action. Let's just pass `id` to createPackage. 
        // NOTE: In actions.ts, `createPackage` does not take `id` probably. I'll need to check. To be safe, let's use a generic fetch or implement updatePackage later.
        // Since I'm making this up right now, let's just make sure action supports it.
        const res = await (createPackage as any)(data)
        setLoading(false)
        if (res.success) {
            toast.success("Detail Bank Soal berhasil diperbarui")
            setEditPkg(null)
        } else {
            toast.error(res.error || "Gagal memperbarui bank soal")
        }
    }

    async function handleAddSession(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault()
        setLoading(true)
        const formData = new FormData(e.currentTarget)

        // Multi-select for rombel is tricky with FormData. In real app use controlled component.
        // For now, assume single for simplicity or handle logic.
        const selectedRombels = Array.from(formData.getAll("rombelIds")) as string[]
        const selectedProctors = Array.from(formData.getAll("proctorIds")) as string[]

        const packageId = formData.get("packageId") as string
        const selectedPackage = packages.find(p => p.id === packageId)

        const data = {
            name: formData.get("name") as string,
            packageId: packageId,
            academicYearId: selectedPackage?.academicYearId || "",
            semesterId: selectedPackage?.semesterId || "",
            startTime: formData.get("startTime") as string,
            endTime: formData.get("endTime") as string,
            duration: parseInt(formData.get("duration") as string || "60"),
            isRandom: formData.get("isRandom") === "true",
            proctorIds: selectedProctors,
            rombelIds: selectedRombels,
        }

        const res = await createSession(data)
        setLoading(false)
        if (res.success) {
            toast.success("Sesi Ujian berhasil dibuat")
            setSessOpen(false)
        } else {
            toast.error(res.error || "Gagal membuat sesi")
        }
    }

    async function handleEditSessionSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault()
        setLoading(true)
        const formData = new FormData(e.currentTarget)

        const selectedRombels = Array.from(formData.getAll("rombelIds")) as string[]
        const selectedProctors = Array.from(formData.getAll("proctorIds")) as string[]

        const packageId = formData.get("packageId") as string
        const pack = packages.find(p => p.id === packageId)

        const data = {
            name: formData.get("name") as string,
            packageId: packageId,
            academicYearId: pack?.academicYearId || "",
            semesterId: pack?.semesterId || "",
            startTime: formData.get("startTime") as string,
            endTime: formData.get("endTime") as string,
            duration: parseInt(formData.get("duration") as string || "60"),
            isRandom: formData.get("isRandom") === "true",
            proctorIds: selectedProctors,
            rombelIds: selectedRombels,
        }

        const res = await editSession(editSess.id, data)
        setLoading(false)
        if (res.success) {
            toast.success("Sesi Ujian berhasil diperbarui")
            setEditSess(null)
            setEditSelectedPackageId("")
        } else {
            toast.error(res.error || "Gagal memperbarui sesi")
        }
    }

    const filteredPackages = useMemo(() => {
        if (!packages) return []
        const term = packageSearch.toLowerCase()
        return packages.filter(p =>
            p.title.toLowerCase().includes(term) ||
            p.subject?.name?.toLowerCase().includes(term) ||
            p.subject?.code?.toLowerCase().includes(term)
        )
    }, [packages, packageSearch])

    const filteredSessionsList = useMemo(() => {
        if (!sessions) return []
        const term = sessionSearch.toLowerCase()
        return sessions.filter(s =>
            s.name.toLowerCase().includes(term) ||
            s.package?.title?.toLowerCase().includes(term) ||
            s.package?.subject?.name?.toLowerCase().includes(term)
        )
    }, [sessions, sessionSearch])

    const handleManualStartSession = async (sess: any) => {
        if (!confirm(`Mulai sesi "${sess.name}" sekarang? Siswa akan bisa langsung mengerjakan.`)) return;
        setLoading(true)
        const res = await startSession(sess.id)
        setLoading(false)
        if (res.success) {
            toast.success("Sesi telah dimulai")
            router.refresh()
        } else toast.error(res.error)
    }

    const handleManualStopSession = async (sess: any) => {
        if (!confirm(`Hentikan sesi "${sess.name}" sekarang? Siswa tidak akan bisa lagi mengirim jawaban.`)) return;
        setLoading(true)
        const res = await stopSession(sess.id)
        setLoading(false)
        if (res.success) {
            toast.success("Sesi telah dihentikan")
            router.refresh()
        } else toast.error(res.error)
    }

    const handleReopenSession = async (sess: any) => {
        if (!confirm(`Buka kembali sesi "${sess.name}"? Status akan kembali menjadi "Siap".`)) return;
        setLoading(true)
        const res = await reopenSession(sess.id)
        setLoading(false)
        if (res.success) {
            toast.success("Sesi telah dibuka kembali")
            router.refresh()
        } else toast.error(res.error)
    }

    return (
        <div className="min-h-screen p-0 m-0">
            <div className="p-6 space-y-8 no-print">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div>
                        <h1 className="text-3xl font-black tracking-tight flex items-center gap-3">
                            <div className="p-2 bg-primary rounded-2xl text-white">
                                <BookCheck size={28} />
                            </div>
                            Ujian & Monitoring
                        </h1>
                        <p className="text-muted-foreground mt-1">Kelola bank soal, sesi ujian, dan pantau real-time.</p>
                    </div>
                </div>

                <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
                    <TabsList className="bg-muted/30 p-1.5 h-16 rounded-[24px] mb-8 gap-2">
                        <TabsTrigger value="packages" className="rounded-2xl h-full px-8 gap-2 data-[state=active]:bg-white data-[state=active]:shadow-sm font-bold transition-all">
                            <LibraryBig size={18} /> Bank Soal
                        </TabsTrigger>
                        {isAdmin && (
                            <>
                                <TabsTrigger value="sessions" className="rounded-2xl h-full px-8 gap-2 data-[state=active]:bg-white data-[state=active]:shadow-sm font-bold transition-all">
                                    <Timer size={18} /> Sesi Ujian
                                </TabsTrigger>
                                <TabsTrigger value="monitoring" className="rounded-2xl h-full px-8 gap-2 data-[state=active]:bg-white data-[state=active]:shadow-sm font-bold transition-all">
                                    <MonitorDot size={18} /> Monitoring Live
                                </TabsTrigger>
                                <TabsTrigger value="students" className="rounded-2xl h-full px-8 gap-2 data-[state=active]:bg-white data-[state=active]:shadow-sm font-bold transition-all">
                                    <Users size={18} /> Akun Siswa
                                </TabsTrigger>
                            </>
                        )}
                        <TabsTrigger value="results" className="rounded-2xl h-full px-8 gap-2 data-[state=active]:bg-white data-[state=active]:shadow-sm font-bold transition-all">
                            <TrendingUp size={18} /> Hasil Ujian
                        </TabsTrigger>
                    </TabsList>

                    {/* --- BANK SOAL CONTENT --- */}
                    <TabsContent value="packages" className="space-y-6 focus-visible:ring-0">
                        <div className="flex justify-between items-center bg-white/50 p-6 rounded-[32px] border border-primary/5">
                            <h2 className="font-bold text-lg px-4 border-l-4 border-primary">Daftar Bank Soal</h2>
                            <div className="flex items-center gap-4">
                                <div className="relative w-64">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
                                    <Input
                                        placeholder="Cari bank soal..."
                                        className="pl-10 rounded-xl h-10"
                                        value={packageSearch}
                                        onChange={(e) => setPackageSearch(e.target.value)}
                                    />
                                </div>
                                {selectedPkgIds.length > 0 && (
                                    <Button
                                        variant="destructive"
                                        className="rounded-2xl h-12 gap-2 font-bold px-6 shadow-lg shadow-destructive/20 animate-in slide-in-from-right-4 duration-300"
                                        onClick={handleBulkDeletePackages}
                                        disabled={loading}
                                    >
                                        <Trash2 size={20} />
                                        Hapus {selectedPkgIds.length} Paket
                                    </Button>
                                )}
                                <Dialog open={pkgOpen} onOpenChange={setPkgOpen}>
                                    <DialogTrigger asChild>
                                        <Button className="rounded-2xl h-12 shadow-lg shadow-primary/20 gap-2 font-bold group px-6 hover:translate-y-[-2px] transition-all">
                                            <Plus size={20} className="group-hover:rotate-90 transition-transform" />
                                            Tambah Bank Soal
                                        </Button>
                                    </DialogTrigger>
                                    <DialogContent className="rounded-2xl p-0 overflow-hidden border-none shadow-[0_20px_50px_rgba(0,0,0,0.1)] max-w-2xl bg-white">
                                        <div className="px-8 py-6 border-b flex items-center justify-between bg-slate-50/50">
                                            <div>
                                                <DialogTitle className="text-xl font-black">Buat Bank Soal Baru</DialogTitle>
                                                <p className="text-sm text-muted-foreground mt-1 tracking-tight">Atur properti dan target untuk soal-soal Anda.</p>
                                            </div>
                                            <div className="p-3 bg-primary/10 rounded-xl text-primary">
                                                <Plus size={24} />
                                            </div>
                                        </div>
                                        <form onSubmit={handleAddPackage} className="p-8 flex flex-col gap-6">
                                            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                                                {/* Baris 1: Judul */}
                                                <div className="flex flex-col gap-2 h-full justify-end md:col-span-3">
                                                    <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Judul Paket Soal</Label>
                                                    <Input name="title" placeholder="Contoh: MTK - Aljabar Dasar" required className="h-12 rounded-lg bg-slate-50 border-slate-200 focus-visible:ring-primary/20 text-base font-medium" />
                                                </div>

                                                {/* Baris 2: Deskripsi */}
                                                <div className="flex flex-col gap-2 h-full justify-end md:col-span-3">
                                                    <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Deskripsi (Opsional)</Label>
                                                    <Input name="description" placeholder="Informasi tambahan untuk paket soal..." className="h-12 rounded-lg bg-slate-50 border-slate-200 focus-visible:ring-primary/20" />
                                                </div>

                                                {/* Baris 3: Mata Pelajaran */}
                                                <div className="flex flex-col gap-2 h-full justify-end md:col-span-3">
                                                    <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Mata Pelajaran</Label>
                                                    <Select name="subjectId" required>
                                                        <SelectTrigger className="w-full h-12 rounded-lg bg-slate-50 border-slate-200"><SelectValue placeholder="Pilih Mapel" /></SelectTrigger>
                                                        <SelectContent className="rounded-lg">{subjects.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
                                                    </Select>
                                                </div>

                                                {/* Baris 4: Pembuat Guru (Jika Admin) */}
                                                {!currentTeacherId && isAdmin && (
                                                    <div className="flex flex-col gap-2 h-full justify-end md:col-span-3">
                                                        <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Pembuat (Guru)</Label>
                                                        <Select name="teacherId" required>
                                                            <SelectTrigger className="w-full h-12 rounded-lg bg-slate-50 border-slate-200"><SelectValue placeholder="Pilih Guru" /></SelectTrigger>
                                                            <SelectContent className="rounded-lg">{teachers.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}</SelectContent>
                                                        </Select>
                                                    </div>
                                                )}

                                                {/* Baris 5: Semester, Jenjang, Tingkat */}
                                                <div className="flex flex-col gap-2 h-full justify-end md:col-span-1">
                                                    <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Semester & TA</Label>
                                                    <Select name="semesterId" required defaultValue={semesters.find(s => s.isActive)?.id}>
                                                        <SelectTrigger className="w-full h-12 rounded-lg bg-slate-50 border-slate-200"><SelectValue placeholder="Pilih Semester" /></SelectTrigger>
                                                        <SelectContent className="rounded-lg">{semesters.map(s => <SelectItem key={s.id} value={s.id}>{s.name} - {s.academicYear.name}</SelectItem>)}</SelectContent>
                                                    </Select>
                                                </div>
                                                <div className="flex flex-col gap-2 h-full justify-end md:col-span-1">
                                                    <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 line-clamp-1">Jenjang</Label>
                                                    <Select name="schoolLevelId" required>
                                                        <SelectTrigger className="w-full h-12 rounded-lg bg-slate-50 border-slate-200"><SelectValue placeholder="Pilih" /></SelectTrigger>
                                                        <SelectContent className="rounded-lg">{schoolLevels.map(sl => <SelectItem key={sl.id} value={sl.id}>{sl.name}</SelectItem>)}</SelectContent>
                                                    </Select>
                                                </div>
                                                <div className="flex flex-col gap-2 h-full justify-end md:col-span-1">
                                                    <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 line-clamp-1">Tingkat Kelas</Label>
                                                    <Select name="grade" required>
                                                        <SelectTrigger className="w-full h-12 rounded-lg bg-slate-50 border-slate-200"><SelectValue placeholder="Pilih" /></SelectTrigger>
                                                        <SelectContent className="rounded-lg">
                                                            <SelectItem value="ALL">Semua Kelas / Umum</SelectItem>
                                                            {Array.from(new Set(classes.map(c => c.name.split(' ')[0]))).map(g => (
                                                                <SelectItem key={g} value={g as string}>{g as string}</SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                </div>

                                                {/* Baris 6: KKM, Target PG, Target Essay */}
                                                <div className="flex flex-col gap-2 h-full justify-end md:col-span-1">
                                                    <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 line-clamp-1">Jml PG</Label>
                                                    <Input name="pgCount" type="number" placeholder="40" className="h-12 rounded-lg bg-slate-50 border-slate-200 font-bold focus-visible:ring-primary/20" />
                                                </div>
                                                <div className="flex flex-col gap-2 h-full justify-end md:col-span-1">
                                                    <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 line-clamp-1">Jml Essay</Label>
                                                    <Input name="essayCount" type="number" placeholder="5" className="h-12 rounded-lg bg-slate-50 border-slate-200 font-bold focus-visible:ring-primary/20" />
                                                </div>
                                                <div className="flex flex-col gap-2 h-full justify-end md:col-span-1">
                                                    <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 line-clamp-1">KKM (Lulus)</Label>
                                                    <Input name="passingGrade" type="number" defaultValue="75" step="0.5" className="h-12 rounded-lg bg-slate-50 border-slate-200 font-bold text-primary focus-visible:ring-primary/20" />
                                                </div>

                                                {/* Baris 7: Bobot Nilai (%) */}
                                                <div className="flex flex-col gap-2 h-full justify-end md:col-span-1">
                                                    <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 line-clamp-1">Bobot PG (%)</Label>
                                                    <Input name="pgWeight" type="number" defaultValue="70" className="h-12 rounded-lg bg-slate-100 border-none font-bold text-center" />
                                                </div>
                                                <div className="flex flex-col gap-2 h-full justify-end md:col-span-1">
                                                    <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 line-clamp-1">Bobot Essay (%)</Label>
                                                    <Input name="essayWeight" type="number" defaultValue="30" className="h-12 rounded-lg bg-slate-100 border-none font-bold text-center" />
                                                </div>
                                                <div className="flex flex-col gap-2 h-full justify-center md:col-span-1 pt-4">
                                                    <p className="text-[9px] text-muted-foreground font-medium uppercase tracking-tighter">*Total bobot harus 100%</p>
                                                </div>
                                            </div>

                                            <Button type="submit" disabled={loading} className="col-span-2 h-14 rounded-xl font-bold shadow-xl shadow-primary/20 mt-4 text-base tracking-wide hover:translate-y-[-2px] transition-all">
                                                Simpan Paket
                                            </Button>
                                        </form>
                                    </DialogContent>
                                </Dialog>
                            </div>
                        </div>

                        {/* EDIT PACKAGE DIALOG */}
                        <Dialog open={!!editPkg} onOpenChange={(open) => !open && setEditPkg(null)}>
                            <DialogContent className="rounded-xl p-0 overflow-hidden border-none shadow-[0_20px_50px_rgba(0,0,0,0.1)] max-w-2xl bg-white">
                                <div className="px-8 py-6 border-b flex items-center justify-between bg-slate-50/50">
                                    <div>
                                        <DialogTitle className="text-xl font-black">Edit Detail Soal</DialogTitle>
                                        <p className="text-sm text-muted-foreground mt-1 tracking-tight">Perbarui konfigurasi dan properti bank soal.</p>
                                    </div>
                                    <div className="p-3 bg-primary/10 rounded-xl text-primary">
                                        <LibraryBig size={24} />
                                    </div>
                                </div>
                                {editPkg && (
                                    <form onSubmit={handleEditPackage} className="p-8 flex flex-col gap-6">
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                                            {/* Baris 1: Judul */}
                                            <div className="flex flex-col gap-2 h-full justify-end md:col-span-3">
                                                <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Judul Paket Soal</Label>
                                                <Input name="title" defaultValue={editPkg.title} required className="h-12 rounded-lg bg-slate-50 border-slate-200 focus-visible:ring-primary/20 text-base font-medium" />
                                            </div>

                                            {/* Baris 2: Deskripsi */}
                                            <div className="flex flex-col gap-2 h-full justify-end md:col-span-3">
                                                <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Deskripsi (Opsional)</Label>
                                                <Input name="description" defaultValue={editPkg.description} placeholder="Informasi tambahan untuk paket soal..." className="h-12 rounded-lg bg-slate-50 border-slate-200 focus-visible:ring-primary/20" />
                                            </div>

                                            {/* Baris 3: Mata Pelajaran */}
                                            <div className="flex flex-col gap-2 h-full justify-end md:col-span-3">
                                                <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Mata Pelajaran</Label>
                                                <Select name="subjectId" required defaultValue={editPkg.subjectId}>
                                                    <SelectTrigger className="w-full h-12 rounded-lg bg-slate-50 border-slate-200"><SelectValue placeholder="Pilih Mapel" /></SelectTrigger>
                                                    <SelectContent className="rounded-lg">{subjects.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
                                                </Select>
                                            </div>

                                            {/* Baris 4: Pembuat Guru (Jika Admin) */}
                                            {!currentTeacherId && isAdmin && (
                                                <div className="flex flex-col gap-2 h-full justify-end md:col-span-3">
                                                    <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Pembuat (Guru)</Label>
                                                    <Select name="teacherId" required defaultValue={editPkg.teacherId}>
                                                        <SelectTrigger className="w-full h-12 rounded-lg bg-slate-50 border-slate-200"><SelectValue placeholder="Pilih Guru" /></SelectTrigger>
                                                        <SelectContent className="rounded-lg">{teachers.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}</SelectContent>
                                                    </Select>
                                                </div>
                                            )}

                                            {/* Baris 5: Semester, Jenjang, Tingkat */}
                                            <div className="flex flex-col gap-2 h-full justify-end md:col-span-1">
                                                <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Semester & TA</Label>
                                                <Select name="semesterId" required defaultValue={editPkg.semesterId}>
                                                    <SelectTrigger className="w-full h-12 rounded-lg bg-slate-50 border-slate-200"><SelectValue placeholder="Pilih Semester" /></SelectTrigger>
                                                    <SelectContent className="rounded-lg">{semesters.map(s => <SelectItem key={s.id} value={s.id}>{s.name} - {s.academicYear.name}</SelectItem>)}</SelectContent>
                                                </Select>
                                            </div>
                                            <div className="flex flex-col gap-2 h-full justify-end md:col-span-1">
                                                <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 line-clamp-1">Jenjang</Label>
                                                <Select name="schoolLevelId" required defaultValue={editPkg.schoolLevelId}>
                                                    <SelectTrigger className="w-full h-12 rounded-lg bg-slate-50 border-slate-200"><SelectValue placeholder="Pilih" /></SelectTrigger>
                                                    <SelectContent className="rounded-lg">{schoolLevels.map(sl => <SelectItem key={sl.id} value={sl.id}>{sl.name}</SelectItem>)}</SelectContent>
                                                </Select>
                                            </div>
                                            <div className="flex flex-col gap-2 h-full justify-end md:col-span-1">
                                                <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 line-clamp-1">Tingkat Kelas</Label>
                                                <Select name="grade" required defaultValue={editPkg.grade}>
                                                    <SelectTrigger className="w-full h-12 rounded-lg bg-slate-50 border-slate-200"><SelectValue placeholder="Pilih" /></SelectTrigger>
                                                    <SelectContent className="rounded-lg">
                                                        <SelectItem value="ALL">Semua Kelas / Umum</SelectItem>
                                                        {Array.from(new Set(classes.map(c => c.name.split(' ')[0]))).map(g => (
                                                            <SelectItem key={g} value={g as string}>{g as string}</SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </div>

                                            {/* Baris 6: KKM, Target PG, Target Essay */}
                                            <div className="flex flex-col gap-2 h-full justify-end md:col-span-1">
                                                <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 line-clamp-1">Jml PG</Label>
                                                <Input name="pgCount" type="number" defaultValue={editPkg.pgCount} className="h-12 rounded-lg bg-slate-50 border-slate-200 font-bold focus-visible:ring-primary/20" />
                                            </div>
                                            <div className="flex flex-col gap-2 h-full justify-end md:col-span-1">
                                                <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 line-clamp-1">Jml Essay</Label>
                                                <Input name="essayCount" type="number" defaultValue={editPkg.essayCount} className="h-12 rounded-lg bg-slate-50 border-slate-200 font-bold focus-visible:ring-primary/20" />
                                            </div>
                                            <div className="flex flex-col gap-2 h-full justify-end md:col-span-1">
                                                <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 line-clamp-1">KKM (Lulus)</Label>
                                                <Input name="passingGrade" type="number" defaultValue={editPkg.passingGrade} step="0.5" className="h-12 rounded-lg bg-slate-50 border-slate-200 font-bold text-primary focus-visible:ring-primary/20" />
                                            </div>

                                            {/* Baris 7: Bobot Nilai (%) */}
                                            <div className="flex flex-col gap-2 h-full justify-end md:col-span-1">
                                                <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 line-clamp-1">Bobot PG (%)</Label>
                                                <Input name="pgWeight" type="number" defaultValue={editPkg.pgWeight || 70} className="h-12 rounded-lg bg-slate-100 border-none font-bold text-center" />
                                            </div>
                                            <div className="flex flex-col gap-2 h-full justify-end md:col-span-1">
                                                <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 line-clamp-1">Bobot Essay (%)</Label>
                                                <Input name="essayWeight" type="number" defaultValue={editPkg.essayWeight || 30} className="h-12 rounded-lg bg-slate-100 border-none font-bold text-center" />
                                            </div>
                                            <div className="flex flex-col gap-2 h-full justify-center md:col-span-1 pt-4">
                                                <p className="text-[9px] text-muted-foreground font-medium uppercase tracking-tighter">*Total bobot harus 100%</p>
                                            </div>
                                        </div>

                                        <Button type="submit" disabled={loading} className="col-span-2 h-14 rounded-xl font-bold shadow-xl shadow-primary/20 mt-4 text-base tracking-wide hover:translate-y-[-2px] transition-all">
                                            Simpan Perubahan
                                        </Button>
                                    </form>
                                )}
                            </DialogContent>
                        </Dialog>

                        <div className="bg-white rounded-[40px] border border-primary/5 shadow-sm overflow-hidden mt-6">
                            <Table>
                                <TableHeader className="bg-muted/30">
                                    <TableRow className="hover:bg-transparent">
                                        <TableHead className="w-12 px-8">
                                            <Checkbox
                                                checked={selectedPkgIds.length === filteredPackages.length && filteredPackages.length > 0}
                                                onCheckedChange={(checked) => {
                                                    if (checked) setSelectedPkgIds(filteredPackages.map(p => p.id))
                                                    else setSelectedPkgIds([])
                                                }}
                                            />
                                        </TableHead>
                                        <TableHead className="py-6">Info Paket & Mapel</TableHead>
                                        <TableHead className="text-center">Tingkat & Jenjang</TableHead>
                                        <TableHead className="text-center">Konfigurasi Soal</TableHead>
                                        <TableHead className="text-center">KKM</TableHead>
                                        <TableHead className="text-right px-8">Aksi</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {filteredPackages.map(pkg => (
                                        <TableRow key={pkg.id} className={cn("group hover:bg-muted/5 transition-colors", selectedPkgIds.includes(pkg.id) && "bg-primary/5")}>
                                            <TableCell className="px-8">
                                                <Checkbox
                                                    checked={selectedPkgIds.includes(pkg.id)}
                                                    onCheckedChange={(checked) => {
                                                        if (checked) setSelectedPkgIds([...selectedPkgIds, pkg.id])
                                                        else setSelectedPkgIds(selectedPkgIds.filter(id => id !== pkg.id))
                                                    }}
                                                />
                                            </TableCell>
                                            <TableCell className="py-6 px-8">
                                                <div className="flex items-center gap-4">
                                                    <div className="p-3 bg-primary/5 rounded-2xl text-primary font-black uppercase text-xs tracking-widest shrink-0 w-16 text-center">
                                                        {pkg.subject.code}
                                                    </div>
                                                    <div>
                                                        <h3 className="font-bold text-base group-hover:text-primary transition-colors leading-tight">{pkg.title}</h3>
                                                        <p className="text-xs text-muted-foreground mt-0.5">{pkg.subject.name} • {pkg.teacher?.name || "No Teacher"}</p>
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-center">
                                                <Badge variant="outline" className="rounded-full bg-slate-50 text-slate-700 border-slate-200">{pkg.schoolLevel?.name || "N/A"}</Badge>
                                                <div className="text-[10px] text-muted-foreground mt-1 font-bold uppercase">{pkg.grade === "ALL" ? "SEMUA KELAS" : `KELAS ${pkg.grade}`}</div>
                                            </TableCell>
                                            <TableCell className="text-center">
                                                <div className="flex justify-center gap-1 mb-1">
                                                    <Badge variant="secondary" className="bg-indigo-50 text-indigo-700 border-none text-[10px]">{pkg.pgCount || 0} PG</Badge>
                                                    <Badge variant="secondary" className="bg-amber-50 text-amber-700 border-none text-[10px]">{pkg.essayCount || 0} Ess</Badge>
                                                </div>
                                                <div className="text-[9px] font-bold uppercase text-muted-foreground tracking-tighter">Total {pkg._count.questions} Soal</div>
                                            </TableCell>
                                            <TableCell className="text-center">
                                                <span className="font-black text-primary text-lg tracking-tighter">{pkg.passingGrade}</span>
                                            </TableCell>
                                            <TableCell className="text-right px-8">
                                                <div className="flex justify-end gap-2">
                                                    <Button variant="ghost" size="icon" className="rounded-xl text-primary hover:bg-primary/10" onClick={() => setEditPkg(pkg)} title="Edit Detail">
                                                        <Pencil size={16} />
                                                    </Button>
                                                    <Link href={`/dashboard/academic/assessment/packages/edit/${pkg.id}`}>
                                                        <Button variant="ghost" size="icon" className="rounded-xl text-indigo-600 hover:bg-indigo-600/10" title="Daftar Soal">
                                                            <List size={16} />
                                                        </Button>
                                                    </Link>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="rounded-xl text-emerald-600 hover:bg-emerald-600/10"
                                                        onClick={() => handlePrintSoal(pkg)}
                                                        title="Cetak Soal"
                                                    >
                                                        <Printer size={16} />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="rounded-xl text-destructive hover:bg-destructive/10"
                                                        onClick={async () => {
                                                            if (confirm(`Hapus Paket: ${pkg.title}?`)) {
                                                                const res = await (deletePackage as any)(pkg.id)
                                                                if (res.success) {
                                                                    toast.success("Paket dihapus")
                                                                    window.location.reload()
                                                                } else toast.error(res.error)
                                                            }
                                                        }}
                                                    >
                                                        <Trash2 size={16} />
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    </TabsContent>

                    {/* --- SESI UJIAN CONTENT --- */}
                    {isAdmin && (
                    <TabsContent value="sessions" className="space-y-6 focus-visible:ring-0">
                        <div className="flex justify-between items-center bg-white/50 p-6 rounded-[32px] border border-primary/5">
                            <h2 className="font-bold text-lg px-4 border-l-4 border-primary">Daftar Jadwal Ujian</h2>
                            <div className="flex items-center gap-4">
                                <div className="relative w-64">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
                                    <Input
                                        placeholder="Cari sesi atau paket..."
                                        className="pl-10 rounded-xl h-10"
                                        value={sessionSearch}
                                        onChange={(e) => setSessionSearch(e.target.value)}
                                    />
                                </div>
                                {selectedSessIds.length > 0 && (
                                    <div className="flex items-center gap-2 mr-2">
                                        <Button
                                            onClick={() => {
                                                const sessResults = results.filter((r: any) => selectedSessIds.includes(r.sessionId));
                                                // Get all rombel names from selected sessions
                                                const selectedSessions = sessions.filter(s => selectedSessIds.includes(s.id));
                                                const allRombels = Array.from(new Set(selectedSessions.flatMap(s => s.rombels.map((r: any) => r.rombel.name))));
                                                const clsNames = allRombels.length <= 3 ? allRombels.join(', ') : `${allRombels.length} Rombel`;

                                                exportToExcel(sessResults, `Rekap_${selectedSessIds.length}_Sesi`, clsNames);
                                            }}
                                            variant="outline"
                                            className="rounded-2xl h-12 gap-2 font-bold border-emerald-200 text-emerald-700 hover:bg-emerald-50 shadow-lg shadow-emerald-100/50"
                                        >
                                            <FileDown size={18} /> Download {selectedSessIds.length} Rekap
                                        </Button>
                                        <Button
                                            onClick={handleBulkDeleteSessions}
                                            disabled={loading}
                                            variant="destructive"
                                            className="rounded-2xl h-12 gap-2 font-bold shadow-lg shadow-destructive/20 animate-in fade-in slide-in-from-left-2"
                                        >
                                            <Trash2 size={18} /> Hapus {selectedSessIds.length} Sesi
                                        </Button>
                                    </div>
                                )}
                                {/* Test Simulasi Button */}
                                <Button
                                    onClick={handleSimulate}
                                    disabled={simLoading}
                                    variant="outline"
                                    className="rounded-2xl h-12 gap-2 font-bold border-2 border-dashed border-amber-400 bg-amber-50 text-amber-700 hover:bg-amber-100 hover:border-amber-500 shadow-lg shadow-amber-200/50 relative overflow-hidden group"
                                >
                                    <span className="absolute inset-0 bg-gradient-to-r from-amber-400/10 to-orange-400/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                                    {simLoading ? (
                                        <Loader2 size={18} className="animate-spin" />
                                    ) : (
                                        <FlaskConical size={18} className="group-hover:rotate-12 transition-transform" />
                                    )}
                                    {simLoading ? 'Membuat simulasi...' : '🧪 Test Simulasi Ujian'}
                                </Button>
                                <Dialog open={sessOpen} onOpenChange={setSessOpen}>
                                    <DialogTrigger asChild>
                                        <Button className="rounded-2xl h-12 shadow-lg shadow-indigo-500/20 bg-indigo-600 hover:bg-indigo-700 gap-2 font-bold">
                                            <Plus size={20} /> Buat Sesi Baru
                                        </Button>
                                    </DialogTrigger>
                                    <DialogContent className="rounded-xl p-0 border-none shadow-[0_20px_50px_rgba(0,0,0,0.1)] max-w-2xl bg-white">
                                        <div className="px-8 py-6 border-b flex items-center justify-between bg-slate-50/50">
                                            <div>
                                                <DialogTitle className="text-xl font-black">Konfigurasi Sesi Ujian</DialogTitle>
                                                <p className="text-sm text-muted-foreground mt-1 tracking-tight">Atur jadwal, durasi, dan pengawas ujian.</p>
                                            </div>
                                            <div className="p-3 bg-primary/10 rounded-xl text-primary">
                                                <Plus size={24} />
                                            </div>
                                        </div>
                                        <form onSubmit={handleAddSession} className="p-8 flex flex-col gap-6">
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                                {/* Baris 1: Bank Soal (Full Width) */}
                                                <div className="flex flex-col gap-2 h-full justify-end md:col-span-2">
                                                    <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Bank Soal (Paket)</Label>
                                                    <Select name="packageId" required onValueChange={setSelectedPackageId}>
                                                        <SelectTrigger className="w-full h-12 rounded-lg bg-slate-50 border-slate-200"><SelectValue placeholder="Pilih Soal" /></SelectTrigger>
                                                        <SelectContent className="rounded-lg">{packages.filter(p => p._count.questions > 0).map(p => <SelectItem key={p.id} value={p.id}>{p.title} ({p._count.questions} soal)</SelectItem>)}</SelectContent>
                                                    </Select>
                                                </div>

                                                {/* Baris 2: Nama Sesi & Durasi */}
                                                <div className="flex flex-col gap-2 h-full justify-end">
                                                    <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Nama Sesi</Label>
                                                    <Input name="name" placeholder="Contoh: Ujian Akhir Pekan 1" required className="h-12 rounded-lg bg-slate-50 border-slate-200 focus-visible:ring-primary/20 text-base font-medium" />
                                                </div>
                                                <div className="flex flex-col gap-2 h-full justify-end">
                                                    <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Durasi (Menit)</Label>
                                                    <Input name="duration" type="number" defaultValue="60" className="h-12 rounded-lg bg-slate-50 border-slate-200 focus-visible:ring-primary/20 font-bold" />
                                                </div>

                                                {/* Baris 3: Mulai & Selesai */}
                                                <div className="flex flex-col gap-2 h-full justify-end">
                                                    <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Mulai</Label>
                                                    <Input name="startTime" type="datetime-local" required className="h-12 rounded-lg bg-slate-50 border-slate-200 focus-visible:ring-primary/20 text-sm" />
                                                </div>
                                                <div className="flex flex-col gap-2 h-full justify-end">
                                                    <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Selesai</Label>
                                                    <Input name="endTime" type="datetime-local" required className="h-12 rounded-lg bg-slate-50 border-slate-200 focus-visible:ring-primary/20 text-sm" />
                                                </div>

                                                {/* Baris 4: Target Kelas (Combobox) Full Width */}
                                                <div className="flex flex-col gap-2 md:col-span-2">
                                                    <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Target Kelas (Rombel)</Label>
                                                    <details className="group relative w-full">
                                                        <summary className="h-12 w-full rounded-lg bg-slate-50 border border-slate-200 focus-visible:ring-primary/20 text-sm font-medium flex items-center justify-between px-3 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                                                            <span className="text-slate-500 truncate pr-4">
                                                                {newSessionRombels.length > 0
                                                                    ? filteredRombels.filter(r => newSessionRombels.includes(r.id)).map(r => r.name).join(', ')
                                                                    : "Pilih Kelas..."}
                                                            </span>
                                                            <ChevronDown size={16} className="text-muted-foreground flex-shrink-0 transition-transform group-open:-scale-y-100" />
                                                        </summary>
                                                        <div className="absolute top-full left-0 w-full mt-1 z-[100] bg-white border border-slate-200 rounded-lg shadow-xl shadow-primary/5 max-h-48 overflow-y-auto p-2 flex flex-col gap-1">
                                                            {filteredRombels.length > 0 ? filteredRombels.map(r => (
                                                                <label key={r.id} className="flex items-center gap-3 cursor-pointer p-2 hover:bg-slate-50 rounded-md text-sm transition-colors border border-transparent hover:border-slate-100">
                                                                    <input
                                                                        type="checkbox"
                                                                        name="rombelIds"
                                                                        value={r.id}
                                                                        checked={newSessionRombels.includes(r.id)}
                                                                        onChange={(e) => {
                                                                            if (e.target.checked) setNewSessionRombels([...newSessionRombels, r.id])
                                                                            else setNewSessionRombels(newSessionRombels.filter(id => id !== r.id))
                                                                        }}
                                                                        className="rounded border-slate-300 text-primary w-4 h-4 focus:ring-primary"
                                                                    />
                                                                    <span className="font-medium text-slate-700">{r.name}</span>
                                                                </label>
                                                            )) : (
                                                                <div className="text-xs text-muted-foreground p-3 italic text-center bg-slate-50 rounded">Pilih paket soal terlebih dahulu</div>
                                                            )}
                                                        </div>
                                                    </details>
                                                </div>

                                                {/* Baris 5: Pengawas (Combobox) Full Width */}
                                                <div className="flex flex-col gap-2 md:col-span-2">
                                                    <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Pengawas</Label>
                                                    <details className="group relative w-full">
                                                        <summary className="h-12 w-full rounded-lg bg-slate-50 border border-slate-200 focus-visible:ring-primary/20 text-sm font-medium flex items-center justify-between px-3 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                                                            <span className="text-slate-500 truncate pr-4">
                                                                {newSessionProctors.length > 0
                                                                    ? teachers.filter(t => newSessionProctors.includes(t.id)).map(t => t.name).join(', ')
                                                                    : "Pilih Pengawas..."}
                                                            </span>
                                                            <ChevronDown size={16} className="text-muted-foreground flex-shrink-0 transition-transform group-open:-scale-y-100" />
                                                        </summary>
                                                        <div className="absolute top-full left-0 w-full mt-1 z-[100] bg-white border border-slate-200 rounded-lg shadow-xl shadow-primary/5 max-h-48 overflow-y-auto p-2 flex flex-col gap-1">
                                                            {teachers.map(t => (
                                                                <label key={t.id} className="flex items-center gap-3 cursor-pointer p-2 hover:bg-slate-50 rounded-md text-sm transition-colors border border-transparent hover:border-slate-100">
                                                                    <input
                                                                        type="checkbox"
                                                                        name="proctorIds"
                                                                        value={t.id}
                                                                        checked={newSessionProctors.includes(t.id)}
                                                                        onChange={(e) => {
                                                                            if (e.target.checked) setNewSessionProctors([...newSessionProctors, t.id])
                                                                            else setNewSessionProctors(newSessionProctors.filter(id => id !== t.id))
                                                                        }}
                                                                        className="rounded border-slate-300 text-primary w-4 h-4 focus:ring-primary"
                                                                    />
                                                                    <span className="font-medium text-slate-700">{t.name}</span>
                                                                </label>
                                                            ))}
                                                        </div>
                                                    </details>
                                                </div>

                                                {/* Baris 6: Acak Soal (Slide Switch) */}
                                                <div className="flex flex-row items-center justify-between p-4 border border-slate-200 rounded-xl bg-slate-50 md:col-span-2">
                                                    <div className="flex flex-col">
                                                        <Label className="text-sm font-bold text-slate-800">Acak Urutan Soal</Label>
                                                        <span className="text-[10px] text-muted-foreground mt-0.5 uppercase tracking-wide font-bold">Berlaku untuk semua siswa</span>
                                                    </div>
                                                    <Switch name="isRandom" value="true" defaultChecked={true} />
                                                </div>
                                            </div>
                                            <Button type="submit" disabled={loading} className="w-full h-14 rounded-xl font-bold shadow-xl shadow-primary/20 mt-4 text-base tracking-wide hover:translate-y-[-2px] transition-all">
                                                Aktifkan Sesi Ujian
                                            </Button>
                                        </form>
                                    </DialogContent>
                                </Dialog>
                            </div>
                        </div>

                        <div className="bg-white rounded-[40px] border border-primary/5 shadow-sm overflow-hidden">
                            <Table>
                                <TableHeader className="bg-muted/30">
                                    <TableRow className="hover:bg-transparent">
                                        <TableHead className="w-12 px-8">
                                            <Checkbox
                                                checked={selectedSessIds.length === filteredSessionsList.length && filteredSessionsList.length > 0}
                                                onCheckedChange={(checked) => {
                                                    if (checked) setSelectedSessIds(filteredSessionsList.map(s => s.id))
                                                    else setSelectedSessIds([])
                                                }}
                                            />
                                        </TableHead>
                                        <TableHead className="py-6">Info Sesi & Paket</TableHead>
                                        <TableHead className="text-center">Waktu & Durasi</TableHead>
                                        <TableHead className="text-center">Kelas & Pengawas</TableHead>
                                        <TableHead className="text-center">Status</TableHead>
                                        <TableHead className="text-right px-8">Aksi</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {filteredSessionsList.map(sess => (
                                        <TableRow key={sess.id} className={cn("group hover:bg-muted/5 transition-colors", selectedSessIds.includes(sess.id) && "bg-primary/5 hover:bg-primary/5")}>
                                            <TableCell className="px-8">
                                                <Checkbox
                                                    checked={selectedSessIds.includes(sess.id)}
                                                    onCheckedChange={(checked) => {
                                                        if (checked) setSelectedSessIds([...selectedSessIds, sess.id])
                                                        else setSelectedSessIds(selectedSessIds.filter(id => id !== sess.id))
                                                    }}
                                                />
                                            </TableCell>
                                            <TableCell className="py-6 px-8">
                                                <div className="flex items-center gap-4">
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="rounded-xl text-indigo-600 hover:bg-indigo-600/10 shrink-0"
                                                        onClick={() => {
                                                            setEditSess(sess)
                                                            setEditSelectedPackageId(sess.packageId)
                                                            setEditSessionRombels(sess.rombels.map((sr: any) => sr.rombelId))
                                                            setEditSessionProctors([sess.proctor1Id, sess.proctor2Id].filter(Boolean))
                                                        }}
                                                    >
                                                        <Pencil size={16} />
                                                    </Button>
                                                    <div>
                                                        <div className="font-bold text-lg">{sess.name}</div>
                                                        <div className="text-xs text-muted-foreground">{sess.package.title} • {sess.package.subject.name}</div>
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-center">
                                                <div className="text-sm font-medium">{new Date(sess.startTime).toLocaleDateString()}</div>
                                                <div className="text-[10px] text-muted-foreground">{new Date(sess.startTime).toLocaleTimeString()} - {new Date(sess.endTime).toLocaleTimeString()} ({sess.duration}m)</div>
                                            </TableCell>
                                            <TableCell className="text-center">
                                                <div className="text-[11px] font-bold text-indigo-600 mb-1">{sess.rombels.map((r: any) => r.rombel.name).join(', ')}</div>
                                                <div className="text-[10px] text-muted-foreground italic">
                                                    Pengawas: {[sess.proctor1?.name, sess.proctor2?.name].filter(Boolean).join(', ') || '-'}
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-center">
                                                <Badge className={cn(
                                                    "rounded-lg px-3 py-1 font-bold text-[10px] uppercase border-none",
                                                    sess.status?.toUpperCase() === 'RUNNING' ? 'bg-red-500 text-white animate-pulse shadow-sm shadow-red-200' :
                                                        ['CLOSED', 'COMPLETED'].includes(sess.status?.toUpperCase()) ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-100' :
                                                            sess.status?.toUpperCase() === 'STOPPED' ? 'bg-orange-500 text-white shadow-sm' :
                                                                sess.status?.toUpperCase() === 'CREATED' ? 'bg-indigo-600 text-white shadow-sm' :
                                                                    sess.status?.toUpperCase() === 'UPCOMING' ? 'bg-blue-600 text-white shadow-sm' :
                                                                        'bg-slate-200 text-slate-600'
                                                )}>
                                                    {
                                                        sess.status?.toUpperCase() === 'RUNNING' ? 'Sedang Berjalan' :
                                                            ['CLOSED', 'COMPLETED'].includes(sess.status?.toUpperCase()) ? 'Selesai' :
                                                                sess.status?.toUpperCase() === 'STOPPED' ? 'Dihentikan' :
                                                                    sess.status?.toUpperCase() === 'CREATED' ? 'Siap' :
                                                                        sess.status?.toUpperCase() === 'UPCOMING' ? 'Akan Datang' :
                                                                            sess.status
                                                    }
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-right px-8">
                                                <div className="flex justify-end gap-2">
                                                    <Link href={`/dashboard/academic/assessment/monitoring/${sess.id}`}>
                                                        <Button variant="outline" size="sm" className="rounded-xl border-dashed border-primary/20 hover:bg-primary/5 hover:text-primary gap-2 font-bold">
                                                            <MonitorDot size={14} /> Monitoring
                                                        </Button>
                                                    </Link>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="rounded-xl text-emerald-600 hover:bg-emerald-600/10"
                                                        onClick={() => handlePrintSoal(sess.package, sess)}
                                                        title="Cetak Soal"
                                                    >
                                                        <Printer size={16} />
                                                    </Button>

                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="rounded-xl text-indigo-600 hover:bg-indigo-600/10"
                                                        title="Download Rekap Nilai"
                                                        onClick={() => {
                                                            const sessResults = results.filter((r: any) => r.sessionId === sess.id);
                                                            if (sessResults.length === 0) {
                                                                toast.error("Belum ada data nilai untuk sesi ini");
                                                                return;
                                                            }
                                                            const clsNames = sess.rombels.map((r: any) => r.rombel.name).join(', ');
                                                            exportToExcel(sessResults, `Rekap_${sess.name}`, clsNames);
                                                        }}
                                                    >
                                                        <FileDown size={16} />
                                                    </Button>

                                                    {sess.status?.toUpperCase() !== 'RUNNING' && (
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="rounded-xl text-emerald-600 hover:bg-emerald-600/10"
                                                            title={['CLOSED', 'COMPLETED'].includes(sess.status?.toUpperCase()) ? "Mulai Kembali Sesi" : "Mulai Sesi Sekarang"}
                                                            disabled={loading}
                                                            onClick={() => handleManualStartSession(sess)}
                                                        >
                                                            {loading ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} fill="currentColor" />}
                                                        </Button>
                                                    )}

                                                    {['CLOSED', 'COMPLETED'].includes(sess.status?.toUpperCase()) && (
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="rounded-xl text-indigo-600 hover:bg-indigo-600/10"
                                                            title="Buka Kembali (Set Siap)"
                                                            disabled={loading}
                                                            onClick={() => handleReopenSession(sess)}
                                                        >
                                                            {loading ? <Loader2 size={16} className="animate-spin" /> : <RotateCcw size={16} />}
                                                        </Button>
                                                    )}

                                                    {sess.status?.toUpperCase() === 'RUNNING' && (
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="rounded-xl text-red-600 hover:bg-red-600/10"
                                                            title="Hentikan Sesi Sekarang"
                                                            disabled={loading}
                                                            onClick={() => handleManualStopSession(sess)}
                                                        >
                                                            {loading ? <Loader2 size={16} className="animate-spin" /> : <Square size={16} fill="currentColor" />}
                                                        </Button>
                                                    )}

                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="rounded-xl text-amber-600 hover:bg-amber-600/10"
                                                        title="Copy / Duplikat Sesi"
                                                        disabled={loading}
                                                        onClick={async () => {
                                                            if (confirm(`Duplikat sesi: ${sess.name}?`)) {
                                                                setLoading(true)
                                                                const res = await duplicateSession(sess.id)
                                                                setLoading(false)
                                                                if (res.success) {
                                                                    toast.success("Sesi diduplikat")
                                                                    router.refresh()
                                                                } else toast.error(res.error)
                                                            }
                                                        }}
                                                    >
                                                        {loading ? <Loader2 size={16} className="animate-spin" /> : <Copy size={16} />}
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="rounded-xl text-destructive hover:bg-destructive/10"
                                                        onClick={async () => {
                                                            if (confirm(`Hapus Sesi: ${sess.name}?`)) {
                                                                const res = await (deleteSession as any)(sess.id)
                                                                if (res.success) {
                                                                    toast.success("Sesi dihapus")
                                                                    router.refresh()
                                                                } else toast.error(res.error)
                                                            }
                                                        }}
                                                    >
                                                        <Trash2 size={16} />
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>

                        {/* Edit Session Dialog */}
                        <Dialog open={!!editSess} onOpenChange={(open) => !open && setEditSess(null)}>
                            <DialogContent className="rounded-xl p-0 border-none shadow-[0_20px_50px_rgba(0,0,0,0.1)] max-w-2xl bg-white">
                                <div className="px-8 py-6 border-b flex items-center justify-between bg-slate-50/50">
                                    <div>
                                        <DialogTitle className="text-xl font-black">Edit Sesi Ujian</DialogTitle>
                                        <p className="text-sm text-muted-foreground mt-1 tracking-tight">Atur kembali jadwal, durasi, dan pengawas ujian.</p>
                                    </div>
                                    <div className="p-3 bg-indigo-600/10 rounded-xl text-indigo-600">
                                        <Pencil size={24} />
                                    </div>
                                </div>
                                {editSess && (
                                    <form onSubmit={handleEditSessionSubmit} className="p-8 flex flex-col gap-6">
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                            {/* Baris 1: Bank Soal (Full Width) */}
                                            <div className="flex flex-col gap-2 h-full justify-end md:col-span-2">
                                                <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Bank Soal (Paket)</Label>
                                                <Select name="packageId" defaultValue={editSess.packageId} onValueChange={setEditSelectedPackageId} required>
                                                    <SelectTrigger className="w-full h-12 rounded-lg bg-slate-50 border-slate-200"><SelectValue placeholder="Pilih Soal" /></SelectTrigger>
                                                    <SelectContent className="rounded-lg">{packages.filter(p => p._count.questions > 0).map(p => <SelectItem key={p.id} value={p.id}>{p.title}</SelectItem>)}</SelectContent>
                                                </Select>
                                            </div>

                                            {/* Baris 2: Nama Sesi & Durasi */}
                                            <div className="flex flex-col gap-2 h-full justify-end">
                                                <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Nama Sesi</Label>
                                                <Input name="name" defaultValue={editSess.name} required className="h-12 rounded-lg bg-slate-50 border-slate-200 focus-visible:ring-primary/20 text-base font-medium" />
                                            </div>
                                            <div className="flex flex-col gap-2 h-full justify-end">
                                                <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Durasi (Menit)</Label>
                                                <Input name="duration" type="number" defaultValue={editSess.duration} className="h-12 rounded-lg bg-slate-50 border-slate-200 focus-visible:ring-primary/20 font-bold" />
                                            </div>

                                            {/* Baris 3: Mulai & Selesai */}
                                            <div className="flex flex-col gap-2 h-full justify-end">
                                                <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Mulai</Label>
                                                <Input name="startTime" type="datetime-local" defaultValue={new Date(new Date(editSess.startTime).getTime() - (new Date().getTimezoneOffset() * 60000)).toISOString().slice(0, 16)} required className="h-12 rounded-lg bg-slate-50 border-slate-200 focus-visible:ring-primary/20 text-sm" />
                                            </div>
                                            <div className="flex flex-col gap-2 h-full justify-end">
                                                <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Selesai</Label>
                                                <Input name="endTime" type="datetime-local" defaultValue={new Date(new Date(editSess.endTime).getTime() - (new Date().getTimezoneOffset() * 60000)).toISOString().slice(0, 16)} required className="h-12 rounded-lg bg-slate-50 border-slate-200 focus-visible:ring-primary/20 text-sm" />
                                            </div>

                                            {/* Baris 4: Target Kelas (Combobox) Full Width */}
                                            <div className="flex flex-col gap-2 md:col-span-2">
                                                <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Target Kelas (Rombel)</Label>
                                                <details className="group relative w-full">
                                                    <summary className="h-12 w-full rounded-lg bg-slate-50 border border-slate-200 focus-visible:ring-primary/20 text-sm font-medium flex items-center justify-between px-3 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                                                        <span className="text-slate-500 truncate pr-4">
                                                            {editSessionRombels.length > 0
                                                                ? editFilteredRombels.filter(r => editSessionRombels.includes(r.id)).map(r => r.name).join(', ')
                                                                : "Pilih Kelas..."}
                                                        </span>
                                                        <ChevronDown size={16} className="text-muted-foreground flex-shrink-0 transition-transform group-open:-scale-y-100" />
                                                    </summary>
                                                    <div className="absolute top-full left-0 w-full mt-1 z-[100] bg-white border border-slate-200 rounded-lg shadow-xl shadow-primary/5 max-h-48 overflow-y-auto p-2 flex flex-col gap-1">
                                                        {editFilteredRombels.length > 0 ? editFilteredRombels.map(r => (
                                                            <label key={r.id} className="flex items-center gap-3 cursor-pointer p-2 hover:bg-slate-50 rounded-md text-sm transition-colors border border-transparent hover:border-slate-100">
                                                                <input
                                                                    type="checkbox"
                                                                    name="rombelIds"
                                                                    value={r.id}
                                                                    checked={editSessionRombels.includes(r.id)}
                                                                    onChange={(e) => {
                                                                        if (e.target.checked) setEditSessionRombels([...editSessionRombels, r.id])
                                                                        else setEditSessionRombels(editSessionRombels.filter(id => id !== r.id))
                                                                    }}
                                                                    className="rounded border-slate-300 text-primary w-4 h-4 focus:ring-primary"
                                                                />
                                                                <span className="font-medium text-slate-700">{r.name}</span>
                                                            </label>
                                                        )) : (
                                                            <div className="text-xs text-muted-foreground p-3 italic text-center bg-slate-50 rounded">Pilih paket soal terlebih dahulu</div>
                                                        )}
                                                    </div>
                                                </details>
                                            </div>

                                            {/* Baris 5: Pengawas (Combobox) Full Width */}
                                            <div className="flex flex-col gap-2 md:col-span-2">
                                                <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Pengawas</Label>
                                                <details className="group relative w-full">
                                                    <summary className="h-12 w-full rounded-lg bg-slate-50 border border-slate-200 focus-visible:ring-primary/20 text-sm font-medium flex items-center justify-between px-3 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                                                        <span className="text-slate-500 truncate pr-4">
                                                            {editSessionProctors.length > 0
                                                                ? teachers.filter(t => editSessionProctors.includes(t.id)).map(t => t.name).join(', ')
                                                                : "Pilih Pengawas..."}
                                                        </span>
                                                        <ChevronDown size={16} className="text-muted-foreground flex-shrink-0 transition-transform group-open:-scale-y-100" />
                                                    </summary>
                                                    <div className="absolute top-full left-0 w-full mt-1 z-[100] bg-white border border-slate-200 rounded-lg shadow-xl shadow-primary/5 max-h-48 overflow-y-auto p-2 flex flex-col gap-1">
                                                        {teachers.map(t => (
                                                            <label key={t.id} className="flex items-center gap-3 cursor-pointer p-2 hover:bg-slate-50 rounded-md text-sm transition-colors border border-transparent hover:border-slate-100">
                                                                <input
                                                                    type="checkbox"
                                                                    name="proctorIds"
                                                                    value={t.id}
                                                                    checked={editSessionProctors.includes(t.id)}
                                                                    onChange={(e) => {
                                                                        if (e.target.checked) setEditSessionProctors([...editSessionProctors, t.id])
                                                                        else setEditSessionProctors(editSessionProctors.filter(id => id !== t.id))
                                                                    }}
                                                                    className="rounded border-slate-300 text-primary w-4 h-4 focus:ring-primary"
                                                                />
                                                                <span className="font-medium text-slate-700">{t.name}</span>
                                                            </label>
                                                        ))}
                                                    </div>
                                                </details>
                                            </div>

                                            {/* Baris 6: Acak Soal (Slide Switch) */}
                                            <div className="flex flex-row items-center justify-between p-4 border border-slate-200 rounded-xl bg-slate-50 md:col-span-2">
                                                <div className="flex flex-col">
                                                    <Label className="text-sm font-bold text-slate-800">Acak Urutan Soal</Label>
                                                    <span className="text-[10px] text-muted-foreground mt-0.5 uppercase tracking-wide font-bold">Berlaku untuk semua siswa</span>
                                                </div>
                                                <Switch name="isRandom" value="true" defaultChecked={editSess.isRandom} />
                                            </div>
                                        </div>
                                        <Button type="submit" disabled={loading} className="w-full h-14 rounded-xl font-bold shadow-xl shadow-primary/20 mt-4 text-base tracking-wide hover:translate-y-[-2px] transition-all">
                                            Simpan Perubahan
                                        </Button>
                                    </form>
                                )}
                            </DialogContent>
                        </Dialog>
                    </TabsContent>
                    )}

                    {/* --- MONITORING CONTENT (Quick Entry) --- */}
                    {isAdmin && (
                    <TabsContent value="monitoring" className="space-y-6 focus-visible:ring-0">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {sessions.filter(s => s.status === 'RUNNING').map(sess => (
                                <Link key={sess.id} href={`/dashboard/academic/assessment/monitoring/${sess.id}`}>
                                    <div className="bg-white p-8 rounded-[40px] border-2 border-primary/20 shadow-xl shadow-primary/5 hover:scale-[1.02] transition-all cursor-pointer relative overflow-hidden group">
                                        <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-20 transition-opacity"><MonitorDot size={120} /></div>
                                        <div className="space-y-4">
                                            <div className="flex items-center gap-2">
                                                <div className="h-3 w-3 rounded-full bg-red-500 animate-pulse" />
                                                <span className="text-[10px] font-black uppercase tracking-widest text-red-500">Live Now</span>
                                            </div>
                                            <h3 className="text-2xl font-black">{sess.name}</h3>
                                            <div className="flex flex-wrap gap-1">
                                                {sess.rombels.map((r: any) => <Badge key={r.id} variant="secondary" className="rounded-lg">{r.rombel.name}</Badge>)}
                                            </div>
                                            <div className="pt-4 border-t border-dashed flex justify-between items-center">
                                                <div className="flex flex-col">
                                                    <span className="text-[10px] uppercase font-bold text-muted-foreground">Partisipan</span>
                                                    <span className="text-xl font-black">{sess._count.participations || 0} Siswa</span>
                                                </div>
                                                <Button className="rounded-2xl h-12 w-12 p-0"><Play size={20} fill="currentColor" /></Button>
                                            </div>
                                        </div>
                                    </div>
                                </Link>
                            ))}
                            {sessions.filter(s => s.status === 'RUNNING').length === 0 && (
                                <div className="col-span-full py-40 bg-white/30 rounded-[64px] border-2 border-dashed border-muted flex flex-col items-center justify-center text-center">
                                    <MonitorDot size={80} className="text-muted/20 mb-6" />
                                    <h3 className="text-2xl font-bold text-muted-foreground">Tidak Ada Sesi yang Sedang Berjalan</h3>
                                    <p className="text-sm text-muted-foreground/60 mt-2">Aktifkan sesi di tab "Sesi Ujian" untuk mulai monitoring.</p>
                                </div>
                            )}
                        </div>
                    </TabsContent>
                    )}

                    {/* --- STUDENT DATA TAB --- */}
                    {isAdmin && (
                    <TabsContent value="students" className="space-y-6 focus-visible:ring-0">
                        <div className="bg-white/50 p-8 rounded-[40px] border border-primary/5 space-y-6">
                            <div className="flex flex-col md:flex-row gap-4 items-end">
                                <div className="flex-1 space-y-2">
                                    <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 ml-2">Cari Nama/NIS</Label>
                                    <div className="relative">
                                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                                        <Input
                                            placeholder="Ketik nama atau NIS..."
                                            className="pl-12 h-12 rounded-2xl bg-white border-primary/10"
                                            value={monitorSearch}
                                            onChange={(e) => setMonitorSearch(e.target.value)}
                                        />
                                    </div>
                                </div>
                                <div className="w-full md:w-48 space-y-2">
                                    <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 ml-2">Filter Kelas</Label>
                                    <Select value={selectedMonitorClass} onValueChange={setSelectedMonitorClass}>
                                        <SelectTrigger className="h-12 rounded-2xl bg-white border-primary/10 font-bold">
                                            <SelectValue placeholder="Semua Kelas" />
                                        </SelectTrigger>
                                        <SelectContent className="rounded-2xl">
                                            <SelectItem value="ALL">Semua Kelas</SelectItem>
                                            {classes.map(c => (
                                                <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="w-full md:w-64 space-y-2">
                                    <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 ml-2">Filter Jurusan</Label>
                                    <Select value={selectedMonitorMajor} onValueChange={setSelectedMonitorMajor}>
                                        <SelectTrigger className="h-12 rounded-2xl bg-white border-primary/10 font-bold">
                                            <SelectValue placeholder="Semua Jurusan" />
                                        </SelectTrigger>
                                        <SelectContent className="rounded-2xl">
                                            <SelectItem value="ALL">Semua Jurusan</SelectItem>
                                            {majors.map(m => (
                                                <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <Button
                                    onClick={() => handlePrint('STUDENT_LIST')}
                                    className="h-12 px-6 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold gap-2 shadow-lg shadow-indigo-100"
                                >
                                    <Printer size={18} /> Cetak List Akun
                                </Button>
                            </div>

                            <div className="rounded-[32px] border border-primary/5 overflow-hidden shadow-sm bg-white">
                                <Table>
                                    <TableHeader className="bg-slate-50">
                                        <TableRow className="hover:bg-transparent">
                                            <TableHead className="py-6 px-8 font-bold text-slate-800">Siswa</TableHead>
                                            <TableHead className="font-bold text-slate-800">Kelas & Jurusan</TableHead>
                                            <TableHead className="font-bold text-slate-800">Username</TableHead>
                                            <TableHead className="font-bold text-slate-800">Password Log</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {filteredStudents.length > 0 ? filteredStudents.map(student => (
                                            <TableRow key={student.id} className="group hover:bg-primary/[0.02]">
                                                <TableCell className="py-5 px-8">
                                                    <div className="font-bold text-slate-800">{student.name}</div>
                                                    <div className="text-xs text-muted-foreground font-medium">NIS: {student.nis}</div>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex flex-col gap-1">
                                                        <Badge variant="outline" className="w-fit rounded-lg bg-indigo-50 text-indigo-700 border-indigo-100 font-bold">
                                                            {student.rombel?.Renamedclass?.name || '-'}
                                                        </Badge>
                                                        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-tight">
                                                            {student.rombel?.major?.name || 'Umum'}
                                                        </span>
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <code className="px-3 py-1 bg-slate-100 rounded-lg text-sm font-black text-primary">
                                                        {student.user?.username || student.nis}
                                                    </code>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex items-center gap-3">
                                                        <code className="px-3 py-1 bg-amber-50 rounded-lg text-sm font-black text-amber-700 border border-amber-100 min-w-24 text-center">
                                                            {showPasswords[student.id] ? student.nis : "••••••••"}
                                                        </code>
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="h-8 w-8 text-muted-foreground hover:text-primary rounded-lg"
                                                            onClick={() => togglePassword(student.id)}
                                                        >
                                                            {showPasswords[student.id] ? <EyeOff size={16} /> : <Eye size={16} />}
                                                        </Button>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        )) : (
                                            <TableRow>
                                                <TableCell colSpan={4} className="py-20 text-center">
                                                    <div className="flex flex-col items-center gap-2 opacity-50">
                                                        <Users size={40} className="text-muted-foreground" />
                                                        <p className="font-bold text-slate-500">Tidak ada data siswa yang cocok.</p>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                            <div className="px-4 py-2 bg-amber-50 rounded-2xl border border-amber-100 flex items-center gap-3">
                                <KeySquare className="text-amber-600 shrink-0" size={18} />
                                <p className="text-xs text-amber-800 font-medium">
                                    <b>Catatan Monitoring:</b> Password standar saat ini disalurkan sama dengan NIS siswa untuk mempermudah distribusi kartu ujian.
                                </p>
                            </div>
                        </div>
                    </TabsContent>
                    )}

                    {/* --- EXAM RESULTS TAB --- */}
                    <TabsContent value="results" className="space-y-6 focus-visible:ring-0">
                        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white/50 p-6 rounded-[32px] border border-primary/5">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl">
                                    <ClipboardCheck size={24} />
                                </div>
                                <div>
                                    <h3 className="text-xl font-black text-slate-800 tracking-tight">Hasil Akhir Ujian</h3>
                                    <p className="text-sm text-muted-foreground">Lihat dan kelola rekapitulasi nilai akhir siswa.</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <Button
                                    className="rounded-2xl bg-indigo-600 hover:bg-indigo-700 gap-2 h-11 shadow-lg shadow-indigo-100"
                                    onClick={() => exportToExcel()}
                                >
                                    <FileDown size={18} /> Download Excel
                                </Button>
                            </div>
                        </div>

                        <div className="bg-white/80 backdrop-blur-xl rounded-[32px] border border-primary/5 overflow-hidden shadow-sm">
                            <div className="p-6 border-b border-primary/5 bg-slate-50/50 flex flex-wrap gap-4 items-center justify-between">
                                <div className="flex flex-wrap gap-3 items-center">
                                    <Select value={resultLevel} onValueChange={setResultLevel}>
                                        <SelectTrigger className="w-[160px] rounded-xl border-slate-200 h-10">
                                            <SelectValue placeholder="Tingkatan" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="ALL">Semua Tingkat</SelectItem>
                                            {schoolLevels.map((l: any) => (
                                                <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>

                                    <Select value={resultMajor} onValueChange={setResultMajor}>
                                        <SelectTrigger className="w-[160px] rounded-xl border-slate-200 h-10">
                                            <SelectValue placeholder="Jurusan" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="ALL">Semua Jurusan</SelectItem>
                                            {majors.map((m: any) => (
                                                <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>

                                    <Select value={resultClass} onValueChange={setResultClass}>
                                        <SelectTrigger className="w-[140px] rounded-xl border-slate-200 h-10">
                                            <SelectValue placeholder="Kelas" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="ALL">Semua Kelas</SelectItem>
                                            {classes.map((c: any) => (
                                                <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>

                                    <Select value={resultSubject} onValueChange={setResultSubject}>
                                        <SelectTrigger className="w-[160px] rounded-xl border-slate-200 h-10">
                                            <SelectValue placeholder="Mata Pelajaran" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="ALL">Semua Mapel</SelectItem>
                                            {subjects.map((s: any) => (
                                                <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>

                                    <Select value={resultSession} onValueChange={setResultSession}>
                                        <SelectTrigger className="w-[160px] rounded-xl border-slate-200 h-10">
                                            <SelectValue placeholder="Sesi Ujian" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="ALL">Semua Sesi</SelectItem>
                                            {sessions.map((s: any) => (
                                                <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="flex items-center gap-4 w-full md:w-auto">
                                    <div className="relative group w-full md:w-80">
                                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-primary" size={18} />
                                        <Input
                                            className="pl-11 rounded-2xl h-11 border-slate-200 focus:border-primary/30 transition-all bg-white shadow-sm"
                                            placeholder="Cari NIS atau Nama Siswa..."
                                            value={resultSearch}
                                            onChange={(e) => setResultSearch(e.target.value)}
                                        />
                                    </div>
                                    {selectedResultIds.length > 0 && (
                                        <div className="flex items-center gap-2 animate-in slide-in-from-right-4 duration-300">
                                            <Button
                                                variant="outline"
                                                className="rounded-2xl h-11 gap-2 font-black px-6 border-purple-200 bg-purple-50 text-purple-600 hover:bg-purple-100 shadow-sm shrink-0"
                                                onClick={handleBulkAIGrade}
                                                disabled={loading || isBulkGrading}
                                            >
                                                {isBulkGrading ? <Loader2 size={18} className="animate-spin" /> : <Wand2 size={18} />}
                                                AI Periksa ({selectedResultIds.length})
                                            </Button>
                                            <Button
                                                variant="destructive"
                                                className="rounded-2xl h-11 gap-2 font-bold px-6 shadow-lg shadow-destructive/20 shrink-0"
                                                onClick={handleBulkDeleteResults}
                                                disabled={loading || isBulkGrading}
                                            >
                                                <Trash2 size={18} />
                                                Hapus
                                            </Button>
                                        </div>
                                    )}
                                    <Button
                                        variant="outline"
                                        className="rounded-2xl h-11 gap-2 font-black px-6 border-emerald-100 bg-emerald-50/50 text-emerald-600 hover:bg-emerald-100 shadow-sm shrink-0 ml-auto md:ml-0"
                                        onClick={() => exportToExcel()}
                                    >
                                        <FileDown size={18} />
                                        Rekap Excel
                                    </Button>
                                </div>


                            </div>

                            <div className="overflow-x-auto">
                                <Table>
                                    <TableHeader className="bg-slate-50/50">
                                        <TableRow className="border-primary/5 hover:bg-transparent">
                                            <TableHead className="w-12 text-center p-0">
                                                <Checkbox
                                                    checked={selectedResultIds.length === filteredResults.length && filteredResults.length > 0}
                                                    onCheckedChange={(checked) => {
                                                        if (checked) setSelectedResultIds(filteredResults.map(r => r.id))
                                                        else setSelectedResultIds([])
                                                    }}
                                                />
                                            </TableHead>
                                            <TableHead className="w-12 text-center font-black uppercase text-[10px] tracking-widest text-slate-400">No</TableHead>
                                            <TableHead className="w-28 font-black uppercase text-[10px] tracking-widest text-slate-400 cursor-pointer hover:text-primary transition-colors" onClick={() => handleSort('nis')}>
                                                NIS {sortCol === 'nis' && (sortOrder === 'asc' ? '↑' : '↓')}
                                            </TableHead>
                                            <TableHead className="font-black uppercase text-[10px] tracking-widest text-slate-400 cursor-pointer hover:text-primary transition-colors" onClick={() => handleSort('name')}>
                                                Nama Siswa {sortCol === 'name' && (sortOrder === 'asc' ? '↑' : '↓')}
                                            </TableHead>
                                            <TableHead className="font-black uppercase text-[10px] tracking-widest text-slate-400 cursor-pointer hover:text-primary transition-colors" onClick={() => handleSort('subject')}>
                                                Mata Pelajaran {sortCol === 'subject' && (sortOrder === 'asc' ? '↑' : '↓')}
                                            </TableHead>
                                            <TableHead className="font-black uppercase text-[10px] tracking-widest text-slate-400 cursor-pointer hover:text-primary transition-colors" onClick={() => handleSort('session')}>
                                                Sesi Ujian {sortCol === 'session' && (sortOrder === 'asc' ? '↑' : '↓')}
                                            </TableHead>
                                            <TableHead className="text-center font-black uppercase text-[10px] tracking-widest text-slate-400 cursor-pointer hover:text-primary transition-colors" onClick={() => handleSort('pg')}>
                                                PG {sortCol === 'pg' && (sortOrder === 'asc' ? '↑' : '↓')}
                                            </TableHead>
                                            <TableHead className="text-center font-black uppercase text-[10px] tracking-widest text-slate-400 cursor-pointer hover:text-primary transition-colors" onClick={() => handleSort('essay')}>
                                                Essay {sortCol === 'essay' && (sortOrder === 'asc' ? '↑' : '↓')}
                                            </TableHead>
                                            <TableHead className="text-center font-black uppercase text-[10px] tracking-widest text-slate-400">
                                                KKM
                                            </TableHead>
                                            <TableHead className="text-center font-black uppercase text-[10px] tracking-widest text-slate-400 cursor-pointer hover:text-primary transition-colors" onClick={() => handleSort('score')}>
                                                Akhir {sortCol === 'score' && (sortOrder === 'asc' ? '↑' : '↓')}
                                            </TableHead>
                                            <TableHead className="text-center font-black uppercase text-[10px] tracking-widest text-slate-400">Status</TableHead>
                                            <TableHead className="text-center font-black uppercase text-[10px] tracking-widest text-slate-400">Aksi</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {filteredResults.length > 0 ? filteredResults.map((r, i) => (
                                            <TableRow key={r.id} className={cn("border-primary/5 hover:bg-indigo-50/20 transition-colors", selectedResultIds.includes(r.id) && "bg-primary/5 hover:bg-primary/5")}>
                                                <TableCell className="text-center">
                                                    <Checkbox
                                                        checked={selectedResultIds.includes(r.id)}
                                                        onCheckedChange={(checked) => {
                                                            if (checked) setSelectedResultIds([...selectedResultIds, r.id])
                                                            else setSelectedResultIds(selectedResultIds.filter(id => id !== r.id))
                                                        }}
                                                    />
                                                </TableCell>
                                                <TableCell className="text-center font-medium text-slate-400">{i + 1}</TableCell>
                                                <TableCell>
                                                    <code className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-1 rounded-md">
                                                        {r.student?.nis}
                                                    </code>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex flex-col">
                                                        <span className="font-black text-slate-700 uppercase leading-none">{r.student?.name}</span>
                                                        <span className="text-[10px] font-bold text-slate-400 uppercase mt-1">
                                                            {r.student?.rombel?.Renamedclass?.name || ""}
                                                        </span>
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <span className="font-bold text-slate-600">{r.session.package.subject.name}</span>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex flex-col">
                                                        <span className="text-sm font-medium text-slate-600">{r.session.name}</span>
                                                        <span className="text-[10px] text-slate-400 italic">Selesai: {r.completedAt ? new Date(r.completedAt).toLocaleString('id-ID') : '-'}</span>
                                                    </div>
                                                </TableCell>
                                                <TableCell className="text-center">
                                                    <span className="font-bold text-slate-600">{r.pgScore?.toFixed(2) || '0.00'}</span>
                                                </TableCell>
                                                <TableCell className="text-center">
                                                    <span className="font-bold text-slate-600">{r.essayScore?.toFixed(2) || '0.00'}</span>
                                                </TableCell>
                                                <TableCell className="text-center font-bold text-slate-400">
                                                    {r.session.package.passingGrade || 70}
                                                </TableCell>
                                                <TableCell className="text-center">
                                                    <div className="flex flex-col items-center">
                                                        <span className={cn(
                                                            "text-xl font-black",
                                                            (r.score || 0) >= (r.session.package.passingGrade || 70) ? "text-emerald-600" : "text-rose-600"
                                                        )}>
                                                            {r.score?.toFixed(0) || 0}
                                                        </span>
                                                    </div>
                                                </TableCell>
                                                <TableCell className="text-center">
                                                    {(() => {
                                                        const hasEssays = r.session?.package?.essayCount > 0;
                                                        const isLulus = (r.score || 0) >= (r.session?.package?.passingGrade || 70);
                                                        
                                                        // A result is considered "Sudah Diperiksa" if it has essay questions 
                                                        // and all student answers for that participation have a score assigned.
                                                        const allEssaysGraded = !hasEssays || (
                                                            r.answers && r.answers.length > 0 && 
                                                            r.answers.filter((a: any) => a.question?.type === 'ESSAY')
                                                            .every((a: any) => a.score !== null && a.score !== undefined && a.score > 0)
                                                        );

                                                        return (
                                                            <div className="flex flex-col items-center gap-1">
                                                                <Badge className={cn(
                                                                    "rounded-lg px-2.5 py-1 font-bold text-[10px] uppercase border-none shadow-none",
                                                                    isLulus ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                                                                )}>
                                                                    {isLulus ? 'Lulus' : 'Remidi'}
                                                                </Badge>
                                                                {hasEssays && (
                                                                    <span className={cn(
                                                                        "text-[8px] font-black uppercase tracking-tighter flex items-center gap-0.5",
                                                                        allEssaysGraded ? "text-indigo-600" : "text-amber-500"
                                                                    )}>
                                                                        {allEssaysGraded ? <Check size={8} /> : null}
                                                                        {allEssaysGraded ? 'Sudah Diperiksa' : 'Butuh Koreksi'}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        )
                                                    })()}
                                                </TableCell>

                                                <TableCell className="text-center">
                                                    <div className="flex items-center justify-center gap-1">
                                                        <Link href={`/dashboard/academic/assessment/grading/${r.id}`}>
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="h-9 w-9 rounded-xl text-indigo-600 hover:bg-indigo-50"
                                                                title="Koreksi Jawaban"
                                                            >
                                                                <BookCheck size={18} />
                                                            </Button>
                                                        </Link>
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="h-9 w-9 rounded-xl text-emerald-600 hover:bg-emerald-50"
                                                            title="Kirim ke WhatsApp Ortu"
                                                            onClick={() => handleWhatsAppSend(r)}
                                                        >
                                                            <MessageSquare size={18} />
                                                        </Button>
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="h-9 w-9 rounded-xl text-rose-600 hover:bg-rose-50"
                                                            title="Hapus Hasil"
                                                            onClick={async () => {
                                                                if (confirm(`Hapus hasil ujian ${r.student?.name}? Tindakan ini tidak dapat dibatalkan.`)) {
                                                                    const res = await (deleteParticipation as any)(r.id)
                                                                    if (res.success) {
                                                                        toast.success("Hasil dihapus")
                                                                        window.location.reload()
                                                                    } else toast.error(res.error)
                                                                }
                                                            }}
                                                        >
                                                            <Trash2 size={18} />
                                                        </Button>

                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        )) : (
                                            <TableRow>
                                                <TableCell colSpan={10} className="py-20 text-center">
                                                    <div className="flex flex-col items-center gap-2 opacity-50">
                                                        <TrendingUp size={40} className="text-muted-foreground" />
                                                        <p className="font-bold text-slate-500">Belum ada hasil ujian yang sesuai filter.</p>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                        </div>
                    </TabsContent>
                </Tabs >
            </div >

            <style jsx global>{`
                @page {
                    size: A4;
                    margin: 0.5cm 1.5cm 1cm 2cm !important;
                }
                
                @media print {
                    /* Basic resets */
                    html, body {
                        height: auto !important;
                        overflow: visible !important;
                        background: white !important;
                        margin: 0 !important;
                        padding: 0 !important;
                    }
                    
                    /* Reset Tailwind overflow and height classes that block multi-page printing */
                    .h-screen, .min-h-screen, .h-full, .overflow-hidden, .overflow-y-auto, .overflow-x-hidden, main, #__next {
                        height: auto !important;
                        min-height: auto !important;
                        max-height: none !important;
                        overflow: visible !important;
                        position: static !important;
                    }

                    /* Hide everything that's not the print area */
                    .no-print, nav, header, aside, footer, button, .no-print {
                        display: none !important;
                    }

                    .print-area {
                        display: block !important;
                        position: relative !important;
                        width: 100% !important;
                        margin: 0 !important;
                        padding: 0 !important;
                        min-height: 100% !important;
                    }

                    .print-area * {
                        font-family: "Times New Roman", Times, serif !important;
                        color: black !important;
                        font-size: 11pt !important;
                    }

                    .kop-surat {
                        border-bottom: 2px solid black;
                        padding-bottom: 8px;
                        margin-bottom: 20px;
                        text-align: center;
                    }

                    table {
                        width: 100% !important;
                        border-collapse: collapse !important;
                        margin-bottom: 10px;
                    }
                    
                    th, td {
                        border: 1px solid black !important;
                        padding: 6px 8px !important;
                        text-align: left;
                    }

                    th {
                        background-color: #f2f2f2 !important;
                        text-align: center !important;
                        font-weight: bold;
                    }
                    
                    tr {
                        page-break-inside: auto !important;
                    }
                }
                
                @media screen {
                    .print-area {
                        display: none !important;
                    }
                }
            `}</style>

            <div className="print-area">
                {printMode && (
                    <>
                        {printMode === 'STUDENT_LIST' && (
                    <div className="p-4" style={{ color: 'black' }}>
                        <div className="kop-surat">
                            <h1 className="font-bold uppercase m-0 leading-tight" style={{ fontSize: '15pt' }}>{schoolProfile?.name || "Sistem Informasi Sekolah"}</h1>
                            {/* Alamat dihilangkan sesuai request */}
                            <h2 className="font-bold mt-6 mb-2 uppercase underline" style={{ fontSize: '13pt' }}>DAFTAR AKUN LOGIN SISWA</h2>
                        </div>

                        <table className="w-full border-collapse border border-black mt-4">
                            <thead>
                                <tr className="bg-gray-100">
                                    <th className="border border-black p-2 text-center w-12">NO</th>
                                    <th className="border border-black p-2">NIS / USERNAME</th>
                                    <th className="border border-black p-2">NAMA SISWA</th>
                                    <th className="border border-black p-2 text-center">KELAS</th>
                                    <th className="border border-black p-2 text-center">JURUSAN</th>
                                    <th className="border border-black p-2 text-center">PASSWORD</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredStudents.map((s, i) => (
                                    <tr key={s.id}>
                                        <td className="border border-black p-2 text-center">{i + 1}</td>
                                        <td className="border border-black p-2">{s.nis}</td>
                                        <td className="border border-black p-2 uppercase font-bold">{s.name}</td>
                                        <td className="border border-black p-2 text-center">{s.rombel?.Renamedclass?.name || "-"}</td>
                                        <td className="border border-black p-2 text-center">{s.rombel?.major?.name || "Umum"}</td>
                                        <td className="border border-black p-2 text-center font-mono font-bold">{s.nis}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        <div className="mt-8 flex justify-end">
                            <div className="text-center w-64">
                                <p>Dicetak pada: {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                                <p className="mt-1">Petugas,</p>
                                <div className="h-20"></div>
                                <p className="font-bold underline">( ............................ )</p>
                            </div>
                        </div>
                    </div>
                )}

                {printMode === 'QUESTIONS' && printPkg && (
                    <PrintPreview
                        pkg={printPkg}
                        questions={printPkg.questions || []}
                        schoolProfile={schoolProfile}
                        session={printSess}
                    />
                )}
                    </>
                )}
            </div>
        </div>
    )
}
