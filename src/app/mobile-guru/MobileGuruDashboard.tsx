"use client"

import { useState, useEffect, useRef } from "react"
import { toast } from "sonner"
import { Plus, Trash2, Edit3, Save, MoreVertical, CheckCircle2, FileText, ChevronRight, HelpCircle, Users, Home, ClipboardList, PenTool, LayoutDashboard, X, ChevronLeft, Camera, Settings, Video, Image as ImageIcon, Calendar, BookOpen, Clock, LogOut, CheckCircle, MapPin as MapPinIcon, Scan, LibraryBig, GraduationCap, User, Wallet, ShieldCheck, ToggleLeft, ToggleRight, ArrowRight, Banknote, ChevronDown, Globe, Palmtree, MapPin } from "lucide-react"
import { Button } from "@/components/ui/button"
import { signOut } from "next-auth/react"
import { format } from "date-fns"
import { useRouter } from "next/navigation"
import { checkInTeacher, checkOutTeacher, getTeacherAttendanceToday, getTodaySchedules, checkInKBM, getTeacherClasses, getStudentsByRombel, seedSampleSchedule, getLessonAttendanceDetail, markStudentStatus, getDailyAttendanceReport, getDailyRekapReport, getLessonRekapReport, getTeacherSchedulesByRombel, getExamPackagesMobile, getExamSessionsMobile, getExamResultsMobile, getSubjects, getAcademicStructure, upsertExamPackage, deleteExamPackage, getExamPackageWithQuestions, upsertQuestion, deleteQuestionMobile, updateTeacherProfile, getSchoolProfile, checkHoliday } from "./actions"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { RichTextEditor } from "@/components/RichTextEditor"
import "katex/dist/katex.min.css"
import { SocialFeed } from "../mobile-common/SocialFeed/SocialFeed"
import { PublicProfileModal } from "../mobile-common/SocialFeed/PublicProfileModal"

export default function MobileGuruDashboard({ teacher, user, initialSchoolProfile }: { teacher?: any, user: any, initialSchoolProfile?: any }) {
    const router = useRouter()
    const [activeTab, setActiveTab] = useState("home")
    const [loading, setLoading] = useState(false)
    const [schoolProfile, setSchoolProfile] = useState<any>(initialSchoolProfile)
    const [holiday, setHoliday] = useState<any>(null)

    useEffect(() => {
        if (!initialSchoolProfile) {
            getSchoolProfile().then(setSchoolProfile)
        }
    }, [initialSchoolProfile])
    const [now, setNow] = useState<Date | null>(null)
    const [attendanceToday, setAttendanceToday] = useState<any>(null)
    const [schedules, setSchedules] = useState<any[]>([])
    const [classes, setClasses] = useState<any[]>([])
    const [selectedRombel, setSelectedRombel] = useState<any>(null)
    const [students, setStudents] = useState<any[]>([])
    const [targetDateStr, setTargetDateStr] = useState<string>("")
    
    // Bank Soal & Exams state
    const [examPackages, setExamPackages] = useState<any[]>([])
    const [examSessions, setExamSessions] = useState<any[]>([])
    const [selectedSessionResults, setSelectedSessionResults] = useState<any[]>([])
    const [selectedSessionId, setSelectedSessionId] = useState<string>("")
    const [examLoading, setExamLoading] = useState(false)

    // Profile Edit State
    const [profileForm, setProfileForm] = useState({
        name: teacher?.name || user?.name || '',
        religion: teacher?.religion || '',
        pob: teacher?.pob || '',
        dob: teacher?.dob ? format(new Date(teacher.dob), "yyyy-MM-dd") : '',
        address: teacher?.address || '',
        phone: teacher?.phone || '',
        photo: teacher?.photo || '',
        gender: teacher?.gender || '',
        maritalStatus: teacher?.maritalStatus || ''
    })
    const [isEditingProfile, setIsEditingProfile] = useState(false)
    const [isSettingsOpen, setIsSettingsOpen] = useState(false)
    const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false)
    
    // Settings toggles (following student pattern)
    const [profileSettings, setProfileSettings] = useState({
        publishProfile: teacher?.publishProfile ?? true,
        publishActivities: teacher?.publishActivities ?? true,
        showPrivateInfo: teacher?.showPrivateInfo ?? false
    })
    
    const [publicProfileModal, setPublicProfileModal] = useState({
        isOpen: false,
        id: '',
        type: 'STUDENT' as 'STUDENT' | 'TEACHER'
    })
    
    const [showLogoutConfirm, setShowLogoutConfirm] = useState(false)
    
    // UI state
    const [isAttendanceModalOpen, setIsAttendanceModalOpen] = useState(false)
    const [isKBMModalOpen, setIsKBMModalOpen] = useState(false)
    const [selectedSchedule, setSelectedSchedule] = useState<any>(null)
    const [selectedLessonForDetail, setSelectedLessonForDetail] = useState<any>(null)
    const [lessonStudents, setLessonStudents] = useState<any[]>([])
    
    // Reports state
    const [reportSubTab, setReportSubTab] = useState('daily') // 'daily', 'rekap_daily', 'rekap_lesson'
    const [reportRombelId, setReportRombelId] = useState('')
    const [reportDate, setReportDate] = useState(format(new Date(), 'yyyy-MM-dd'))
    const [reportScheduleId, setReportScheduleId] = useState('')
    const [reportSchedules, setReportSchedules] = useState<any[]>([])
    const [reportData, setReportData] = useState<any[]>([])
    const [reportLoading, setReportLoading] = useState(false)
    
    // Camera state
    const [showCamera, setShowCamera] = useState(false)
    const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null)
    const [isManualNip, setIsManualNip] = useState(false)
    const [nipInput, setNipInput] = useState("")
    const videoRef = useRef<HTMLVideoElement>(null)
    const canvasRef = useRef<HTMLCanvasElement>(null)

    // Package List & Management State
    const [showPackageModal, setShowPackageModal] = useState(false)
    const [editingPackage, setEditingPackage] = useState<any>(null)
    const [subjects, setSubjects] = useState<any[]>([])
    const [academicData, setAcademicData] = useState<any>(null)
    const [packageForm, setPackageForm] = useState({
        title: "",
        subjectId: "",
        grade: "X",
        schoolLevelId: "",
        passingGrade: 75,
        pgWeight: 70,
        essayWeight: 30
    })

    // Question Management State
    const [showQuestionManager, setShowQuestionManager] = useState(false)
    const [selectedPackageWithQuestions, setSelectedPackageWithQuestions] = useState<any>(null)
    const [showQuestionModal, setShowQuestionModal] = useState(false)
    const [editingQuestion, setEditingQuestion] = useState<any>(null)
    const [questionForm, setQuestionForm] = useState<any>({
        text: "",
        type: "PG",
        options: ["", "", "", ""],
        correctAnswer: "0",
        weight: 1,
        order: 0,
        mediaUrl: ""
    })

    const safeParse = (str: any, fallback: any = []) => {
        try {
            if (!str) return fallback
            if (typeof str !== 'string') return str
            return JSON.parse(str)
        } catch (e) {
            return fallback
        }
    }

    const cleanText = (str: string) => {
        if (!str || typeof str !== 'string') return str || ""
        
        // Skip cleaning for very large strings that likely contain base64 images
        if (str.length > 100000 && str.includes('data:image')) return str

        // Check if string likely contains mangled UTF-8 (common pattern: â followed by other chars)
        if (str.includes('â')) {
            try {
                // Common fixes for "UTF-8 as ISO-8859-1" artifacts
                return str
                    .replace(/â†’/g, "→")
                    .replace(/â€¦/g, "…")
                    .replace(/â€“/g, "–")
                    .replace(/â€”/g, "—")
                    .replace(/â€™/g, "’")
                    .replace(/â€˜/g, "‘")
                    .replace(/â€œ/g, "“")
                    .replace(/â€/g, "”")
                    .replace(/â€¢/g, "•")
                    .replace(/âœ“/g, "✓")
                    .replace(/âœ/g, "✗")
                    .replace(/â–/g, "□")
                    .replace(/â–¶/g, "▶")
                    .replace(/â—/g, "○")
                    .replace(/â—‹/g, "○")
                    .replace(/â—/g, "●")
                    .replace(/â€/g, "") // Residual clean up
            } catch (e) {
                return str
            }
        }
        return str
    }

    const displayName = teacher?.name || user?.name || "Guru"

    useEffect(() => {
        setNow(new Date())
        const t = setInterval(() => setNow(new Date()), 1000)
        fetchAttendanceData(targetDateStr)
        fetchClasses()
        checkHoliday().then(setHoliday)
        return () => clearInterval(t)
    }, [targetDateStr])

    const fetchAttendanceData = async (dateStr?: string) => {
        try {
            const [att, sch, h] = await Promise.all([
                getTeacherAttendanceToday(),
                getTodaySchedules(dateStr || undefined),
                checkHoliday()
            ])
            setAttendanceToday(att)
            setSchedules(sch)
            setHoliday(h)
        } catch (error) {
            console.error("Error fetching attendance:", error)
        }
    }

    const fetchReportData = async () => {
        if (!reportRombelId) return
        setReportLoading(true)
        try {
            let data: any[] = []
            if (reportSubTab === 'daily') {
                data = await getDailyAttendanceReport(reportRombelId, reportDate)
            } else if (reportSubTab === 'rekap_daily') {
                data = await getDailyRekapReport(reportRombelId)
            } else if (reportSubTab === 'rekap_lesson') {
                data = await getLessonRekapReport(reportRombelId, reportScheduleId || undefined)
            }
            setReportData(data)
        } catch (error) {
            console.error("Error fetching report:", error)
            toast.error("Gagal memuat data laporan")
        } finally {
            setReportLoading(false)
        }
    }

    const fetchExamPackages = async () => {
        setExamLoading(true)
        try {
            const data = await getExamPackagesMobile()
            setExamPackages(data)
        } catch (error) {
            console.error("Error fetching packages:", error)
        } finally {
            setExamLoading(false)
        }
    }

    const fetchExamSessions = async () => {
        setExamLoading(true)
        try {
            const data = await getExamSessionsMobile()
            setExamSessions(data)
        } catch (error) {
            console.error("Error fetching sessions:", error)
        } finally {
            setExamLoading(false)
        }
    }

    const fetchExamResults = async (sessionId: string) => {
        setSelectedSessionId(sessionId)
        setExamLoading(true)
        try {
            const data = await getExamResultsMobile(sessionId)
            setSelectedSessionResults(data)
        } catch (error) {
            console.error("Error fetching results:", error)
        } finally {
            setExamLoading(false)
        }
    }

    useEffect(() => {
        if (activeTab === 'attendance_report') {
            fetchReportData()
        }
        if (activeTab === 'bank_soal') {
            fetchExamPackages()
            fetchInitialBankSoalData()
        }
        if (activeTab === 'exam_results') {
            fetchExamSessions()
            setSelectedSessionId("")
            setSelectedSessionResults([])
        }
    }, [activeTab, reportSubTab, reportRombelId, reportDate, reportScheduleId])

    const fetchInitialBankSoalData = async () => {
        try {
            const [subjs, struct] = await Promise.all([
                getSubjects(),
                getAcademicStructure()
            ])
            setSubjects(subjs)
            setAcademicData(struct)
            
            if (struct.levels && struct.levels.length > 0) {
                setPackageForm(prev => ({ ...prev, schoolLevelId: struct.levels[0].id }))
            }
        } catch (error) {
            console.error("Error fetching bank soal data:", error)
        }
    }

    const handleOpenPackageModal = (pkg: any = null) => {
        if (pkg) {
            setEditingPackage(pkg)
            setPackageForm({
                title: pkg.title,
                subjectId: pkg.subjectId,
                grade: pkg.grade || "X",
                schoolLevelId: pkg.schoolLevelId || "",
                passingGrade: pkg.passingGrade || 75,
                pgWeight: pkg.pgWeight || 70,
                essayWeight: pkg.essayWeight || 30
            })
        } else {
            setEditingPackage(null)
            setPackageForm({
                title: "",
                subjectId: subjects[0]?.id || "",
                grade: "X",
                schoolLevelId: academicData?.levels[0]?.id || "",
                passingGrade: 75,
                pgWeight: 70,
                essayWeight: 30
            })
        }
        setShowPackageModal(true)
    }

    const handleSavePackage = async () => {
        if (!packageForm.title || !packageForm.subjectId) {
            toast.error("Judul dan Mata Pelajaran wajib diisi")
            return
        }

        setLoading(true)
        try {
            const res = await upsertExamPackage({
                id: editingPackage?.id,
                ...packageForm,
                passingGrade: parseFloat(String(packageForm.passingGrade)) || 0,
                pgWeight: parseFloat(String(packageForm.pgWeight)) || 0,
                essayWeight: parseFloat(String(packageForm.essayWeight)) || 0,
                academicYearId: academicData?.year?.id,
                semesterId: academicData?.sem?.id
            })

            if (res.success) {
                toast.success(editingPackage ? "Paket diperbarui" : "Paket dibuat")
                setShowPackageModal(false)
                fetchExamPackages()
            } else {
                toast.error(res.error || "Gagal menyimpan paket")
            }
        } catch (error) {
            toast.error("Terjadi kesalahan")
        } finally {
            setLoading(false)
        }
    }

    const handleDeletePackage = async (id: string) => {
        if (!confirm("Hapus paket ini? Semua soal di dalamnya akan ikut terhapus.")) return
        
        try {
            const res = await deleteExamPackage(id)
            if (res.success) {
                toast.success("Paket dihapus")
                fetchExamPackages()
            } else {
                toast.error(res.error || "Gagal menghapus paket")
            }
        } catch (error) {
            toast.error("Terjadi kesalahan")
        }
    }

    const handleManageQuestions = async (pkg: any) => {
        setExamLoading(true)
        try {
            const fullPkg = await getExamPackageWithQuestions(pkg.id)
            setSelectedPackageWithQuestions(fullPkg)
            setShowQuestionManager(true)
        } catch (error) {
            toast.error("Gagal memuat soal")
        } finally {
            setExamLoading(false)
        }
    }

    const handleOpenQuestionModal = (q: any = null) => {
        if (q) {
            setEditingQuestion(q)
            let rawOpts = safeParse(q.options, ["", "", "", ""])
            // Normalize: convert old object format [{text: ""}] to string array [""]
            if (Array.isArray(rawOpts)) {
                rawOpts = rawOpts.map((o: any) => typeof o === 'object' ? (o.text || "") : String(o))
            }
            setQuestionForm({
                text: cleanText(q.text || ""),
                type: q.type,
                options: (Array.isArray(rawOpts) ? rawOpts : ["", "", "", ""]).map((o: any) => cleanText(String(o))),
                correctAnswer: q.correctAnswer || "0",
                weight: q.weight || 1,
                order: q.order || 0,
                mediaUrl: q.mediaUrl || ""
            })
        } else {
            setEditingQuestion(null)
            const nextOrder = (selectedPackageWithQuestions?.questions?.length || 0) + 1
            setQuestionForm({
                text: "",
                type: "PG",
                options: ["", "", "", ""],
                correctAnswer: "0",
                weight: 1,
                order: nextOrder,
                mediaUrl: ""
            })
        }
        setShowQuestionModal(true)
    }

    const handleSaveQuestion = async () => {
        if (!questionForm.text) {
            toast.error("Teks soal wajib diisi")
            return
        }

        setLoading(true)
        try {
            const cleanedOptions = questionForm.type === 'PG' 
                ? questionForm.options.map((o: string) => cleanText(o))
                : []

            const res = await upsertQuestion({
                id: editingQuestion?.id,
                packageId: selectedPackageWithQuestions.id,
                ...questionForm,
                text: cleanText(questionForm.text),
                options: questionForm.type === 'PG' ? JSON.stringify(cleanedOptions) : null
            })

            if (res.success) {
                toast.success(editingQuestion ? "Soal diperbarui" : "Soal ditambahkan")
                setShowQuestionModal(false)
                // Refresh full package
                const fullPkg = await getExamPackageWithQuestions(selectedPackageWithQuestions.id)
                setSelectedPackageWithQuestions(fullPkg)
                fetchExamPackages() // update counts in main list
            } else {
                toast.error(res.error || "Gagal menyimpan soal")
            }
        } catch (error) {
            toast.error("Terjadi kesalahan")
        } finally {
            setLoading(false)
        }
    }

    const handleDeleteQuestion = async (id: string) => {
        if (!confirm("Hapus soal ini?")) return
        
        try {
            const res = await deleteQuestionMobile(id)
            if (res.success) {
                toast.success("Soal dihapus")
                const fullPkg = await getExamPackageWithQuestions(selectedPackageWithQuestions.id)
                setSelectedPackageWithQuestions(fullPkg)
                fetchExamPackages()
            } else {
                toast.error(res.error || "Gagal menghapus soal")
            }
        } catch (error) {
            toast.error("Terjadi kesalahan")
        }
    }

    useEffect(() => {
        const fetchRepSch = async () => {
            if (reportRombelId) {
                const res = await getTeacherSchedulesByRombel(reportRombelId)
                setReportSchedules(res)
                setReportScheduleId('') // Reset when class changes
            }
        }
        fetchRepSch()
    }, [reportRombelId])

    useEffect(() => {
        if (classes.length > 0 && !reportRombelId) {
            setReportRombelId(classes[0].id)
        }
    }, [classes])

    const fetchClasses = async () => {
        try {
            const res = await getTeacherClasses()
            setClasses(res)
        } catch (error) {
            console.error("Error fetching classes:", error)
        }
    }

    const handleRombelClick = async (rombel: any) => {
        setSelectedRombel(rombel)
        try {
            const res = await getStudentsByRombel(rombel.id)
            setStudents(res)
        } catch (error) {
            console.error("Error fetching students:", error)
        }
    }

    const handleLogout = async () => {
        setShowLogoutConfirm(true)
    }

    const confirmLogout = async () => {
        toast.promise(signOut({ callbackUrl: "/login" }), {
            loading: "Mengeluarkan akun...",
            success: "Berhasil keluar",
            error: "Gagal keluar"
        })
    }

    const startCamera = async () => {
        setShowCamera(true)
        setIsManualNip(false)
        setNipInput("")
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ 
                video: { facingMode: "user" } 
            })
            if (videoRef.current) {
                videoRef.current.srcObject = stream
            }
        } catch (err) {
            toast.error("Tidak bisa membuka kamera")
        }
    }

    const stopCamera = () => {
        if (videoRef.current && videoRef.current.srcObject) {
            const tracks = (videoRef.current.srcObject as MediaStream).getTracks()
            tracks.forEach(track => track.stop())
        }
        setShowCamera(false)
        setCapturedPhoto(null)
        setIsManualNip(false)
        setNipInput("")
    }

    const takePhoto = () => {
        if (videoRef.current && canvasRef.current) {
            const video = videoRef.current
            const canvas = canvasRef.current
            canvas.width = video.videoWidth
            canvas.height = video.videoHeight
            const ctx = canvas.getContext("2d")
            ctx?.drawImage(video, 0, 0)
            const photo = canvas.toDataURL("image/jpeg")
            setCapturedPhoto(photo)
        }
    }

    const uploadPhoto = async (base64: string) => {
        try {
            const res = await fetch(base64)
            const blob = await res.blob()
            const formData = new FormData()
            formData.append('file', new File([blob], `attendance-${Date.now()}.jpg`, { type: 'image/jpeg' }))

            const uploadRes = await fetch('/api/upload', { method: 'POST', body: formData })
            const uploadData = await uploadRes.json()
            return uploadData.url as string
        } catch (error) {
            console.error("Upload error:", error)
            return null
        }
    }

    // Attendance Handlers
    const handleDailyCheckIn = async (useNip?: string) => {
        if (!capturedPhoto && !useNip) {
            startCamera()
            return
        }

        setLoading(true)
        toast.loading("Memproses absen...", { id: "absen" })
        try {
            let photoUrl = ""
            if (capturedPhoto) {
                photoUrl = await uploadPhoto(capturedPhoto as string) || ""
                if (!photoUrl) {
                    toast.error("Gagal mengunggah foto", { id: "absen" })
                    setLoading(false)
                    return
                }
            }

            toast.loading("Mencari lokasi (GPS)...", { id: "absen" })
            
            navigator.geolocation.getCurrentPosition(async (pos) => {
                toast.loading("Memproses data di server...", { id: "absen" })
                const res = await checkInTeacher(
                    pos.coords.latitude, 
                    pos.coords.longitude, 
                    photoUrl || undefined, 
                    typeof useNip === 'string' ? useNip : undefined
                ) as any
                
                if (res.success) {
                    toast.success(res.message, { id: "absen" })
                    fetchAttendanceData()
                    setCapturedPhoto(null)
                    setIsManualNip(false)
                    setNipInput("")
                    setShowCamera(false)
                } else {
                    toast.error(res.error || "Gagal absen", { id: "absen" })
                }
                setLoading(false)
            }, (err) => {
                toast.error("Gagal mendapatkan lokasi. Pastikan GPS aktif.", { id: "absen" })
                setLoading(false)
            })
        } catch (error) {
            toast.error("Terjadi kesalahan", { id: "absen" })
            setLoading(false)
        }
    }

    const handleDailyCheckOut = async () => {
        setLoading(true)
        toast.loading("Memproses absen keluar...", { id: "absen-out" })
        
        navigator.geolocation.getCurrentPosition(async (pos) => {
            const res = await checkOutTeacher(pos.coords.latitude, pos.coords.longitude) as any
            if (res.success) {
                toast.success(res.message, { id: "absen-out" })
                // Optimistically update local state so lesson buttons stay enabled
                setAttendanceToday((prev: any) => prev 
                    ? { ...prev, checkOut: new Date() }
                    : { checkOut: new Date() }
                )
                // Also refresh from server in background
                fetchAttendanceData()
            } else {
                toast.error(res.error || "Gagal absen keluar", { id: "absen-out" })
            }
            setLoading(false)
        }, (err) => {
            toast.error("Gagal mendapatkan lokasi.", { id: "absen-out" })
            setLoading(false)
        })
    }

    const handleViewClass = async (sch: any) => {
        setSelectedLessonForDetail(sch)
        toast.loading("Memuat data siswa...", { id: "view-class" })
        try {
            const data = await getLessonAttendanceDetail(sch.id, sch.rombelId, targetDateStr || undefined)
            setLessonStudents(data || [])
            toast.dismiss("view-class")
        } catch (error) {
            toast.error("Gagal memuat data", { id: "view-class" })
        }
    }

    const handleUpdateStudentStatus = async (studentId: string, status: string) => {
        if (!selectedLessonForDetail) return
        
        // Optimistic update
        setLessonStudents(prev => prev.map(s => s.studentId === studentId ? { ...s, status } : s))
        
        try {
            const res = await markStudentStatus(selectedLessonForDetail.id, studentId, status, targetDateStr || undefined)
            if (res.error) toast.error(res.error)
        } catch (error) {
            toast.error("Gagal mengupdate absen")
            // Revert optimistically
            handleViewClass(selectedLessonForDetail)
        }
    }

    const handleKBMCheckIn = async (sch: any, useNip?: string) => {
        if (!capturedPhoto && !useNip) {
            setSelectedSchedule(sch)
            startCamera()
            return
        }

        setLoading(true)
        toast.loading("Memproses absen KBM...", { id: "absen-kbm" })
        try {
            let photoUrl = ""
            if (capturedPhoto) {
                photoUrl = await uploadPhoto(capturedPhoto as string) || ""
                if (!photoUrl) {
                    toast.error("Gagal mengunggah foto", { id: "absen-kbm" })
                    setLoading(false)
                    return
                }
            }

            toast.loading("Mencari lokasi (GPS)...", { id: "absen-kbm" })

            navigator.geolocation.getCurrentPosition(async (pos) => {
                toast.loading("Memproses data di server...", { id: "absen-kbm" })
                const res = await checkInKBM(
                    useNip ? sch.id : selectedSchedule.id, 
                    pos.coords.latitude, 
                    pos.coords.longitude, 
                    photoUrl || undefined, 
                    typeof useNip === 'string' ? useNip : undefined
                ) as any
                
                if (res.success) {
                    toast.success(res.message, { id: "absen-kbm" })
                    fetchAttendanceData()
                    setCapturedPhoto(null)
                    setSelectedSchedule(null)
                    setIsManualNip(false)
                    setNipInput("")
                    setShowCamera(false)
                } else {
                    toast.error(res.error || "Gagal absen KBM", { id: "absen-kbm" })
                }
                setLoading(false)
            }, (err) => {
                toast.error("Gagal mendapatkan lokasi.", { id: "absen-kbm" })
                setLoading(false)
            })
        } catch (error) {
            toast.error("Terjadi kesalahan", { id: "absen-kbm" })
            setLoading(false)
        }
    }

    const handleSaveProfile = async () => {
        setLoading(true)
        const result = await updateTeacherProfile(profileForm)
        if (result.success) {
            toast.success("Profil berhasil diperbarui")
            setIsEditingProfile(false)
            router.refresh()
        } else {
            toast.error(result.error)
        }
        setLoading(false)
    }

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return

        if (file.size > 2 * 1024 * 1024) {
            toast.error("File terlalu besar. Maksimal 2MB.")
            return
        }

        const reader = new FileReader()
        reader.onloadend = () => {
            setProfileForm(prev => ({ ...prev, photo: reader.result as string }))
            toast.success("Foto terpilih. Klik 'Simpan Perubahan' untuk memperbarui.")
        }
        reader.readAsDataURL(file)
    }

    return (
        <div className="min-h-screen flex flex-col transition-colors duration-300 overflow-x-hidden pb-24 bg-slate-50 text-slate-900 font-sans relative">
            {/* Header */}
            <header className={cn(
                "pt-safe px-6 pt-6 pb-4 z-40 relative bg-white border-b border-slate-100",
                (showQuestionManager || showQuestionModal || showPackageModal || showCamera || selectedLessonForDetail) && "hidden"
            )}>
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center overflow-hidden shadow-sm">
                            <img src={schoolProfile?.logo || "/logo.jpg"} alt="Logo" className="w-7 h-7 object-contain" />
                        </div>
                        <div>
                            <h1 className="text-[#0866ff] font-black text-xl tracking-tighter leading-none">
                                {activeTab === 'social' ? 'SapaTeman' : (schoolProfile?.name || 'SIMDIK SEKOLAH')}
                            </h1>
                            <p className="text-[9px] text-slate-400 uppercase tracking-[0.1em] mt-1 font-bold">Portal Akademik Guru</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <button 
                            onClick={() => setIsProfileMenuOpen(true)}
                            className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center border-2 border-slate-200 active:scale-95 shadow-sm hover:border-indigo-200 transition-all relative"
                        >
                            <div className="w-full h-full rounded-full overflow-hidden flex items-center justify-center">
                                {teacher?.photo ? (
                                    <img src={teacher.photo} className="w-full h-full object-cover" alt="Profile" />
                                ) : (
                                    <User className="w-5 h-5 text-slate-400" />
                                )}
                            </div>
                            {/* Small Arrow Indicator */}
                            <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-white rounded-full border border-slate-200 shadow-sm flex items-center justify-center">
                                <ChevronDown className="w-2.5 h-2.5 text-slate-600" strokeWidth={3} />
                            </div>
                        </button>
                    </div>
                </div>
            </header>

            <main className={cn(
                "flex-1 px-5 pt-4",
                activeTab === 'social' && "px-0",
                (showQuestionManager || showQuestionModal || showPackageModal || showCamera || selectedLessonForDetail) && "hidden"
            )}>
                {activeTab === 'home' && (
                  <div className="animate-in fade-in slide-in-from-bottom-2 duration-400">


                    {/* Action Cards Grid */}
                    <div className="grid grid-cols-2 gap-y-6 mb-8 mt-2">
                        {holiday && (
                            <div className="col-span-2 bg-amber-500/10 border border-amber-500/20 rounded-[2rem] p-8 text-center backdrop-blur-md mb-2">
                                <Palmtree className="w-16 h-16 text-amber-500 mx-auto mb-4" />
                                <h2 className="text-slate-900 font-black text-2xl tracking-tighter">Hari Libur</h2>
                                <p className="text-slate-500 font-bold text-sm mt-2 leading-relaxed">
                                    {holiday.name} <br />
                                    {holiday.description || "Presensi dinonaktifkan sementara."}
                                </p>
                            </div>
                        )}

                        {/* Main Attendance Card */}
                        <div className={cn("col-span-2 relative group overflow-hidden", (holiday || schedules.length === 0) && "opacity-80")}>
                            <div className={`absolute inset-0 transition-all rounded-2xl ${attendanceToday?.checkIn ? 'bg-emerald-600' : (holiday || schedules.length === 0) ? 'bg-slate-500' : 'bg-indigo-600'}`} />
                            <div className="relative p-6">
                                <div className="flex items-center justify-between mb-6 text-white">
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center border border-white/20">
                                            <Clock className="w-6 h-6 text-white" />
                                        </div>
                                        <div>
                                            <h3 className="font-black text-white text-lg tracking-tight">Presensi Tugas</h3>
                                            <p className="text-white/70 text-[10px] font-bold uppercase tracking-wider mt-0.5">Harian & KBM</p>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-white/40 text-[9px] font-black uppercase tracking-widest mb-1">Jam</p>
                                        <p className="text-base font-black text-white font-mono">{now ? format(now, 'HH:mm:ss') : '--:--:--'}</p>
                                    </div>
                                </div>
                                
                                <div className="grid grid-cols-2 gap-3">
                                    {!attendanceToday?.checkIn ? (
                                        <Button 
                                            onClick={() => handleDailyCheckIn()} 
                                            disabled={loading || !!holiday || schedules.length === 0} 
                                            className="col-span-2 h-12 bg-white text-indigo-700 hover:bg-slate-100 font-black rounded-xl flex items-center gap-3 shadow-xl disabled:opacity-50"
                                        >
                                            <Scan className="w-4 h-4" />
                                            {holiday ? "LIBUR SEKOLAH" : schedules.length === 0 ? "TIDAK ADA JADWAL" : "ABSEN MASUK"}
                                        </Button>
                                    ) : (
                                        <>
                                            <div className="bg-white/10 rounded-xl p-3 border border-white/10">
                                                <p className="text-[8px] font-black text-white/50 uppercase mb-1">Masuk</p>
                                                <p className="text-sm font-black text-white">{format(new Date(attendanceToday.checkIn), 'HH:mm')}</p>
                                            </div>
                                            {!attendanceToday.checkOut ? (
                                                <Button 
                                                    onClick={handleDailyCheckOut} 
                                                    disabled={loading || (() => {
                                                        if (!now || schedules.length === 0) return true
                                                        const lastSch = [...schedules].sort((a, b) => b.startTime.localeCompare(a.startTime))[0]
                                                        const [h, m] = lastSch.startTime.split(':').map(Number)
                                                        const startMinutes = h * 60 + m
                                                        
                                                        const jakartaTime = new Intl.DateTimeFormat('en-GB', {
                                                            timeZone: 'Asia/Jakarta',
                                                            hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
                                                        }).format(now)
                                                        const [nh, nm, ns] = jakartaTime.split(':').map(Number)
                                                        const nowMinutes = nh * 60 + nm
                                                        
                                                        // Allowed 5 minutes before last lesson starts
                                                        return nowMinutes < (startMinutes - 5)
                                                    })()} 
                                                    className="h-full bg-rose-500 hover:bg-rose-600 text-white font-black rounded-xl border border-rose-400 disabled:bg-slate-400 disabled:border-slate-500 disabled:opacity-50"
                                                >
                                                    KELUAR
                                                </Button>
                                            ) : (
                                                <div className="bg-white/10 rounded-xl p-3 border border-white/10">
                                                    <p className="text-[8px] font-black text-white/50 uppercase mb-1">Keluar</p>
                                                    <p className="text-sm font-black text-white">{format(new Date(attendanceToday.checkOut), 'HH:mm')}</p>
                                                </div>
                                            )}
                                        </>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Schedule Section */}
                    <div className="mb-0">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="font-black text-slate-800 text-sm uppercase tracking-wider flex items-center gap-2">
                                <span className="w-1.5 h-6 bg-indigo-600 rounded-full"></span>
                                Jadwal Mengajar
                            </h3>
                            <div className="flex items-center gap-2">
                                <input 
                                    type="date" 
                                    value={targetDateStr || (now ? format(now, 'yyyy-MM-dd') : '')}
                                    onChange={(e) => setTargetDateStr(e.target.value)}
                                    className="text-[10px] font-black uppercase bg-slate-100 text-slate-500 border-none rounded-lg px-2 py-1 outline-none appearance-none"
                                />
                                <Badge variant="outline" className="rounded-lg border-slate-200 text-slate-500 font-black text-[10px]">
                                    {schedules.length} Mapel
                                </Badge>
                            </div>
                        </div>
                        
                        <div className="space-y-4">
                            {(schedules.length === 0 || holiday) && (
                                <div className="bg-white p-12 rounded-[2.5rem] border border-slate-100 text-center shadow-sm">
                                    <div className="w-16 h-16 rounded-3xl bg-slate-50 flex items-center justify-center text-slate-300 mx-auto mb-4 border border-slate-50 shadow-inner">
                                        <Palmtree className="w-8 h-8 text-slate-400" />
                                    </div>
                                    <p className="text-slate-500 font-black text-sm">{holiday ? "Libur Sekolah" : "Tidak ada jadwal mengajar."}</p>
                                    <p className="text-[10px] text-slate-400 font-bold mt-1 uppercase tracking-widest">{holiday ? holiday.name : "Selamat beristirahat"}</p>
                                </div>
                            )}
                            {schedules.map((sch) => {
                                if (holiday) return null
                                const hasAbsen = sch.teacher_lesson_attendance && sch.teacher_lesson_attendance.length > 0
                                
                                const isPastDate = targetDateStr && targetDateStr !== format(new Date(), 'yyyy-MM-dd')

                                // Check if current Jakarta time is within this schedule's window
                                const isActive = (() => {
                                    if (isPastDate) return false;
                                    if (!now) return false
                                    const jakartaNow = new Intl.DateTimeFormat('en-GB', {
                                        timeZone: 'Asia/Jakarta',
                                        hour: '2-digit', minute: '2-digit', hour12: false
                                    }).format(now) // e.g. "07:30"
                                    return jakartaNow >= sch.startTime && jakartaNow < sch.endTime
                                })()
                                
                                const isPassed = (() => {
                                    if (isPastDate) return true;
                                    if (!now) return false
                                    const jakartaNow = new Intl.DateTimeFormat('en-GB', {
                                        timeZone: 'Asia/Jakarta',
                                        hour: '2-digit', minute: '2-digit', hour12: false
                                    }).format(now) 
                                    return jakartaNow >= sch.endTime
                                })()

                                return (
                                    <div
                                        key={sch.id}
                                        className={`rounded-2xl p-4 border relative overflow-hidden group active:scale-[0.98] transition-all shadow-sm ${
                                            isActive
                                                ? 'bg-emerald-50 border-emerald-200 shadow-emerald-100'
                                                : 'bg-white border-slate-100'
                                        }`}
                                    >
                                        {/* Active pulse bar on the left */}
                                        {isActive && (
                                            <span className="absolute left-0 top-0 bottom-0 w-1 bg-emerald-500 rounded-l-2xl" />
                                        )}

                                        <div className="flex items-center justify-between relative z-10">
                                            <div className="flex items-center gap-4">
                                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center border transition-colors ${
                                                    isActive
                                                        ? 'bg-emerald-100 border-emerald-200'
                                                        : 'bg-slate-50 border-slate-100 group-hover:bg-indigo-50'
                                                }`}>
                                                    <BookOpen className={`w-5 h-5 ${isActive ? 'text-emerald-600' : 'text-slate-400 group-hover:text-indigo-600'}`} />
                                                </div>
                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        <h4 className={`font-black text-sm ${isActive ? 'text-emerald-800' : 'text-slate-800'}`}>
                                                            {sch.subject.name}
                                                        </h4>
                                                        {isActive && (
                                                            <span className="flex items-center gap-1 bg-emerald-500 text-white text-[8px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider animate-pulse">
                                                                <span className="w-1.5 h-1.5 bg-white rounded-full" />
                                                                BERLANGSUNG
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="flex items-center gap-2 mt-0.5">
                                                        <span className={`text-[10px] font-bold uppercase ${isActive ? 'text-emerald-600' : 'text-slate-400'}`}>
                                                            {sch.rombel.name}
                                                        </span>
                                                        <span className={`w-1 h-1 rounded-full ${isActive ? 'bg-emerald-300' : 'bg-slate-300'}`} />
                                                        <span className={`text-[10px] font-bold uppercase ${isActive ? 'text-emerald-700' : 'text-indigo-500'}`}>
                                                            {sch.startTime} - {sch.endTime}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex flex-col items-end gap-1">
                                                {!isPastDate ? (
                                                    <>
                                                        {!attendanceToday?.checkIn ? (
                                                            <div className="flex flex-col items-end">
                                                                <Button 
                                                                    disabled 
                                                                    className="h-8 px-4 bg-slate-100 text-slate-400 font-black text-[10px] rounded-lg border border-slate-200 uppercase"
                                                                >
                                                                    Absen
                                                                </Button>
                                                                <span className="text-[8px] font-black text-rose-500 uppercase mt-1 animate-pulse">Absen Masuk Dulu</span>
                                                            </div>
                                                        ) : hasAbsen ? (
                                                            <div className="bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-100 flex items-center gap-2">
                                                                <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                                                                <span className="text-[10px] font-black text-emerald-700 uppercase">SUDAH ABSEN</span>
                                                            </div>
                                                        ) : isPassed ? (
                                                            <div className="bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200 flex items-center gap-2">
                                                                <span className="text-[10px] font-black text-slate-500 uppercase">SUDAH SELESAI</span>
                                                            </div>
                                                        ) : (
                                                            <Button 
                                                                onClick={() => handleKBMCheckIn(sch)}
                                                                disabled={loading || (() => {
                                                                    if (!now) return true
                                                                    const [h, m] = sch.startTime.split(':').map(Number)
                                                                    const startMinutes = h * 60 + m
                                                                    
                                                                    const jakartaTime = new Intl.DateTimeFormat('en-GB', {
                                                                        timeZone: 'Asia/Jakarta',
                                                                        hour: '2-digit', minute: '2-digit', hour12: false
                                                                    }).format(now)
                                                                    const [nh, nm] = jakartaTime.split(':').map(Number)
                                                                    const nowMinutes = nh * 60 + nm
                                                                    
                                                                    // Disabled if more than 5 minutes before start
                                                                    return nowMinutes < (startMinutes - 5)
                                                                })()}
                                                                className="h-8 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-[10px] rounded-lg shadow-lg shadow-indigo-200 border border-indigo-500 uppercase flex items-center gap-2 disabled:bg-slate-200 disabled:text-slate-400 disabled:border-slate-300 disabled:shadow-none"
                                                            >
                                                                <Scan className="w-3 h-3" />
                                                                Absen
                                                            </Button>
                                                        )}

                                                        {(hasAbsen || isPassed || isActive) && (
                                                            <Button
                                                                variant="ghost"
                                                                onClick={() => handleViewClass(sch)}
                                                                className="h-7 px-3 mt-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-[9px] rounded-md transition-all self-end"
                                                            >
                                                                LIHAT KELAS
                                                            </Button>
                                                        )}
                                                    </>
                                                ) : (
                                                    <Button 
                                                        onClick={() => handleViewClass(sch)} 
                                                        className="h-8 px-4 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 font-black text-[10px] rounded-lg uppercase shadow-sm flex items-center gap-2"
                                                    >
                                                        <ClipboardList className="w-3 h-3" />
                                                        Cek Absen
                                                    </Button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    </div>

                    {/* Bottom Features Grid */}
                    <div className="grid grid-cols-2 gap-4 mt-8 pb-32">
                        <button onClick={() => setActiveTab('academic')} className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm flex flex-col items-start gap-4 active:scale-95 transition-all text-left group">
                            <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition-all">
                                <Users className="w-5 h-5" />
                            </div>
                            <div>
                                <h4 className="font-black text-slate-800 text-xs">Data Siswa</h4>
                                <p className="text-[9px] text-slate-400 font-bold uppercase mt-0.5">Kelas Ajar</p>
                            </div>
                        </button>
                        <button onClick={() => setActiveTab('attendance_report')} className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm flex flex-col items-start gap-4 active:scale-95 transition-all text-left group">
                            <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center group-hover:bg-amber-600 group-hover:text-white transition-all">
                                <ClipboardList className="w-5 h-5" />
                            </div>
                            <div>
                                <h4 className="font-black text-slate-800 text-xs">Data Absensi</h4>
                                <p className="text-[9px] text-slate-400 font-bold uppercase mt-0.5">Laporan Rekap</p>
                            </div>
                        </button>
                        <button onClick={() => setActiveTab('bank_soal')} className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm flex flex-col items-start gap-4 active:scale-95 transition-all text-left group">
                            <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-all">
                                <LibraryBig className="w-5 h-5" />
                            </div>
                            <div>
                                <h4 className="font-black text-slate-800 text-xs">Bank Soal</h4>
                                <p className="text-[9px] text-slate-400 font-bold uppercase mt-0.5">Manajemen Soal</p>
                            </div>
                        </button>
                        <button onClick={() => setActiveTab('exam_results')} className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm flex flex-col items-start gap-4 active:scale-95 transition-all text-left group">
                            <div className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center group-hover:bg-rose-600 group-hover:text-white transition-all">
                                <GraduationCap className="w-5 h-5" />
                            </div>
                            <div>
                                <h4 className="font-black text-slate-800 text-xs">Hasil Ujian</h4>
                                <p className="text-[9px] text-slate-400 font-bold uppercase mt-0.5">Nilai Siswa</p>
                            </div>
                        </button>
                    </div>
                  </div>
                )}

                {activeTab === 'attendance_report' && (
                    <div className="animate-in fade-in slide-in-from-right-4 duration-300 pb-32">
                        <div className="flex items-center gap-2 mb-6 text-slate-900">
                            <button onClick={() => setActiveTab('home')} className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 active:scale-95 transition-all">
                                <ChevronLeft className="w-5 h-5" />
                            </button>
                            <h2 className="text-xl font-black">Data Absensi</h2>
                        </div>

                        {/* Sub-tabs */}
                        <div className="flex bg-slate-100 p-1 rounded-2xl mb-6 shadow-inner">
                            {[
                                { id: 'daily', label: 'Harian' },
                                { id: 'rekap_daily', label: 'Harian Rekap' },
                                { id: 'rekap_lesson', label: 'Mapel Rekap' }
                            ].map(tab => (
                                <button
                                    key={tab.id}
                                    onClick={() => {
                                        setReportSubTab(tab.id)
                                        setReportData([]) // Clear old data to prevent crash with incompatible structures
                                    }}
                                    className={cn(
                                        "flex-1 py-3 text-[9px] font-black uppercase rounded-xl transition-all tracking-tight",
                                        reportSubTab === tab.id ? "bg-white text-indigo-600 shadow-sm" : "text-slate-400 hover:text-slate-600"
                                    )}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>

                        {/* Filters */}
                        <div className="grid gap-4 mb-8 bg-white p-5 rounded-[2rem] border border-slate-100 shadow-sm">
                            <div className="space-y-2">
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Pilih Kelas</p>
                                <select 
                                    className="w-full h-14 bg-slate-50 border border-slate-100 rounded-2xl px-5 font-bold text-slate-800 outline-none focus:border-indigo-400 focus:bg-white transition-all appearance-none"
                                    value={reportRombelId}
                                    onChange={(e) => setReportRombelId(e.target.value)}
                                >
                                    <option value="" disabled>Pilih Kelas...</option>
                                    {classes.map(cls => (
                                        <option key={cls.id} value={cls.id}>{cls.name}</option>
                                    ))}
                                </select>
                            </div>

                            {reportSubTab === 'daily' && (
                                <div className="space-y-2">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Pilih Tanggal</p>
                                    <input 
                                        type="date"
                                        className="w-full h-14 bg-slate-50 border border-slate-100 rounded-2xl px-5 font-bold text-slate-800 outline-none focus:border-indigo-400 focus:bg-white transition-all"
                                        value={reportDate}
                                        onChange={(e) => setReportDate(e.target.value)}
                                    />
                                </div>
                            )}

                            {reportSubTab === 'rekap_lesson' && (
                                <div className="space-y-2">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Pilih Mata Pelajaran (Filter)</p>
                                    <select 
                                        className="w-full h-14 bg-slate-50 border border-slate-100 rounded-2xl px-5 font-bold text-slate-800 outline-none focus:border-indigo-400 focus:bg-white transition-all appearance-none"
                                        value={reportScheduleId}
                                        onChange={(e) => setReportScheduleId(e.target.value)}
                                    >
                                        <option value="">Semua Mapel Anda di Kelas ini</option>
                                        {reportSchedules.map(sch => {
                                            const days = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"]
                                            return (
                                                <option key={sch.id} value={sch.id}>{sch.subject.name} ({days[sch.dayOfWeek]})</option>
                                            )
                                        })}
                                    </select>
                                </div>
                            )}
                        </div>

                        {/* Data Content */}
                        {reportLoading ? (
                            <div className="flex flex-col items-center justify-center py-20 gap-4">
                                <div className="w-10 h-10 border-4 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin" />
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Memproses Laporan...</p>
                            </div>
                        ) : reportData.length === 0 ? (
                            <div className="bg-white p-12 rounded-[2.5rem] border border-slate-100 text-center shadow-sm">
                                <div className="w-16 h-16 rounded-3xl bg-slate-50 flex items-center justify-center text-slate-300 mx-auto mb-4">
                                    <ClipboardList className="w-8 h-8" />
                                </div>
                                <p className="text-slate-400 font-bold text-sm">Tidak ada data untuk periode ini.</p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                <div className="flex items-center justify-between px-2 mb-2">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{reportData.length} Siswa ditemukan</p>
                                    <button onClick={fetchReportData} className="text-indigo-600 text-[10px] font-black uppercase">Refresh</button>
                                </div>
                                {reportData.map((item, idx) => (
                                    <div key={item.id} className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm flex items-center justify-between group active:scale-[0.98] transition-all">
                                        <div className="flex items-center gap-4 min-w-0">
                                            <div className="w-10 h-10 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600 font-black text-xs shrink-0 group-hover:bg-indigo-600 group-hover:text-white transition-all">
                                                {idx + 1}
                                            </div>
                                            <div className="min-w-0">
                                                <p className="font-black text-slate-800 text-sm">{item.name}</p>
                                                <p className="text-[10px] text-slate-400 font-bold tracking-tight uppercase">NIS: {item.nis}</p>
                                            </div>
                                        </div>
                                        
                                        {reportSubTab === 'daily' ? (
                                            <Badge className={cn(
                                                "px-3 py-1.5 rounded-xl font-black text-[10px] border-none uppercase shadow-sm",
                                                (item.status || 'ABSENT') === 'PRESENT' ? "bg-emerald-500 text-white" :
                                                (item.status || 'ABSENT') === 'SICK' ? "bg-amber-500 text-white" :
                                                (item.status || 'ABSENT') === 'EXCUSED' ? "bg-blue-500 text-white" :
                                                "bg-rose-500 text-white"
                                            )}>
                                                {(item.status || 'A').slice(0, 1)}
                                            </Badge>
                                        ) : (
                                            <div className="flex gap-2">
                                                <div className="flex flex-col items-center bg-emerald-50 px-2 py-1 rounded-lg border border-emerald-100 min-w-[32px]">
                                                    <span className="text-[10px] font-black text-emerald-700">{item.rekap?.PRESENT || 0}</span>
                                                    <span className="text-[8px] font-black text-emerald-600/50 uppercase">H</span>
                                                </div>
                                                <div className="flex flex-col items-center bg-amber-50 px-2 py-1 rounded-lg border border-amber-100 min-w-[32px]">
                                                    <span className="text-[10px] font-black text-amber-700">{item.rekap?.SICK || 0}</span>
                                                    <span className="text-[8px] font-black text-amber-600/50 uppercase">S</span>
                                                </div>
                                                <div className="flex flex-col items-center bg-blue-50 px-2 py-1 rounded-lg border border-blue-100 min-w-[32px]">
                                                    <span className="text-[10px] font-black text-blue-700">{item.rekap?.EXCUSED || 0}</span>
                                                    <span className="text-[8px] font-black text-blue-600/50 uppercase">I</span>
                                                </div>
                                                <div className="flex flex-col items-center bg-rose-50 px-2 py-1 rounded-lg border border-rose-100 min-w-[32px]">
                                                    <span className="text-[10px] font-black text-rose-700">{item.rekap?.ABSENT || 0}</span>
                                                    <span className="text-[8px] font-black text-rose-600/50 uppercase">A</span>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {activeTab === 'academic' && (
                    <div className="animate-in fade-in slide-in-from-right-4 duration-300">
                        <div className="flex items-center gap-2 mb-6">
                            <button onClick={() => {
                                if (selectedRombel) {
                                    setSelectedRombel(null)
                                } else {
                                    setActiveTab('home')
                                }
                            }} className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600">
                                <ChevronLeft className="w-5 h-5" />
                            </button>
                            <h2 className="text-xl font-black text-slate-900">{selectedRombel ? selectedRombel.name : 'Akademik'}</h2>
                        </div>

                        {!selectedRombel ? (
                            <div className="grid gap-4">
                                {classes.map((cls) => (
                                    <button key={cls.id} onClick={() => handleRombelClick(cls)} className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm flex items-center justify-between active:scale-98 transition-all group">
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition-all">
                                                <Users className="w-6 h-6" />
                                            </div>
                                            <div className="text-left">
                                                <h4 className="font-black text-slate-800">{cls.name}</h4>
                                                <p className="text-xs text-slate-400 font-bold">{cls._count?.student || 0} Siswa</p>
                                            </div>
                                        </div>
                                        <Badge className="bg-slate-100 text-slate-400 border-none px-3 h-8 rounded-xl font-black uppercase text-[10px]">
                                            KELAS {cls.id.split('-')[0]}
                                        </Badge>
                                    </button>
                                ))}
                            </div>
                        ) : (
                            <div className="grid gap-3 pb-6 animate-in slide-in-from-right-4">
                                {students.map((student, idx) => {
                                    const presents = student.attendance?.filter((a: any) => a.status === 'PRESENT').length || 0;
                                    const absents = student.attendance?.filter((a: any) => a.status === 'ABSENT').length || 0;
                                    const sicks = student.attendance?.filter((a: any) => a.status === 'SICK').length || 0;
                                    const excused = student.attendance?.filter((a: any) => a.status === 'EXCUSED').length || 0;
                                    
                                    return (
                                        <div key={student.id} className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between gap-4">
                                            <div className="flex items-center gap-3 overflow-hidden">
                                                <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 font-bold shrink-0 overflow-hidden">
                                                    {student.photo ? <img src={student.photo} className="w-full h-full object-cover" /> : idx + 1}
                                                </div>
                                                <div className="truncate">
                                                    <p className="font-bold text-slate-800 text-sm truncate">{student.name}</p>
                                                    <p className="text-[10px] text-slate-400 font-medium">NIS: {student.nis}</p>
                                                </div>
                                            </div>
                                            <div className="flex flex-col items-end gap-1 shrink-0">
                                                <div className="flex gap-1">
                                                    <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-600 border border-emerald-100">H: {presents}</span>
                                                    <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-amber-50 text-amber-600 border border-amber-100">S: {sicks}</span>
                                                </div>
                                                <div className="flex gap-1">
                                                    <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-blue-50 text-blue-600 border border-blue-100">I: {excused}</span>
                                                    <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-rose-50 text-rose-600 border border-rose-100">A: {absents}</span>
                                                </div>
                                            </div>
                                        </div>
                                    )
                                })}
                                {students.length === 0 && (
                                    <p className="text-center text-slate-400 font-medium text-xs py-10 bg-white rounded-3xl border border-slate-100">Belum ada data siswa di kelas ini.</p>
                                )}
                            </div>
                        )}
                    </div>
                )}

                {activeTab === 'bank_soal' && (
                    <div className="animate-in fade-in slide-in-from-right-4 duration-300 pb-32">
                        <div className="flex items-center justify-between mb-6">
                            <div className="flex items-center gap-2">
                                <button onClick={() => setActiveTab('home')} className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600">
                                    <ChevronLeft className="w-5 h-5" />
                                </button>
                                <h2 className="text-xl font-black text-slate-900">Bank Soal</h2>
                            </div>
                            <Button 
                                onClick={() => handleOpenPackageModal()}
                                className="h-10 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-[10px] rounded-xl uppercase shadow-lg shadow-indigo-200 flex items-center gap-2"
                            >
                                <Plus className="w-4 h-4" />
                                Tambah
                            </Button>
                        </div>

                        {examLoading ? (
                            <div className="flex flex-col items-center justify-center py-20 gap-4">
                                <div className="w-10 h-10 border-4 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin" />
                            </div>
                        ) : examPackages.length === 0 ? (
                            <div className="bg-white p-12 rounded-[2.5rem] border border-slate-100 text-center shadow-sm">
                                <div className="w-16 h-16 rounded-3xl bg-slate-50 flex items-center justify-center text-slate-300 mx-auto mb-4">
                                    <LibraryBig className="w-8 h-8" />
                                </div>
                                <p className="text-slate-400 font-bold text-sm">Belum ada paket soal yang Anda buat.</p>
                                <Button 
                                    onClick={() => handleOpenPackageModal()}
                                    variant="ghost" 
                                    className="mt-4 text-indigo-600 font-black text-xs uppercase"
                                >
                                    Buat Paket Pertama
                                </Button>
                            </div>
                        ) : (
                            <div className="grid gap-4">
                                {examPackages.map((pkg) => (
                                    <div key={pkg.id} className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm flex flex-col gap-3 group">
                                        <div className="flex items-start justify-between gap-4">
                                            <div className="flex items-center gap-4 flex-1 min-w-0">
                                                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                                                    <LibraryBig className="w-6 h-6" />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <h4 className="font-black text-slate-800 break-words">{pkg.title}</h4>
                                                    <div className="flex items-center gap-2 mt-1">
                                                        <p className="text-[10px] text-slate-400 font-bold uppercase">{pkg.subject?.name || 'Mapel tidak diketahui'}</p>
                                                        <span className="w-1 h-1 rounded-full bg-slate-200" />
                                                        <p className="text-[10px] text-indigo-500 font-black uppercase">
                                                            {pkg.grade === 'ALL' ? 'Semua Kelas' : `Kelas ${pkg.grade}`}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="flex gap-1">
                                                <button 
                                                    onClick={() => handleOpenPackageModal(pkg)}
                                                    className="w-8 h-8 rounded-lg bg-slate-50 text-slate-400 flex items-center justify-center active:bg-indigo-50 active:text-indigo-600 transition-all font-black"
                                                >
                                                    <Edit3 className="w-4 h-4" />
                                                </button>
                                                <button 
                                                    onClick={() => handleDeletePackage(pkg.id)}
                                                    className="w-8 h-8 rounded-lg bg-slate-50 text-slate-400 flex items-center justify-center active:bg-rose-50 active:text-rose-600 transition-all font-black"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>
                                        <div className="flex items-center justify-between pt-2 border-t border-slate-50">
                                            <div className="flex gap-3">
                                                <div className="flex flex-col">
                                                    <span className="text-[8px] font-black text-slate-400 uppercase">Soal</span>
                                                    <span className="text-sm font-black text-slate-700">{pkg._count?.questions || 0}</span>
                                                </div>
                                                <div className="flex flex-col pl-3 border-l border-slate-100">
                                                    <span className="text-[8px] font-black text-slate-400 uppercase">Sesi</span>
                                                    <span className="text-sm font-black text-slate-700">{pkg._count?.sessions || 0}</span>
                                                </div>
                                            </div>
                                            <Button 
                                                variant="outline" 
                                                size="sm" 
                                                className="rounded-xl font-black text-[10px] uppercase border-slate-200 h-9 px-4 bg-slate-50 text-slate-700 hover:bg-slate-100"
                                                onClick={() => handleManageQuestions(pkg)}
                                            >
                                                Kelola Soal
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {activeTab === 'social' && (
                    <SocialFeed 
                        user={user} 
                        profile={teacher} 
                        type="TEACHER" 
                        setPublicProfileModal={setPublicProfileModal} 
                    />
                )}

                {activeTab === 'profile' && (
                    <div className="animate-in fade-in slide-in-from-bottom-4 duration-300 pb-32">
                        {/* Profile Header */}
                        <div className="flex flex-col items-center mb-8">
                            <div className="relative group">
                                <div className="w-28 h-28 rounded-3xl bg-indigo-600 border-[6px] border-white shadow-xl flex items-center justify-center text-white text-4xl font-black overflow-hidden relative">
                                    {profileForm.photo ? (
                                        <img src={profileForm.photo} className="w-full h-full object-cover" alt="Profile" />
                                    ) : (
                                        displayName[0]
                                    )}
                                    {isEditingProfile && (
                                        <label className="absolute inset-0 bg-black/40 flex items-center justify-center cursor-pointer backdrop-blur-[2px] transition-all">
                                            <input type="file" className="hidden" accept="image/*" onChange={handleFileChange} />
                                            <Camera className="w-8 h-8 text-white animate-bounce" />
                                        </label>
                                    )}
                                </div>
                                <div className="absolute -bottom-2 -right-2 bg-emerald-500 text-white p-2 rounded-xl border-4 border-white shadow-lg">
                                    <CheckCircle2 className="w-4 h-4" />
                                </div>
                            </div>
                            <div className="mt-6 text-center">
                                <h2 className="text-2xl font-black text-slate-800 leading-tight">{profileForm.name}</h2>
                                <p className="text-xs text-slate-400 font-black uppercase tracking-widest mt-1">NIP: {teacher?.nip || '-'}</p>
                            </div>

                            <Button 
                                onClick={() => setIsEditingProfile(!isEditingProfile)}
                                variant="outline" 
                                className={cn(
                                    "mt-6 h-11 px-6 rounded-2xl font-black text-[10px] uppercase tracking-widest gap-2 transition-all shadow-sm",
                                    isEditingProfile ? "bg-rose-50 text-rose-600 border-rose-100" : "bg-white border-slate-100 text-indigo-600 hover:bg-indigo-50"
                                )}
                            >
                                {isEditingProfile ? <X className="w-4 h-4" /> : <Edit3 className="w-4 h-4" />}
                                {isEditingProfile ? 'Batal Edit' : 'Edit Profil'}
                            </Button>
                        </div>

                        {/* Profile Form */}
                        <div className="bg-white rounded-[2.5rem] p-8 border border-slate-100 shadow-sm space-y-6">
                            <div className="space-y-4">
                                <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest flex items-center gap-2">
                                    <span className="w-1 h-4 bg-indigo-600 rounded-full"></span>
                                    Informasi Pribadi
                                </h3>
                                
                                <div className="grid gap-4">
                                    <div className="space-y-1.5">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider ml-1">Nama Lengkap</label>
                                        <input 
                                            disabled={!isEditingProfile}
                                            className="w-full h-12 bg-slate-50 border border-slate-100 rounded-2xl px-5 font-bold text-slate-800 outline-none focus:border-indigo-400 focus:bg-white transition-all disabled:opacity-70"
                                            value={profileForm.name}
                                            onChange={(e) => setProfileForm(prev => ({ ...prev, name: e.target.value }))}
                                        />
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-1.5">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider ml-1">Tempat Lahir</label>
                                            <input 
                                                disabled={!isEditingProfile}
                                                className="w-full h-12 bg-slate-50 border border-slate-100 rounded-2xl px-5 font-bold text-slate-800 outline-none focus:border-indigo-400 focus:bg-white transition-all disabled:opacity-70"
                                                value={profileForm.pob}
                                                onChange={(e) => setProfileForm(prev => ({ ...prev, pob: e.target.value }))}
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider ml-1">Tanggal Lahir</label>
                                            <input 
                                                type="date"
                                                disabled={!isEditingProfile}
                                                className="w-full h-12 bg-slate-50 border border-slate-100 rounded-2xl px-5 font-bold text-slate-800 outline-none focus:border-indigo-400 focus:bg-white transition-all disabled:opacity-70"
                                                value={profileForm.dob}
                                                onChange={(e) => setProfileForm(prev => ({ ...prev, dob: e.target.value }))}
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-1.5">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider ml-1">Jenis Kelamin</label>
                                            <select 
                                                disabled={!isEditingProfile}
                                                className="w-full h-12 bg-slate-50 border border-slate-100 rounded-2xl px-5 font-bold text-slate-800 outline-none focus:border-indigo-400 focus:bg-white transition-all disabled:opacity-70 appearance-none"
                                                value={profileForm.gender}
                                                onChange={(e) => setProfileForm(prev => ({ ...prev, gender: e.target.value }))}
                                            >
                                                <option value="MALE">Laki-laki</option>
                                                <option value="FEMALE">Perempuan</option>
                                            </select>
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider ml-1">Agama</label>
                                            <input 
                                                disabled={!isEditingProfile}
                                                className="w-full h-12 bg-slate-50 border border-slate-100 rounded-2xl px-5 font-bold text-slate-800 outline-none focus:border-indigo-400 focus:bg-white transition-all disabled:opacity-70"
                                                value={profileForm.religion}
                                                onChange={(e) => setProfileForm(prev => ({ ...prev, religion: e.target.value }))}
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-1.5">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider ml-1">Telepon</label>
                                        <input 
                                            disabled={!isEditingProfile}
                                            className="w-full h-12 bg-slate-50 border border-slate-100 rounded-2xl px-5 font-bold text-slate-800 outline-none focus:border-indigo-400 focus:bg-white transition-all disabled:opacity-70"
                                            value={profileForm.phone}
                                            onChange={(e) => setProfileForm(prev => ({ ...prev, phone: e.target.value }))}
                                        />
                                    </div>

                                    <div className="space-y-1.5">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider ml-1">Alamat Lengkap</label>
                                        <textarea 
                                            disabled={!isEditingProfile}
                                            className="w-full min-h-[100px] py-4 bg-slate-50 border border-slate-100 rounded-2xl px-5 font-bold text-slate-800 outline-none focus:border-indigo-400 focus:bg-white transition-all disabled:opacity-70 resize-none"
                                            value={profileForm.address}
                                            onChange={(e) => setProfileForm(prev => ({ ...prev, address: e.target.value }))}
                                        />
                                    </div>
                                </div>
                            </div>

                            {isEditingProfile && (
                                <Button 
                                    onClick={handleSaveProfile}
                                    disabled={loading}
                                    className="w-full h-14 bg-indigo-600 hover:bg-indigo-700 text-white font-black rounded-2xl shadow-xl shadow-indigo-100 uppercase tracking-widest gap-2 flex items-center justify-center animate-in zoom-in-95 duration-300"
                                >
                                    <Save className="w-5 h-5" />
                                    Simpan Perubahan
                                </Button>
                            )}
                        </div>
                    </div>
                )}

                <PublicProfileModal 
                    isOpen={publicProfileModal.isOpen}
                    id={publicProfileModal.id}
                    type={publicProfileModal.type}
                    onClose={() => setPublicProfileModal(prev => ({ ...prev, isOpen: false }))}
                    currentUser={user}
                />

                <style jsx global>{`
                    .ql-preview {
                        word-break: break-word;
                        overflow-wrap: break-word;
                    }
                    .ql-preview img, .ql-preview video, .ql-preview iframe {
                        max-width: 100% !important;
                        height: auto !important;
                        border-radius: 12px;
                        display: block;
                        margin: 12px 0;
                        box-shadow: 0 4px 12px rgba(0,0,0,0.05);
                    }
                    .ql-preview iframe {
                        aspect-ratio: 16/9;
                        border: 1px solid #f1f5f9;
                    }
                    .ql-preview sub { vertical-align: sub; font-size: 0.7em; }
                    .ql-preview sup { vertical-align: super; font-size: 0.7em; }
                    .ql-preview p { margin-bottom: 0.5rem; line-height: 1.5; }
                    .katex-display {
                        margin: 0.5em 0;
                        overflow-x: auto;
                        overflow-y: hidden;
                        padding: 0.5em 0;
                    }
                    .rich-editor-mobile .ql-container {
                        min-height: 120px !important;
                    }
                    .rich-editor-mobile .ql-editor {
                        min-height: 120px !important;
                        padding: 1rem !important;
                    }
                    .rich-editor-option .ql-container {
                        min-height: 80px !important;
                    }
                    .rich-editor-option .ql-editor {
                        min-height: 80px !important;
                        padding: 0.75rem 1rem !important;
                        font-size: 12px;
                    }
                    .rich-editor-option .ql-toolbar {
                        padding: 4px 8px !important;
                    }
                `}</style>
            </main>

            {/* Bottom Navigation */}
            <nav className={cn(
                "fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-xl border-t border-slate-100 h-20 px-4 flex items-center justify-around z-50",
                (showQuestionManager || showQuestionModal || showPackageModal || showCamera || selectedLessonForDetail) && "hidden"
            )}>
                {[
                    { id: 'home', icon: LayoutDashboard, label: 'Beranda' },
                    { id: 'academic', icon: BookOpen, label: 'Akademik' },
                    { id: 'social', icon: Globe, label: 'Social' },
                    { id: 'attendance_report', icon: ClipboardList, label: 'Absensi' },
                    { id: 'profile', icon: Settings, label: 'Akun' }
                ].map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`group relative flex flex-col items-center justify-center h-full px-4 transition-all duration-300 ${activeTab === tab.id ? 'text-indigo-600' : 'text-slate-400'}`}
                    >
                        <tab.icon className={`w-6 h-6 transition-all ${activeTab === tab.id ? 'scale-110 stroke-[2.5px]' : 'group-hover:text-slate-600'}`} />
                        <span className={`text-[8px] font-black uppercase mt-1 transition-all ${activeTab === tab.id ? 'opacity-100' : 'opacity-0'}`}>{tab.label}</span>
                        {activeTab === tab.id && <div className="absolute top-0 w-8 h-1 bg-indigo-600 rounded-b-full shadow-[0_4px_10px_rgba(79,70,229,0.3)]" />}
                    </button>
                ))}
            </nav>

            {/* Camera Overlay */}
            {showCamera && (
                <div className="fixed inset-0 z-[100] bg-black flex flex-col">
                    <div className="flex-1 relative flex items-center justify-center overflow-hidden">
                        <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
                        <div className="absolute inset-0 border-[40px] border-black/60 pointer-events-none" />
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 border-2 border-white/50 rounded-2xl shadow-[0_0_0_9999px_rgba(0,0,0,0.6)]" />
                        <div className="absolute top-12 left-0 right-0 text-center">
                            <p className="text-white/80 text-[10px] font-black uppercase tracking-[0.3em]">Posisikan Wajah</p>
                        </div>
                    </div>

                    {isManualNip ? (
                        <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 px-8 flex flex-col items-center gap-6 z-10">
                            <div className="bg-white/10 backdrop-blur-xl border border-white/20 p-8 rounded-[2.5rem] w-full max-w-sm shadow-2xl">
                                <h3 className="text-white text-center font-black text-lg mb-6 tracking-tight">Masukkan Kode NIP</h3>
                                <input 
                                    type="text" 
                                    placeholder="NIP Anda..." 
                                    value={nipInput}
                                    onChange={(e) => setNipInput(e.target.value)}
                                    className="w-full h-14 bg-white/5 border border-white/20 rounded-2xl px-6 text-white text-center font-black text-xl placeholder:text-white/20 outline-none focus:border-indigo-400 focus:bg-white/10 transition-all mb-6"
                                />
                                <div className="grid grid-cols-2 gap-3">
                                    <Button 
                                        onClick={() => setIsManualNip(false)} 
                                        variant="ghost" 
                                        className="h-12 text-white font-black rounded-xl hover:bg-white/5"
                                    >
                                        KEMBALI
                                    </Button>
                                    <Button 
                                        onClick={() => {
                                            if (selectedSchedule) {
                                                handleKBMCheckIn(selectedSchedule, nipInput)
                                            } else {
                                                handleDailyCheckIn(nipInput)
                                            }
                                        }}
                                        disabled={!nipInput || loading}
                                        className="h-12 bg-white text-black font-black rounded-xl hover:bg-slate-200"
                                    >
                                        VERIFIKASI
                                    </Button>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="p-8 pb-12 bg-gradient-to-t from-black to-transparent flex flex-col gap-6">
                            {capturedPhoto ? (
                                <div className="flex flex-col items-center gap-6 animate-in slide-in-from-bottom-5 duration-500">
                                    <div className="w-24 h-24 rounded-3xl overflow-hidden border-4 border-white shadow-2xl">
                                        <img src={capturedPhoto} className="w-full h-full object-cover" alt="Captured" />
                                    </div>
                                    <div className="grid grid-cols-2 gap-4 w-full px-4">
                                        <Button variant="ghost" onClick={() => setCapturedPhoto(null)} className="h-14 text-white font-black text-base tracking-wide uppercase hover:bg-white/10 rounded-2xl">Ulangi</Button>
                                        <Button 
                                            onClick={() => {
                                                if (selectedSchedule) {
                                                    handleKBMCheckIn(selectedSchedule)
                                                } else {
                                                    handleDailyCheckIn()
                                                }
                                            }}
                                            disabled={loading}
                                            className="h-14 bg-white text-black font-black text-base tracking-wide uppercase hover:bg-slate-200 rounded-2xl shadow-[0_8px_30px_rgb(255,255,255,0.2)]"
                                        >
                                            Kirim Absen
                                        </Button>
                                    </div>
                                </div>
                            ) : (
                                <div className="flex flex-col items-center gap-8">
                                    <div className="flex items-center gap-12">
                                        <button onClick={stopCamera} className="w-14 h-14 rounded-2xl bg-white/10 flex items-center justify-center text-white backdrop-blur-md">
                                            <X className="w-6 h-6" />
                                        </button>
                                        <button onClick={takePhoto} className="w-20 h-20 rounded-full border-4 border-white flex items-center justify-center group active:scale-90 transition-all">
                                            <div className="w-14 h-14 rounded-full bg-white group-hover:scale-110 transition-transform" />
                                        </button>
                                        <button onClick={() => setIsManualNip(true)} className="w-14 h-14 rounded-2xl bg-white/10 flex items-center justify-center text-white backdrop-blur-md">
                                            <PenTool className="w-6 h-6" />
                                        </button>
                                    </div>
                                    <p className="text-white/40 text-[10px] font-black uppercase tracking-widest text-center">
                                        Klik icon pensil jika kamera bermasalah
                                    </p>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* Class Detail Overlay */}
            {selectedLessonForDetail && (
                <div className="fixed inset-0 z-[150] bg-white flex flex-col animate-in slide-in-from-right-full duration-300">
                    <div className="bg-white px-4 py-4 border-b flex items-center justify-between shadow-sm z-10">
                        <div className="flex items-center gap-3">
                            <button onClick={() => setSelectedLessonForDetail(null)} className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 active:scale-95 transition-all">
                                <ChevronLeft className="w-5 h-5" />
                            </button>
                            <div>
                                <h3 className="font-black text-slate-800 leading-tight">{selectedLessonForDetail.subject.name}</h3>
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{selectedLessonForDetail.rombel.name} • {selectedLessonForDetail.startTime} - {selectedLessonForDetail.endTime}</p>
                            </div>
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto px-4 py-6">
                        <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm mb-6 flex justify-around">
                            <div className="text-center">
                                <p className="text-2xl font-black text-emerald-500">{lessonStudents.filter(s => s.status === 'PRESENT').length}</p>
                                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mt-1">Hadir</p>
                            </div>
                            <div className="w-px bg-slate-100"></div>
                            <div className="text-center">
                                <p className="text-2xl font-black text-rose-500">{lessonStudents.filter(s => s.status === 'ABSENT').length}</p>
                                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mt-1">Alpha</p>
                            </div>
                            <div className="w-px bg-slate-100"></div>
                            <div className="text-center">
                                <p className="text-2xl font-black text-amber-500">{lessonStudents.filter(s => ['SICK', 'EXCUSED'].includes(s.status)).length}</p>
                                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mt-1">Izin/Sakit</p>
                            </div>
                        </div>

                        <div className="space-y-3">
                            {lessonStudents.map((student, idx) => (
                                <div key={student.studentId} className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm flex items-center justify-between gap-4">
                                    <div className="flex items-center gap-3 overflow-hidden">
                                        <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 font-bold shrink-0 text-xs">
                                            {idx + 1}
                                        </div>
                                        <div className="truncate">
                                            <p className="font-bold text-slate-800 text-sm truncate">{student.name}</p>
                                            <p className="text-[10px] text-slate-400 font-medium">NIS: {student.nis}</p>
                                        </div>
                                    </div>

                                    {/* Action Buttons for Attendance Status */}
                                    {student.isMandiri ? (
                                        <div className="flex items-center gap-2 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-100">
                                            <CheckCircle className="w-4 h-4 text-emerald-600" />
                                            <span className="text-[10px] font-black text-emerald-700 uppercase">Hadir (Siswa)</span>
                                        </div>
                                    ) : (
                                        <div className="flex items-center bg-slate-50 rounded-lg p-1 border">
                                            <button 
                                                onClick={() => handleUpdateStudentStatus(student.studentId, 'PRESENT')}
                                                className={`w-8 h-8 rounded-md flex items-center justify-center transition-all ${student.status === 'PRESENT' ? 'bg-emerald-500 text-white shadow-sm' : 'text-slate-400 hover:bg-slate-200'}`}
                                            >
                                                H
                                            </button>
                                            <button 
                                                onClick={() => handleUpdateStudentStatus(student.studentId, 'SICK')}
                                                className={`w-8 h-8 rounded-md flex items-center justify-center transition-all ${student.status === 'SICK' ? 'bg-amber-500 text-white shadow-sm' : 'text-slate-400 hover:bg-slate-200'}`}
                                            >
                                                S
                                            </button>
                                            <button 
                                                onClick={() => handleUpdateStudentStatus(student.studentId, 'EXCUSED')}
                                                className={`w-8 h-8 rounded-md flex items-center justify-center transition-all ${student.status === 'EXCUSED' ? 'bg-blue-500 text-white shadow-sm' : 'text-slate-400 hover:bg-slate-200'}`}
                                            >
                                                I
                                            </button>
                                            <button 
                                                onClick={() => handleUpdateStudentStatus(student.studentId, 'ABSENT')}
                                                className={`w-8 h-8 rounded-md flex items-center justify-center transition-all ${student.status === 'ABSENT' ? 'bg-rose-500 text-white shadow-sm' : 'text-slate-400 hover:bg-slate-200'}`}
                                            >
                                                A
                                            </button>
                                        </div>
                                    )}
                                </div>
                            ))}
                            {lessonStudents.length === 0 && (
                                <p className="text-center text-slate-400 font-medium text-xs py-8">Belum ada data siswa di kelas ini.</p>
                            )}
                        </div>
                    </div>
                </div>
            )}

            <canvas ref={canvasRef} className="hidden" />

            {/* Package Editor Modal */}
            {showPackageModal && (
                <div className="fixed inset-0 z-[400] bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
                    <div className="bg-white w-full max-w-lg rounded-[2.5rem] overflow-hidden shadow-2xl animate-in slide-in-from-bottom-10 duration-500">
                        <div className="px-8 pt-8 pb-4 flex items-center justify-between border-b border-slate-50">
                            <div>
                                <h3 className="text-xl font-black text-slate-800">{editingPackage ? 'Edit Paket' : 'Buat Paket Baru'}</h3>
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Lengkapi Detail Paket Soal</p>
                            </div>
                            <button onClick={() => setShowPackageModal(false)} className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 active:scale-90 transition-all">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        
                        <div className="p-8 space-y-6 max-h-[70vh] overflow-y-auto">
                            <div className="space-y-2">
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Judul Paket</p>
                                <input 
                                    className="w-full h-14 bg-slate-50 border border-slate-100 rounded-2xl px-5 font-bold text-slate-800 outline-none focus:border-indigo-400 focus:bg-white transition-all shadow-sm"
                                    placeholder="Contoh: UTS Matematika Ganjil"
                                    value={packageForm.title}
                                    onChange={(e) => setPackageForm({ ...packageForm, title: e.target.value })}
                                />
                            </div>

                            <div className="space-y-2">
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Mata Pelajaran</p>
                                <select 
                                    className="w-full h-14 bg-slate-50 border border-slate-100 rounded-2xl px-5 font-bold text-slate-800 outline-none focus:border-indigo-400 focus:bg-white transition-all appearance-none shadow-sm"
                                    value={packageForm.subjectId}
                                    onChange={(e) => setPackageForm({ ...packageForm, subjectId: e.target.value })}
                                >
                                    <option value="" disabled>Pilih Mapel...</option>
                                    {subjects.map(s => (
                                        <option key={s.id} value={s.id}>{s.name}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Tingkatan</p>
                                    <select 
                                        className="w-full h-14 bg-slate-50 border border-slate-100 rounded-2xl px-5 font-bold text-slate-800 outline-none focus:border-indigo-400 focus:bg-white transition-all appearance-none shadow-sm"
                                        value={packageForm.grade}
                                        onChange={(e) => setPackageForm({ ...packageForm, grade: e.target.value })}
                                    >
                                        <option value="ALL">Semua Kelas</option>
                                        {Array.from(new Set(classes.map(c => c.name.split(' ')[0]))).filter(Boolean).sort().map(g => (
                                            <option key={g} value={g as string}>{g as string}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Level Sekolah</p>
                                    <select 
                                        className="w-full h-14 bg-slate-50 border border-slate-100 rounded-2xl px-5 font-bold text-slate-800 outline-none focus:border-indigo-400 focus:bg-white transition-all appearance-none shadow-sm"
                                        value={packageForm.schoolLevelId}
                                        onChange={(e) => setPackageForm({ ...packageForm, schoolLevelId: e.target.value })}
                                    >
                                        {academicData?.levels?.map((l: any) => (
                                            <option key={l.id} value={l.id}>{l.name}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-3 gap-4">
                                <div className="space-y-2">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1 text-center">KKM</p>
                                    <input 
                                        type="number"
                                        className="w-full h-14 bg-slate-50 border border-slate-100 rounded-2xl text-center font-bold text-slate-800 outline-none shadow-sm"
                                        value={packageForm.passingGrade}
                                        onChange={(e) => setPackageForm({ ...packageForm, passingGrade: e.target.value === "" ? "" : parseFloat(e.target.value) as any })}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1 text-center">Bobot PG</p>
                                    <input 
                                        type="number"
                                        className="w-full h-14 bg-slate-50 border border-slate-100 rounded-2xl text-center font-bold text-slate-800 outline-none shadow-sm"
                                        value={packageForm.pgWeight}
                                        onChange={(e) => setPackageForm({ ...packageForm, pgWeight: e.target.value === "" ? "" : parseFloat(e.target.value) as any })}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1 text-center">Bobot Essay</p>
                                    <input 
                                        type="number"
                                        className="w-full h-14 bg-slate-50 border border-slate-100 rounded-2xl text-center font-bold text-slate-800 outline-none shadow-sm"
                                        value={packageForm.essayWeight}
                                        onChange={(e) => setPackageForm({ ...packageForm, essayWeight: e.target.value === "" ? "" : parseFloat(e.target.value) as any })}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="p-8 bg-slate-50 border-t border-slate-100 flex gap-4">
                            <Button variant="ghost" onClick={() => setShowPackageModal(false)} className="flex-1 h-14 rounded-2xl font-black text-slate-400 uppercase tracking-widest">Batal</Button>
                            <Button 
                                onClick={handleSavePackage}
                                disabled={loading}
                                className="flex-2 h-14 px-10 bg-indigo-600 hover:bg-indigo-700 text-white font-black rounded-2xl uppercase tracking-widest shadow-lg shadow-indigo-100"
                            >
                                {editingPackage ? 'Simpan Perubahan' : 'Buat Paket'}
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            {/* Question Manager Overlay */}
            {showQuestionManager && selectedPackageWithQuestions && !showQuestionModal && (
                <div className="fixed inset-0 z-[200] bg-white flex flex-col animate-in slide-in-from-right-full duration-500">
                    <div className="bg-white px-6 py-4 border-b flex items-center justify-between shadow-sm z-10">
                        <div className="flex items-center gap-4">
                            <button onClick={() => setShowQuestionManager(false)} className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 active:scale-95 transition-all">
                                <ChevronLeft className="w-5 h-5" />
                            </button>
                            <div>
                                <h3 className="font-black text-slate-800 leading-tight">Kelola Soal</h3>
                                <p className="text-[10px] font-bold text-slate-400 uppercase break-words">{selectedPackageWithQuestions.title}</p>
                            </div>
                        </div>
                        <Button 
                            onClick={() => handleOpenQuestionModal()}
                            className="h-10 px-4 bg-emerald-500 hover:bg-emerald-600 text-white font-black text-[10px] rounded-xl uppercase shadow-lg shadow-emerald-100 flex items-center gap-2"
                        >
                            <Plus className="w-4 h-4" />
                            Soal
                        </Button>
                    </div>

                    <div className="flex-1 overflow-y-auto px-4 py-8 space-y-4 pb-32">
                        {selectedPackageWithQuestions.questions?.length === 0 ? (
                            <div className="py-20 text-center">
                                <div className="w-16 h-16 rounded-3xl bg-slate-100 flex items-center justify-center text-slate-300 mx-auto mb-4">
                                    <HelpCircle className="w-8 h-8" />
                                </div>
                                <p className="text-slate-400 font-bold text-sm">Belum ada soal.</p>
                                <Button 
                                    onClick={() => handleOpenQuestionModal()}
                                    variant="ghost" 
                                    className="mt-2 text-emerald-600 font-black text-xs uppercase"
                                >
                                    Tambah Soal Sekarang
                                </Button>
                            </div>
                        ) : (
                            selectedPackageWithQuestions.questions.map((q: any, idx: number) => (
                                <div key={q.id} className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-4">
                                    <div className="flex items-start justify-between">
                                        <Badge className="bg-indigo-50 text-indigo-600 border-none px-2 py-0.5 rounded-lg text-[9px] font-black uppercase">
                                            {q.type} • {q.weight} Poin
                                        </Badge>
                                        <div className="flex gap-1">
                                            <button onClick={() => handleOpenQuestionModal(q)} className="w-8 h-8 rounded-lg text-slate-400 hover:text-indigo-600 transition-colors">
                                                <Edit3 className="w-4 h-4" />
                                            </button>
                                            <button onClick={() => handleDeleteQuestion(q.id)} className="w-8 h-8 rounded-lg text-slate-400 hover:text-rose-600 transition-colors">
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                    
                                    <div className="flex gap-4">
                                        <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center font-black text-xs shrink-0">
                                            {idx + 1}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="text-xs font-bold text-slate-700 leading-relaxed mb-4 ql-preview break-words" dangerouslySetInnerHTML={{ __html: cleanText(q.text) }} />
                                            
                                            {q.mediaUrl && (
                                                <div className="mb-4 rounded-xl overflow-hidden border border-slate-100 bg-slate-50">
                                                    {(q.mediaUrl.includes('youtube.com') || q.mediaUrl.includes('youtu.be')) ? (
                                                        <div className="aspect-video w-full">
                                                            <iframe 
                                                                src={q.mediaUrl.includes('youtube.com') ? q.mediaUrl.replace('watch?v=', 'embed/') : q.mediaUrl.replace('youtu.be/', 'youtube.com/embed/')}
                                                                className="w-full h-full border-0"
                                                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                                                allowFullScreen
                                                            />
                                                        </div>
                                                    ) : q.mediaUrl.match(/\.(mp4|webm|ogg)$/i) ? (
                                                        <video src={q.mediaUrl} controls className="w-full h-auto max-h-60" />
                                                    ) : (
                                                        <img src={q.mediaUrl} alt="Soal Media" className="w-full h-auto object-contain max-h-60 mx-auto" />
                                                    )}
                                                </div>
                                            )}

                                            {q.type === 'PG' && (
                                                <div className="grid gap-2">
                                                    {safeParse(q.options, []).map((opt: any, oIdx: number) => {
                                                        const optText = typeof opt === 'object' ? (opt.text || "") : String(opt);
                                                        return (
                                                            <div key={oIdx} className={cn(
                                                                "flex items-center gap-3 p-3 rounded-xl border text-[10px] font-bold",
                                                                String(oIdx) === q.correctAnswer ? "bg-emerald-50 border-emerald-200 text-emerald-700" : "bg-slate-50 border-slate-100 text-slate-500"
                                                            )}>
                                                                <div className={cn(
                                                                    "w-5 h-5 rounded-full flex items-center justify-center text-[8px] font-black",
                                                                    String(oIdx) === q.correctAnswer ? "bg-emerald-500 text-white" : "bg-slate-200 text-slate-500"
                                                                )}>
                                                                    {String.fromCharCode(65 + oIdx)}
                                                                </div>
                                                                <div className="flex-1 ql-preview break-words leading-normal py-0.5" dangerouslySetInnerHTML={{ __html: cleanText(optText) || '-' }} />
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}

            {/* Question Editor Modal */}
            {showQuestionModal && (
                <div className="fixed inset-0 z-[300] bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
                    <div className="bg-white w-full max-w-xl rounded-[2.5rem] overflow-hidden shadow-2xl animate-in slide-in-from-bottom-10 duration-500">
                        <div className="px-8 pt-8 pb-4 flex items-center justify-between border-b border-slate-50">
                            <div>
                                <h3 className="text-xl font-black text-slate-800">{editingQuestion ? 'Edit Soal' : 'Tambah Soal'}</h3>
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Lengkapi Konten Soal</p>
                            </div>
                            <button onClick={() => setShowQuestionModal(false)} className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 active:scale-90 transition-all">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        
                        <div className="p-8 space-y-6 max-h-[75vh] overflow-y-auto">
                            <div className="flex bg-slate-100 p-1 rounded-2xl shadow-inner">
                                {['PG', 'ESSAY'].map(type => (
                                    <button
                                        key={type}
                                        onClick={() => setQuestionForm({ ...questionForm, type })}
                                        className={cn(
                                            "flex-1 py-3 text-[10px] font-black uppercase rounded-xl transition-all",
                                            questionForm.type === type ? "bg-white text-indigo-600 shadow-sm" : "text-slate-400 hover:text-slate-600"
                                        )}
                                    >
                                        {type}
                                    </button>
                                ))}
                            </div>
                            <div className="space-y-4">
                                <div className="flex justify-between items-end">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Teks Soal</p>
                                    <span className="text-[9px] font-bold text-indigo-500">Mendukung Gambar & Rumus</span>
                                </div>
                                <RichTextEditor
                                    value={questionForm.text}
                                    onChange={(val) => setQuestionForm({ ...questionForm, text: val })}
                                    placeholder="Tuliskan pertanyaan Anda..."
                                    className="rich-editor-mobile"
                                />
                            </div>
                             {questionForm.type === 'PG' && (
                                <div className="space-y-4">
                                    <div className="flex justify-between items-end">
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Pilihan Jawaban</p>
                                        <span className="text-[9px] font-bold text-emerald-600">Pilih Huruf untuk Jawaban Benar</span>
                                    </div>
                                    <div className="space-y-4">
                                        {(questionForm.options || []).map((opt: any, idx: number) => (
                                            <div key={idx} className="space-y-2">
                                                <div className="flex gap-3">
                                                    <button 
                                                        onClick={() => setQuestionForm({ ...questionForm, correctAnswer: String(idx) })}
                                                        className={cn(
                                                            "w-12 h-12 rounded-2xl flex items-center justify-center font-black transition-all shadow-sm shrink-0",
                                                            questionForm.correctAnswer === String(idx) ? "bg-emerald-500 text-white" : "bg-white border border-slate-100 text-slate-400"
                                                        )}
                                                    >
                                                        {String.fromCharCode(65 + idx)}
                                                    </button>
                                                    <RichTextEditor
                                                        placeholder={`Opsi ${String.fromCharCode(65 + idx)}...`}
                                                        value={opt}
                                                        onChange={(val) => {
                                                            const opts = [...questionForm.options];
                                                            opts[idx] = val;
                                                            setQuestionForm({ ...questionForm, options: opts });
                                                        }}
                                                        className="flex-1 rich-editor-mobile rich-editor-option"
                                                    />
                                                    {(questionForm.options || []).length > 2 && (
                                                        <button 
                                                            onClick={() => {
                                                                const opts = [...questionForm.options];
                                                                opts.splice(idx, 1);
                                                                setQuestionForm({ ...questionForm, options: opts });
                                                            }}
                                                            className="w-12 h-12 rounded-2xl flex items-center justify-center text-slate-300 hover:text-rose-500"
                                                        >
                                                            <X className="w-5 h-5" />
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                        
                                        {(questionForm.options || []).length < 5 && (
                                            <Button
                                                onClick={() => setQuestionForm({ ...questionForm, options: [...questionForm.options, ""] })}
                                                variant="ghost"
                                                className="w-full rounded-2xl border-2 border-dashed border-slate-100 h-12 text-slate-400 font-bold uppercase text-[10px] tracking-widest gap-2"
                                            >
                                                <Plus className="w-4 h-4" /> Tambah Opsi
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            )}

                            {questionForm.type === 'ESSAY' && (
                                <div className="space-y-4 p-6 bg-indigo-50/50 rounded-3xl border border-indigo-100">
                                    <p className="text-[10px] font-black text-indigo-500 uppercase tracking-[0.2em] ml-1">Kunci Jawaban / Kata Kunci</p>
                                    <RichTextEditor
                                        value={questionForm.correctAnswer}
                                        onChange={(val) => setQuestionForm({ ...questionForm, correctAnswer: val })}
                                        placeholder="Masukkan kata kunci atau jawaban ideal..."
                                        className="rich-editor-mobile rich-editor-option"
                                    />
                                    <p className="text-[9px] text-slate-400 font-medium italic">*Pisahkan dengan koma jika lebih dari satu kata kunci</p>
                                </div>
                            )}

                            <div className="space-y-2 pt-4 border-t border-slate-50">
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Media URL (Opsional)</p>
                                <div className="flex gap-2">
                                    <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 shrink-0">
                                        <ImageIcon className="w-5 h-5" />
                                    </div>
                                    <input 
                                        className="flex-1 h-12 bg-slate-50 border border-slate-100 rounded-2xl px-5 font-bold text-slate-800 outline-none transition-all shadow-sm focus:bg-white focus:border-indigo-400 text-xs"
                                        placeholder="URL Gambar atau Video (https://...)"
                                        value={questionForm.mediaUrl || ""}
                                        onChange={(e) => setQuestionForm({ ...questionForm, mediaUrl: e.target.value })}
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1 text-center">Bobot Soal</p>
                                    <input 
                                        type="number"
                                        className="w-full h-14 bg-slate-50 border border-slate-100 rounded-2xl text-center font-bold text-slate-800 outline-none shadow-sm"
                                        value={questionForm.weight}
                                        onChange={(e) => setQuestionForm({ ...questionForm, weight: parseFloat(e.target.value) })}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1 text-center">Urutan</p>
                                    <input 
                                        type="number"
                                        className="w-full h-14 bg-slate-50 border border-slate-100 rounded-2xl text-center font-bold text-slate-800 outline-none shadow-sm"
                                        value={questionForm.order}
                                        onChange={(e) => setQuestionForm({ ...questionForm, order: parseInt(e.target.value) })}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="p-8 bg-slate-50 border-t border-slate-100 flex gap-4">
                            <Button variant="ghost" onClick={() => setShowQuestionModal(false)} className="flex-1 h-14 rounded-2xl font-black text-slate-400 uppercase tracking-widest">Batal</Button>
                            <Button 
                                onClick={handleSaveQuestion}
                                disabled={loading}
                                className="flex-2 h-14 px-10 bg-emerald-500 hover:bg-emerald-600 text-white font-black rounded-2xl uppercase tracking-widest shadow-lg shadow-emerald-100"
                            >
                                <Save className="w-4 h-4 mr-2" />
                                {editingQuestion ? 'Perbarui' : 'Tambah'}
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            {/* Facebook-style Profile Menu */}
            {isProfileMenuOpen && (
                <div className="fixed inset-0 z-[700] animate-in fade-in duration-300">
                    <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsProfileMenuOpen(false)}></div>
                    <div className="absolute right-4 top-20 w-80 bg-white rounded-3xl shadow-2xl border border-slate-100 flex flex-col overflow-hidden animate-in slide-in-from-top-4 zoom-in-95 duration-300 origin-top-right">
                        {/* Profile Header Card */}
                        <div className="p-4 border-b border-slate-50">
                            <button 
                                onClick={() => {
                                    setActiveTab('profile');
                                    setIsProfileMenuOpen(false);
                                }}
                                className="w-full p-2 bg-white rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between hover:bg-slate-50 transition-all active:scale-[0.98]"
                            >
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-full overflow-hidden bg-indigo-600 border border-indigo-100">
                                        {teacher?.photo ? (
                                            <img src={teacher.photo} className="w-full h-full object-cover" alt="Profile" />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center text-white font-black text-xs">{displayName[0]}</div>
                                        )}
                                    </div>
                                    <div className="text-left">
                                        <p className="text-sm font-black text-slate-800 leading-tight truncate max-w-[140px]">{displayName}</p>
                                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">Edit Profil</p>
                                    </div>
                                </div>
                                <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center text-slate-400">
                                    <ChevronRight className="w-4 h-4" />
                                </div>
                            </button>
                        </div>

                        {/* Menu Items */}
                        <div className="p-2 space-y-1">
                            <button 
                                onClick={() => {
                                    setIsSettingsOpen(true);
                                    setIsProfileMenuOpen(false);
                                }}
                                className="w-full h-12 px-4 rounded-xl flex items-center justify-between hover:bg-slate-50 transition-all group active:scale-[0.98]"
                            >
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition-all">
                                        <ShieldCheck className="w-4 h-4" />
                                    </div>
                                    <span className="text-xs font-black text-slate-700 uppercase tracking-tight">Setelan & Privasi</span>
                                </div>
                                <ChevronRight className="w-4 h-4 text-slate-300" />
                            </button>

                            <button 
                                onClick={() => toast.info("Modul Gaji & Honor akan segera hadir!")}
                                className="w-full h-12 px-4 rounded-xl flex items-center justify-between hover:bg-slate-50 transition-all group active:scale-[0.98]"
                            >
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-all">
                                        <Banknote className="w-4 h-4" />
                                    </div>
                                    <span className="text-xs font-black text-slate-700 uppercase tracking-tight">Gaji / Honor & Tunjangan</span>
                                </div>
                                <ChevronRight className="w-4 h-4 text-slate-300" />
                            </button>

                            <div className="h-px bg-slate-50 mx-4 my-1"></div>

                            <button 
                                onClick={() => {
                                    setShowLogoutConfirm(true);
                                    setIsProfileMenuOpen(false);
                                }}
                                className="w-full h-12 px-4 rounded-xl flex items-center justify-between hover:bg-rose-50 transition-all group active:scale-[0.98]"
                            >
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center group-hover:bg-rose-600 group-hover:text-white transition-all">
                                        <LogOut className="w-4 h-4" />
                                    </div>
                                    <span className="text-xs font-black text-rose-600 uppercase tracking-tight">Keluar Sesi</span>
                                </div>
                                <ChevronRight className="w-4 h-4 text-rose-300" />
                            </button>
                        </div>

                        {/* Footer */}
                        <div className="p-4 bg-slate-50/50 flex flex-center items-center justify-center gap-2">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">v2.0 Beta</span>
                        </div>
                    </div>
                </div>
            )}

            {/* Settings Overlay - Updated with Toggles */}
            {isSettingsOpen && (
                <div className="fixed inset-0 z-[800] bg-white/60 backdrop-blur-xl flex items-end sm:items-center justify-center p-4 animate-in fade-in duration-300">
                    <div className="bg-white w-full max-w-lg rounded-[3rem] overflow-hidden shadow-2xl animate-in slide-in-from-bottom-10 duration-500 border border-slate-100">
                        <div className="px-8 pt-8 pb-4 flex items-center justify-between border-b border-slate-50">
                            <div>
                                <h3 className="text-xl font-black text-slate-800">Pengaturan</h3>
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Sistem & Keamanan</p>
                            </div>
                            <button onClick={() => setIsSettingsOpen(false)} className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 active:scale-90 transition-all">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        
                        <div className="p-8 space-y-8 max-h-[70vh] overflow-y-auto no-scrollbar">
                            {/* Privacy Toggles Segment */}
                            <div className="space-y-4">
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Privasi & Keamanan</p>
                                <div className="bg-slate-50 rounded-[2rem] border border-slate-100 p-2 space-y-1">
                                    <div className="flex items-center justify-between p-4 px-6 bg-white rounded-2xl mb-1">
                                        <div className="flex items-center gap-4">
                                            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                                                <User className="w-4 h-4" />
                                            </div>
                                            <div className="space-y-0.5">
                                                <p className="text-xs font-black text-slate-800 uppercase tracking-tight">Publikasikan Profil</p>
                                                <p className="text-[9px] font-bold text-slate-400 uppercase">Dapat dilihat oleh rekan kerja</p>
                                            </div>
                                        </div>
                                        <button 
                                            onClick={() => setProfileSettings(prev => ({ ...prev, publishProfile: !prev.publishProfile }))}
                                            className="text-indigo-600 transition-all active:scale-90"
                                        >
                                            {profileSettings.publishProfile ? <ToggleRight className="w-10 h-10" /> : <ToggleLeft className="w-10 h-10 text-slate-300" />}
                                        </button>
                                    </div>
                                    <div className="flex items-center justify-between p-4 px-6 bg-white rounded-2xl mb-1">
                                        <div className="flex items-center gap-4">
                                            <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
                                                <ImageIcon className="w-4 h-4" />
                                            </div>
                                            <div className="space-y-0.5">
                                                <p className="text-xs font-black text-slate-800 uppercase tracking-tight">Share Aktivitas</p>
                                                <p className="text-[9px] font-bold text-slate-400 uppercase">Otomatis posting ke linimasa</p>
                                            </div>
                                        </div>
                                        <button 
                                            onClick={() => setProfileSettings(prev => ({ ...prev, publishActivities: !prev.publishActivities }))}
                                            className="text-orange-600 transition-all active:scale-90"
                                        >
                                            {profileSettings.publishActivities ? <ToggleRight className="w-10 h-10" /> : <ToggleLeft className="w-10 h-10 text-slate-300" />}
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-4">
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Tampilan</p>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="p-5 rounded-3xl bg-slate-50 border border-indigo-100 flex flex-col gap-3">
                                        <div className="w-8 h-8 rounded-xl bg-indigo-600 flex items-center justify-center text-white">
                                            <Scan className="w-4 h-4" />
                                        </div>
                                        <p className="text-xs font-black text-slate-800">Tema Terang</p>
                                        <Badge className="bg-emerald-500 text-white w-fit border-none text-[8px] uppercase">Aktif</Badge>
                                    </div>
                                    <div className="p-5 rounded-3xl bg-slate-50 border border-slate-100 flex flex-col gap-3 opacity-50">
                                        <div className="w-8 h-8 rounded-xl bg-slate-800 flex items-center justify-center text-white">
                                            <Video className="w-4 h-4" />
                                        </div>
                                        <p className="text-xs font-black text-slate-800">Tema Gelap</p>
                                        <Badge className="bg-slate-200 text-slate-400 w-fit border-none text-[8px] uppercase">Segera</Badge>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-4">
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Bantuan & Dukungan</p>
                                <div className="bg-slate-50 rounded-[2rem] border border-slate-100 overflow-hidden">
                                    <button className="w-full h-16 px-6 flex items-center justify-between hover:bg-white transition-all group">
                                        <div className="flex items-center gap-4">
                                            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition-all">
                                                <HelpCircle className="w-4 h-4" />
                                            </div>
                                            <span className="text-xs font-black text-slate-800 uppercase tracking-tight">Pusat Bantuan</span>
                                        </div>
                                        <ChevronRight className="w-4 h-4 text-slate-300" />
                                    </button>
                                    <div className="h-px bg-slate-100 mx-6"></div>
                                    <button className="w-full h-16 px-6 flex items-center justify-between hover:bg-white transition-all group">
                                        <div className="flex items-center gap-4">
                                            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition-all">
                                                <FileText className="w-4 h-4" />
                                            </div>
                                            <span className="text-xs font-black text-slate-800 uppercase tracking-tight">Syarat & Ketentuan</span>
                                        </div>
                                        <ChevronRight className="w-4 h-4 text-slate-300" />
                                    </button>
                                </div>
                            </div>

                            <div className="flex flex-col items-center gap-4 pt-4">
                                <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center overflow-hidden">
                                    <img src="/logo.jpg" alt="Logo" className="w-6 h-6 object-contain" />
                                </div>
                                <div className="text-center">
                                    <p className="text-[10px] font-black text-slate-800 uppercase">SIMDIK Guru v2.0</p>
                                    <p className="text-[8px] font-bold text-slate-400 uppercase mt-0.5 tracking-[0.2em]">Build with Passion • 2026</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Logout Confirmation Overlay */}
            {showLogoutConfirm && (
                <div className="fixed inset-0 z-[700] bg-black/40 backdrop-blur-md flex items-center justify-center p-6">
                    <div className="bg-white w-full max-w-sm rounded-[2.5rem] p-8 shadow-2xl animate-in zoom-in-95 duration-300 border border-slate-100 text-center">
                        <div className="w-20 h-20 rounded-3xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-6">
                            <LogOut className="w-10 h-10" />
                        </div>
                        <h3 className="text-xl font-black text-slate-800 mb-2">Konfirmasi Keluar</h3>
                        <p className="text-slate-500 text-sm font-medium mb-8">Apakah Anda yakin ingin mengakhiri sesi ini? Anda perlu login kembali untuk mengakses sistem.</p>
                        <div className="grid grid-cols-2 gap-4">
                            <Button variant="ghost" onClick={() => setShowLogoutConfirm(false)} className="h-14 rounded-2xl font-black text-slate-400">BATAL</Button>
                            <Button onClick={confirmLogout} className="h-14 bg-rose-500 hover:bg-rose-600 text-white font-black rounded-2xl shadow-lg shadow-rose-100">YA, KELUAR</Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
