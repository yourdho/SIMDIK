"use client"

import { useState, useEffect, useMemo, useRef, Fragment } from "react"
import { toast } from "sonner"
import { checkIn, checkOut, getFinancialData, getProducts, buyProduct, getTodaySchedule, checkInLesson, getAttendanceHistory, getLastScheduleTime, updateStudentProfile, getStudentActivities, uploadActivity, getAllStudentActivities, searchAndGetFriends, deleteStudentActivity, recordStoryView, fetchPublicProfile, getPaymentSettings, requestDeposit, requestWithdrawal, createMidtransSnapToken, createMidtransSnapTokenForBill, recordActivity, getFollowStats, getSchoolProfile, getHolidayToday, payBillAction, getStudentAcademicInsights, getStudentGrades, searchStudents, transferBalance, savePushSubscription, submitZiswafAction } from "./actions"
import { toggleLike, addComment, getComments, toggleFollow } from "../dashboard/social/actions"
import CameraCapture from "./CameraCapture"
import { Calendar, Globe, LogOut, QrCode, User, Home, ShoppingBag, CreditCard, History, Plus, Minus, CheckCircle, Clock, AlertCircle, BookOpen, Fingerprint, GraduationCap, ClipboardList, PenTool, LayoutDashboard, RefreshCcw, X, ChevronLeft, Camera, Save, Phone, Briefcase, Users, Heart, Edit3, Image as ImageIcon, MoreVertical, Settings, ToggleLeft, ToggleRight, Share2, Info, MessageSquare, Search, Bell, MessageCircle, ThumbsUp, Video, Trash2, Wallet, PiggyBank, Smile, MoreHorizontal, Send, Palmtree, MapPin, Trophy, Lock, ListOrdered, ArrowUpFromLine, ArrowDownToLine, TrendingUp, Star, FileText, ClipboardCheck, ChevronRight, ArrowLeft, Check, Coins, Eye, ArrowDownLeft, ArrowUpRight, HeartHandshake } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { signOut } from "next-auth/react"
import { format, formatDistanceToNow, isSameMonth } from "date-fns"
import { id } from "date-fns/locale"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { cn } from "@/lib/utils"
import { SocialFeed } from "../mobile-common/SocialFeed/SocialFeed"
import { PublicProfileModal } from "../mobile-common/SocialFeed/PublicProfileModal"
import { RichTextEditor } from "@/components/RichTextEditor"
import { getAvailableSessions } from "./ujian/actions"

export function MobileDashboard({ student, initialAttendance, user, initialSchoolProfile }: { student: any, initialAttendance: any, user: any, initialSchoolProfile?: any }) {
    const router = useRouter()
    const [attendance, setAttendance] = useState(initialAttendance)
    const [loading, setLoading] = useState(false)
    const [schoolProfile, setSchoolProfile] = useState<any>(initialSchoolProfile)
    const [holiday, setHoliday] = useState<any>(null)
    const [sessions, setSessions] = useState<any[]>([])

    useEffect(() => {
        if (!initialSchoolProfile) {
            getSchoolProfile().then(setSchoolProfile)
        }
    }, [initialSchoolProfile])
    const [cameraState, setCameraState] = useState<{ isOpen: boolean; type: 'CHECKIN' | 'CHECKOUT' }>({ isOpen: false, type: 'CHECKIN' })
    const [activeTab, setActiveTab] = useState("home")
    const [isNotificationOpen, setIsNotificationOpen] = useState(false)

    // Profile Edit State
    const [profileForm, setProfileForm] = useState({
        name: user.name || '',
        religion: student.religion || '',
        pob: student.pob || '',
        dob: student.dob ? format(new Date(student.dob), "yyyy-MM-dd") : '',
        address: student.address || '',
        fatherName: student.fatherName || '',
        motherName: student.motherName || '',
        parentJob: student.parentJob || '',
        parentPhone: student.parentPhone || '',
        parentAddress: student.parentAddress || '',
        photo: student.photo || '',
        bio: student.bio || 'Belum ada kutipan atau bio.',
        coverPhoto: student.coverPhoto || ''
    })
    const [isEditingProfile, setIsEditingProfile] = useState(false)
    const [profileSubTab, setProfileSubTab] = useState("Detail")
    const [isSettingsOpen, setIsSettingsOpen] = useState(false)
    const [profileSettings, setProfileSettings] = useState({
        publishProfile: student.publishProfile ?? true,
        publishActivities: student.publishActivities ?? true,
        showFamily: student.showFamily ?? false
    })
    const [activities, setActivities] = useState<any[]>(student.activities || [])
    const [allActivities, setAllActivities] = useState<any[]>([])

    // Data State
    const [financeData, setFinanceData] = useState<{
        bills: any[],
        transactions: any[],
        savingsBalance?: number,
        pureSavingsBalance?: number,
        pureSavingsTransactions?: any[]
    } | null>(null)
    const [products, setProducts] = useState<any[]>([])
    const [followStats, setFollowStats] = useState<{ followers: any[], following: any[], followerCount: number, followingCount: number }>({ followers: [], following: [], followerCount: 0, followingCount: 0 })
    const [cart, setCart] = useState<{ productId: string, quantity: number, product: any }[]>([])
    const [schedule, setSchedule] = useState<any[]>([])
    const [now, setNow] = useState<Date | null>(null)
    const [financeView, setFinanceView] = useState<'bills' | 'history' | 'deposit' | 'savings'>('bills')
    const [savingsView, setSavingsView] = useState<'wallet' | 'savings'>('wallet')
    const [attendanceHistory, setAttendanceHistory] = useState<{ daily: any[], lessons: any[] }>({ daily: [], lessons: [] })

    const allAttendanceHistory = useMemo(() => {
        const daily = (attendanceHistory.daily || []).map(a => ({
            ...a,
            type: 'DAILY',
            title: 'Absensi Harian',
            icon: Fingerprint,
            color: 'text-indigo-600',
            bgColor: 'bg-indigo-50',
            info: {
                masuk: a.checkIn ? format(new Date(a.checkIn), "HH:mm") : '-',
                keluar: a.checkOut ? format(new Date(a.checkOut), "HH:mm") : '-'
            }
        }));
        const classes = (attendanceHistory.lessons || []).map(a => ({
            ...a,
            type: 'CLASS',
            title: a.schedule?.subject?.name || 'Mata Pelajaran',
            teacher: a.schedule?.teacher?.name || 'Guru',
            icon: BookOpen,
            color: 'text-emerald-600',
            bgColor: 'bg-emerald-50',
            info: {
                jam: `${a.schedule?.startTime || '--:--'} - ${a.schedule?.endTime || '--:--'}`
            }
        }));
        return [...daily, ...classes].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [attendanceHistory]);

    const [lastSchedTime, setLastSchedTime] = useState<string>("15:00")
    const [confirmModal, setConfirmModal] = useState<{
        isOpen: boolean;
        title: string;
        message: string;
        onConfirm: () => void;
        type?: 'danger' | 'info';
    }>({ isOpen: false, title: '', message: '', onConfirm: () => { } })

    useEffect(() => {
        window.addEventListener('refreshFollowers', () => { })
        return () => window.removeEventListener('refreshFollowers', () => { })
    }, [])

    const [isStoryMenuOpen, setIsStoryMenuOpen] = useState(false);
    const [isViewersListOpen, setIsViewersListOpen] = useState(false);
    const [selectedViewer, setSelectedViewer] = useState<any>(null);
    const [isViewerActionsOpen, setIsViewerActionsOpen] = useState(false);
    const [publicProfileModal, setPublicProfileModal] = useState<{ isOpen: boolean, id: string | null, type: 'STUDENT' | 'TEACHER' }>({ isOpen: false, id: null, type: 'STUDENT' });
    const [isDepositModalOpen, setIsDepositModalOpen] = useState(false)
    const [depositAmount, setDepositAmount] = useState("")
    const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string | null>(null)
    const [paymentSettings, setPaymentSettings] = useState<any>(null)
    const [isProcessingDeposit, setIsProcessingDeposit] = useState(false)
    const [depositCategory, setDepositCategory] = useState<'DEPOSIT' | 'PURE_SAVINGS'>('DEPOSIT')
    const [proofImage, setProofImage] = useState<string | null>(null)
    const [proofPreview, setProofPreview] = useState<string | null>(null)
    const [selectedBillPayMethod, setSelectedBillPayMethod] = useState<string | null>(null)
    const [payAmount, setPayAmount] = useState<string>("")
    const [selectedDay, setSelectedDay] = useState<number>(0)

    // Transfer States
    const [isTransferModalOpen, setIsTransferModalOpen] = useState(false)
    const [transferAmount, setTransferAmount] = useState("")
    const [transferTarget, setTransferTarget] = useState<'FRIEND' | 'SELF_SAVINGS'>('FRIEND')
    const [selectedFriend, setSelectedFriend] = useState<any>(null)
    const [isProcessingTransfer, setIsProcessingTransfer] = useState(false)
    const [studentSearchResults, setStudentSearchResults] = useState<any[]>([])
    const [isSearchingStudents, setIsSearchingStudents] = useState(false)

    // Ziswaf States
    const [isZiswafModalOpen, setIsZiswafModalOpen] = useState(false)
    const [ziswafAmount, setZiswafAmount] = useState("")
    const [ziswafType, setZiswafType] = useState<"FIXED" | "PERCENTAGE">("FIXED")
    const [ziswafCategory, setZiswafCategory] = useState<"ZAKAT" | "INFAK" | "SODAQAOH" | "WAKAF">("INFAK")
    const [ziswafNotes, setZiswafNotes] = useState("")
    const [ziswafPaymentMethod, setZiswafPaymentMethod] = useState<string | null>(null)
    const [isProcessingZiswaf, setIsProcessingZiswaf] = useState(false)


    const showConfirm = (title: string, message: string, onConfirm: () => void, type: 'danger' | 'info' = 'info') => {
        setConfirmModal({ isOpen: true, title, message, onConfirm, type })
    }

    // Modal & Interaction States
    const [isSearchModalOpen, setIsSearchModalOpen] = useState(false)
    const [searchQuery, setSearchQuery] = useState("")
    const [searchResults, setSearchResults] = useState<any[]>([])
    const [isSearching, setIsSearching] = useState(false)
    const [isPostModalOpen, setIsPostModalOpen] = useState(false)
    const [isTagModalOpen, setIsTagModalOpen] = useState(false)
    const [postDraft, setPostDraft] = useState({
        text: '',
        location: '',
        fileBase64: '',
        filePreview: '',
        taggedFriends: [] as any[]
    })
    const [isWithdrawalModalOpen, setIsWithdrawalModalOpen] = useState(false)
    const [withdrawalAmount, setWithdrawalAmount] = useState("")
    const [withdrawalDesc, setWithdrawalDesc] = useState("")
    const [withdrawalZiswaf, setWithdrawalZiswaf] = useState("")
    const [withdrawalZiswafType, setWithdrawalZiswafType] = useState<"FIXED" | "PERCENTAGE">("FIXED")
    const [isProcessingWithdrawal, setIsProcessingWithdrawal] = useState(false)

    const [depositZiswaf, setDepositZiswaf] = useState("")
    const [depositZiswafType, setDepositZiswafType] = useState<"FIXED" | "PERCENTAGE">("FIXED")

    const [payBillZiswaf, setPayBillZiswaf] = useState("")
    const [payBillZiswafType, setPayBillZiswafType] = useState<"FIXED" | "PERCENTAGE">("FIXED")

    const [academicInsights, setAcademicInsights] = useState<any>(null)
    const [showNotificationPrompt, setShowNotificationPrompt] = useState(false)

    useEffect(() => {
        if ("Notification" in window) {
            if (Notification.permission !== 'granted') {
                setShowNotificationPrompt(true)
            }
        }
    }, [])

    const handleRequestNotification = async () => {
        if (!("Notification" in window)) {
            toast.error("Browser tidak mendukung notifikasi")
            return
        }

        const permission = await Notification.requestPermission()
        if (permission === 'granted') {
            setShowNotificationPrompt(false)
            toast.success("Notifikasi aktif!")

            // Register for Push (Simplified for now, will add SW logic later)
            if ('serviceWorker' in navigator) {
                const registration = await navigator.serviceWorker.ready
                const subscription = await registration.pushManager.subscribe({
                    userVisibleOnly: true,
                    applicationServerKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
                })
                await savePushSubscription(JSON.stringify(subscription))
            }
        } else {
            toast.error("Notifikasi ditolak. Silakan aktifkan di pengaturan browser Anda.")
        }
    }

    // Attendance Date Filter
    const [selectedAttendanceDate, setSelectedAttendanceDate] = useState<string>(format(new Date(), "yyyy-MM-dd"))
    const [storyViewer, setStoryViewer] = useState({
        isOpen: false,
        activeUserIndex: 0,
        activeSegmentIndex: 0
    })
    const [storyProgress, setStoryProgress] = useState(0)
    const [isPayModalOpen, setIsPayModalOpen] = useState(false)
    const [selectedBillForPay, setSelectedBillForPay] = useState<any>(null)

    const modalTheme = useMemo(() => {
        // Unified Dark Premium Theme (Matching Settings Modal)
        const base = {
            bg: 'bg-[#0f172a]',
            border: 'border-white/10',
            itemBg: 'bg-white/5',
            inputBg: 'bg-white/5',
            headerIconBg: 'bg-white/5',
            check: '',
            itemActive: '',
            title: '',
        };

        if (isPayModalOpen) return {
            ...base,
            accent: 'text-orange-400',
            button: 'bg-orange-500 hover:bg-orange-600 shadow-orange-500/20',
            iconBg: 'bg-orange-500/20',
            iconText: 'text-orange-400',
            inputFocus: 'focus:border-orange-500/50',
            itemActive: 'bg-orange-500/20 border-orange-500',
            check: 'text-orange-400',
            title: 'text-orange-200'
        }
        if (isDepositModalOpen) {
            if (depositCategory === 'PURE_SAVINGS') return {
                ...base,
                accent: 'text-fuchsia-400',
                button: 'bg-fuchsia-600 hover:bg-fuchsia-700 shadow-fuchsia-600/20',
                iconBg: 'bg-fuchsia-600/20',
                iconText: 'text-fuchsia-400',
                inputFocus: 'focus:border-fuchsia-600/50',
                itemActive: 'bg-fuchsia-600/20 border-fuchsia-600',
                check: 'text-fuchsia-400',
                title: 'text-fuchsia-200'
            }
            return {
                ...base,
                accent: 'text-emerald-400',
                button: 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20',
                iconBg: 'bg-emerald-600/20',
                iconText: 'text-emerald-400',
                inputFocus: 'focus:border-emerald-600/50',
                itemActive: 'bg-emerald-600/20 border-emerald-600',
                check: 'text-emerald-400',
                title: 'text-emerald-200'
            }
        }
        if (isTransferModalOpen) return {
            ...base,
            accent: 'text-indigo-400',
            button: 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/20',
            iconBg: 'bg-indigo-600/20',
            iconText: 'text-indigo-400',
            inputFocus: 'focus:border-indigo-600/50'
        }
        if (isWithdrawalModalOpen) return {
            ...base,
            accent: 'text-rose-400',
            button: 'bg-rose-600 hover:bg-rose-700 shadow-rose-600/20',
            iconBg: 'bg-rose-600/20',
            iconText: 'text-rose-400',
            inputFocus: 'focus:border-rose-600/50'
        }
        return {
            ...base,
            accent: 'text-emerald-400',
            button: 'bg-emerald-500 shadow-emerald-500/10',
            iconBg: 'bg-white/5',
            iconText: 'text-white/40',
            inputFocus: 'focus:border-emerald-500/50'
        }
    }, [isPayModalOpen, isDepositModalOpen, isTransferModalOpen, isWithdrawalModalOpen, depositCategory]);

    // Group stories by user
    const groupedStories = useMemo(() => {
        const users: { [key: string]: { source: any, stories: any[] } } = {};
        allActivities.filter(a => a.type === 'STORY').forEach(story => {
            const userId = story.studentId || story.teacherId;
            if (!users[userId]) {
                users[userId] = {
                    source: story.student || story.teacher,
                    stories: []
                };
            }
            users[userId].stories.push(story);
        });
        return Object.values(users);
    }, [allActivities]);

    const combinedTransactions = useMemo(() => {
        if (!financeData) return [];

        const standard = (financeData.transactions || [])
            .filter(t => t.category !== 'PURE_SAVINGS' || t.status === 'PENDING' || t.status === 'FAILED')
            .map(t => ({
                ...t,
                displayCategory: t.category,
                isPureSavings: t.category === 'PURE_SAVINGS'
            }));

        const pure = (financeData.pureSavingsTransactions || []).map(t => ({
            ...t,
            displayCategory: 'TABUNGAN',
            isPureSavings: true,
            type: t.type === 'DEPOSIT' ? 'IN' : 'OUT',
            status: 'SUCCESS'
        }));

        return [...standard, ...pure].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [financeData]);

    const pureSavingsHistory = useMemo(() => {
        if (!financeData) return [];
        // Verified pure savings
        const verified = (financeData.pureSavingsTransactions || []).map(tx => ({ ...tx, isPending: false }));
        // Pending/Failed pure savings from generic transactions
        const pendingFlags = (financeData.transactions || [])
            .filter(t => t.category === 'PURE_SAVINGS' && (t.status === 'PENDING' || t.status === 'FAILED'))
            .map(t => ({
                id: t.id,
                amount: t.amount,
                type: t.type === 'IN' ? 'DEPOSIT' : 'WITHDRAWAL',
                description: t.description,
                date: t.date,
                status: t.status,
                isPending: true
            }));

        return [...verified, ...pendingFlags].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [financeData]);

    const urgentSchedule = useMemo(() => {
        if (!now || !schedule.length) return null
        const jakartaNow = new Intl.DateTimeFormat('en-GB', {
            timeZone: (process.env.NEXT_PUBLIC_TIMEZONE || (process.env.NEXT_PUBLIC_TIMEZONE || 'Asia/Jakarta')),
            hour: '2-digit', minute: '2-digit', hour12: false
        }).format(now)

        // Active Class
        const active = schedule.find(s => jakartaNow >= s.startTime && jakartaNow < s.endTime && !s.lessonAttendances?.length)
        if (active) return { ...active, type: 'ACTIVE' as const }

        // Starting soon (within 5 mins)
        const soon = schedule.find(s => {
            if (!s.startTime) return false;
            const [sh, sm] = s.startTime.split(':').map(Number)
            const [nh, nm] = jakartaNow.split(':').map(Number)
            const diff = (sh * 60 + sm) - (nh * 60 + nm)
            return diff > 0 && diff <= 5
        })
        if (soon) return { ...soon, type: 'SOON' as const }

        return null
    }, [schedule, now])

    // Fetch Data on Tab Change
    useEffect(() => {
        setNow(new Date())
        const timer = setInterval(() => setNow(new Date()), 1000)
        return () => clearInterval(timer)
    }, [])

    useEffect(() => {
        if (!now || selectedDay !== 0) return;
        const jakartaDayStr = new Intl.DateTimeFormat('en-US', { timeZone: (process.env.NEXT_PUBLIC_TIMEZONE || (process.env.NEXT_PUBLIC_TIMEZONE || 'Asia/Jakarta')), weekday: 'long' }).format(now)
        const dayMap: Record<string, number> = { Sunday: 7, Monday: 1, Tuesday: 2, Wednesday: 3, Thursday: 4, Friday: 5, Saturday: 6 }
        setSelectedDay(dayMap[jakartaDayStr])
    }, [now, selectedDay])

    useEffect(() => {
        if (selectedDay !== 0) {
            setLoading(true)
            getTodaySchedule(selectedDay).then(data => {
                setSchedule(data)
                setLoading(false)
            })
        }
    }, [selectedDay])

    useEffect(() => {
        // Fetch core status regardless of tab to ensure consistent "Locked" state
        getTodaySchedule().then(setSchedule)
        getHolidayToday().then(setHoliday)

        if ((activeTab === 'home' || activeTab === 'finance' || activeTab === 'bills' || activeTab === 'savings') && !financeData) {
            setLoading(true)
            getFinancialData().then(data => {
                setFinanceData(data)
                setLoading(false)
            })
        }
        if (activeTab === 'store' && products.length === 0) {
            setLoading(true)
            getProducts().then(data => {
                setProducts(data)
                setLoading(false)
            })
        }
        if (activeTab === 'absen' || activeTab === 'attendance_history') {
            getAttendanceHistory(selectedAttendanceDate).then(setAttendanceHistory)
            getLastScheduleTime().then(t => setLastSchedTime(t || "15:00"))
        }
        if ((activeTab === 'home' || activeTab === 'academic') && !academicInsights) {
            getStudentAcademicInsights().then(setAcademicInsights)
        }
        if (activeTab === 'profile') {
            getStudentActivities().then(res => {
                if (res.success && res.activities) setActivities(res.activities)
            })
        }
        if (activeTab === 'aktivitas') {
            getAllStudentActivities().then(res => {
                if (res.success && res.activities) setAllActivities(res.activities)
            })
        }


    }, [activeTab, selectedAttendanceDate])

    // Auto-refresh activities occasionally for "real-time" feels
    useEffect(() => {
        if (activeTab === 'aktivitas') {
            const interval = setInterval(() => {
                getAllStudentActivities().then(res => {
                    if (res.success && res.activities) setAllActivities(res.activities)
                });
            }, 30000); // 30 seconds
            return () => clearInterval(interval);
        }
    }, [activeTab]);

    const handleDeleteActivity = async (id: string, type: 'POST' | 'STORY' = 'POST') => {
        showConfirm(
            `Hapus ${type === 'STORY' ? 'Cerita' : 'Postingan'}?`,
            "Aksi ini tidak dapat dibatalkan.",
            async () => {
                const res = await deleteStudentActivity(id)
                if (res.success) {
                    toast.success(`${type === 'STORY' ? 'Cerita' : 'Postingan'} berhasil dihapus`)
                    // Refresh data
                    getAllStudentActivities().then(res => {
                        if (res.success && res.activities) setAllActivities(res.activities)
                    })
                    getStudentActivities().then(res => {
                        if (res.success && res.activities) setActivities(res.activities)
                    })
                    if (type === 'STORY') setStoryViewer(prev => ({ ...prev, isOpen: false }))
                } else {
                    toast.error(res.error || "Gagal menghapus")
                }
            },
            'danger'
        )
    }

    const handleNextStory = () => {
        const currentUser = groupedStories[storyViewer.activeUserIndex];
        if (!currentUser) return;

        if (storyViewer.activeSegmentIndex < currentUser.stories.length - 1) {
            setStoryViewer(prev => ({ ...prev, activeSegmentIndex: prev.activeSegmentIndex + 1 }));
            setStoryProgress(0);
        } else if (storyViewer.activeUserIndex < groupedStories.length - 1) {
            setStoryViewer(prev => ({ ...prev, activeUserIndex: prev.activeUserIndex + 1, activeSegmentIndex: 0 }));
            setStoryProgress(0);
        } else {
            setStoryViewer(prev => ({ ...prev, isOpen: false }));
        }
    };

    const handlePrevStory = () => {
        if (storyViewer.activeSegmentIndex > 0) {
            setStoryViewer(prev => ({ ...prev, activeSegmentIndex: prev.activeSegmentIndex - 1 }));
            setStoryProgress(0);
        } else if (storyViewer.activeUserIndex > 0) {
            const prevUser = groupedStories[storyViewer.activeUserIndex - 1];
            setStoryViewer(prev => ({ ...prev, activeUserIndex: prev.activeUserIndex - 1, activeSegmentIndex: prevUser.stories.length - 1 }));
            setStoryProgress(0);
        }
    };

    // EXAM LOCK CHECK
    useEffect(() => {
        const checkActiveExam = async () => {
            try {
                const sessionsData = await getAvailableSessions();
                setSessions(sessionsData);

                // Removed auto-redirect to allow access to other menus
            } catch (e) { }
        }

        checkActiveExam();
        const interval = setInterval(checkActiveExam, 30000); // Check every 30s
        return () => clearInterval(interval);
    }, [router]);

    const handleMenuClick = async (menuName: string, tabToSet?: string, path?: string) => {
        // Record activity
        recordActivity("MENU_ACCESS", `Mengakses menu ${menuName}`)

        if (tabToSet) {
            setActiveTab(tabToSet)
        }

        if (path) {
            router.push(path)
        }
    }

    // Record Login Activity once
    useEffect(() => {
        recordActivity("LOGIN", "Siswa masuk ke Dashboard")
    }, [])

    useEffect(() => {
        let interval: any;
        if (storyViewer.isOpen) {
            // Record view automatically on every show/next
            const currentUser = groupedStories[storyViewer.activeUserIndex];
            const currentStory = currentUser?.stories[storyViewer.activeSegmentIndex];

            if (currentStory && currentStory.id) {
                // Record view on server
                recordStoryView(currentStory.id).then(res => {
                    if (res?.success) {
                        // Optional: we could refresh the current story views here if we want real-time updates for the viewer
                    }
                });
            }

            interval = setInterval(() => {
                setStoryProgress(prev => {
                    if (prev >= 100) {
                        handleNextStory();
                        return 0;
                    }
                    return prev + 1.25; // Adjusted speed for better UX (~5 seconds)
                });
            }, 60);
        }
        return () => clearInterval(interval);
    }, [storyViewer.isOpen, storyViewer.activeUserIndex, storyViewer.activeSegmentIndex, groupedStories]);

    const handleLessonCheckIn = async (scheduleId: string) => {
        setLoading(true)
        if (!navigator.geolocation) return toast.error("Geolocation is not supported")

        navigator.geolocation.getCurrentPosition(async (position) => {
            const { latitude, longitude } = position.coords
            const result = await checkInLesson(scheduleId, latitude, longitude)
            if (result.success) {
                toast.success("Berhasil Absen Mapel")
                getTodaySchedule().then(setSchedule) // Refresh
            } else {
                toast.error(result.error)
            }
            setLoading(false)
        }, () => setLoading(false))
    }

    const handleCheckIn = () => {
        setCameraState({ isOpen: true, type: 'CHECKIN' })
    }

    const handleCheckOut = () => {
        setCameraState({ isOpen: true, type: 'CHECKOUT' })
    }

    const handleNavAbsenClick = async () => {
        if (activeTab !== 'absen') {
            setActiveTab('absen')
        }
    }

    const firstSchedTime = schedule.length > 0 ? schedule[0].startTime : "--:--"
    const nowTime = now ? format(now, "HH:mm") : "00:00"
    const checkOutBound = schoolProfile?.studentCheckOutTime?.substring(0, 5) || lastSchedTime || "15:00"
    const canCheckOut = attendance?.checkIn && !attendance?.checkOut && nowTime >= checkOutBound
    const showAttendanceCard = !attendance?.checkIn || canCheckOut

    let isOutOfOperationalHours = false;
    if (schedule.length > 0 && nowTime) {
        const [nh, nm] = nowTime.split(':').map(Number);
        const nowMinutes = nh * 60 + nm;

        const startSch = schedule[0];
        const [fh, fm] = startSch.startTime.split(':').map(Number);
        const startMins = fh * 60 + fm;

        const [lh, lm] = lastSchedTime.split(':').map(Number);
        const endMins = lh * 60 + lm;

        // Absensi hanya terbuka dari 2 jam sebelum kelas pertama hingga 4 jam setelah kelas terakhir
        if (nowMinutes < startMins - 120 || nowMinutes > endMins + 240) {
            isOutOfOperationalHours = true;
        }
    }

    const onCameraCapture = (photoUrl: string) => {
        setCameraState(prev => ({ ...prev, isOpen: false }))
        setLoading(true)

        if (!navigator.geolocation) {
            toast.error("Geolocation is not supported")
            setLoading(false)
            return
        }

        navigator.geolocation.getCurrentPosition(async (position) => {
            try {
                const { latitude, longitude } = position.coords
                const isCheckIn = cameraState.type === 'CHECKIN'
                const action = isCheckIn ? checkIn : checkOut

                // Heuristic to detect if it's a photo URL or an NIS code
                const isCode = photoUrl.length < 30 && !photoUrl.includes('/')
                const result = await action(
                    latitude,
                    longitude,
                    isCode ? undefined : photoUrl,
                    isCode ? photoUrl : undefined
                )

                if (result.success) {
                    toast.success((result as any).message || "Aksi berhasil")
                    if (isCheckIn) {
                        setAttendance((prev: any) => prev ? { ...prev, checkIn: new Date(), status: "PRESENT" } : { checkIn: new Date(), status: "PRESENT" })
                    } else {
                        setAttendance((prev: any) => prev ? { ...prev, checkOut: new Date() } : { checkOut: new Date() })
                    }
                } else {
                    toast.error(result.error)
                }
            } catch (err) {
                toast.error("Gagal menghubungi server")
            } finally {
                setLoading(false)
            }
        }, () => {
            toast.error("Akses lokasi ditolak. Harap izinkan lokasi untuk absensi.")
            setLoading(false)
        })
    }

    // Store Logic
    const addToCart = (product: any) => {
        const existing = cart.find(c => c.productId === product.id)
        if (existing) {
            if (existing.quantity >= product.stock) return toast.error("Stok max")
            setCart(cart.map(c => c.productId === product.id ? { ...c, quantity: c.quantity + 1 } : c))
        } else {
            setCart([...cart, { productId: product.id, quantity: 1, product }])
        }
    }

    const removeFromCart = (productId: string) => {
        const existing = cart.find(c => c.productId === productId)
        if (existing && existing.quantity > 1) {
            setCart(cart.map(c => c.productId === productId ? { ...c, quantity: c.quantity - 1 } : c))
        } else {
            setCart(cart.filter(c => c.productId !== productId))
        }
    }

    const cartTotal = cart.reduce((acc, item) => acc + (item.product.price * item.quantity), 0)

    const handleCheckout = async (method: 'CASH' | 'INSTALLMENT' | 'DEPOSIT') => {
        if (cart.length === 0) return
        setLoading(true)
        const items = cart.map(c => ({ productId: c.productId, quantity: c.quantity }))

        try {
            const result = await buyProduct(items, method)
            if (result.success) {
                toast.success(result.message)
                setCart([])
                // Refresh products stock
                getProducts().then(setProducts)
                if (method === 'INSTALLMENT' || method === 'DEPOSIT') {
                    // Refresh bills if needed
                    getFinancialData().then(setFinanceData)
                }
            } else {
                toast.error(result.error)
            }
        } finally {
            setLoading(false)
        }
    }

    const handlePayBill = async (bill: any, method: string) => {
        const remaining = bill.amount - bill.paidAmount
        const amountToPay = parseInt(payAmount)
        if (isNaN(amountToPay) || amountToPay <= 0) {
            return toast.error("Masukkan nominal pembayaran yang valid")
        }

        if (amountToPay > remaining) {
            return toast.error(`Nominal melebihi sisa tagihan (${formatRupiah(remaining)})`)
        }

        if (method === 'DEPOSIT' || method === 'PURE_SAVINGS') {
            const balanceName = method === 'DEPOSIT' ? 'dompet siswa' : 'tabungan murni'
            const balance = method === 'DEPOSIT' ? ((financeData as any)?.savingsBalance || 0) : ((financeData as any)?.pureSavingsBalance || 0)
            if (balance < amountToPay) {
                return toast.error(`Saldo ${balanceName} tidak mencukupi. Saldo: ${formatRupiah(balance)}`)
            }

            if (!confirm(`Bayar tagihan "${bill.title}" sebesar ${formatRupiah(amountToPay)} menggunakan ${balanceName}?`)) return
        }

        setLoading(true)
        try {
            if (method === 'MIDTRANS') {
                const res = await createMidtransSnapTokenForBill(bill.id, amountToPay)
                if (res.success && res.token) {
                    // @ts-ignore
                    window.snap.pay(res.token, {
                        onSuccess: function (result: any) {
                            toast.success("Pembayaran berhasil!")
                            getFinancialData().then(setFinanceData)
                        },
                        onPending: function (result: any) {
                            toast.info("Pembayaran tertunda. Harap selesaikan pembayaran.")
                            getFinancialData().then(setFinanceData)
                        },
                        onError: function (result: any) {
                            toast.error("Pembayaran gagal.")
                        },
                        onClose: function () {
                            toast.info("Pembayaran ditutup.")
                        }
                    })
                } else {
                    toast.error(res.error || "Gagal membuat sesi pembayaran")
                }
                return
            }

            if (method === 'TRANSFER' && !proofImage) {
                toast.error("Wajib mengunggah foto bukti transfer untuk metode Transfer.")
                setLoading(false)
                return
            }

            const res = await payBillAction(bill.id, amountToPay, method, proofImage || undefined, parseFloat(payBillZiswaf) || 0, payBillZiswafType)
            if (res.success) {
                toast.success("Pembayaran berhasil!")
                setProofImage(null)
                setProofPreview(null)
                setSelectedBillPayMethod(null)
                getFinancialData().then(setFinanceData)
            } else {
                toast.error(res.error || "Gagal membayar")
            }
        } catch (e) {
            toast.error("Terjadi kesalahan")
        } finally {
            setLoading(false)
        }
    }

    const handleSaveProfile = async () => {
        setLoading(true)
        const result = await updateStudentProfile({ ...profileForm, ...profileSettings })
        if (result.success) {
            toast.success("Profil berhasil diperbarui")
            setIsEditingProfile(false)
        } else {
            toast.error(result.error)
        }
        setLoading(false)
    }

    const onSearchStudents = async (query: string) => {
        if (!query.trim() || query.length < 2) {
            setStudentSearchResults([])
            return
        }
        setIsSearchingStudents(true)
        try {
            const results = await searchStudents(query)
            setStudentSearchResults(results)
        } finally {
            setIsSearchingStudents(false)
        }
    }

    const handleTransfer = async () => {
        const amount = parseInt(transferAmount)
        if (isNaN(amount) || amount <= 0) {
            return toast.error("Masukkan nominal transfer yang valid")
        }

        if (transferTarget === 'FRIEND' && !selectedFriend) {
            return toast.error("Pilih siswa penerima transfer")
        }

        const balance = (financeData as any)?.savingsBalance || 0
        if (balance < amount) {
            return toast.error("Saldo dompet tidak mencukupi")
        }

        if (!confirm(`Konfirmasi transfer sebesar ${formatRupiah(amount)}?`)) return

        setIsProcessingTransfer(true)
        try {
            const result = await transferBalance(amount, transferTarget, selectedFriend?.id)
            if (result.success) {
                toast.success(result.message)
                setIsTransferModalOpen(false)
                setTransferAmount("")
                setSelectedFriend(null)
                // Refresh data
                getFinancialData().then(setFinanceData)
            } else {
                toast.error(result.error)
            }
        } catch (e) {
            toast.error("Terjadi kesalahan sistem")
        } finally {
            setIsProcessingTransfer(false)
        }
    }

    const handleWithdrawalRequest = async () => {
        const amount = parseInt(withdrawalAmount)
        if (isNaN(amount) || amount <= 0) {
            return toast.error("Masukkan nominal penarikan yang valid")
        }

        const feeConfig = schoolProfile?.adminFee || 0
        const feeType = schoolProfile?.adminFeeType || "FIXED"
        const adminFee = feeType === "PERCENTAGE" ? (amount * (feeConfig / 100)) : feeConfig
        
        const zisAmount = parseFloat(withdrawalZiswaf) || 0
        const calculatedZiswaf = withdrawalZiswafType === "PERCENTAGE" ? (amount * (zisAmount / 100)) : zisAmount
        
        const totalDeduction = amount + adminFee + calculatedZiswaf

        const balance = (financeData as any)?.pureSavingsBalance || 0
        if (balance < totalDeduction) {
            return toast.error(`Saldo tabungan murni tidak mencukupi untuk penarikan + admin + infaq (Total: ${formatRupiah(totalDeduction)})`)
        }

        if (!confirm(`Konfirmasi penarikan sebesar ${formatRupiah(amount)}? Total saldo akan dipotong ${formatRupiah(totalDeduction)} (termasuk admin & infaq).`)) return

        setIsProcessingWithdrawal(true)
        try {
            const result = await requestWithdrawal(amount, withdrawalDesc, zisAmount, withdrawalZiswafType)
            if (result.success) {
                toast.success("Permintaan penarikan berhasil terkirim. Menunggu verifikasi admin.")
                setIsWithdrawalModalOpen(false)
                setWithdrawalAmount("")
                setWithdrawalDesc("")
                // Refresh data to show pending transaction
                getFinancialData().then(setFinanceData)
            } else {
                toast.error(result.error)
            }
        } catch (e) {
            toast.error("Terjadi kesalahan sistem")
        } finally {
            setIsProcessingWithdrawal(false)
        }
    }

    const handleZiswafSubmit = async () => {
        const amount = parseInt(ziswafAmount)
        if (isNaN(amount) || amount < 1000) {
            return toast.error("Masukkan nominal yang valid (minimal Rp1.000).")
        }
        if (!ziswafPaymentMethod) {
            return toast.error("Pilih metode pembayaran terlebih dahulu.")
        }

        if (ziswafPaymentMethod === 'TRANSFER' && !proofImage) {
            return toast.error("Harap lampirkan bukti transfer.")
        }

        // Add confirmation for wallets
        if (ziswafPaymentMethod === 'DEPOSIT' || ziswafPaymentMethod === 'PURE_SAVINGS') {
            const balanceName = ziswafPaymentMethod === 'DEPOSIT' ? 'Dompet Siswa' : 'Tabungan Murni'
            const bal = ziswafPaymentMethod === 'DEPOSIT' ? ((financeData as any)?.savingsBalance || 0) : ((financeData as any)?.pureSavingsBalance || 0)
            if (bal < amount) return toast.error(`Saldo ${balanceName} tidak mencukupi.`)
            if (!confirm(`Tarik ${formatRupiah(amount)} dari ${balanceName} untuk Setoran ${ziswafCategory}?`)) return
        }

        setIsProcessingZiswaf(true)
        try {
            if (ziswafPaymentMethod === 'MIDTRANS') {
                const res = await submitZiswafAction(amount, ziswafCategory, ziswafPaymentMethod, ziswafNotes)
                if (res.success && res.token) {
                    // @ts-ignore
                    window.snap.pay(res.token, {
                        onSuccess: function () {
                            toast.success("Setoran ZISWAF berhasil!")
                            setIsZiswafModalOpen(false)
                            setZiswafAmount("")
                        },
                        onPending: function () {
                            toast.info("Pembayaran tertunda.")
                            setIsZiswafModalOpen(false)
                            setZiswafAmount("")
                        },
                        onError: function () { toast.error("Pembayaran gagal.") },
                        onClose: function () { toast.info("Pembayaran ditutup.") }
                    })
                } else {
                    toast.error(res.error || "Gagal membuat kode pembayaran.")
                }
                return
            }

            const res = await submitZiswafAction(amount, ziswafCategory, ziswafPaymentMethod, ziswafNotes, proofImage || undefined)
            if (res.success) {
                toast.success(res.message || "Setoran berhasil dicatat.")
                setIsZiswafModalOpen(false)
                setZiswafAmount("")
                setProofImage(null)
                setProofPreview(null)
                getFinancialData().then(setFinanceData) // Refresh balances
            } else {
                toast.error(res.error || "Setoran gagal diajukan.")
            }
        } catch (e: any) {
            toast.error("Terjadi masalah jaringan")
        } finally {
            setIsProcessingZiswaf(false)
        }
    }

    const saveSettingsNow = async (newSettings: any) => {
        setProfileSettings(newSettings)
        toast.promise(updateStudentProfile({ ...profileForm, ...newSettings }), {
            loading: 'Menyimpan pengaturan...',
            success: 'Pengaturan berhasil disimpan!',
            error: 'Gagal menyimpan pengaturan'
        })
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

    const handleCoverPhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return

        if (file.size > 2 * 1024 * 1024) {
            toast.error("File terlalu besar. Maksimal 2MB.")
            return
        }

        const reader = new FileReader()
        reader.onloadend = () => {
            setProfileForm(prev => ({ ...prev, coverPhoto: reader.result as string }))
            toast.success("Cover terpilih. Klik 'Simpan Perubahan' untuk memperbarui.")
        }
        reader.readAsDataURL(file)
    }

    const handleCreatePost = (e: React.ChangeEvent<HTMLInputElement>, type: 'POST' | 'STORY') => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.size > 2 * 1024 * 1024) {
            toast.error("File terlalu besar. Maksimal 2MB.");
            return;
        }

        const caption = type === 'POST' ? prompt("Tulis caption untuk postingan Anda:") : "";
        if (caption === null) return;

        const location = type === 'POST' ? prompt("Tambahkan lokasi (opsional):") || undefined : undefined;

        const reader = new FileReader();
        reader.onloadend = async () => {
            const base64 = reader.result as string;
            toast.loading(`Mengunggah ${type === 'STORY' ? 'cerita' : 'postingan'}...`, { id: 'upload-post' });
            const res = await uploadActivity(base64, caption, location, type);
            if (res.success && res.activity) {
                toast.success(`${type === 'STORY' ? 'Cerita' : 'Postingan'} berhasil dibagikan!`, { id: 'upload-post' });
                getAllStudentActivities().then(res => {
                    if (res.success && res.activities) setAllActivities(res.activities)
                })
                getStudentActivities().then(res => {
                    if (res.success && res.activities) setActivities(res.activities)
                })
            } else {
                toast.error(res.error || "Gagal mengunggah", { id: 'upload-post' });
            }
        }
        reader.readAsDataURL(file);
        e.target.value = ''; // Reset input
    };

    const handlePostFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.size > 2 * 1024 * 1024) {
            toast.error("File terlalu besar. Maksimal 2MB.");
            return;
        }
        const reader = new FileReader();
        reader.onloadend = () => {
            setPostDraft(prev => ({
                ...prev,
                fileBase64: reader.result as string,
                filePreview: reader.result as string
            }));
            if (!isPostModalOpen) setIsPostModalOpen(true);
        }
        reader.readAsDataURL(file);
        e.target.value = ''; // Reset
    }

    const handleProofFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.size > 5 * 1024 * 1024) {
            toast.error("File terlalu besar. Maksimal 5MB.");
            return;
        }
        const reader = new FileReader();
        reader.onloadend = () => {
            setProofImage(reader.result as string);
            setProofPreview(reader.result as string);
        }
        reader.readAsDataURL(file);
    }

    const handlePublishPost = async () => {
        if (!postDraft.text && !postDraft.fileBase64) {
            toast.error("Masukan teks atau foto!");
            return;
        }

        toast.loading("Membagikan postingan...", { id: 'publish-post' });
        const res = await uploadActivity(postDraft.fileBase64, postDraft.text, postDraft.location, 'POST', postDraft.taggedFriends.map(f => f.id));
        if (res.success && res.activity) {
            toast.success("Postingan berhasil dibagikan!", { id: 'publish-post' });

            // Re-fetch all activities properly
            getAllStudentActivities().then(res => {
                if (res.success && res.activities) setAllActivities(res.activities)
            })
            getStudentActivities().then(res => {
                if (res.success && res.activities) setActivities(res.activities)
            })

            setIsPostModalOpen(false);
            setPostDraft({ text: '', location: '', fileBase64: '', filePreview: '', taggedFriends: [] });
        } else {
            toast.error(res.error || "Gagal mengunggah postingan", { id: 'publish-post' });
        }
    }

    const handleSearchFriends = async (query: string) => {
        setSearchQuery(query)
        if (query.length < 2) {
            setSearchResults([])
            return
        }
        setIsSearching(true)
        const res = await searchAndGetFriends(query)
        if (res.success) {
            setSearchResults(res.friends)
        }
        setIsSearching(false)
    }

    const [likedPosts, setLikedPosts] = useState<Set<string>>(new Set());
    const handleThumbUp = (postId: string) => {
        setLikedPosts(prev => {
            const next = new Set(prev);
            if (next.has(postId)) next.delete(postId);
            else next.add(postId);
            return next;
        });
        toast.success("Aksi berhasil", { icon: '👍' });
    }

    const formatRupiah = (num: number) => {
        return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR" }).format(num)
    }

    const formatDate = (d: Date | string) => new Date(d).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    const initials = profileForm.name?.split(' ').map((n: string) => n[0]).join('').substring(0, 2).toUpperCase() || 'U'

    useEffect(() => {
        // Load Midtrans Snap Script
        const midtransScriptUrl = 'https://app.sandbox.midtrans.com/snap/snap.js'; // Change to production URL later
        const script = document.createElement('script');
        script.src = midtransScriptUrl;
        script.setAttribute('data-client-key', paymentSettings?.midtransClientKey || '');
        script.async = true;
        document.body.appendChild(script);

        return () => {
            document.body.removeChild(script);
        }
    }, [paymentSettings?.midtransClientKey])

    useEffect(() => {
        if (activeTab === 'savings' || activeTab === 'finance') {
            getPaymentSettings().then(setPaymentSettings)
            getFinancialData().then(setFinanceData) // Re-fetch financial data when entering these tabs
        }
    }, [activeTab])

    const handleRequestDeposit = async () => {
        if (!depositAmount || !selectedPaymentMethod) {
            toast.error("Masukan jumlah dan pilih metode pembayaran")
            return
        }

        const amount = parseInt(depositAmount)
        if (isNaN(amount) || amount < 1000) {
            toast.error("Minimal setoran Rp 1.000")
            return
        }

        setIsProcessingDeposit(true)
        try {
            if (selectedPaymentMethod === 'MIDTRANS') {
                const res = await createMidtransSnapToken(amount, depositCategory)
                if (res.success && res.token) {
                    // @ts-ignore
                    window.snap.pay(res.token, {
                        onSuccess: function (result: any) {
                            toast.success("Pembayaran berhasil!")
                            setIsDepositModalOpen(false)
                            setDepositAmount("")
                            setSelectedPaymentMethod(null)
                            getFinancialData().then(setFinanceData)
                        },
                        onPending: function (result: any) {
                            toast.info("Pembayaran tertunda. Harap selesaikan pembayaran.")
                            setIsDepositModalOpen(false)
                            setDepositAmount("")
                            setSelectedPaymentMethod(null)
                            getFinancialData().then(setFinanceData)
                        },
                        onError: function (result: any) {
                            toast.error("Pembayaran gagal.")
                        },
                        onClose: function () {
                            toast.info("Pembayaran ditutup.")
                        }
                    })
                } else {
                    toast.error(res.error || "Gagal membuat sesi pembayaran")
                }
                return
            }

            if (selectedPaymentMethod === 'BANK_TRANSFER' && !proofImage) {
                toast.error("Wajib mengunggah foto bukti transfer untuk metode Bank Transfer.")
                setIsProcessingDeposit(false)
                return
            }

            const res = await requestDeposit(amount, selectedPaymentMethod, depositCategory, proofImage || undefined, parseFloat(depositZiswaf) || 0, depositZiswafType)
            if (res.success) {
                toast.success(`Permintaan ${depositCategory === 'PURE_SAVINGS' ? 'tabungan murni' : 'dompet siswa'} berhasil dikirim. Tunggu verifikasi admin.`)
                setIsDepositModalOpen(false)
                setDepositAmount("")
                setSelectedPaymentMethod(null)
                setProofImage(null)
                setProofPreview(null)
                // Refresh data
                getFinancialData().then(setFinanceData)
            } else {
                toast.error(res.error || "Gagal memproses transaksi")
            }
        } catch (e) {
            toast.error("Terjadi kesalahan sistem")
        } finally {
            setIsProcessingDeposit(false)
        }
    }

    return (
        <div className={`min-h-screen flex flex-col transition-colors duration-300 overflow-x-hidden pb-24 ${activeTab === 'social' ? 'bg-[#f0f2f5] text-slate-900' : (activeTab === 'home' || activeTab === 'absen' || activeTab === 'academic' || activeTab === 'savings' || activeTab === 'bills' || activeTab === 'finance' || activeTab === 'store' || activeTab === 'profile') ? 'bg-[#f8fafc] text-slate-900' : 'bg-gradient-to-br from-indigo-950 via-purple-900 to-indigo-900 text-white'}`}>
            {activeTab === 'home' && (
                <div className="relative bg-gradient-to-br from-[#a21caf] via-[#c026d3] to-[#701a75] pt-12 pb-24 px-6 rounded-b-[40px] shadow-lg overflow-hidden">
                    {/* Decorative backglow */}
                    <div className="absolute top-[-50px] right-[-50px] w-64 h-64 bg-white/10 rounded-full blur-3xl pointer-events-none"></div>

                    <div className="flex items-center justify-between relative z-10">
                        <div className="flex items-center gap-3">
                            <div className="w-14 h-14 rounded-full border-2 border-white/30 p-1 bg-white/10">
                                {profileForm.photo ? (
                                    <img src={profileForm.photo} className="w-full h-full rounded-full object-cover" alt="Profile" />
                                ) : (
                                    <div className="w-full h-full rounded-full bg-white/20 flex items-center justify-center text-white font-black text-xl">
                                        {initials}
                                    </div>
                                )}
                            </div>
                            <div className="flex flex-col">
                                <p className="text-white/80 text-[11px] font-bold uppercase tracking-widest">Selamat Datang,</p>
                                <p className="text-white font-black text-xl leading-snug">{profileForm.name}</p>
                            </div>
                        </div>
                        <button
                            onClick={() => setIsNotificationOpen(true)}
                            className="w-12 h-12 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-white relative active:scale-95 transition-all"
                        >
                            <Bell className="w-6 h-6" />
                            <span className="absolute top-2.5 right-3 w-3 h-3 bg-rose-500 rounded-full border-2 border-[#a21caf]"></span>
                        </button>
                    </div>

                    {/* Student Identity Card Overlay */}
                    <div className="mt-8 bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20 flex items-center justify-between relative z-10">
                        <div className="flex-1 grid grid-cols-2 gap-x-4">
                            <div>
                                <p className="text-white/60 text-[10px] font-bold uppercase tracking-widest">Kelas</p>
                                <p className="text-white font-black text-base leading-none mt-1">{student.rombel?.name || '-'}</p>
                                <p className="text-white/60 text-[10px] font-bold uppercase tracking-widest mt-3">NIS</p>
                                <p className="text-white font-black text-sm tracking-wider mt-1">{student.nis}</p>
                            </div>
                            <div className="text-right border-l border-white/10 pl-4 flex flex-col justify-center">
                                <p className="text-white/60 text-[9px] font-black uppercase tracking-[0.2em] mb-1.5">Jadwal Sekolah</p>
                                <p className="text-white font-black text-xl tracking-tight leading-none">
                                    {schedule.length > 0 ? `${firstSchedTime} - ${lastSchedTime}` : "--:--"}
                                </p>
                                <p className="text-white/60 text-[9px] font-bold uppercase tracking-widest mt-2 leading-tight" suppressHydrationWarning>
                                    {now ? format(now, "EEEE, dd MMM yyyy", { locale: id }) : "..., -- --- ----"}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {activeTab === 'academic' && (


                <div className="relative bg-gradient-to-br from-[#4f46e5] via-[#6366f1] to-[#8b5cf6] pt-10 pb-16 px-6 rounded-b-[40px] shadow-lg overflow-hidden transition-all duration-500">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -mr-20 -mt-20"></div>

                    <div className="flex items-center gap-4 relative z-10 mb-8">
                        <button onClick={() => setActiveTab('home')} className="w-11 h-11 rounded-full bg-white/20 flex items-center justify-center text-white active:scale-90 transition-all backdrop-blur-md">
                            <ArrowLeft className="w-6 h-6" />
                        </button>
                        <h1 className="text-white font-black text-2xl tracking-tight">Jadwal Pelajaran</h1>
                    </div>

                    {/* Day Picker Tabs */}
                    <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide relative z-10">
                        {[
                            { name: 'Senin', id: 1 },
                            { name: 'Selasa', id: 2 },
                            { name: 'Rabu', id: 3 },
                            { name: 'Kamis', id: 4 },
                            { name: 'Jumat', id: 5 },
                            { name: 'Sabtu', id: 6 },
                        ].map((day, idx) => {
                            const isActive = selectedDay === day.id;
                            return (
                                <button
                                    key={idx}
                                    onClick={() => setSelectedDay(day.id)}
                                    className={cn(
                                        "px-5 py-2.5 rounded-2xl text-xs font-black transition-all flex-shrink-0 border",
                                        isActive
                                            ? "bg-white text-indigo-700 border-white shadow-xl shadow-indigo-900/20"
                                            : "bg-white/10 text-white/60 border-white/10 hover:bg-white/20"
                                    )}
                                >
                                    {day.name}
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            {activeTab === 'absen' && (
                <div className="relative bg-gradient-to-br from-[#4f46e5] via-[#8b5cf6] to-[#d946ef] pt-10 pb-20 px-6 rounded-b-[40px] shadow-lg overflow-hidden transition-all duration-500">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -mr-20 -mt-20"></div>

                    <div className="flex items-center gap-4 relative z-10 mb-8">
                        <button onClick={() => setActiveTab('home')} className="w-11 h-11 rounded-full bg-white/20 flex items-center justify-center text-white active:scale-90 transition-all backdrop-blur-md">
                            <ArrowLeft className="w-6 h-6" />
                        </button>
                        <h1 className="text-white font-black text-2xl tracking-tight">Absensi Harian</h1>
                    </div>

                    {/* Summary Stats Cards */}
                    <div className="grid grid-cols-4 gap-3 relative z-10 animate-in slide-in-from-bottom-5 duration-700">
                        {[
                            { label: 'Hadir', value: attendanceHistory.daily.filter(a => a.status === 'HADIR' || a.status === 'PRESENT').length, icon: CheckCircle, color: 'text-emerald-400' },
                            { label: 'Izin', value: attendanceHistory.daily.filter(a => a.status === 'IZIN').length, icon: Clock, color: 'text-amber-400' },
                            { label: 'Sakit', value: attendanceHistory.daily.filter(a => a.status === 'SAKIT').length, icon: History, color: 'text-cyan-400' },
                            { label: 'Alpha', value: attendanceHistory.daily.filter(a => a.status === 'ALPHA').length, icon: X, color: 'text-rose-400' },
                        ].map((stat, idx) => (
                            <div key={idx} className="bg-white/10 backdrop-blur-xl border border-white/15 rounded-2xl p-3 flex flex-col items-center justify-center gap-1.5 shadow-lg shadow-black/10">
                                <stat.icon className={`w-4 h-4 ${stat.color} mb-0.5`} />
                                <p className="text-white font-black text-xl leading-none">{stat.value}</p>
                                <p className="text-[9px] font-bold text-white/50 uppercase tracking-widest">{stat.label}</p>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {['home', 'absen', 'academic', 'savings', 'bills', 'finance', 'store', 'profile', 'attendance_history'].every(tab => activeTab !== tab) && (
                <header className={`pt-safe px-4 pt-4 pb-2 z-40 relative transition-all duration-300 ${activeTab === 'aktivitas' ? 'bg-white border-b border-gray-100 sticky top-0' : ''}`}>
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3 w-full">
                            {activeTab === 'social' ? (
                                <div className="flex justify-between items-center w-full">
                                    <div className="flex items-center gap-2">
                                        <div className="w-10 h-10 rounded-xl bg-white border border-gray-100 flex items-center justify-center overflow-hidden shadow-sm">
                                            <img src={schoolProfile?.logo || "/logo.png"} alt="Logo" className="w-7 h-7 object-contain" />
                                        </div>
                                        <h1 className="text-[#0866ff] font-black text-2xl tracking-tighter">SapaTeman</h1>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button onClick={() => setIsSearchModalOpen(true)} className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center text-slate-700 hover:bg-gray-200 transition-all active:scale-95">
                                            <Search className="w-5 h-5" />
                                        </button>
                                        <button
                                            onClick={() => setIsNotificationOpen(true)}
                                            className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center text-slate-700 hover:bg-gray-200 transition-all active:scale-95 relative"
                                        >
                                            <Bell className="w-5 h-5" />
                                            <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full text-[10px] flex items-center justify-center font-bold text-white">
                                                {allActivities.filter(a => !a.views?.some((v: any) => v.studentId === student.id)).length}
                                            </span>
                                        </button>
                                        <div className="w-9 h-9 rounded-full bg-gray-200 overflow-hidden flex items-center justify-center" onClick={() => setActiveTab('profile')}>
                                            {profileForm.photo ? <img src={profileForm.photo} className="w-full h-full object-cover" /> : <User className="w-5 h-5 text-slate-400" />}
                                        </div>
                                    </div>
                                </div>
                            ) : activeTab === 'profile' ? (
                                <h2 className="font-black text-xl text-white animate-in fade-in slide-in-from-left-4 duration-500">Profil Saya</h2>
                            ) : (
                                <>
                                    <div className="w-11 h-11 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center overflow-hidden">
                                        {profileForm.photo ? (
                                            <img src={profileForm.photo} className="w-full h-full object-cover" alt="Profile" />
                                        ) : (
                                            <span className="text-base font-black text-white">{initials}</span>
                                        )}
                                    </div>
                                    <div className="animate-in fade-in slide-in-from-left-4 duration-500">
                                        <p className="text-white/50 text-[10px] font-black uppercase tracking-[0.2em]">Siswa</p>
                                        <p className="text-white font-black text-base leading-tight tracking-tight">{profileForm.name?.split(' ')[0]}</p>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </header>
            )}

            {/* Main Content Area */}
            <div className={`flex-1 ${(activeTab === 'social' || activeTab === 'savings' || activeTab === 'bills' || activeTab === 'finance' || activeTab === 'store' || activeTab === 'profile') ? 'px-0' : 'px-5'}`}>

                {activeTab === 'home' && (
                    <div className="relative -mt-14 z-20 space-y-8 px-1 pb-10">
                        {/* Summary Info Cards */}
                        <div className="bg-white rounded-2xl p-6 shadow-xl shadow-indigo-900/5 flex items-center justify-between border border-gray-100">
                            {[
                                { label: 'Kehadiran', value: (academicInsights?.myStats?.attendancePercentage || 100) + '%', icon: Star, color: 'text-emerald-500', bg: 'bg-emerald-50' },
                                { label: 'Kelas Hari Ini', value: schedule.length.toString(), icon: Clock, color: 'text-blue-500', bg: 'bg-blue-50' },
                                { label: 'Tagihan & SPP', value: (financeData?.bills?.length || 0).toString(), icon: CreditCard, color: 'text-orange-500', bg: 'bg-orange-50' },
                            ].map((item, idx) => (
                                <Fragment key={idx}>
                                    <div className="flex flex-col items-center flex-1 gap-2">
                                        <div className={`w-10 h-10 rounded-full ${item.bg} flex items-center justify-center ${item.color}`}>
                                            <item.icon className="w-5 h-5" />
                                        </div>
                                        <div className="text-center">
                                            <p className="text-base font-black text-slate-800 leading-none">{item.value}</p>
                                            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1.5">{item.label}</p>
                                        </div>
                                    </div>
                                    {idx < 2 && <div className="w-px h-12 bg-gray-100"></div>}
                                </Fragment>
                            ))}
                        </div>

                        {/* Urgent Alert for Active/Upcoming Class */}
                        {urgentSchedule && !holiday && (
                            <div className={cn(
                                "rounded-3xl p-4 flex items-center justify-between gap-4 border shadow-lg transition-all animate-in fade-in slide-in-from-top-4 duration-500",
                                urgentSchedule.type === 'ACTIVE'
                                    ? "bg-orange-500 border-orange-400 shadow-orange-200"
                                    : "bg-amber-500 border-amber-400 shadow-amber-200"
                            )}>
                                <div className="flex items-center gap-3 min-w-0">
                                    <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center text-white relative flex-shrink-0">
                                        {urgentSchedule.type === 'ACTIVE' ? <Fingerprint className="w-6 h-6" /> : <Clock className="w-6 h-6" />}
                                        <div className="absolute -top-1 -right-1 w-3 h-3 bg-white rounded-full animate-ping" />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-white/60 text-[9px] font-bold uppercase tracking-widest leading-none mb-1">
                                            {urgentSchedule.type === 'ACTIVE' ? 'Sesi Sedang Berlangsung' : 'Sesi Akan Dimulai'}
                                        </p>
                                        <h5 className="text-white font-black text-sm leading-tight truncate">{urgentSchedule.subject?.name}</h5>
                                        <p className="text-white/80 text-[10px] font-bold mt-0.5">{urgentSchedule.startTime} - {urgentSchedule.endTime}</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setActiveTab('academic')}
                                    className="px-4 py-2 bg-white rounded-xl text-[10px] font-black uppercase tracking-wider active:scale-95 transition-all shadow-md flex-shrink-0"
                                    style={{ color: '#f97316' }}
                                >
                                    {urgentSchedule.type === 'ACTIVE' ? 'Absen' : 'Lihat'}
                                </button>
                            </div>
                        )}

                        {/* Special Info (Holiday / Exam) - Placed between Summary and Menu Utama */}
                        <div className="space-y-4">
                            {holiday && (
                                <div className="bg-amber-100 border border-amber-200 rounded-2xl p-5 relative overflow-hidden flex items-center gap-4">
                                    <div className="w-12 h-12 rounded-xl bg-amber-500 flex items-center justify-center text-white shadow-lg shadow-amber-500/20 animate-bounce">
                                        <Palmtree className="w-6 h-6" />
                                    </div>
                                    <div className="relative z-10 flex-1">
                                        <h3 className="text-amber-900 font-black text-base italic leading-none">Hari Libur</h3>
                                        <p className="text-[11px] font-bold text-amber-900/60 mt-1.5 uppercase tracking-wider">{holiday.name}</p>
                                    </div>
                                </div>
                            )}

                            {sessions.some(s => s.status === 'RUNNING' && !s.isSubmitted) && (
                                <Link
                                    href="/mobile-siswa/ujian/dashboard"
                                    className="flex items-center gap-4 p-5 bg-gradient-to-r from-orange-400 to-amber-500 rounded-2xl shadow-lg border border-orange-400 shadow-orange-500/20"
                                >
                                    <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center text-white flex-shrink-0 backdrop-blur-sm">
                                        <PenTool className="w-6 h-6" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-white font-black text-sm uppercase tracking-wider">Ujian Berlangsung</p>
                                        <p className="text-white/80 text-[10px] font-bold truncate mt-0.5">
                                            {sessions.find(s => s.status === 'RUNNING' && !s.isSubmitted)?.name}
                                        </p>
                                    </div>
                                    <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white">
                                        <ChevronRight className="w-5 h-5" />
                                    </div>
                                </Link>
                            )}
                        </div>

                        {/* Daily Attendance Card (Show if not checked in yet) */}
                        {!attendance?.checkIn && !holiday && (
                            <div className="bg-gradient-to-br from-indigo-600 to-indigo-800 rounded-2xl p-5 shadow-xl shadow-indigo-900/10 relative overflow-hidden flex items-center justify-between border-t border-white/20">
                                <div className="absolute top-[-20px] right-[-20px] w-40 h-40 bg-white/10 rounded-full blur-3xl pointer-events-none"></div>
                                <div className="relative z-10 flex flex-col gap-1 flex-1">
                                    <p className="text-white/70 text-[9px] font-black uppercase tracking-widest leading-none">Absensi Harian</p>
                                    <h3 className="text-white font-black text-base tracking-tight mt-1">Belum Absen Masuk</h3>
                                </div>
                                <button
                                    onClick={handleCheckIn}
                                    disabled={loading || schedule.length === 0 || isOutOfOperationalHours}
                                    className="relative z-10 px-5 py-2 bg-white text-indigo-700 rounded-xl font-black text-[11px] shadow-lg active:scale-95 transition-all disabled:opacity-50"
                                >
                                    Absen Sekarang
                                </button>
                            </div>
                        )}

                        {/* Menu Utama Section */}
                        <div className="space-y-6">
                            <div className="flex items-center justify-between px-2">
                                <h3 className="text-slate-800 font-black text-lg tracking-tight">Menu Utama</h3>
                            </div>

                            <div className="grid grid-cols-2 gap-5">
                                {/* Absensi Card */}
                                <button
                                    onClick={() => setActiveTab('absen')}
                                    className="bg-white p-6 rounded-2xl shadow-sm hover:shadow-md transition-all flex flex-col items-center gap-4 border border-gray-50 active:scale-95 group"
                                >
                                    <div className="w-16 h-16 rounded-2xl bg-blue-500 flex items-center justify-center text-white shadow-lg shadow-blue-500/20 group-hover:scale-110 transition-transform">
                                        <ClipboardCheck className="w-8 h-8" />
                                    </div>
                                    <p className="text-sm font-bold text-slate-700 tracking-wide">Absensi</p>
                                </button>

                                {/* Jadwal Card */}
                                <button
                                    onClick={() => setActiveTab('academic')}
                                    className="bg-white p-6 rounded-2xl shadow-sm hover:shadow-md transition-all flex flex-col items-center gap-4 border border-gray-50 active:scale-95 group"
                                >
                                    <div className="w-16 h-16 rounded-2xl bg-[#9333ea] flex items-center justify-center text-white shadow-lg shadow-purple-500/20 group-hover:scale-110 transition-transform">
                                        <BookOpen className="w-8 h-8" />
                                    </div>
                                    <p className="text-sm font-bold text-slate-700 tracking-wide">Jadwal Pelajaran</p>
                                </button>

                                {/* Dompet Card */}
                                <button
                                    onClick={() => {
                                        setSavingsView('wallet');
                                        setActiveTab('savings');
                                    }}
                                    className="bg-white p-6 rounded-2xl shadow-sm hover:shadow-md transition-all flex flex-col items-center gap-4 border border-gray-50 active:scale-95 group"
                                >
                                    <div className="w-16 h-16 rounded-2xl bg-emerald-500 flex items-center justify-center text-white shadow-lg shadow-emerald-500/20 group-hover:scale-110 transition-transform">
                                        <Wallet className="w-8 h-8" />
                                    </div>
                                    <p className="text-sm font-bold text-slate-700 tracking-wide">Dompet Siswa</p>
                                </button>

                                {/* Tabungan Card */}
                                <button
                                    onClick={() => {
                                        setSavingsView('savings');
                                        setActiveTab('savings');
                                    }}
                                    className="bg-white p-6 rounded-2xl shadow-sm hover:shadow-md transition-all flex flex-col items-center gap-4 border border-gray-50 active:scale-95 group"
                                >
                                    <div className="w-16 h-16 rounded-2xl bg-[#ec4899] flex items-center justify-center text-white shadow-lg shadow-pink-500/20 group-hover:scale-110 transition-transform">
                                        <PiggyBank className="w-8 h-8" />
                                    </div>
                                    <p className="text-sm font-bold text-slate-700 tracking-wide">Tabungan</p>
                                </button>

                                {/* Tagihan Card */}
                                <button
                                    onClick={() => handleMenuClick('Tagihan & SPP', 'bills')}
                                    className="bg-white p-6 rounded-2xl shadow-sm hover:shadow-md transition-all flex flex-col items-center gap-4 border border-gray-50 active:scale-95 group"
                                >
                                    <div className="w-16 h-16 rounded-2xl bg-orange-500 flex items-center justify-center text-white shadow-lg shadow-orange-500/20 group-hover:scale-110 transition-transform">
                                        <FileText className="w-8 h-8" />
                                    </div>
                                    <p className="text-sm font-bold text-slate-700 tracking-wide">Tagihan & SPP</p>
                                </button>

                                {/* Riwayat Card */}
                                <button
                                    onClick={() => handleMenuClick('Riwayat Keuangan', 'finance')}
                                    className="bg-white p-6 rounded-2xl shadow-sm hover:shadow-md transition-all flex flex-col items-center gap-4 border border-gray-50 active:scale-95 group"
                                >
                                    <div className="w-16 h-16 rounded-2xl bg-[#0d9488] flex items-center justify-center text-white shadow-lg shadow-teal-500/20 group-hover:scale-110 transition-transform">
                                        <TrendingUp className="w-8 h-8" />
                                    </div>
                                    <p className="text-sm font-bold text-slate-700 tracking-wide">Riwayat Keuangan</p>
                                </button>

                                {/* Ujian/CBT Card */}
                                <button
                                    onClick={() => router.push('/mobile-siswa/ujian/dashboard')}
                                    className="bg-white p-6 rounded-2xl shadow-sm hover:shadow-md transition-all flex flex-col items-center gap-4 border border-gray-50 active:scale-95 group col-span-2"
                                >
                                    <div className="w-16 h-16 rounded-2xl bg-[#4f46e5] flex items-center justify-center text-white shadow-lg shadow-indigo-500/20 group-hover:scale-110 transition-transform">
                                        <PenTool className="w-8 h-8" />
                                    </div>
                                    <p className="text-sm font-bold text-slate-700 tracking-wide">Ujian (CBT)</p>
                                </button>
                            </div>
                        </div>
                    </div>
                )}




                {activeTab === 'absen' && (
                    <div className="relative -mt-10 z-10 space-y-6 px-1 pb-10">
                        {/* Holiday Info for Absen Tab */}
                        {holiday && (
                            <div className="bg-amber-100 border border-amber-200 rounded-2xl p-5 relative overflow-hidden flex items-center gap-4">
                                <div className="w-12 h-12 rounded-xl bg-amber-500 flex items-center justify-center text-white shadow-lg shadow-amber-500/20 animate-bounce">
                                    <Palmtree className="w-5 h-5" />
                                </div>
                                <div className="relative z-10 flex-1">
                                    <h3 className="text-amber-900 font-black text-sm italic leading-none">Hari Libur</h3>
                                    <p className="text-[10px] font-bold text-amber-900/60 mt-1 uppercase tracking-wider">{holiday.name}</p>
                                </div>
                            </div>
                        )}

                        {/* Status Hari Ini Card */}
                        <div className={`bg-gradient-to-br ${attendance?.checkIn ? 'from-emerald-500 to-teal-600' : 'from-indigo-600 to-indigo-800'} rounded-2xl p-6 shadow-xl shadow-indigo-900/10 relative overflow-hidden flex flex-col justify-between border-t border-white/20 h-44`}>
                            <div className="absolute top-[-20px] right-[-20px] w-40 h-40 bg-white/10 rounded-full blur-3xl pointer-events-none"></div>

                            <div className="flex justify-between items-start relative z-10">
                                <div>
                                    <p className="text-white/70 text-[11px] font-bold uppercase tracking-widest mb-1">Hari Ini</p>
                                    <h3 className="text-white font-black text-lg tracking-tight" suppressHydrationWarning>
                                        {now ? format(now, "EEEE, dd MMMM yyyy", { locale: id }) : '--, -- --- ----'}
                                    </h3>
                                </div>
                                <div className="w-14 h-14 rounded-2xl bg-white/20 border border-white/30 flex items-center justify-center text-white backdrop-blur-md">
                                    {attendance?.checkIn ? <Check className="w-8 h-8" strokeWidth={3} /> : <Fingerprint className="w-8 h-8" />}
                                </div>
                            </div>

                            <div className="relative z-10 bg-white/15 backdrop-blur-md border border-white/20 rounded-2xl p-4 flex items-center justify-between">
                                {holiday ? (
                                    <p className="text-white text-sm font-black uppercase tracking-wider italic">Hari Libur Sekolah</p>
                                ) : !attendance?.checkIn ? (
                                    <div className="flex items-center gap-3 w-full">
                                        <p className="text-white/80 text-xs font-bold flex-1">Status: Belum Absen</p>
                                        <button
                                            onClick={handleCheckIn}
                                            disabled={loading || !!holiday || schedule.length === 0 || isOutOfOperationalHours}
                                            className="px-5 py-2 bg-white text-indigo-700 rounded-xl font-black text-[11px] shadow-lg active:scale-95 transition-all disabled:opacity-50"
                                        >
                                            Absen Sekarang
                                        </button>
                                    </div>
                                ) : (
                                    <div className="flex flex-col flex-1">
                                        <p className="text-white/80 text-[10px] font-bold uppercase tracking-widest">Status: Sudah Absen</p>
                                        <p className="text-white font-black text-base mt-0.5">Masuk: {format(new Date(attendance.checkIn), "HH:mm")} WIB</p>
                                    </div>
                                )}

                                {attendance?.checkIn && !attendance?.checkOut && (
                                    <button
                                        onClick={handleCheckOut}
                                        disabled={loading || isOutOfOperationalHours}
                                        className="px-4 py-2 bg-rose-500 text-white rounded-xl font-black text-[10px] shadow-lg active:scale-95 transition-all disabled:opacity-50"
                                    >
                                        Absen Pulang
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Riwayat Absensi */}
                        <div className="space-y-6">
                            <div className="flex items-center justify-between px-2">
                                <h3 className="text-slate-800 font-black text-lg tracking-tight">Riwayat Absensi</h3>
                                <button onClick={() => setActiveTab('attendance_history')} className="text-indigo-600 text-xs font-bold hover:underline">Lihat Semua</button>
                            </div>

                            <div className="space-y-4">
                                {attendanceHistory.daily.length === 0 ? (
                                    <div className="bg-white rounded-2xl p-10 flex flex-col items-center justify-center text-center border border-gray-100 shadow-sm">
                                        <History className="w-12 h-12 text-gray-200 mb-4" />
                                        <p className="text-slate-400 text-sm font-bold">Belum ada riwayat absensi</p>
                                    </div>
                                ) : (
                                    attendanceHistory.daily.slice(0, 15).map((item, idx) => (
                                        <div key={idx} className="bg-white rounded-2xl p-5 flex items-center justify-between shadow-sm border border-gray-50 active:scale-[0.98] transition-all group overflow-hidden relative">
                                            <div className="flex items-center gap-5">
                                                <div className="bg-slate-50 w-12 h-12 rounded-xl flex flex-col items-center justify-center border border-gray-100">
                                                    <p className="text-slate-800 font-black text-lg leading-none">{format(new Date(item.date), "dd")}</p>
                                                    <p className="text-slate-400 font-bold text-[9px] uppercase mt-0.5">{format(new Date(item.date), "MMM")}</p>
                                                </div>
                                                <div>
                                                    <p className="text-slate-800 font-black text-sm">{format(new Date(item.date), "EEEE", { locale: id })}</p>
                                                    <p className="text-slate-400 font-bold text-[11px] mt-0.5">
                                                        {item.checkIn ? format(new Date(item.checkIn), "HH:mm") : '-'}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-3">
                                                <div className={cn(
                                                    "px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider",
                                                    (item.status === 'HADIR' || item.status === 'PRESENT') ? 'bg-emerald-50 text-emerald-600' :
                                                        (item.status === 'IZIN') ? 'bg-amber-50 text-amber-600' :
                                                            (item.status === 'SAKIT') ? 'bg-cyan-50 text-cyan-600' : 'bg-rose-50 text-rose-600'
                                                )}>
                                                    {(item.status === 'PRESENT' || item.status === 'HADIR') ? 'Hadir' : item.status.charAt(0) + item.status.slice(1).toLowerCase()}
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'attendance_history' && (
                    <div className="relative bg-gradient-to-br from-[#4f46e5] via-[#8b5cf6] to-[#d946ef] pt-10 pb-20 px-6 rounded-b-[40px] shadow-lg overflow-hidden transition-all duration-500">
                        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -mr-20 -mt-20"></div>

                        <div className="flex items-center gap-4 relative z-10 mb-8">
                            <button onClick={() => setActiveTab('absen')} className="w-11 h-11 rounded-full bg-white/20 flex items-center justify-center text-white active:scale-90 transition-all backdrop-blur-md">
                                <ArrowLeft className="w-6 h-6" />
                            </button>
                            <div>
                                <h1 className="text-white font-black text-2xl tracking-tight">Riwayat Absensi</h1>
                                <p className="text-white/60 text-[10px] font-bold uppercase tracking-widest mt-1">Lengkap: Harian & Mapel</p>
                            </div>
                        </div>

                        {/* Date Filter Picker */}
                        <div className="relative z-10 mb-6 bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-4 flex items-center justify-between gap-4">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-2xl bg-white/20 flex items-center justify-center text-white">
                                    <Calendar className="w-5 h-5" />
                                </div>
                                <div className="flex flex-col">
                                    <p className="text-white/40 text-[9px] font-black uppercase tracking-widest leading-none mb-1">Filter Tanggal</p>
                                    <input
                                        type="date"
                                        value={selectedAttendanceDate}
                                        onChange={(e) => setSelectedAttendanceDate(e.target.value)}
                                        className="bg-transparent text-white text-sm font-black border-none focus:ring-0 p-0 m-0 outline-none placeholder-white/20 [color-scheme:dark]"
                                    />
                                </div>
                            </div>
                            {selectedAttendanceDate && (
                                <button
                                    onClick={() => setSelectedAttendanceDate("")}
                                    className="px-4 py-2 rounded-xl bg-white/20 text-white text-[10px] font-black uppercase tracking-wider active:scale-95 transition-all"
                                >
                                    Reset
                                </button>
                            )}
                        </div>

                        <div className="space-y-4 relative z-10">
                            {allAttendanceHistory.length === 0 ? (
                                <div className="bg-white/10 backdrop-blur-xl border border-white/15 rounded-3xl p-10 flex flex-col items-center justify-center text-center">
                                    <History className="w-12 h-12 text-white/20 mb-4" />
                                    <p className="text-white/60 text-sm font-bold">Belum ada riwayat pencatatan</p>
                                </div>
                            ) : (
                                allAttendanceHistory.map((item, idx) => (
                                    <div key={idx} className="bg-white rounded-3xl p-5 flex flex-col gap-4 shadow-lg shadow-black/5 active:scale-[0.98] transition-all group overflow-hidden relative border border-white/10">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-4">
                                                <div className={cn("w-12 h-12 rounded-2xl flex flex-col items-center justify-center border border-gray-100", item.bgColor)}>
                                                    <item.icon className={cn("w-5 h-5", item.color)} />
                                                </div>
                                                <div>
                                                    <p className="text-slate-800 font-black text-sm tracking-tight">{item.title}</p>
                                                    {item.type === 'CLASS' && (
                                                        <p className="text-slate-400 font-bold text-[10px] uppercase tracking-tighter mt-0.5">
                                                            {item.teacher}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                            <div className={cn(
                                                "px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-wider shadow-sm",
                                                (item.status === 'HADIR' || item.status === 'PRESENT') ? 'bg-emerald-50 text-emerald-600' :
                                                    (item.status === 'IZIN') ? 'bg-amber-50 text-amber-600' :
                                                        (item.status === 'SAKIT') ? 'bg-cyan-50 text-cyan-600' : 'bg-rose-50 text-rose-600'
                                            )}>
                                                {(item.status === 'PRESENT' || item.status === 'HADIR') ? 'Hadir' : item.status}
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-3 pt-4 border-t border-gray-50 mt-1">
                                            {item.type === 'DAILY' ? (
                                                <>
                                                    <div className="flex flex-col gap-1">
                                                        <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest leading-none">Jam Masuk</p>
                                                        <p className="text-xs font-black text-slate-800">{item.info.masuk} WIB</p>
                                                    </div>
                                                    <div className="flex flex-col gap-1 text-right">
                                                        <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest leading-none">Jam Keluar</p>
                                                        <p className="text-xs font-black text-slate-800">{item.info.keluar} WIB</p>
                                                    </div>
                                                </>
                                            ) : (
                                                <>
                                                    <div className="flex flex-col gap-1">
                                                        <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest leading-none">Jam Pelajaran</p>
                                                        <p className="text-xs font-black text-slate-800">{item.info.jam} WIB</p>
                                                    </div>
                                                    <div className="flex flex-col gap-1 text-right">
                                                        <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest leading-none">Tanggal</p>
                                                        <p className="text-xs font-black text-slate-800">{format(new Date(item.date), "dd MMM yyyy", { locale: id })}</p>
                                                    </div>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                )}

                {activeTab === 'academic' && (
                    <div className="relative -mt-8 z-10 space-y-6 px-1 pb-10">
                        {/* Daily Attendance Card for Academic Tab (Show if not checked in yet) */}
                        {!attendance?.checkIn && !holiday && (
                            <div className="bg-gradient-to-br from-indigo-600 to-indigo-800 rounded-2xl p-5 shadow-xl shadow-indigo-900/10 relative overflow-hidden flex items-center justify-between border-t border-white/20">
                                <div className="absolute top-[-20px] right-[-20px] w-40 h-40 bg-white/10 rounded-full blur-3xl pointer-events-none"></div>
                                <div className="relative z-10 flex flex-col gap-1 flex-1">
                                    <p className="text-white/70 text-[9px] font-black uppercase tracking-widest leading-none">Absensi Harian</p>
                                    <h3 className="text-white font-black text-base tracking-tight mt-1">Belum Absen Masuk</h3>
                                </div>
                                <button
                                    onClick={handleCheckIn}
                                    disabled={loading || schedule.length === 0 || isOutOfOperationalHours}
                                    className="relative z-10 px-5 py-2 bg-white text-indigo-700 rounded-xl font-black text-[11px] shadow-lg active:scale-95 transition-all disabled:opacity-50"
                                >
                                    Absen Sekarang
                                </button>
                            </div>
                        )}

                        {/* Holiday Info for Academic Tab */}
                        {holiday && (
                            <div className="bg-amber-100 border border-amber-200 rounded-2xl p-5 relative overflow-hidden flex items-center gap-4">
                                <div className="w-12 h-12 rounded-xl bg-amber-500 flex items-center justify-center text-white shadow-lg shadow-amber-500/20 animate-bounce">
                                    <Palmtree className="w-5 h-5" />
                                </div>
                                <div className="relative z-10 flex-1">
                                    <h3 className="text-amber-900 font-black text-sm italic leading-none">Hari Libur</h3>
                                    <p className="text-[10px] font-bold text-amber-900/60 mt-1 uppercase tracking-wider">{holiday.name}</p>
                                </div>
                            </div>
                        )}

                        <div className="space-y-4">
                            {schedule.length === 0 && !holiday && (
                                <div className="bg-white rounded-2xl p-10 flex flex-col items-center justify-center text-center border border-gray-100 shadow-sm">
                                    <BookOpen className="w-12 h-12 text-gray-200 mb-4" />
                                    <p className="text-slate-400 text-sm font-bold">Tidak ada jadwal mapel hari ini</p>
                                </div>
                            )}

                            {schedule.map((sch, idx) => {
                                const isPresent = (sch.lessonAttendances || []).length > 0
                                const colors = ['border-blue-500', 'border-emerald-500', 'border-purple-500', 'border-rose-500', 'border-cyan-500', 'border-orange-500'];
                                const itemColor = colors[idx % colors.length];

                                const isActive = (() => {
                                    if (!now) return false
                                    const jakartaNow = new Intl.DateTimeFormat('en-GB', { timeZone: (process.env.NEXT_PUBLIC_TIMEZONE || (process.env.NEXT_PUBLIC_TIMEZONE || 'Asia/Jakarta')), hour: '2-digit', minute: '2-digit', hour12: false }).format(now)
                                    return jakartaNow >= sch.startTime && jakartaNow < sch.endTime
                                })();

                                const isPassed = (() => {
                                    if (!now) return false
                                    const jakartaNow = new Intl.DateTimeFormat('en-GB', { timeZone: (process.env.NEXT_PUBLIC_TIMEZONE || (process.env.NEXT_PUBLIC_TIMEZONE || 'Asia/Jakarta')), hour: '2-digit', minute: '2-digit', hour12: false }).format(now)
                                    return jakartaNow >= sch.endTime
                                })();

                                if (holiday) return null
                                return (
                                    <div key={sch.id} className={cn(
                                        "bg-white rounded-2xl p-4 shadow-sm border-l-4 transition-all duration-300 relative overflow-hidden active:scale-[0.98] border border-gray-100",
                                        isPresent ? "border-emerald-100 bg-emerald-50/90" : itemColor.replace('border-', 'border-l-'),
                                        isActive ? "shadow-lg shadow-indigo-900/5 ring-1 ring-indigo-500/20" : ""
                                    )}>
                                        <div className="flex items-center justify-between gap-4">
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2 mb-1">
                                                    <h4 className="font-black text-slate-800 text-sm tracking-tight truncate">{sch.subject?.name}</h4>
                                                    {isActive && <span className="flex-shrink-0 w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>}
                                                </div>
                                                <div className="flex items-center gap-2 text-slate-400">
                                                    <p className="text-[10px] font-bold truncate max-w-[140px]">{sch.teacher?.name || "Guru"}</p>
                                                    <span className="w-0.5 h-0.5 rounded-full bg-slate-300"></span>
                                                    <p className="text-[10px] font-bold">{student.rombel?.name || "Kelas"}</p>
                                                </div>
                                            </div>

                                            <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                                                <div className="flex items-center gap-1.5 text-slate-600 bg-slate-100 px-2 py-1 rounded-lg">
                                                    <Clock className="w-3 h-3" />
                                                    <span className="text-[10px] font-black">{sch.startTime}</span>
                                                </div>
                                                {!isPresent && (
                                                    <div className="flex items-center">
                                                        {isPassed ? (
                                                            <span className="text-[7px] font-black text-slate-300 uppercase tracking-widest leading-none">Selesai</span>
                                                        ) : isActive ? (
                                                            !sch.teacherAttendance?.checkIn ? (
                                                                <span className="text-[7px] font-black text-amber-500 uppercase tracking-widest leading-none animate-pulse">Menunggu Guru</span>
                                                            ) : (
                                                                <span className="text-[7px] font-black text-emerald-500 uppercase tracking-widest leading-none">Berlangsung</span>
                                                            )
                                                        ) : (
                                                            <span className="text-[7px] font-black text-slate-200 uppercase tracking-widest leading-none">Mendatang</span>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {isActive && !isPresent && sch.teacherAttendance?.checkIn && (
                                            <div className="mt-3 pt-3 border-t border-gray-100/50">
                                                <button
                                                    onClick={() => handleLessonCheckIn(sch.id)}
                                                    disabled={loading}
                                                    className="w-full rounded-xl py-2 font-black bg-indigo-600 text-white text-[9px] uppercase tracking-widest active:scale-95 transition-all shadow-md shadow-indigo-200"
                                                >
                                                    Absen Sekarang
                                                </button>
                                            </div>
                                        )}

                                        {isPresent && (
                                            <div className="absolute top-0 right-0 w-6 h-6 bg-emerald-500 rounded-bl-xl flex items-center justify-center text-white shadow-sm">
                                                <Check className="w-3.5 h-3.5" strokeWidth={4} />
                                            </div>
                                        )}
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                )}

                {activeTab === 'bills' && (
                    <div className="flex flex-col min-h-screen bg-[#f8fafc] w-full relative z-20">
                        {/* Orange Header Container */}
                        <div className="bg-gradient-to-br from-[#ff6800] via-[#ff8400] to-[#ffb300] pt-12 pb-10 px-4 rounded-b-[50px] shadow-lg relative overflow-hidden flex-shrink-0">
                            {/* Decorative background elements */}
                            <div className="absolute top-[-20%] right-[-10%] w-64 h-64 bg-white/10 rounded-full blur-3xl pointer-events-none"></div>

                            <div className="flex items-center gap-4 relative z-10 mb-8 px-1">
                                <button
                                    onClick={() => setActiveTab('home')}
                                    className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-white active:scale-90 transition-all backdrop-blur-md"
                                >
                                    <ArrowLeft className="w-5 h-5" />
                                </button>
                                <h1 className="text-white font-black text-xl tracking-tight">Tagihan & SPP</h1>
                            </div>

                            {/* Info Card inside Header */}
                            <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-[2rem] p-5 relative z-10 mx-1">
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 rounded-[1.2rem] bg-white/20 flex items-center justify-center text-white shadow-inner border border-white/10">
                                        <FileText className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <p className="text-white/80 text-[11px] font-black tracking-widest uppercase mb-1">Total Tagihan</p>
                                        <h3 className="text-3xl font-black text-white leading-none tracking-tight">
                                            {formatRupiah(financeData?.bills?.reduce((acc: number, bill: any) => acc + (bill.amount - bill.paidAmount), 0) || 0)}
                                        </h3>
                                    </div>
                                </div>

                                {(() => {
                                    const unpaidCount = financeData?.bills?.filter((b: any) => b.status !== 'PAID').length || 0;
                                    if (unpaidCount > 0) {
                                        return (
                                            <div className="mt-5 bg-[#e05616]/60 rounded-[1.2rem] py-3.5 px-4 flex items-center gap-2.5 border border-[#e05616]/50 backdrop-blur-sm shadow-inner">
                                                <AlertCircle className="w-4 h-4 text-white shrink-0" />
                                                <p className="text-white font-black text-xs tracking-wide">{unpaidCount} tagihan belum dibayar</p>
                                            </div>
                                        );
                                    }
                                    return (
                                        <div className="mt-5 bg-emerald-500/40 rounded-[1.2rem] py-3.5 px-4 flex items-center gap-2.5 border border-emerald-400/50 backdrop-blur-sm shadow-inner">
                                            <CheckCircle className="w-4 h-4 text-white shrink-0" />
                                            <p className="text-white font-black text-xs tracking-wide">Semua tagihan lunas</p>
                                        </div>
                                    );
                                })()}
                            </div>
                        </div>

                        {/* Content Body */}
                        <div className="flex-1 px-3 py-8 space-y-8 pb-32">
                            {loading && <p className="text-center py-8 text-sm font-bold text-slate-400 animate-pulse">Memuat data tagihan...</p>}

                            {/* SPP Bulanan Section */}
                            {(() => {
                                const sppBills = financeData?.bills?.filter((b: any) => b.type === 'SPP') || [];
                                if (sppBills.length === 0 && !loading) return null;

                                return (
                                    <div className="space-y-4">
                                        <h2 className="font-black text-slate-800 text-[17px] tracking-tight px-1">SPP Bulanan</h2>
                                        <div className="space-y-3">
                                            {sppBills.map((bill: any) => {
                                                const isUnpaid = bill.status !== 'PAID';
                                                const pendingVerif = financeData?.transactions?.some(t => t.billId === bill.id && t.status === 'PENDING');

                                                return (
                                                    <div key={bill.id} className="bg-white rounded-[1.5rem] p-4 flex flex-col shadow-sm border border-[#f3f4f6] transition-all">
                                                        <div className="flex justify-between items-start">
                                                            <div className="flex gap-4">
                                                                <div className={cn(
                                                                    "w-11 h-11 rounded-full flex items-center justify-center shrink-0 border",
                                                                    isUnpaid ? "bg-orange-50/50 text-[#ff8400] border-orange-100" : "bg-emerald-50/50 text-emerald-500 border-emerald-100"
                                                                )}>
                                                                    {isUnpaid ? <Clock className="w-5 h-5" /> : <CheckCircle className="w-5 h-5" />}
                                                                </div>
                                                                <div className="pt-0.5">
                                                                    <p className="font-black text-slate-700 text-sm tracking-tight leading-tight">{bill.title}</p>
                                                                    <p className="text-[11px] font-bold text-slate-400 mt-1">
                                                                        {isUnpaid ? `Jatuh tempo: ${formatDate(bill.dueDate)}` : `Dibayar: ${formatDate(bill.updatedAt || bill.dueDate)}`}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                            <div className="flex flex-col items-end pt-1">
                                                                <p className="font-black text-slate-800 text-[15px] leading-tight">{formatRupiah(bill.amount)}</p>
                                                                {isUnpaid ? (
                                                                    <span className="text-[9px] font-black text-[#ff8400] mt-1.5 leading-none">Belum Bayar</span>
                                                                ) : (
                                                                    <span className="text-[9px] font-black text-emerald-500 uppercase tracking-wider bg-emerald-50 px-2 py-1 rounded-full mt-1 border border-emerald-100/50 leading-none">Lunas</span>
                                                                )}
                                                            </div>
                                                        </div>

                                                        {isUnpaid && (
                                                            <div className="mt-4">
                                                                {pendingVerif ? (
                                                                    <div className="w-full py-3 rounded-xl bg-orange-50 flex items-center justify-center gap-2 border border-orange-100/50">
                                                                        <Clock className="w-4 h-4 text-orange-400 animate-pulse" />
                                                                        <p className="text-orange-600 font-bold text-xs uppercase tracking-wider">Menunggu Verifikasi</p>
                                                                    </div>
                                                                ) : (
                                                                    <button
                                                                        onClick={() => {
                                                                            setSelectedBillForPay(bill);
                                                                            setPayAmount((bill.amount - bill.paidAmount).toString());
                                                                            setIsPayModalOpen(true);
                                                                        }}
                                                                        className="w-full py-3 rounded-[1rem] bg-[#ff9d00] active:bg-[#e68d00] text-white font-black text-[13px] shadow-lg shadow-orange-500/20 transition-all active:scale-[0.98] border border-orange-400/50"
                                                                    >
                                                                        Bayar Sekarang
                                                                    </button>
                                                                )}
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                );
                            })()}

                            {/* Tagihan Lainnya Section */}
                            {(() => {
                                const otherBills = financeData?.bills?.filter((b: any) => b.type !== 'SPP') || [];
                                if (otherBills.length === 0 && !loading) return null;

                                return (
                                    <div className="space-y-4">
                                        <h2 className="font-black text-slate-800 text-[17px] tracking-tight px-1">Tagihan Lainnya</h2>
                                        <div className="space-y-3">
                                            {otherBills.map((bill: any) => {
                                                const isUnpaid = bill.status !== 'PAID';
                                                const pendingVerif = financeData?.transactions?.some(t => t.billId === bill.id && t.status === 'PENDING');

                                                return (
                                                    <div key={bill.id} className="bg-white rounded-[1.5rem] p-4 flex flex-col shadow-sm border border-[#f3f4f6] transition-all">
                                                        <div className="flex justify-between items-start">
                                                            <div className="flex gap-4">
                                                                <div className={cn(
                                                                    "w-11 h-11 rounded-full flex items-center justify-center shrink-0 border",
                                                                    isUnpaid ? "bg-orange-50/50 text-[#ff8400] border-orange-100" : "bg-emerald-50/50 text-emerald-500 border-emerald-100"
                                                                )}>
                                                                    {isUnpaid ? <Clock className="w-5 h-5" /> : <CheckCircle className="w-5 h-5" />}
                                                                </div>
                                                                <div className="pt-0.5">
                                                                    <p className="font-black text-slate-700 text-sm tracking-tight leading-tight">{bill.title}</p>
                                                                    <p className="text-[11px] font-bold text-slate-400 mt-1">
                                                                        {isUnpaid ? `Jatuh tempo: ${formatDate(bill.dueDate)}` : `Dibayar: ${formatDate(bill.updatedAt || bill.dueDate)}`}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                            <div className="flex flex-col items-end pt-1">
                                                                <p className="font-black text-slate-800 text-[15px] leading-tight">{formatRupiah(bill.amount)}</p>
                                                                {isUnpaid ? (
                                                                    <span className="text-[9px] font-black text-[#ff8400] mt-1.5 leading-none">Belum Bayar</span>
                                                                ) : (
                                                                    <span className="text-[9px] font-black text-emerald-500 uppercase tracking-wider bg-emerald-50 px-2 py-1 rounded-full mt-1 border border-emerald-100/50 leading-none">Lunas</span>
                                                                )}
                                                            </div>
                                                        </div>

                                                        {isUnpaid && (
                                                            <div className="mt-4">
                                                                {pendingVerif ? (
                                                                    <div className="w-full py-3 rounded-xl bg-orange-50 flex items-center justify-center gap-2 border border-orange-100/50">
                                                                        <Clock className="w-4 h-4 text-orange-400 animate-pulse" />
                                                                        <p className="text-orange-600 font-bold text-xs uppercase tracking-wider">Menunggu Verifikasi</p>
                                                                    </div>
                                                                ) : (
                                                                    <button
                                                                        onClick={() => {
                                                                            setSelectedBillForPay(bill);
                                                                            setPayAmount((bill.amount - bill.paidAmount).toString());
                                                                            setIsPayModalOpen(true);
                                                                        }}
                                                                        className="w-full py-3 rounded-[1rem] bg-[#ff9d00] active:bg-[#e68d00] text-white font-black text-[13px] shadow-lg shadow-orange-500/20 transition-all active:scale-[0.98] border border-orange-400/50"
                                                                    >
                                                                        Bayar Sekarang
                                                                    </button>
                                                                )}
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                );
                            })()}

                            {/* Empty State when completely paid everything */}
                            {(!financeData?.bills || financeData.bills.length === 0) && !loading && (
                                <div className="bg-white rounded-[1.5rem] p-10 flex flex-col items-center justify-center text-center shadow-sm border border-[#f3f4f6]">
                                    <div className="w-16 h-16 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mb-4">
                                        <CheckCircle className="w-8 h-8" />
                                    </div>
                                    <p className="text-slate-800 font-black text-base">Tidak ada tagihan</p>
                                    <p className="text-slate-400 text-xs font-bold mt-1.5 max-w-[200px]">Semua tagihan & administrasi Anda telah lunas!</p>
                                </div>
                            )}

                        </div>
                    </div>
                )}


                {activeTab === 'savings' && (
                    <div className="flex flex-col min-h-screen bg-[#f8fafc] w-full relative z-20">
                        {/* Dompet Siswa View (Wallet) */}
                        {savingsView === 'wallet' && (
                            <div className="flex flex-col flex-1 bg-[#f8fafc]">
                                {/* Emerald Header */}
                                <div className="bg-[#059669] pt-12 pb-10 px-4 rounded-b-[50px] shadow-lg relative overflow-hidden">
                                    <div className="flex items-center gap-4 relative z-10 mb-8 px-1">
                                        <button
                                            onClick={() => setActiveTab('home')}
                                            className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-white active:scale-90 transition-all backdrop-blur-md"
                                        >
                                            <ArrowLeft className="w-5 h-5" />
                                        </button>
                                        <h1 className="text-white font-black text-xl tracking-tight">Dompet Siswa</h1>
                                    </div>

                                    {/* Main Balance Card */}
                                    <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-[2.5rem] p-5 relative z-10 mx-1">
                                        <div className="flex items-center justify-between mb-4 px-1">
                                            <div className="flex items-center gap-3">
                                                <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center text-white">
                                                    <Wallet className="w-5 h-5" />
                                                </div>
                                                <p className="text-white/90 text-sm font-bold tracking-tight">Saldo Dompet</p>
                                            </div>
                                            <button className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-white/70 hover:text-white transition-all">
                                                <Eye className="w-4 h-4" />
                                            </button>
                                        </div>

                                        <h3 className="text-4xl font-black text-white tracking-tight mb-8 px-1 leading-none">
                                            {formatRupiah((financeData as any)?.savingsBalance || 0)}
                                        </h3>

                                        <div className="grid grid-cols-2 gap-3">
                                            <Button
                                                onClick={() => {
                                                    setDepositCategory('DEPOSIT');
                                                    setIsDepositModalOpen(true);
                                                }}
                                                className="bg-white hover:bg-slate-50 text-[#059669] font-black py-4 rounded-xl shadow-lg border-none active:scale-95 transition-all text-xs uppercase tracking-widest flex items-center justify-center gap-2"
                                            >
                                                Top Up
                                            </Button>
                                            <Button
                                                onClick={() => setIsTransferModalOpen(true)}
                                                variant="outline"
                                                className="bg-white/10 hover:bg-white/20 text-white font-black py-4 rounded-xl shadow-sm border border-white/20 active:scale-95 transition-all text-xs uppercase tracking-widest flex items-center justify-center gap-2"
                                            >
                                                Transfer
                                            </Button>
                                            <Button
                                                onClick={() => setIsZiswafModalOpen(true)}
                                                variant="outline"
                                                className="col-span-2 bg-[#10b981]/20 hover:bg-[#10b981]/30 text-[#ecfdf5] font-black py-4 rounded-xl shadow-sm border border-[#10b981]/40 active:scale-95 transition-all text-xs uppercase tracking-widest flex items-center justify-center gap-2"
                                            >
                                                <HeartHandshake className="w-5 h-5" /> Setor ZISWAF
                                            </Button>
                                        </div>
                                    </div>
                                </div>

                                {/* Content Area for Wallet */}
                                <div className="px-3 -mt-8 space-y-8 pb-32">
                                    <div className="grid grid-cols-2 gap-3 relative z-20">
                                        <div className="bg-white rounded-3xl p-4 shadow-xl shadow-emerald-900/5 flex flex-col gap-3 group hover:shadow-md transition-all">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-xl bg-[#ecfdf5] flex items-center justify-center text-[#10b981]">
                                                    <ArrowDownLeft className="w-5 h-5" />
                                                </div>
                                                <p className="text-slate-400 text-[11px] font-black uppercase tracking-widest leading-none">Pemasukan</p>
                                            </div>
                                            <div>
                                                <p className="text-lg font-black text-slate-800 tracking-tight leading-none mb-1">
                                                    {formatRupiah(financeData?.transactions?.filter(t => t.type === 'IN' && isSameMonth(new Date(t.date), new Date())).reduce((acc, t) => acc + t.amount, 0) || 0)}
                                                </p>
                                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Bulan ini</p>
                                            </div>
                                        </div>

                                        <div className="bg-white rounded-3xl p-4 shadow-xl shadow-emerald-900/5 flex flex-col gap-3 group hover:shadow-md transition-all">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-xl bg-[#fff1f2] flex items-center justify-center text-[#f43f5e]">
                                                    <ArrowUpRight className="w-5 h-5" />
                                                </div>
                                                <p className="text-slate-400 text-[11px] font-black uppercase tracking-[0.1em] leading-none">Pengeluaran</p>
                                            </div>
                                            <div>
                                                <p className="text-lg font-black text-slate-800 tracking-tight leading-none mb-1">
                                                    {formatRupiah(financeData?.transactions?.filter(t => t.type === 'OUT' && isSameMonth(new Date(t.date), new Date())).reduce((acc, t) => acc + t.amount, 0) || 0)}
                                                </p>
                                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Bulan ini</p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* History List for Wallet */}
                                    <div className="space-y-5">
                                        <h3 className="text-slate-800 font-black text-base tracking-tight mb-4 px-1">Transaksi Terakhir</h3>
                                        <div className="space-y-3">
                                            {financeData?.transactions?.filter(t => ["DEPOSIT", "WITHDRAWAL"].includes(t.category) || t.paymentMethod === 'SAVINGS' || t.paymentMethod === 'DEPOSIT').length === 0 ? (
                                                <div className="bg-white border border-gray-100 rounded-3xl p-12 text-center shadow-sm">
                                                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                                                        <History className="w-8 h-8 text-slate-200" />
                                                    </div>
                                                    <p className="text-slate-400 text-sm font-bold">Belum ada riwayat transaksi.</p>
                                                </div>
                                            ) : (
                                                financeData?.transactions?.filter(t => ["DEPOSIT", "WITHDRAWAL"].includes(t.category) || t.paymentMethod === 'SAVINGS' || t.paymentMethod === 'DEPOSIT').map(tx => {
                                                    const isIncrement = tx.type === 'IN';
                                                    return (
                                                        <div key={tx.id} className="bg-white rounded-3xl p-3.5 flex items-center justify-between group active:scale-[0.98] transition-all shadow-xl shadow-emerald-900/5">
                                                            <div className="flex items-center gap-4">
                                                                <div className={`h-11 w-11 rounded-full flex items-center justify-center ${isIncrement ? 'bg-[#ecfdf5] text-[#10b981]' : 'bg-[#fff1f2] text-[#f43f5e]'}`}>
                                                                    {isIncrement ? <ArrowDownLeft className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
                                                                </div>
                                                                <div>
                                                                    <p className="font-black text-[13px] text-slate-800 leading-tight mb-1">{tx.description || (tx.category === 'DEPOSIT' ? "Setoran Dompet" : "Penarikan Dompet")}</p>
                                                                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest flex items-center gap-1.5 leading-none">
                                                                        {format(new Date(tx.date), "dd MMM yyyy • HH:mm", { locale: id })}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                            <div className="text-right">
                                                                <p className={`font-black text-sm whitespace-nowrap ${isIncrement ? 'text-[#10b981]' : 'text-[#f43f5e]'}`}>
                                                                    {isIncrement ? '+' : '-'} {formatRupiah(tx.amount)}
                                                                </p>
                                                                {tx.status === 'PENDING' && <span className="text-[7px] font-black text-amber-500 bg-amber-50 px-1 py-0.5 rounded-full uppercase italic border border-amber-100">Pending</span>}
                                                            </div>
                                                        </div>
                                                    );
                                                })
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Tabungan Murni View (Savings) */}
                        {savingsView === 'savings' && (
                            <div className="flex flex-col flex-1 bg-[#fdf2ff]">
                                {/* Magenta/Purple Header */}
                                <div className="bg-gradient-to-br from-[#d946ef] via-[#c026d3] to-[#9333ea] pt-12 pb-10 px-4 rounded-b-[50px] shadow-lg relative overflow-hidden">
                                    <div className="flex items-center gap-4 relative z-10 mb-8 px-1">
                                        <button
                                            onClick={() => setActiveTab('home')}
                                            className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-white active:scale-90 transition-all backdrop-blur-md"
                                        >
                                            <ArrowLeft className="w-5 h-5" />
                                        </button>
                                        <h1 className="text-white font-black text-xl tracking-tight">Tabungan Murni</h1>
                                    </div>

                                    {/* Piggy Card */}
                                    <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-[2.5rem] p-6 relative z-10 mx-1">
                                        <div className="flex items-center gap-3 mb-5 px-1">
                                            <div className="w-10 h-10 rounded-2xl bg-white/20 flex items-center justify-center text-white">
                                                <PiggyBank className="w-6 h-6" />
                                            </div>
                                            <p className="text-white/90 text-sm font-bold tracking-tight">Total Tabungan</p>
                                        </div>

                                        <h3 className="text-4xl font-black text-white tracking-tighter mb-6 px-1 leading-none">
                                            {formatRupiah((financeData as any)?.pureSavingsBalance || 0)}
                                        </h3>

                                        <div className="mb-4"></div>

                                        <div className="grid grid-cols-2 gap-4">
                                            <Button
                                                onClick={() => {
                                                    setDepositCategory('PURE_SAVINGS');
                                                    setIsDepositModalOpen(true);
                                                }}
                                                className="bg-white hover:bg-slate-50 text-[#9333ea] font-black py-4 rounded-xl shadow-lg border-none active:scale-95 transition-all text-xs uppercase tracking-widest flex items-center justify-center gap-2"
                                            >
                                                Setor
                                            </Button>
                                            <Button
                                                variant="outline"
                                                onClick={() => setIsWithdrawalModalOpen(true)}
                                                className="bg-white/10 hover:bg-white/20 text-white font-black py-4 rounded-xl shadow-sm border border-white/20 active:scale-95 transition-all text-xs uppercase tracking-widest flex items-center justify-center gap-2"
                                            >
                                                Tarik
                                            </Button>
                                        </div>
                                    </div>
                                </div>

                                {/* Content Area for Savings */}
                                <div className="px-4 -mt-8 space-y-8 pb-32">
                                    <div className="grid grid-cols-1 gap-3 relative z-20">
                                        <div className="bg-white rounded-3xl p-5 shadow-xl shadow-purple-900/5 flex flex-col gap-3 group hover:shadow-md transition-all">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-xl bg-[#fae8ff] flex items-center justify-center text-[#d946ef]">
                                                    <ArrowDownLeft className="w-5 h-5" />
                                                </div>
                                                <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest leading-none">Pemasukan Bulan Ini</p>
                                            </div>
                                            <p className="text-xl font-black text-slate-800 tracking-tight leading-none mb-1">
                                                {formatRupiah(financeData?.pureSavingsTransactions?.filter((t: any) => t.type === 'DEPOSIT' && isSameMonth(new Date(t.date), new Date())).reduce((acc: any, t: any) => acc + t.amount, 0) || 0)}
                                            </p>
                                        </div>
                                    </div>

                                    {/* History for Pure Savings */}
                                    <div className="space-y-5 px-1">
                                        <h3 className="text-slate-800 font-black text-base tracking-tight mb-4">Riwayat Tabungan</h3>
                                        <div className="space-y-3">
                                            {pureSavingsHistory.length === 0 ? (
                                                <div className="bg-white border border-gray-100 rounded-3xl p-12 text-center shadow-sm">
                                                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                                                        <PiggyBank className="w-8 h-8 text-slate-200" />
                                                    </div>
                                                    <p className="text-slate-400 text-sm font-bold">Belum ada riwayat tabungan.</p>
                                                </div>
                                            ) : (
                                                pureSavingsHistory.map((tx: any) => {
                                                    const isIncrement = tx.type === 'DEPOSIT';
                                                    const isPending = (tx as any).isPending;
                                                    const isFailed = (tx as any).status === 'FAILED';
                                                    return (
                                                        <div key={tx.id} className="bg-white rounded-3xl p-3.5 flex items-center justify-between group active:scale-[0.98] transition-all shadow-xl shadow-purple-900/5">
                                                            <div className="flex items-center gap-4">
                                                                <div className={`h-11 w-11 rounded-full flex items-center justify-center ${isIncrement ? 'bg-[#ecfdf5] text-[#10b981]' : 'bg-[#fff1f2] text-[#f43f5e]'}`}>
                                                                    {isIncrement ? <ArrowDownLeft className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
                                                                </div>
                                                                <div>
                                                                    <p className="font-black text-[13px] text-slate-800 leading-tight mb-0.5">{tx.description || (isIncrement ? "Setor Tabungan" : "Tarik Tabungan")}</p>
                                                                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest flex items-center gap-1.5 leading-none">
                                                                        {format(new Date(tx.date), "dd MMM yyyy", { locale: id })}
                                                                        {isPending && <span className="bg-amber-50 text-amber-500 px-1 py-0.5 rounded text-[7px] border border-amber-100 font-black tracking-normal">Verifikasi Admin</span>}
                                                                        {isFailed && <span className="bg-rose-50 text-rose-500 px-1 py-0.5 rounded text-[7px] border border-rose-100 font-black tracking-normal uppercase">Gagal</span>}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                            <p className={`font-black text-sm whitespace-nowrap ${isIncrement ? 'text-[#10b981]' : 'text-[#f43f5e]'}`}>
                                                                {isIncrement ? '+' : '-'} {formatRupiah(tx.amount)}
                                                            </p>
                                                        </div>
                                                    );
                                                })
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {activeTab === 'finance' && (
                    <div className="flex flex-col min-h-screen bg-[#f8fafc] w-full relative z-20">
                        {/* Teal Header Container */}
                        <div className="bg-gradient-to-br from-[#0d9488] via-[#0f766e] to-[#134e4a] pt-12 pb-10 px-4 rounded-b-[50px] shadow-lg relative overflow-hidden flex-shrink-0">
                            {/* Decorative background elements */}
                            <div className="absolute top-[-20%] right-[-10%] w-64 h-64 bg-white/10 rounded-full blur-3xl pointer-events-none"></div>

                            <div className="flex items-center gap-4 relative z-10 mb-8 px-1">
                                <button
                                    onClick={() => setActiveTab('home')}
                                    className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-white active:scale-90 transition-all backdrop-blur-md"
                                >
                                    <ArrowLeft className="w-5 h-5" />
                                </button>
                                <h1 className="text-white font-black text-xl tracking-tight">Riwayat Keuangan</h1>
                            </div>

                            {/* Summary Cards Inside Header */}
                            <div className="grid grid-cols-2 gap-3 relative z-10 mx-1">
                                <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-[1.8rem] p-4 flex flex-col gap-2 shadow-inner">
                                    <div className="flex items-center gap-2">
                                        <div className="w-7 h-7 rounded-lg bg-emerald-500/30 flex items-center justify-center text-emerald-400">
                                            <ArrowDownLeft className="w-4 h-4" />
                                        </div>
                                        <span className="text-white/60 text-[9px] font-black uppercase tracking-widest leading-none">Pemasukan</span>
                                    </div>
                                    <p className="text-white font-black text-lg tracking-tight leading-none truncate">
                                        {formatRupiah(combinedTransactions.filter(t => t.type === 'IN').reduce((acc, t) => acc + t.amount, 0))}
                                    </p>
                                </div>

                                <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-[1.8rem] p-4 flex flex-col gap-2 shadow-inner">
                                    <div className="flex items-center gap-2">
                                        <div className="w-7 h-7 rounded-lg bg-rose-500/30 flex items-center justify-center text-rose-400">
                                            <ArrowUpRight className="w-4 h-4" />
                                        </div>
                                        <span className="text-white/60 text-[9px] font-black uppercase tracking-widest leading-none">Pengeluaran</span>
                                    </div>
                                    <p className="text-white font-black text-lg tracking-tight leading-none truncate">
                                        {formatRupiah(combinedTransactions.filter(t => t.type === 'OUT').reduce((acc, t) => acc + t.amount, 0))}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Content Body */}
                        <div className="flex-1 px-3 py-6 pb-32 space-y-6">
                            {/* Filter Pills */}
                            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide px-1">
                                <Search className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
                                {[
                                    { label: 'Semua', id: 'history' },
                                    { label: 'Pemasukan', id: 'deposit' },
                                    { label: 'Pengeluaran', id: 'savings' }
                                ].map((tab) => (
                                    <button
                                        key={tab.id}
                                        onClick={() => setFinanceView(tab.id as any)}
                                        className={cn(
                                            "px-6 py-2.5 rounded-full text-[11px] font-black transition-all whitespace-nowrap border",
                                            financeView === tab.id
                                                ? "bg-teal-600 text-white border-teal-600 shadow-md shadow-teal-900/10"
                                                : "bg-white text-slate-500 border-slate-100 hover:bg-slate-50"
                                        )}
                                    >
                                        {tab.label}
                                    </button>
                                ))}
                            </div>

                            <div className="space-y-3">
                                {loading ? (
                                    <div className="py-20 text-center">
                                        <RefreshCcw className="w-10 h-10 text-teal-500/20 animate-spin mx-auto mb-4" />
                                        <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">Memuat Transaksi...</p>
                                    </div>
                                ) : (() => {
                                    const filtered = combinedTransactions.filter(t => {
                                        if (financeView === 'deposit') return t.type === 'IN';
                                        if (financeView === 'savings') return t.type === 'OUT';
                                        return true;
                                    });

                                    if (filtered.length === 0) {
                                        return (
                                            <div className="bg-white rounded-[1.5rem] p-12 flex flex-col items-center justify-center text-center shadow-sm border border-[#f3f4f6] mx-1">
                                                <div className="w-16 h-16 bg-teal-50 text-teal-500 rounded-full flex items-center justify-center mb-4">
                                                    <TrendingUp className="w-8 h-8 opacity-20" />
                                                </div>
                                                <p className="text-slate-800 font-black text-base">Belum ada riwayat</p>
                                                <p className="text-slate-400 text-[11px] font-bold mt-2 uppercase tracking-wide">Data transaksi tidak ditemukan</p>
                                            </div>
                                        );
                                    }

                                    return filtered.map((tx: any) => {
                                        const isIncome = tx.type === 'IN';
                                        return (
                                            <div key={tx.id} className="bg-white rounded-[1.5rem] p-4 flex items-center justify-between shadow-sm border border-slate-50 transition-all active:scale-[0.98] group overflow-hidden relative">
                                                <div className="flex items-center gap-4">
                                                    <div className={cn(
                                                        "w-12 h-12 rounded-full flex items-center justify-center shrink-0 border",
                                                        isIncome ? "bg-emerald-50 text-emerald-500 border-emerald-100" : "bg-rose-50 text-rose-500 border-rose-100"
                                                    )}>
                                                        {isIncome ? <ArrowDownLeft className="w-6 h-6" /> : <ArrowUpRight className="w-6 h-6" />}
                                                    </div>
                                                    <div>
                                                        <p className="font-black text-slate-800 text-[14px] leading-tight mb-1">{tx.description || tx.displayCategory}</p>
                                                        <div className="flex items-center gap-2">
                                                            <span className={cn(
                                                                "text-[8px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md",
                                                                tx.isPureSavings ? "bg-indigo-50 text-indigo-500" : "bg-slate-100 text-slate-500"
                                                            )}>
                                                                {tx.isPureSavings ? "Tabungan" : "Dompet"}
                                                            </span>
                                                            <span className="text-[10px] font-bold text-slate-400">
                                                                {format(new Date(tx.date), "dd MMM yyyy", { locale: id })}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <p className={cn(
                                                        "font-black text-sm whitespace-nowrap",
                                                        isIncome ? 'text-emerald-600' : 'text-rose-600'
                                                    )}>
                                                        {isIncome ? '+ ' : '- '}{formatRupiah(tx.amount)}
                                                    </p>
                                                    {tx.status === 'PENDING' && (
                                                        <span className="text-[7px] font-black text-amber-500 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-100 mt-1 inline-block">Menunggu Verifikasi Admin</span>
                                                    )}
                                                    {tx.status === 'FAILED' && (
                                                        <span className="text-[7px] font-black text-rose-500 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-100 mt-1 inline-block">Gagal / Ditolak</span>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    });
                                })()}
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'store' && (
                    <div className="flex flex-col min-h-screen bg-[#f8fafc] w-full relative z-20">
                        {/* Indigo Header Container */}
                        <div className="bg-gradient-to-br from-[#4f46e5] via-[#6366f1] to-[#818cf8] pt-12 pb-10 px-4 rounded-b-[50px] shadow-lg relative overflow-hidden flex-shrink-0">
                            <div className="absolute top-[-20%] right-[-10%] w-64 h-64 bg-white/10 rounded-full blur-3xl pointer-events-none"></div>

                            <div className="flex justify-between items-center relative z-10 mb-8 px-1">
                                <div className="flex items-center gap-4">
                                    <button
                                        onClick={() => setActiveTab('home')}
                                        className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-white active:scale-90 transition-all backdrop-blur-md"
                                    >
                                        <ArrowLeft className="w-5 h-5" />
                                    </button>
                                    <h1 className="text-white font-black text-xl tracking-tight">Toko Sekolah</h1>
                                </div>
                                <Badge className="bg-white/20 text-white font-black border-white/20 border-none px-3 py-1 rounded-full text-[10px] uppercase tracking-widest">{products.length} Item</Badge>
                            </div>

                            <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-[2rem] p-5 relative z-10 mx-1 flex items-center gap-4 overflow-hidden group">
                                <div className="w-12 h-12 rounded-[1.2rem] bg-white/20 flex items-center justify-center text-white shadow-inner border border-white/10 shrink-0">
                                    <ShoppingBag className="w-6 h-6" />
                                </div>
                                <div className="flex-1">
                                    <p className="text-white/80 text-[10px] font-black tracking-widest uppercase mb-0.5">Penawaran Menarik</p>
                                    <h3 className="text-sm font-black text-white leading-tight">Dapatkan perlengkapan sekolah original hanya di sini!</h3>
                                </div>
                            </div>
                        </div>

                        {/* Content Body */}
                        <div className="flex-1 px-3 py-8 pb-32 space-y-6">
                            <div className="grid grid-cols-2 gap-4">
                                {products.map(product => (
                                    <div key={product.id} className="bg-white rounded-[1.5rem] overflow-hidden flex flex-col relative shadow-sm border border-[#f3f4f6] transition-all hover:shadow-md active:scale-[0.98]">
                                        <div className="aspect-[4/3] bg-indigo-50/30 flex items-center justify-center relative">
                                            <ShoppingBag className="w-10 h-10 text-indigo-500/20" />
                                            {product.stock <= 5 && product.stock > 0 && (
                                                <Badge className="absolute top-2 right-2 bg-rose-500/90 text-white border-none font-black backdrop-blur-sm text-[8px] px-1.5 py-0.5">Sisa {product.stock}</Badge>
                                            )}
                                            {product.stock <= 0 && (
                                                <Badge className="absolute top-2 right-2 bg-slate-400 text-white border-none font-black backdrop-blur-sm text-[8px] px-1.5 py-0.5">Habis</Badge>
                                            )}
                                        </div>
                                        <div className="p-3.5 flex-1 flex flex-col">
                                            <h4 className="font-black text-[13px] text-slate-800 line-clamp-2 leading-snug mb-1 tracking-tight">{product.name}</h4>
                                            <p className="text-[9px] uppercase font-bold tracking-[0.1em] text-indigo-500 mb-auto">{product.category}</p>
                                            <div className="mt-4 pt-3 border-t border-slate-50 flex items-center justify-between">
                                                <p className="font-black text-sm text-indigo-600">{formatRupiah(product.price)}</p>
                                                <button
                                                    className="h-8 w-8 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white shadow-md shadow-indigo-200 flex items-center justify-center disabled:opacity-30 disabled:shadow-none transition-all"
                                                    onClick={() => addToCart(product)}
                                                    disabled={product.stock <= 0}
                                                >
                                                    <Plus className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'profile' && (
                    <div className="flex flex-col min-h-screen bg-[#f8fafc] w-full relative z-20">
                        {/* Compact Indigo Header */}
                        <div className="bg-gradient-to-br from-[#4f46e5] via-[#6366f1] to-[#818cf8] pt-12 pb-12 px-4 rounded-b-[40px] shadow-lg relative overflow-hidden flex-shrink-0">
                            <div className="absolute top-[-20%] right-[-10%] w-64 h-64 bg-white/10 rounded-full blur-3xl pointer-events-none"></div>

                            <div className="flex justify-between items-center relative z-10 mb-8 px-1">
                                <div className="flex items-center gap-4">
                                    <button
                                        onClick={() => setActiveTab('home')}
                                        className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-white active:scale-90 transition-all backdrop-blur-md"
                                    >
                                        <ArrowLeft className="w-5 h-5" />
                                    </button>
                                    <h1 className="text-white font-black text-xl tracking-tight">Profil Siswa</h1>
                                </div>
                                <button
                                    onClick={() => setIsSettingsOpen(true)}
                                    className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-white backdrop-blur-md"
                                >
                                    <Settings className="w-5 h-5" />
                                </button>
                            </div>

                            {/* Profile Header Card */}
                            <div className="bg-white rounded-[2rem] p-5 pt-1 relative z-10 mx-1 shadow-xl shadow-indigo-900/10 border border-white/20 text-center">
                                <div className="relative -mt-10 mb-4 inline-block">
                                    <div className="h-24 w-24 rounded-full bg-white p-1 shadow-xl ring-4 ring-white/20 overflow-hidden relative">
                                        {profileForm.photo ? (
                                            <img src={profileForm.photo} className="h-full w-full rounded-full object-cover" alt="Profile" />
                                        ) : (
                                            <div className="h-full w-full rounded-full bg-indigo-100 flex items-center justify-center text-3xl font-black text-indigo-500">
                                                {initials}
                                            </div>
                                        )}
                                        {isEditingProfile && (
                                            <div className="absolute inset-0 bg-black/40 flex items-center justify-center cursor-pointer">
                                                <input type="file" id="p-up-fixed" className="hidden" accept="image/*" onChange={handleFileChange} />
                                                <label htmlFor="p-up-fixed" className="cursor-pointer"><Camera className="w-6 h-6 text-white" /></label>
                                            </div>
                                        )}
                                    </div>
                                    {isEditingProfile && (
                                        <label htmlFor="p-up-fixed" className="absolute bottom-1 right-1 w-8 h-8 rounded-full bg-indigo-600 border-4 border-white flex items-center justify-center text-white shadow-xl cursor-pointer">
                                            <Camera className="w-4 h-4" />
                                        </label>
                                    )}
                                </div>
                                <h2 className="text-2xl font-black text-slate-800 tracking-tight mb-1">{profileForm.name}</h2>
                                <p className="text-slate-400 text-[10px] font-bold uppercase tracking-[0.2em] mb-4">Siswa {student.rombel?.name || '-'} • NIS {student.nis}</p>
                                <button
                                    onClick={() => setIsEditingProfile(!isEditingProfile)}
                                    className={cn(
                                        "w-full h-10 rounded-xl font-black text-xs flex items-center justify-center gap-2 transition-all",
                                        isEditingProfile ? "bg-rose-50 text-rose-600 border border-rose-100" : "bg-indigo-600 text-white shadow-md shadow-indigo-100"
                                    )}
                                >
                                    {isEditingProfile ? <X className="w-4 h-4" /> : <Edit3 className="w-4 h-4" />}
                                    {isEditingProfile ? 'Batal' : 'Edit Profil'}
                                </button>
                            </div>
                        </div>

                        {/* Content Body */}
                        <div className="flex-1 px-3 py-6 pb-32 space-y-6">
                            {/* Navigation Sub-Tabs */}
                            <div className="flex gap-1.5 bg-white p-1 rounded-2xl border border-slate-100 shadow-sm mx-1">
                                {['Detail', 'Tentang', 'Foto', 'Keluarga'].map((tab) => (
                                    <button
                                        key={tab}
                                        onClick={() => setProfileSubTab(tab)}
                                        className={cn(
                                            "flex-1 py-2.5 rounded-xl text-[10px] font-black tracking-wider uppercase transition-all",
                                            profileSubTab === tab ? "bg-indigo-600 text-white shadow-md shadow-indigo-100" : "text-slate-400"
                                        )}
                                    >
                                        {tab}
                                    </button>
                                ))}
                            </div>

                            {!isEditingProfile ? (
                                <div className="space-y-5 animate-in fade-in slide-in-from-bottom-4 duration-500">
                                    {profileSubTab === 'Detail' && (
                                        <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-slate-100 mx-1 space-y-6">
                                            <div className="flex items-start gap-4">
                                                <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center shrink-0 text-indigo-500">
                                                    <Heart className="w-5 h-5" />
                                                </div>
                                                <div>
                                                    <p className="text-slate-400 text-[9px] font-black uppercase tracking-widest mb-0.5">Agama</p>
                                                    <p className="text-slate-800 font-bold text-sm">{profileForm.religion || 'Belum diisi'}</p>
                                                </div>
                                            </div>
                                            <div className="flex items-start gap-4">
                                                <div className="w-10 h-10 rounded-xl bg-cyan-50 flex items-center justify-center shrink-0 text-cyan-500">
                                                    <MapPin className="w-5 h-5" />
                                                </div>
                                                <div>
                                                    <p className="text-slate-400 text-[9px] font-black uppercase tracking-widest mb-0.5">Kelahiran</p>
                                                    <p className="text-slate-800 font-bold text-sm">
                                                        {profileForm.pob ? `${profileForm.pob}, ` : ''}
                                                        {profileForm.dob ? format(new Date(profileForm.dob), "dd MMM yyyy", { locale: id }) : '-'}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex items-start gap-4">
                                                <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center shrink-0 text-purple-500">
                                                    <Home className="w-5 h-5" />
                                                </div>
                                                <div>
                                                    <p className="text-slate-400 text-[9px] font-black uppercase tracking-widest mb-0.5">Alamat</p>
                                                    <p className="text-slate-800 font-bold text-sm leading-relaxed">{profileForm.address || 'Alamat belum diatur'}</p>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {profileSubTab === 'Tentang' && (
                                        <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-slate-100 mx-1 space-y-6">
                                            <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100 italic text-slate-600 text-xs leading-relaxed">
                                                "{profileForm.bio || "Belum ada biografi"}"
                                            </div>
                                            <div className="flex items-center gap-4 text-left">
                                                <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-500"><Info className="w-5 h-5" /></div>
                                                <div>
                                                    <p className="text-slate-400 text-[9px] font-black uppercase tracking-widest leading-none">Status</p>
                                                    <p className="text-slate-800 font-bold text-sm">Siswa Aktif</p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-4 text-left">
                                                <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-500"><Share2 className="w-5 h-5" /></div>
                                                <div>
                                                    <p className="text-slate-400 text-[9px] font-black uppercase tracking-widest leading-none">Angkatan</p>
                                                    <p className="text-slate-800 font-bold text-sm">{student.academicYear.name}</p>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {profileSubTab === 'Foto' && (
                                        <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-slate-100 mx-1">
                                            <div className="flex items-center justify-between mb-6">
                                                <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest">Postingan</h3>
                                                <input type="file" id="a-up-fixed" className="hidden" accept="image/*" onChange={async (e) => {
                                                    const file = e.target.files?.[0]; if (!file) return;
                                                    const reader = new FileReader(); reader.onloadend = async () => {
                                                        const base64 = reader.result as string; toast.loading("Mengunggah...", { id: "p-up" });
                                                        const res = await uploadActivity(base64, "Foto Profil");
                                                        if (res.success && res.activity) { setActivities(prev => [res.activity, ...prev]); toast.success("Berhasil!", { id: "p-up" }); } else { toast.error("Gagal", { id: "p-up" }); }
                                                    }; reader.readAsDataURL(file);
                                                }} />
                                                <label htmlFor="a-up-fixed" className="w-9 h-9 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center cursor-pointer"><Plus className="w-5 h-5" /></label>
                                            </div>
                                            {activities.length === 0 ? (
                                                <div className="text-center py-8 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                                                    <ImageIcon className="w-10 h-10 text-slate-200 mx-auto mb-2" />
                                                    <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">Belum ada foto</p>
                                                </div>
                                            ) : (
                                                <div className="grid grid-cols-2 gap-3">
                                                    {activities.map(act => (
                                                        <div key={act.id} className="relative aspect-square rounded-2xl overflow-hidden shadow-sm group">
                                                            <img src={act.photoUrl || act.photo} className="w-full h-full object-cover" alt="Activity" />
                                                            <div className="absolute inset-0 bg-black/10 flex items-end p-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                                <span className="text-white text-[8px] font-black uppercase tracking-widest">{format(new Date(act.date), "dd MMM")}</span>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {profileSubTab === 'Keluarga' && (
                                        <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-slate-100 mx-1 space-y-4">
                                            <div className="flex items-center gap-4 p-4 bg-slate-50/50 rounded-2xl border border-slate-100">
                                                <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-slate-400 shadow-sm"><Users className="w-5 h-5" /></div>
                                                <div>
                                                    <p className="text-slate-400 text-[9px] font-black uppercase tracking-widest mb-0.5">Ayah</p>
                                                    <p className="text-slate-800 font-bold text-sm tracking-tight">{profileForm.fatherName || '-'}</p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-4 p-4 bg-slate-50/50 rounded-2xl border border-slate-100">
                                                <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-slate-400 shadow-sm"><Users className="w-5 h-5" /></div>
                                                <div>
                                                    <p className="text-slate-400 text-[9px] font-black uppercase tracking-widest mb-0.5">Ibu</p>
                                                    <p className="text-slate-800 font-bold text-sm tracking-tight">{profileForm.motherName || '-'}</p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-4 p-4 bg-slate-50/50 rounded-2xl border border-slate-100">
                                                <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-slate-400 shadow-sm"><Briefcase className="w-5 h-5" /></div>
                                                <div>
                                                    <p className="text-slate-400 text-[9px] font-black uppercase tracking-widest mb-0.5">Pekerjaan Wali</p>
                                                    <p className="text-slate-800 font-bold text-sm tracking-tight">{student.parentJob || '-'}</p>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-slate-100 mx-1 space-y-6">
                                    <div className="space-y-2">
                                        <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">Bio Singkat</label>
                                        <textarea className="w-full bg-slate-50 border border-slate-100 rounded-2xl p-4 text-sm font-bold text-slate-800 h-24 resize-none outline-none focus:ring-2 focus:ring-indigo-100" value={profileForm.bio} onChange={(e) => setProfileForm(prev => ({ ...prev, bio: e.target.value }))} />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">Alamat Tinggal</label>
                                        <textarea className="w-full bg-slate-50 border border-slate-100 rounded-2xl p-4 text-sm font-bold text-slate-800 h-24 resize-none outline-none focus:ring-2 focus:ring-indigo-100" value={profileForm.address} onChange={(e) => setProfileForm(prev => ({ ...prev, address: e.target.value }))} />
                                    </div>
                                    <Button className="w-full h-14 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black shadow-lg shadow-indigo-100" onClick={handleSaveProfile} disabled={loading}>
                                        {loading ? <RefreshCcw className="w-5 h-5 animate-spin mr-2" /> : <Save className="w-5 h-5 mr-2" />}
                                        Simpan Perubahan
                                    </Button>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* Cart Overlay for Store */}
            {
                activeTab === 'store' && cart.length > 0 && (
                    <div className="fixed bottom-24 left-0 right-0 bg-indigo-950/95 backdrop-blur-xl border-t border-white/10 rounded-t-[3rem] shadow-[0_-15px_50px_-15px_rgba(0,0,0,0.5)] p-6 z-40 mb-1 text-white">
                        <div className="flex items-center justify-between mb-4 px-2">
                            <h3 className="font-black text-lg">Keranjang <span className="text-indigo-400 text-sm bg-indigo-500/20 px-2 py-0.5 rounded-lg ml-1">{cart.length}</span></h3>
                            <p className="font-black text-xl text-white drop-shadow-md">{formatRupiah(cartTotal)}</p>
                        </div>
                        <div className="space-y-3 max-h-[200px] overflow-y-auto mb-6 px-2 custom-scrollbar">
                            {cart.map(item => (
                                <div key={item.productId} className="flex items-center justify-between bg-white/5 p-3 rounded-xl border border-white/5">
                                    <div className="text-sm">
                                        <p className="font-black text-white line-clamp-1 text-sm">{item.product.name}</p>
                                        <p className="text-xs text-white/50 font-medium mt-1 uppercase tracking-wider">{formatRupiah(item.product.price)} &times; {item.quantity}</p>
                                    </div>
                                    <div className="flex items-center gap-3 bg-white/10 rounded-full p-1 border border-white/10">
                                        <Button size="icon" variant="ghost" className="h-7 w-7 rounded-full text-white/70 hover:text-white hover:bg-white/20" onClick={() => removeFromCart(item.productId)}>
                                            <Minus className="w-3 h-3" />
                                        </Button>
                                        <span className="text-sm font-black w-4 text-center">{item.quantity}</span>
                                        <Button size="icon" variant="ghost" className="h-7 w-7 rounded-full text-white/70 hover:text-white hover:bg-white/20" onClick={() => addToCart(item.product)}>
                                            <Plus className="w-3 h-3" />
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="grid grid-cols-1 gap-3 px-2">
                            <Button
                                className="w-full h-14 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-black shadow-lg shadow-emerald-500/30 drop-shadow-md uppercase tracking-widest text-sm border border-emerald-400 gap-2"
                                onClick={() => handleCheckout('DEPOSIT')}
                                disabled={loading}
                            >
                                <Wallet className="w-5 h-5" /> Bayar Pakai Saldo
                            </Button>
                            <div className="grid grid-cols-2 gap-3">
                                <Button
                                    className="w-full h-12 rounded-xl bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 font-black border border-rose-500/30 uppercase tracking-widest text-[10px]"
                                    onClick={() => handleCheckout('INSTALLMENT')}
                                    disabled={loading}
                                >
                                    Hutang (Cicilan)
                                </Button>
                                <Button
                                    className="w-full h-12 rounded-xl bg-indigo-500/20 text-indigo-300 hover:bg-indigo-500/30 font-black border border-indigo-500/30 uppercase tracking-widest text-[10px]"
                                    onClick={() => handleCheckout('CASH')}
                                    disabled={loading}
                                >
                                    Bayar Tunai
                                </Button>
                            </div>
                        </div>
                    </div>
                )
            }

            {/* Bottom Nav 5 Buttons Layout */}
            <div className="fixed bottom-0 left-0 right-0 z-50 max-w-md mx-auto">
                <div className="bg-[#0f172a]/98 backdrop-blur-3xl border-t border-white/10 p-2 flex justify-between items-center relative h-[84px] pb-safe shadow-[0_-10px_40px_rgba(0,0,0,0.4)]">
                    <Button variant="ghost" className={`rounded-xl flex-1 h-12 p-0 flex flex-col items-center justify-center gap-1 transition-all active:scale-90 ${activeTab === 'home' ? 'text-white' : 'text-slate-500 hover:bg-white/5 hover:text-white/70'}`} onClick={() => setActiveTab('home')}>
                        <Home className={`${activeTab === 'home' ? 'fill-indigo-500 stroke-indigo-300 drop-shadow-lg h-6 w-6' : 'h-[22px] w-[22px]'}`} />
                        <span className={`text-[8px] font-black uppercase tracking-widest ${activeTab === 'home' ? 'text-indigo-400' : 'inline-block'}`}>Home</span>
                    </Button>

                    <Button variant="ghost" className={`rounded-xl flex-1 h-12 p-0 flex flex-col items-center justify-center gap-1 transition-all active:scale-90 ${activeTab === 'academic' ? 'text-white' : 'text-slate-500 hover:bg-white/5 hover:text-white/70'}`} onClick={() => setActiveTab('academic')}>
                        <BookOpen className={`${activeTab === 'academic' ? 'fill-cyan-500 stroke-cyan-300 drop-shadow-lg h-6 w-6' : 'h-[22px] w-[22px]'}`} />
                        <span className={`text-[8px] font-black uppercase tracking-widest ${activeTab === 'academic' ? 'text-cyan-400' : 'inline-block'}`}>Jadwal</span>
                    </Button>

                    {/* Center Action Button (Absen) */}
                    <div className="relative -top-6 flex-1 flex justify-center w-16 px-1">
                        <Button
                            className={`rounded-2xl h-[68px] w-[68px] p-0 shadow-[0_15px_35px_rgba(99,102,241,0.5)] border-4 border-[#0f172a] flex items-center justify-center transition-all active:scale-90 duration-300 hover:rotate-12 ${(holiday || schedule.length === 0 || isOutOfOperationalHours) ? 'bg-slate-500 opacity-50 cursor-not-allowed' : activeTab === 'absen' ? 'bg-indigo-500 ring-4 ring-indigo-500/20' : 'bg-gradient-to-br from-indigo-500 via-indigo-600 to-purple-700'}`}
                            onClick={handleNavAbsenClick}
                            disabled={!!holiday || schedule.length === 0 || isOutOfOperationalHours}
                        >
                            <Fingerprint className="h-9 w-9 text-white drop-shadow-lg" strokeWidth={1.5} />
                        </Button>
                    </div>

                    <Button variant="ghost" className={`rounded-xl flex-1 h-12 p-0 flex flex-col items-center justify-center gap-1 transition-all active:scale-90 ${activeTab === 'savings' ? 'text-white' : 'text-slate-500 hover:bg-white/5 hover:text-white/70'}`} onClick={() => setActiveTab('savings')}>
                        <Coins className={`${activeTab === 'savings' ? 'fill-emerald-500 stroke-emerald-300 drop-shadow-lg h-6 w-6' : 'h-[22px] w-[22px]'}`} />
                        <span className={`text-[8px] font-black uppercase tracking-widest ${activeTab === 'savings' ? 'text-emerald-400' : 'inline-block'}`}>Keuangan</span>
                    </Button>

                    <Button variant="ghost" className={`rounded-xl flex-1 h-12 p-0 flex flex-col items-center justify-center gap-1 transition-all active:scale-90 ${activeTab === 'profile' ? 'text-white' : 'text-slate-500 hover:bg-white/5 hover:text-white/70'}`} onClick={() => setActiveTab('profile')}>
                        <User className={`${activeTab === 'profile' ? 'fill-orange-500 stroke-orange-300 drop-shadow-lg h-6 w-6' : 'h-[22px] w-[22px]'}`} />
                        <span className={`text-[8px] font-black uppercase tracking-widest ${activeTab === 'profile' ? 'text-orange-400' : 'inline-block'}`}>Profil</span>
                    </Button>
                </div>
            </div>

            <CameraCapture
                isOpen={cameraState.isOpen}
                onClose={() => setCameraState(prev => ({ ...prev, isOpen: false }))}
                onCapture={onCameraCapture}
                title={cameraState.type === 'CHECKIN' ? 'Absen Masuk' : 'Absen Keluar'}
            />

            {/* Custom Settings Modal (Gear Icon) */}
            {
                isSettingsOpen && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center px-6">
                        <div className="absolute inset-0 bg-black/80 backdrop-blur-xl" onClick={() => setIsSettingsOpen(false)}></div>
                        <div className="relative bg-[#0f172a] border border-white/10 w-full max-w-sm rounded-[3rem] p-8 shadow-2xl animate-in fade-in zoom-in-95 duration-300">
                            <div className="flex items-center justify-between mb-8">
                                <h3 className="text-2xl font-black text-white">Pengaturan</h3>
                                <button onClick={() => setIsSettingsOpen(false)} className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-white/40">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <div className="space-y-8">
                                <div className="flex items-center justify-between">
                                    <div className="space-y-0.5">
                                        <p className="text-white font-bold">Publikasikan Profil</p>
                                        <p className="text-white/40 text-[10px] font-medium uppercase tracking-widest">Dapat dilihat oleh teman</p>
                                    </div>
                                    <button
                                        onClick={() => saveSettingsNow({ ...profileSettings, publishProfile: !profileSettings.publishProfile })}
                                        className="text-indigo-400"
                                    >
                                        {profileSettings.publishProfile ? <ToggleRight className="w-10 h-10" /> : <ToggleLeft className="w-10 h-10 text-white/20" />}
                                    </button>
                                </div>

                                <div className="flex items-center justify-between">
                                    <div className="space-y-0.5">
                                        <p className="text-white font-bold">Publish Aktivitas</p>
                                        <p className="text-white/40 text-[10px] font-medium uppercase tracking-widest">Share foto ke publik sekolah</p>
                                    </div>
                                    <button
                                        onClick={() => saveSettingsNow({ ...profileSettings, publishActivities: !profileSettings.publishActivities })}
                                        className="text-indigo-400"
                                    >
                                        {profileSettings.publishActivities ? <ToggleRight className="w-10 h-10" /> : <ToggleLeft className="w-10 h-10 text-white/20" />}
                                    </button>
                                </div>

                                <div className="flex items-center justify-between">
                                    <div className="space-y-0.5">
                                        <p className="text-white font-bold">Tampilkan Keluarga</p>
                                        <p className="text-white/40 text-[10px] font-medium uppercase tracking-widest">Sembunyikan info orang tua</p>
                                    </div>
                                    <button
                                        onClick={() => saveSettingsNow({ ...profileSettings, showFamily: !profileSettings.showFamily })}
                                        className="text-indigo-400"
                                    >
                                        {profileSettings.showFamily ? <ToggleRight className="w-10 h-10" /> : <ToggleLeft className="w-10 h-10 text-white/20" />}
                                    </button>
                                </div>

                                <div className="pt-4 space-y-3">
                                    <button className="w-full h-14 rounded-xl bg-white/5 border border-white/5 flex items-center px-6 gap-4 text-white/80 font-bold hover:bg-white/10 transition-all">
                                        <Info className="w-5 h-5" />
                                        Syarat & Ketentuan
                                    </button>
                                    <button className="w-full h-14 rounded-xl bg-rose-500/10 border border-rose-500/10 flex items-center px-6 gap-4 text-rose-400 font-bold hover:bg-rose-500/20 transition-all">
                                        <AlertCircle className="w-5 h-5" />
                                        Pusat Bantuan
                                    </button>
                                    <button
                                        onClick={() => signOut()}
                                        className="w-full h-14 rounded-xl bg-white/5 border border-white/10 flex items-center px-6 gap-4 text-white font-black hover:bg-white/10 transition-all mt-4"
                                    >
                                        <LogOut className="w-5 h-5 text-rose-500" />
                                        Keluar Aplikasi
                                    </button>
                                </div>
                            </div>

                            <div className="mt-10 text-center">
                                <p className="text-white/20 text-[10px] font-black uppercase tracking-[0.3em]">Build ID: SC-M-2026-X</p>
                            </div>
                        </div>
                    </div>
                )
            }

            {/* Custom Confirm Modal */}
            {
                confirmModal.isOpen && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center px-6">
                        <div className="absolute inset-0 bg-black/60 backdrop-blur-md" onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}></div>
                        <div className="relative bg-white/10 backdrop-blur-2xl border border-white/20 w-full max-w-sm rounded-[2.5rem] p-8 shadow-2xl animate-in zoom-in-95 duration-200">
                            <div className={`w-16 h-16 rounded-xl mb-6 mx-auto flex items-center justify-center ${confirmModal.type === 'danger' ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' : 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'}`}>
                                {confirmModal.type === 'danger' ? <AlertCircle className="w-8 h-8" /> : <Clock className="w-8 h-8" />}
                            </div>
                            <h3 className="text-xl font-black text-center text-white mb-2">{confirmModal.title}</h3>
                            <p className="text-white/60 text-center text-sm font-medium leading-relaxed mb-8">{confirmModal.message}</p>
                            <div className="grid grid-cols-2 gap-4">
                                <Button
                                    variant="ghost"
                                    className="h-12 rounded-xl bg-white/5 hover:bg-white/10 text-white font-bold border border-white/10"
                                    onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
                                >
                                    Batal
                                </Button>
                                <Button
                                    className={`h-12 rounded-xl font-black text-white shadow-lg ${confirmModal.type === 'danger' ? 'bg-rose-500 hover:bg-rose-600 shadow-rose-500/20 border border-rose-400' : 'bg-indigo-500 hover:bg-indigo-600 shadow-indigo-500/20 border border-indigo-400'}`}
                                    onClick={() => {
                                        confirmModal.onConfirm()
                                        setConfirmModal(prev => ({ ...prev, isOpen: false }))
                                    }}
                                >
                                    Ya, Lanjutkan
                                </Button>
                            </div>
                        </div>
                    </div>
                )
            }

            {/* Create Post FB-Style Modal */}
            {
                isPostModalOpen && (
                    <div className="fixed inset-0 z-[110] flex flex-col bg-white animate-in slide-in-from-bottom duration-300">
                        {/* Header */}
                        <div className="flex items-center justify-between p-4 border-b border-gray-200">
                            <div className="flex items-center gap-4">
                                <button onClick={() => setIsPostModalOpen(false)} className="text-gray-600 hover:bg-gray-100 p-2 rounded-full transition-colors">
                                    <X className="w-6 h-6" />
                                </button>
                                <h2 className="text-lg font-bold text-gray-900">Buat postingan</h2>
                            </div>
                            <button
                                onClick={handlePublishPost}
                                disabled={!postDraft.text && !postDraft.fileBase64}
                                className={`font-bold px-4 py-1.5 rounded-lg transition-colors ${postDraft.text || postDraft.fileBase64 ? 'bg-[#0866ff] text-white hover:bg-blue-600' : 'bg-gray-200 text-gray-400'}`}
                            >
                                Kirim
                            </button>
                        </div>

                        {/* User Info */}
                        <div className="p-4 flex items-center gap-3">
                            <div className="w-12 h-12 rounded-full overflow-hidden shrink-0 border border-gray-200">
                                {profileForm.photo ? <img src={profileForm.photo} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center font-bold text-gray-500 bg-gray-100 text-xl">{initials}</div>}
                            </div>
                            <div>
                                <p className="font-bold text-gray-900 leading-tight">{profileForm.name}</p>
                                <div className="flex items-center gap-1 bg-gray-200 px-2 py-1 rounded-[4px] mt-1 w-fit">
                                    <Globe className="w-3 h-3 text-gray-600" />
                                    <span className="text-[11px] font-bold text-gray-700">Publik</span>
                                </div>
                            </div>
                        </div>

                        {/* Text Area */}
                        <div className="flex-1 overflow-y-auto px-4 pb-4">
                            <textarea
                                className="w-full h-32 focus:outline-none resize-none text-xl text-gray-900 placeholder:text-gray-500 bg-transparent font-normal"
                                placeholder={`Apa yang Anda pikirkan, ${profileForm.name?.split(' ')[0]}?`}
                                value={postDraft.text}
                                onChange={(e) => setPostDraft(prev => ({ ...prev, text: e.target.value }))}
                            />

                            {postDraft.taggedFriends.length > 0 && (
                                <div className="text-sm text-blue-600 mb-2">
                                    <span className="text-gray-500">Bersama:</span> {postDraft.taggedFriends.map((f: any) => f.user.name).join(', ')}
                                </div>
                            )}

                            {postDraft.filePreview && (
                                <div className="relative mt-4 rounded-xl overflow-hidden border border-gray-200">
                                    <button onClick={() => setPostDraft(prev => ({ ...prev, fileBase64: '', filePreview: '' }))} className="absolute top-2 right-2 w-8 h-8 bg-gray-900/50 text-white rounded-full flex items-center justify-center hover:bg-gray-900/70 transition-colors backdrop-blur-sm z-10">
                                        <X className="w-5 h-5" />
                                    </button>
                                    <img src={postDraft.filePreview} className="w-full h-auto" />
                                </div>
                            )}

                            {postDraft.location && (
                                <div className="mt-4 flex items-center gap-2 text-[#0866ff] font-medium bg-blue-50 px-3 py-2 rounded-lg w-fit">
                                    <MapPin className="w-5 h-5" />
                                    <span>{postDraft.location}</span>
                                    <button onClick={() => setPostDraft(prev => ({ ...prev, location: '' }))} className="text-blue-400 hover:text-blue-600 ml-2">
                                        <X className="w-4 h-4" />
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Bottom Actions */}
                        <div className="p-4 border-t border-gray-200 bg-white shadow-[0_-5px_15px_-10px_rgba(0,0,0,0.1)]">
                            <div className="flex items-center justify-between border border-gray-300 rounded-lg p-3 shadow-sm hover:bg-gray-50 transition-colors">
                                <span className="font-semibold text-gray-800 text-sm">Tambahkan ke postingan Anda</span>
                                <div className="flex items-center gap-2">
                                    <label className="cursor-pointer text-emerald-500 hover:bg-emerald-100 p-2 rounded-full transition-colors flex items-center justify-center">
                                        <ImageIcon className="w-6 h-6" />
                                        <input type="file" accept="image/*" className="hidden" onChange={handlePostFileChange} />
                                    </label>
                                    <button onClick={() => setIsTagModalOpen(true)} className="text-blue-500 hover:bg-blue-100 p-2 rounded-full transition-colors flex items-center justify-center">
                                        <User className="w-6 h-6 fill-current" />
                                    </button>
                                    <button className="text-rose-500 hover:bg-rose-100 p-2 rounded-full transition-colors flex items-center justify-center" onClick={() => {
                                        const loc = prompt("Tambahkan lokasi:", postDraft.location);
                                        if (loc !== null) setPostDraft(prev => ({ ...prev, location: loc }));
                                    }}>
                                        <MapPin className="w-6 h-6 fill-rose-500" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )
            }

            {/* Tag Friends Modal */}
            {isTagModalOpen && (
                <div className="fixed inset-0 z-[120] flex flex-col bg-white animate-in slide-in-from-bottom duration-300">
                    <div className="flex items-center justify-between p-4 border-b border-gray-200 shadow-sm">
                        <div className="flex items-center gap-4">
                            <button onClick={() => setIsTagModalOpen(false)} className="text-gray-600 hover:bg-gray-100 p-2 rounded-full transition-colors">
                                <ChevronLeft className="w-6 h-6" />
                            </button>
                            <h2 className="text-lg font-bold text-gray-900">Tandai teman</h2>
                        </div>
                        <button onClick={() => setIsTagModalOpen(false)} className="text-blue-600 font-bold hover:bg-blue-50 px-3 py-1.5 rounded-lg">Selesai</button>
                    </div>

                    <div className="p-4 border-b border-gray-100">
                        <div className="relative">
                            <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Cari teman untuk ditandai..."
                                className="w-full bg-gray-100 text-gray-900 rounded-full h-10 pl-10 pr-4 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                                value={searchQuery}
                                onChange={(e) => handleSearchFriends(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 space-y-4">
                        {isSearching ? (
                            <div className="text-center py-10 opacity-50"><Globe className="w-8 h-8 mx-auto mb-2 animate-spin text-gray-400" /><p className="text-sm font-medium text-gray-500">Mencari...</p></div>
                        ) : searchResults.length > 0 ? (
                            searchResults.map(f => {
                                const isTagged = postDraft.taggedFriends.some(tf => tf.id === f.id);
                                return (
                                    <div key={f.id} className="flex items-center justify-between p-3 rounded-xl border border-gray-100 shadow-sm hover:bg-gray-50 bg-white" onClick={() => {
                                        if (isTagged) setPostDraft(prev => ({ ...prev, taggedFriends: prev.taggedFriends.filter(tf => tf.id !== f.id) }));
                                        else setPostDraft(prev => ({ ...prev, taggedFriends: [...prev.taggedFriends, f] }));
                                    }}>
                                        <div className="flex items-center gap-3">
                                            <div className="w-12 h-12 rounded-full overflow-hidden shrink-0 border border-gray-200">
                                                {f.photo ? <img src={f.photo} className="w-full h-full object-cover" /> : <div className="w-full h-full bg-gray-200 flex items-center justify-center font-bold text-gray-500">{f.user.name[0]}</div>}
                                            </div>
                                            <div>
                                                <p className="font-bold text-gray-900 leading-tight">{f.user.name}</p>
                                                <p className="text-xs text-gray-500 font-medium">{f.nis}</p>
                                            </div>
                                        </div>
                                        <div className={`w-6 h-6 rounded-full border flex items-center justify-center transition-colors ${isTagged ? 'bg-blue-500 border-blue-500 text-white' : 'border-gray-300'}`}>
                                            {isTagged && <CheckCircle className="w-4 h-4" />}
                                        </div>
                                    </div>
                                )
                            })
                        ) : (
                            <div className="text-center py-10">
                                <Users className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                                <p className="text-sm font-bold text-gray-500">Cari nama atau NIS siswa</p>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* General Search Modal for UI */}
            {isSearchModalOpen && (
                <div className="fixed inset-0 z-[120] flex flex-col bg-white animate-in slide-in-from-right duration-300">
                    <div className="flex items-center gap-3 p-3 pt-4 border-b border-gray-200 shadow-sm relative z-10">
                        <button onClick={() => { setIsSearchModalOpen(false); setSearchResults([]); setSearchQuery(''); }} className="text-gray-600 p-2 hover:bg-gray-100 rounded-full transition-colors">
                            <ChevronLeft className="w-6 h-6" />
                        </button>
                        <div className="flex-1 relative">
                            <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                            <input
                                type="text"
                                placeholder="Cari di Aktivitas Sekolah"
                                className="w-full bg-gray-100 text-gray-900 rounded-full h-10 pl-10 pr-4 focus:outline-none focus:ring-0 text-base"
                                value={searchQuery}
                                onChange={(e) => handleSearchFriends(e.target.value)}
                                autoFocus
                            />
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto bg-white">
                        {searchQuery.length === 0 ? (
                            <div className="p-4">
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="font-bold text-gray-900 text-base">Terbaru</h3>
                                    <button className="text-[#0866ff] text-sm font-medium">Edit</button>
                                </div>
                                <div className="text-center py-10 opacity-70">
                                    <p className="text-gray-500 text-sm">Belum ada pencarian terbaru.</p>
                                </div>
                            </div>
                        ) : isSearching ? (
                            <div className="flex items-center justify-center py-10 opacity-50 text-gray-400">
                                <Globe className="w-8 h-8 animate-spin mb-2" />
                            </div>
                        ) : searchResults.length > 0 ? (
                            <div className="flex flex-col">
                                {searchResults.map(f => (
                                    <div key={f.id} className="flex items-center justify-between p-4 hover:bg-gray-50 transition-colors border-b border-gray-100">
                                        <div className="flex items-center gap-3">
                                            <div className="w-12 h-12 rounded-full overflow-hidden shrink-0 border border-gray-200">
                                                {f.photo ? <img src={f.photo} className="w-full h-full object-cover" /> : <div className="w-full h-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-lg">{f.user.name[0]}</div>}
                                            </div>
                                            <div>
                                                <p className="font-semibold text-gray-900 leading-tight text-base mb-0.5">{f.user.name}</p>
                                                <div className="flex items-center gap-1.5 text-xs text-gray-500">
                                                    <span className="w-2 h-2 rounded-full bg-blue-500 inline-block"></span>
                                                    <span>Siswa • NIS: {f.nis}</span>
                                                </div>
                                            </div>
                                            <button
                                                onClick={() => { }}
                                                className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors text-gray-400 hover:bg-gray-200`}
                                            >
                                                <CheckCircle className="w-5 h-5" />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-10">
                                <Search className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                                <p className="text-sm font-bold text-gray-500">Pencarian tidak ditemukan</p>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Story Viewer Modal */}
            {(() => {
                if (!storyViewer.isOpen) return null;
                const currentUser = groupedStories[storyViewer.activeUserIndex];
                if (!currentUser) return null;
                const currentStory = currentUser.stories[storyViewer.activeSegmentIndex];
                if (!currentStory) return null;

                return (
                    <div className="fixed inset-0 z-[100] bg-black flex flex-col animate-in fade-in duration-300">
                        <div className="absolute inset-0 opacity-60">
                            <img src={currentStory.photoUrl} className="w-full h-full object-cover blur-3xl scale-125" />
                        </div>

                        {/* Top Controls & Progress */}
                        <div className="relative z-10 px-4 pt-12 pb-4 bg-gradient-to-b from-black/60 to-transparent">
                            <div className="flex gap-1 mb-4">
                                {currentUser.stories.map((_, i) => (
                                    <div key={i} className="flex-1 h-1 bg-white/30 rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-white transition-all duration-100"
                                            style={{
                                                width: i < storyViewer.activeSegmentIndex ? '100%' : i === storyViewer.activeSegmentIndex ? `${storyProgress}%` : '0%'
                                            }}
                                        />
                                    </div>
                                ))}
                            </div>
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-full border-2 border-white/40 overflow-hidden bg-gray-600 shadow-lg">
                                        {currentUser.source?.photo ?
                                            <img src={currentUser.source.photo} className="w-full h-full object-cover" /> :
                                            <div className="w-full h-full flex items-center justify-center text-white font-bold">{(currentUser.source?.name || currentUser.source?.user?.name || '?')[0]}</div>
                                        }
                                    </div>
                                    <div className="drop-shadow-lg">
                                        <p className="text-white font-bold text-[15px] leading-tight flex items-center gap-1.5">
                                            {currentUser.source?.name || currentUser.source?.user?.name}
                                            <CheckCircle className="w-3.5 h-3.5 fill-blue-500 text-white" />
                                        </p>
                                        <p className="text-white/80 text-[11px] font-semibold mt-0.5">
                                            {currentUser.source?.jabatan?.name || 'Siswa'} • {format(new Date(currentStory.date), "HH:mm")}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-1">
                                    <div className="relative">
                                        <button onClick={() => setIsStoryMenuOpen(!isStoryMenuOpen)} className="w-10 h-10 flex items-center justify-center text-white hover:bg-white/10 rounded-full transition-all active:scale-90">
                                            <MoreVertical className="w-6 h-6" />
                                        </button>
                                        {isStoryMenuOpen && (
                                            <div className="absolute right-0 top-12 w-48 bg-white/95 backdrop-blur-xl rounded-xl shadow-2xl py-2 animate-in zoom-in-95 fade-in duration-200 z-50 overflow-hidden border border-white/20">
                                                <button className="w-full px-4 py-3 flex items-center gap-3 text-slate-700 hover:bg-slate-50 transition-colors text-sm font-bold" onClick={() => toast.info("Fitur edit akan segera hadir!")}>
                                                    <Edit3 className="w-4 h-4 text-blue-500" /> Edit Aktivitas
                                                </button>
                                                <button className="w-full px-4 py-3 flex items-center gap-3 text-rose-600 hover:bg-rose-50 transition-colors text-sm font-bold border-t border-slate-100" onClick={() => { setIsStoryMenuOpen(false); handleDeleteActivity(currentStory.id, 'STORY'); }}>
                                                    <Trash2 className="w-4 h-4" /> Hapus Cerita
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                    <button onClick={() => setStoryViewer(prev => ({ ...prev, isOpen: false }))} className="w-10 h-10 flex items-center justify-center text-white hover:bg-white/10 rounded-full transition-all active:scale-90">
                                        <X className="w-7 h-7" />
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Main Media Content */}
                        <div className="flex-1 relative flex items-center justify-center px-0 overflow-hidden">
                            {/* Navigation Areas (Tappable) */}
                            <div className="absolute inset-y-0 left-0 w-1/3 z-30" onClick={handlePrevStory}></div>
                            <div className="absolute inset-y-0 right-0 w-1/3 z-30" onClick={handleNextStory}></div>

                            <div className="w-full h-full md:h-[85vh] md:w-[450px] md:rounded-xl overflow-hidden shadow-2xl relative bg-black/20 backdrop-blur-sm">
                                <img
                                    src={currentStory.photoUrl}
                                    className="w-full h-full object-contain animate-in zoom-in-95 duration-500"
                                />
                            </div>

                            {/* Navigation Arrows for Tablet/Desktop */}
                            <button onClick={(e) => { e.stopPropagation(); handlePrevStory(); }} className="hidden md:flex absolute left-6 w-12 h-12 rounded-full bg-white/10 backdrop-blur-xl border border-white/20 items-center justify-center text-white z-40 active:scale-95 transition-all">
                                <ChevronLeft className="w-7 h-7" />
                            </button>
                            <button onClick={(e) => { e.stopPropagation(); handleNextStory(); }} className="hidden md:flex absolute right-6 w-12 h-12 rounded-full bg-white/10 backdrop-blur-xl border border-white/20 items-center justify-center text-white z-40 active:scale-95 transition-all">
                                <ChevronLeft className="w-7 h-7 rotate-180" />
                            </button>
                        </div>

                        {/* Bottom Overlay / Stats */}
                        <div className="relative z-10 px-6 pb-12 pt-10 bg-gradient-to-t from-black/90 via-black/40 to-transparent">
                            <div className="flex items-end justify-between">
                                <div className="flex flex-col gap-4">
                                    <div className="flex flex-col gap-2">
                                        <div
                                            className="flex items-center gap-2 text-white/90 group cursor-pointer"
                                            onClick={() => setIsViewersListOpen(true)}
                                        >
                                            <ChevronLeft className="w-5 h-5 rotate-90 text-white/60 group-hover:text-white transition-colors" />
                                            <span className="text-base font-black">{(currentStory as any)._count?.views || 0} viewers</span>
                                        </div>
                                        <div className="flex -space-x-3">
                                            {((currentStory as any).views || []).slice(0, 5).map((view: any, i: number) => (
                                                <div key={i} className="w-10 h-10 rounded-full border-2 border-slate-900 bg-slate-800 overflow-hidden shadow-lg transform transition-transform hover:translate-y-[-4px]">
                                                    {view.student?.photo ? (
                                                        <img src={view.student.photo} className="w-full h-full object-cover" />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center bg-gray-600 text-[10px] text-white font-bold">
                                                            {view.student?.user?.name?.[0]}
                                                        </div>
                                                    )}
                                                </div>
                                            ))}
                                            {((currentStory as any)._count?.views || 0) > 5 && (
                                                <div className="w-10 h-10 rounded-full border-2 border-slate-900 bg-slate-800 flex items-center justify-center text-[11px] font-black text-white shadow-lg">
                                                    +{((currentStory as any)._count?.views || 0) - 5}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                <div className="flex flex-col items-center gap-2">
                                    <button className="w-14 h-14 rounded-xl bg-white/10 backdrop-blur-md border border-white/20 flex flex-col items-center justify-center gap-1 text-white hover:bg-white/20 active:scale-90 transition-all shadow-xl">
                                        <Plus className="w-6 h-6" strokeWidth={3} />
                                    </button>
                                    <span className="text-[12px] font-black text-white/90 uppercase tracking-widest">Add</span>
                                </div>
                            </div>

                            {/* Reply Input Style */}
                            <div className="mt-8 flex gap-3 items-center">
                                <div className="flex-1 bg-white/10 backdrop-blur-md border border-white/10 rounded-full h-14 px-6 flex items-center text-white/60 text-[15px] font-bold shadow-inner">
                                    Kirim pesan...
                                </div>
                                <div className="flex gap-4">
                                    <button className="w-12 h-12 flex items-center justify-center text-white hover:scale-125 transition-transform active:scale-90">
                                        <ThumbsUp className="w-8 h-8 fill-blue-500 stroke-blue-500" />
                                    </button>
                                    <button className="w-12 h-12 flex items-center justify-center text-white hover:scale-125 transition-transform active:scale-90">
                                        <Heart className="w-8 h-8 fill-rose-500 stroke-rose-500" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                );
            })()}

            {/* Viewers List Modal */}
            {isViewersListOpen && (
                <div className="fixed inset-0 z-[110] bg-white animate-in slide-in-from-bottom duration-300 flex flex-col">
                    <div className="px-6 pt-14 pb-4 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white z-10">
                        <div className="flex items-center gap-3">
                            <span className="text-xl font-black text-slate-900">{(groupedStories[storyViewer.activeUserIndex]?.stories[storyViewer.activeSegmentIndex] as any)?._count?.views || 0} viewers</span>
                        </div>
                        <button
                            onClick={() => setIsViewersListOpen(false)}
                            className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 active:scale-90 transition-all"
                        >
                            <X className="w-6 h-6" />
                        </button>
                    </div>

                    <div className="flex-1 overflow-y-auto px-4 py-2">
                        {((groupedStories[storyViewer.activeUserIndex]?.stories[storyViewer.activeSegmentIndex] as any)?.views || []).map((view: any, i: number) => (
                            <div
                                key={i}
                                className="flex items-center justify-between p-4 hover:bg-gray-50 rounded-xl transition-colors active:bg-gray-100 cursor-pointer"
                                onClick={() => {
                                    setSelectedViewer(view.student);
                                    setIsViewerActionsOpen(true);
                                }}
                            >
                                <div className="flex items-center gap-4">
                                    <div className="w-14 h-14 rounded-full border border-gray-100 overflow-hidden bg-gray-50 shadow-sm transition-transform group-active:scale-95">
                                        {view.student?.photo ? (
                                            <img src={view.student.photo} className="w-full h-full object-cover" />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center bg-indigo-50 text-indigo-400 font-bold text-xl">
                                                {view.student?.user?.name?.[0]}
                                            </div>
                                        )}
                                    </div>
                                    <div>
                                        <p className="font-black text-slate-800 text-base mb-0">{view.student?.user?.name}</p>
                                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-0.5">Siswa • NIS {view.student?.nis}</p>
                                    </div>
                                </div>
                                <div className="w-10 h-10 flex items-center justify-center text-slate-300">
                                    <ChevronLeft className="w-5 h-5 rotate-180" />
                                </div>
                            </div>
                        ))}

                        {(!groupedStories[storyViewer.activeUserIndex]?.stories[storyViewer.activeSegmentIndex] || (groupedStories[storyViewer.activeUserIndex]?.stories[storyViewer.activeSegmentIndex] as any).views?.length === 0) && (
                            <div className="flex flex-col items-center justify-center py-20 opacity-30">
                                <Users className="w-16 h-16 mb-4" />
                                <p className="font-bold text-slate-500 text-sm uppercase tracking-widest">Belum ada penonton</p>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Viewer Actions Bottom Sheet */}
            {isViewerActionsOpen && selectedViewer && (
                <div className="fixed inset-0 z-[120] flex items-end justify-center animate-in fade-in duration-300">
                    <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setIsViewerActionsOpen(false)}></div>
                    <div className="relative w-full bg-white rounded-t-[40px] p-8 pb-12 animate-in slide-in-from-bottom duration-300 overflow-hidden shadow-2xl">
                        <div className="w-12 h-1.5 bg-gray-200 rounded-full mx-auto mb-8"></div>

                        <div className="flex items-center gap-6 mb-8 pb-8 border-b border-gray-50">
                            <div className="w-20 h-20 rounded-[28px] overflow-hidden shadow-xl border-4 border-white shrink-0">
                                {selectedViewer.photo ? (
                                    <img src={selectedViewer.photo} className="w-full h-full object-cover" />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center bg-indigo-50 text-indigo-400 font-bold text-3xl">
                                        {selectedViewer.user?.name?.[0]}
                                    </div>
                                )}
                            </div>
                            <div className="flex-1 min-w-0">
                                <h3 className="text-2xl font-black text-slate-900 tracking-tight truncate">{selectedViewer.user?.name}</h3>
                                <div className="flex flex-col mt-1">
                                    <p className="text-slate-400 font-bold text-sm tracking-wide">{(selectedViewer as any).mutualFriends || Math.floor(Math.random() * 50) + 1} mutual friends</p>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <button
                                onClick={() => {
                                    setIsViewerActionsOpen(false);
                                    setIsViewersListOpen(false);
                                    setStoryViewer(prev => ({ ...prev, isOpen: false }));
                                    setPublicProfileModal({ isOpen: true, id: selectedViewer.id, type: (selectedViewer as any).teacherId ? 'TEACHER' : 'STUDENT' });
                                }}
                                className="w-full h-16 bg-slate-50 hover:bg-slate-100 rounded-xl flex items-center px-8 gap-4 transition-all group active:scale-95"
                            >
                                <div className="w-10 h-10 rounded-xl bg-white border border-slate-100 flex items-center justify-center shadow-sm group-hover:bg-indigo-50 transition-colors">
                                    <User className="w-5 h-5 text-slate-600 group-hover:text-indigo-600" />
                                </div>
                                <span className="text-base font-black text-slate-800">Lihat Profil</span>
                            </button>


                            <button
                                onClick={() => setIsViewerActionsOpen(false)}
                                className="w-full h-16 bg-white border-2 border-slate-100 hover:bg-slate-50 rounded-xl text-slate-500 font-black transition-all active:scale-95 mt-2"
                            >
                                Batal
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <PublicProfileModal
                isOpen={publicProfileModal.isOpen}
                id={publicProfileModal.id || ''}
                type={publicProfileModal.type}
                onClose={() => setPublicProfileModal(prev => ({ ...prev, isOpen: false }))}
                currentUser={user}
            />
            {/* Deposit Request Bottom Sheet */}
            {isDepositModalOpen && (
                <div className="fixed inset-0 z-[150] flex items-end justify-center animate-in fade-in duration-300">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => {
                        setIsDepositModalOpen(false)
                        setDepositZiswaf("")
                        setDepositZiswafType("FIXED")
                    }}></div>
                    <div className={cn("relative w-full rounded-t-[2rem] p-5 pb-8 animate-in slide-in-from-bottom duration-500 max-h-[90vh] overflow-y-auto no-scrollbar shadow-2xl border-t", modalTheme.bg, modalTheme.border)}>
                        <div className="w-10 h-1 bg-white/10 rounded-full mx-auto mb-5"></div>

                        <div className="flex items-center gap-3 mb-5">
                            <div className={cn("w-10 h-10 rounded-xl border flex items-center justify-center", modalTheme.iconBg, modalTheme.border, modalTheme.accent)}>
                                <Plus className="w-6 h-6" />
                            </div>
                            <div>
                                <h3 className="text-lg font-black text-white">Tambah {depositCategory === 'PURE_SAVINGS' ? 'Tabungan' : 'Dompet'}</h3>
                                <p className="text-[9px] font-bold text-white/40 uppercase tracking-widest mt-0.5">{depositCategory === 'PURE_SAVINGS' ? 'Simpan untuk masa depan' : 'Isi detail dompet'}</p>
                            </div>
                        </div>

                        <div className="space-y-5">
                            {/* Amount Input */}
                            <div className="space-y-2">
                                <label className="text-[9px] font-black text-white/40 uppercase tracking-widest ml-1">Jumlah Setoran (Rp)</label>
                                <div className="relative group">
                                    <div className={cn("absolute left-5 top-1/2 -translate-y-1/2 text-lg font-black transition-colors", modalTheme.accent)}>Rp</div>
                                    <input
                                        type="number"
                                        placeholder="0"
                                        value={depositAmount}
                                        onChange={(e) => setDepositAmount(e.target.value)}
                                        className={cn("w-full h-14 bg-white/5 border border-white/10 rounded-2xl pl-16 pr-6 text-xl font-black text-white outline-none transition-all placeholder:text-white/5 shadow-inner", modalTheme.inputFocus)}
                                    />
                                </div>
                            </div>

                            {/* Admin Fee & Ziswaf (Only for Pure Savings or if user wants it for all) */}
                            <div className="space-y-4 bg-white/5 p-5 rounded-[1.5rem] border border-white/5">
                                <div className="flex justify-between items-center text-[9px] font-black uppercase tracking-widest">
                                    <span className="text-white/40">Biaya Admin</span>
                                    <span className={modalTheme.accent}>
                                        {(() => {
                                            const amt = parseFloat(depositAmount) || 0
                                            const feeConfig = schoolProfile?.adminFee || 0
                                            const feeType = schoolProfile?.adminFeeType || "FIXED"
                                            const fee = feeType === "PERCENTAGE" ? (amt * (feeConfig / 100)) : feeConfig
                                            return formatRupiah(fee)
                                        })()}
                                    </span>
                                </div>
                                <div className="h-px bg-white/5"></div>
                                <div className="space-y-3">
                                    <div className="flex justify-between items-center">
                                        <label className="text-[9px] font-black text-white/40 uppercase tracking-widest">Infaq / ZISWAF</label>
                                        <div className="flex bg-white/5 p-0.5 rounded-lg border border-white/5">
                                            <button 
                                                onClick={() => setDepositZiswafType("FIXED")}
                                                className={cn("px-2 py-0.5 rounded-md text-[8px] font-black transition-all", depositZiswafType === "FIXED" ? "bg-white/10 text-white" : "text-white/20")}
                                            >Rp</button>
                                            <button 
                                                onClick={() => setDepositZiswafType("PERCENTAGE")}
                                                className={cn("px-2 py-0.5 rounded-md text-[8px] font-black transition-all", depositZiswafType === "PERCENTAGE" ? "bg-white/10 text-white" : "text-white/20")}
                                            >%</button>
                                        </div>
                                    </div>
                                    <div className="relative">
                                        <input
                                            type="number"
                                            placeholder={`Nominal ${depositZiswafType === "FIXED" ? "Rp" : "%"}`}
                                            value={depositZiswaf}
                                            onChange={(e) => setDepositZiswaf(e.target.value)}
                                            className={cn("w-full h-10 bg-white/5 border border-white/5 rounded-xl px-4 text-[10px] font-black text-white outline-none transition-all placeholder:text-white/5", modalTheme.inputFocus)}
                                        />
                                    </div>
                                </div>
                                <div className="h-px bg-white/20"></div>
                                <div className="flex justify-between items-center pt-1 font-black">
                                    <span className="text-[9px] text-white/40 uppercase tracking-widest leading-none">Total Pembayaran</span>
                                    <span className="text-sm text-white">
                                        {(() => {
                                            const amt = parseFloat(depositAmount) || 0
                                            const feeConfig = schoolProfile?.adminFee || 0
                                            const feeType = schoolProfile?.adminFeeType || "FIXED"
                                            const adminFee = feeType === "PERCENTAGE" ? (amt * (feeConfig / 100)) : feeConfig
                                            
                                            const zisAmount = parseFloat(depositZiswaf) || 0
                                            const calculatedZiswaf = depositZiswafType === "PERCENTAGE" ? (amt * (zisAmount / 100)) : zisAmount
                                            
                                            return formatRupiah(amt + adminFee + calculatedZiswaf)
                                        })()}
                                    </span>
                                </div>
                            </div>

                            {/* Payment Method Selector */}
                            <div className="space-y-2.5">
                                <label className="text-[9px] font-black text-white/40 uppercase tracking-widest ml-1">Metode Pembayaran</label>
                                <div className="grid grid-cols-1 gap-2">
                                    {paymentSettings?.enableCash && (
                                        <button
                                            onClick={() => setSelectedPaymentMethod("CASH")}
                                            className={cn("flex items-center justify-between p-3.5 rounded-2xl border transition-all active:scale-[0.98]", selectedPaymentMethod === 'CASH' ? modalTheme.itemActive : 'bg-white/5 border-white/5 hover:border-white/10')}
                                        >
                                            <div className="flex items-center gap-3 text-left">
                                                <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center", modalTheme.iconBg, modalTheme.accent)}>
                                                    <Wallet className="w-5 h-5" />
                                                </div>
                                                <div>
                                                    <p className="font-bold text-white text-sm leading-none">Tunai (Cash)</p>
                                                    <p className="text-[8px] text-white/40 font-bold uppercase tracking-widest mt-1">Bayar di kasir sekolah</p>
                                                </div>
                                            </div>
                                            {selectedPaymentMethod === 'CASH' && <CheckCircle className={cn("w-5 h-5", modalTheme.check)} />}
                                        </button>
                                    )}

                                    {paymentSettings?.enableBankTransfer && (
                                        <div className="space-y-3">
                                            <button
                                                onClick={() => setSelectedPaymentMethod("BANK_TRANSFER")}
                                                className={`w-full flex items-center justify-between p-5 rounded-[2rem] border-2 transition-all active:scale-[0.98] ${selectedPaymentMethod === 'BANK_TRANSFER' ? 'bg-indigo-500/20 border-indigo-500' : 'bg-white/5 border-white/5 hover:border-white/10'}`}
                                            >
                                                <div className="flex items-center gap-4 text-left">
                                                    <div className="w-12 h-12 rounded-xl bg-indigo-500/20 flex items-center justify-center text-indigo-400">
                                                        <CreditCard className="w-6 h-6" />
                                                    </div>
                                                    <div>
                                                        <p className="font-black text-white text-base">Transfer Bank (Offline)</p>
                                                        <p className="text-[10px] text-white/40 font-bold uppercase tracking-widest mt-0.5">Konfirmasi manual oleh admin</p>
                                                    </div>
                                                </div>
                                                {selectedPaymentMethod === 'BANK_TRANSFER' && <CheckCircle className="w-6 h-6 text-indigo-500" />}
                                            </button>

                                            {selectedPaymentMethod === 'BANK_TRANSFER' && (
                                                <div className="mx-2 p-5 bg-white/5 rounded-xl border border-white/10 animate-in slide-in-from-top-2 duration-300">
                                                    <div className="flex items-center gap-3 mb-4">
                                                        <div className="w-8 h-8 rounded-xl bg-indigo-500/20 flex items-center justify-center text-indigo-300">
                                                            <Info className="w-5 h-5" />
                                                        </div>
                                                        <p className="text-[10px] font-black text-white/60 uppercase tracking-widest">Instruction Pembayaran</p>
                                                    </div>
                                                    <p className="text-sm font-medium text-white/90 leading-relaxed mb-4">
                                                        Silakan transfer ke rekening berikut dan kirim bukti transfer ke admin:
                                                    </p>
                                                    <div className="space-y-2">
                                                        <div className="flex justify-between items-center text-sm">
                                                            <span className="text-white/40 font-bold">Bank</span>
                                                            <span className="text-white font-black">{paymentSettings.bankName || "-"}</span>
                                                        </div>
                                                        <div className="flex justify-between items-center text-sm">
                                                            <span className="text-white/40 font-bold">No. Rekening</span>
                                                            <div className="flex items-center gap-2">
                                                                <span className="text-white font-black tracking-widest">{paymentSettings.bankAccountNumber || "-"}</span>
                                                                <button
                                                                    onClick={() => {
                                                                        if (paymentSettings?.bankAccountNumber) {
                                                                            navigator.clipboard.writeText(paymentSettings.bankAccountNumber);
                                                                            toast.success("No. rekening disalin!");
                                                                        }
                                                                    }}
                                                                    className="p-1.5 hover:bg-white/10 rounded-lg transition-colors text-white/40 active:scale-95"
                                                                >
                                                                    <ClipboardCheck className="w-3.5 h-3.5 text-indigo-400" />
                                                                </button>
                                                            </div>
                                                        </div>
                                                        <div className="flex justify-between items-center text-sm">
                                                            <span className="text-white/40 font-bold">Atas Nama</span>
                                                            <span className="text-white font-black">{paymentSettings.bankAccountName || "-"}</span>
                                                        </div>
                                                    </div>
                                                    <div className="mt-4 p-3 bg-indigo-500/10 rounded-xl border border-indigo-500/20 text-[9px] text-indigo-200 leading-relaxed italic text-center">
                                                        *Cantumkan Nama/NIS di keterangan transfer.
                                                    </div>

                                                    {/* PROOF UPLOAD SECTION */}
                                                    <div className="mt-6 space-y-4">
                                                        <label className="text-[10px] font-black text-white/40 uppercase tracking-[0.25em] block text-center">Lampirkan Bukti Transfer (Wajib)</label>

                                                        {!proofPreview ? (
                                                            <label className="flex flex-col items-center justify-center w-full aspect-video bg-white/5 border-2 border-dashed border-white/10 rounded-xl cursor-pointer hover:bg-white/10 transition-all group overflow-hidden">
                                                                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                                                    <div className="w-12 h-12 rounded-full bg-indigo-500/20 flex items-center justify-center text-indigo-400 mb-3 group-hover:scale-110 transition-transform">
                                                                        <Camera className="w-6 h-6" />
                                                                    </div>
                                                                    <p className="text-xs font-black text-white/60">Klik untuk Ambil Foto / Upload</p>
                                                                    <p className="text-[10px] text-white/30 mt-1 uppercase tracking-widest">PNG, JPG (Maks 5MB)</p>
                                                                </div>
                                                                <input type="file" accept="image/*" className="hidden" onChange={handleProofFileChange} />
                                                            </label>
                                                        ) : (
                                                            <div className="relative w-full aspect-video rounded-xl overflow-hidden border-2 border-emerald-500/30 group">
                                                                <img src={proofPreview} className="w-full h-full object-cover" />
                                                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                                                    <button
                                                                        onClick={() => { setProofImage(null); setProofPreview(null); }}
                                                                        className="w-10 h-10 rounded-full bg-rose-500 text-white flex items-center justify-center shadow-lg active:scale-95 transition-all"
                                                                    >
                                                                        <X className="w-5 h-5" />
                                                                    </button>
                                                                </div>
                                                                <div className="absolute bottom-3 left-3 right-3 bg-emerald-500/90 py-2 px-3 rounded-xl backdrop-blur-sm border border-white/10 flex items-center gap-2">
                                                                    <CheckCircle className="w-4 h-4 text-white" />
                                                                    <span className="text-[10px] font-black text-white uppercase tracking-widest">Bukti Siap Dikirim</span>
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {paymentSettings?.enableMidtrans && (
                                        <button
                                            onClick={() => setSelectedPaymentMethod("MIDTRANS")}
                                            className={`flex items-center justify-between p-5 rounded-[2rem] border-2 transition-all active:scale-[0.98] ${selectedPaymentMethod === 'MIDTRANS' ? 'bg-orange-500/20 border-orange-500' : 'bg-white/5 border-white/5 hover:border-white/10'}`}
                                        >
                                            <div className="flex items-center gap-4 text-left">
                                                <div className="w-12 h-12 rounded-xl bg-orange-500/20 flex items-center justify-center text-orange-400">
                                                    <Globe className="w-6 h-6" />
                                                </div>
                                                <div>
                                                    <p className="font-black text-white text-base">Pembayaran Online</p>
                                                    <p className="text-[10px] text-white/40 font-bold uppercase tracking-widest mt-0.5">Otomatis (QRIS, E-Wallet, VA)</p>
                                                </div>
                                            </div>
                                            {selectedPaymentMethod === 'MIDTRANS' && <CheckCircle className="w-6 h-6 text-orange-500" />}
                                        </button>
                                    )}
                                </div>
                            </div>

                            <Button
                                onClick={handleRequestDeposit}
                                disabled={isProcessingDeposit}
                                className="w-full h-16 rounded-[2rem] bg-emerald-500 hover:bg-emerald-600 text-white text-lg font-black shadow-xl shadow-emerald-500/20 border border-emerald-400 mt-4 active:scale-95 transition-all gap-3"
                            >
                                {isProcessingDeposit ? (
                                    <><RefreshCcw className="w-6 h-6 animate-spin" /> Memproses...</>
                                ) : (
                                    "Kirim Permintaan Dompet"
                                )}
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            {/* Notification Panel - Facebook Style */}
            {isNotificationOpen && (
                <div className="fixed inset-0 z-[200] bg-white animate-in slide-in-from-bottom duration-300 flex flex-col">
                    {/* Header */}
                    <div className="px-4 pt-4 pb-2 flex items-center justify-between">
                        <h2 className="text-2xl font-bold text-slate-900">Notifikasi</h2>
                        <div className="flex items-center gap-2">
                            <button className="w-8 h-8 flex items-center justify-center bg-gray-100 rounded-full transition-all active:scale-95">
                                <Search className="w-5 h-5 text-slate-600" />
                            </button>
                            <button onClick={() => setIsNotificationOpen(false)} className="w-8 h-8 flex items-center justify-center bg-gray-100 rounded-full transition-all active:scale-95">
                                <X className="w-5 h-5 text-slate-600" />
                            </button>
                        </div>
                    </div>

                    {/* Tabs */}
                    <div className="px-4 py-2 flex items-center gap-2 mb-2">
                        <button className="px-4 py-1.5 bg-blue-50 text-blue-600 rounded-full text-sm font-bold">Semua</button>
                        <button className="px-4 py-1.5 text-slate-600 rounded-full text-sm font-bold">Belum Dibaca</button>
                    </div>

                    {/* Notification List */}
                    <div className="flex-1 overflow-y-auto pb-20">
                        <div className="px-4 py-3 flex items-center justify-between">
                            <h3 className="font-bold text-slate-900 text-lg">Baru</h3>
                            <button className="text-blue-600 text-sm font-semibold">Lihat semua</button>
                        </div>

                        <div className="divide-y divide-gray-100">
                            {allActivities.filter(act => act.studentId !== student.id).slice(0, 20).map((act: any) => {
                                const author = act.teacher || act.student;
                                const authorName = act.teacher ? author.name : author.user.name;
                                const authorPhoto = act.teacher ? author.photo : author.photo;
                                const isUnread = !act.views?.some((v: any) => v.studentId === student.id);

                                return (
                                    <div
                                        key={act.id}
                                        className={`px-4 py-4 flex gap-4 active:bg-gray-100 transition-colors cursor-pointer ${isUnread ? 'bg-blue-50/40' : ''}`}
                                        onClick={() => {
                                            if (act.type === 'POST' || !act.type) setActiveTab('aktivitas');
                                            setIsNotificationOpen(false);
                                        }}
                                    >
                                        <div className="relative shrink-0">
                                            <div className="w-16 h-16 rounded-full overflow-hidden border border-gray-100 bg-gray-100 shadow-sm">
                                                {authorPhoto ? (
                                                    <img src={authorPhoto} className="w-full h-full object-cover" alt="" />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center font-bold text-slate-400 bg-slate-100 text-xl">{authorName[0]}</div>
                                                )}
                                            </div>
                                            <div className={`absolute -bottom-1 -right-1 w-7 h-7 rounded-full flex items-center justify-center border-2 border-white shadow-md ${act.type === 'STORY' ? 'bg-purple-500' : 'bg-[#1877F2]'}`}>
                                                {act.type === 'STORY' ? <Video className="w-3.5 h-3.5 text-white" /> : <MessageSquare className="w-3.5 h-3.5 text-white" />}
                                            </div>
                                        </div>

                                        <div className="flex-1 min-w-0 flex flex-col justify-center">
                                            <p className="text-[15px] text-slate-900 leading-tight">
                                                <span className="font-bold">{authorName}</span>
                                                {act.type === 'STORY' ? ' menambahkan cerita baru.' : (act.caption ? ` memposting: "${act.caption.substring(0, 50)}${act.caption.length > 50 ? '...' : ''}"` : ' mengunggah postingan baru.')}
                                            </p>
                                            <p className={`text-[13px] mt-1.5 ${isUnread ? 'text-[#1877F2] font-bold' : 'text-slate-500'}`}>
                                                {formatDistanceToNow(new Date(act.date), { addSuffix: true, locale: id })}
                                            </p>
                                        </div>

                                        {isUnread && (
                                            <div className="shrink-0 flex items-center px-0.5">
                                                <div className="w-3 h-3 bg-[#1877F2] rounded-full shadow-sm"></div>
                                            </div>
                                        )}

                                        <div className="shrink-0 flex items-start pt-1">
                                            <button className="p-2 hover:bg-gray-200 rounded-full transition-colors text-slate-400">
                                                <MoreHorizontal className="w-5 h-5" />
                                            </button>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>

                        {allActivities.length === 0 && (
                            <div className="py-24 text-center">
                                <Bell className="w-16 h-16 mx-auto mb-4 text-slate-200" />
                                <p className="text-slate-400 font-medium">Belum ada notifikasi</p>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Payment Method Modal */}
            {isPayModalOpen && selectedBillForPay && (
                <div className="fixed inset-0 z-[150] flex items-end justify-center animate-in fade-in duration-300">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => {
                        setIsPayModalOpen(false)
                        setPayBillZiswaf("")
                        setPayBillZiswafType("FIXED")
                    }}></div>
                    <div className={cn("relative w-full rounded-t-[2.5rem] p-6 pb-8 animate-in slide-in-from-bottom duration-500 max-h-[90vh] overflow-y-auto no-scrollbar shadow-2xl border-t", modalTheme.bg, modalTheme.border)}>
                        <div className="w-10 h-1 bg-white/10 rounded-full mx-auto mb-6"></div>

                        <div className="flex items-center gap-3 mb-6">
                            <div className={cn("w-11 h-11 rounded-xl border flex items-center justify-center", modalTheme.iconBg, modalTheme.border, modalTheme.accent)}>
                                <CreditCard className="w-6 h-6" />
                            </div>
                            <div>
                                <h3 className="text-xl font-black text-white">Pembayaran</h3>
                                <p className="text-[10px] font-bold text-white/40 uppercase tracking-widest leading-none mt-0.5">{selectedBillForPay.title}</p>
                            </div>
                        </div>

                        <div className="space-y-5">
                            <div className="bg-white/5 rounded-2xl p-3 border border-white/10">
                                <p className="text-[8px] font-black text-white/40 uppercase tracking-widest mb-1 px-1 text-center">Sisa Tagihan</p>
                                <div className="flex items-center justify-center gap-2 px-1">
                                    <span className={cn("text-xl font-black", modalTheme.accent)}>{formatRupiah(selectedBillForPay.amount - selectedBillForPay.paidAmount)}</span>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-[9px] font-black text-white/40 uppercase tracking-widest ml-1">Nominal Bayar (Rp)</label>
                                <div className="relative group">
                                    <div className={cn("absolute left-4 top-1/2 -translate-y-1/2 text-base font-black text-white/30 transition-colors", `group-focus-within:${modalTheme.accent}`)}>Rp</div>
                                    <input
                                        type="number"
                                        placeholder="0"
                                        value={payAmount}
                                        onChange={(e) => setPayAmount(e.target.value)}
                                        className={cn("w-full h-12 bg-white/5 border border-white/10 rounded-2xl pl-12 pr-6 text-lg font-black text-white outline-none transition-all placeholder:text-white/5", modalTheme.inputFocus)}
                                    />
                                </div>
                            </div>

                            {/* Fee & Ziswaf */}
                            <div className="space-y-4 bg-white/5 p-5 rounded-[1.5rem] border border-white/5">
                                <div className="flex justify-between items-center text-[9px] font-black uppercase tracking-widest">
                                    <span className="text-white/40">Biaya Admin</span>
                                    <span className={modalTheme.accent}>
                                        {(() => {
                                            const amt = parseFloat(payAmount) || 0
                                            const feeConfig = schoolProfile?.adminFee || 0
                                            const feeType = schoolProfile?.adminFeeType || "FIXED"
                                            const fee = feeType === "PERCENTAGE" ? (amt * (feeConfig / 100)) : feeConfig
                                            return formatRupiah(fee)
                                        })()}
                                    </span>
                                </div>
                                <div className="h-px bg-white/5"></div>
                                <div className="space-y-3">
                                    <div className="flex justify-between items-center">
                                        <label className="text-[9px] font-black text-white/40 uppercase tracking-widest">Infaq / ZISWAF</label>
                                        <div className="flex bg-white/5 p-0.5 rounded-lg border border-white/5">
                                            <button 
                                                onClick={() => setPayBillZiswafType("FIXED")}
                                                className={cn("px-2 py-0.5 rounded-md text-[8px] font-black transition-all", payBillZiswafType === "FIXED" ? "bg-white/10 text-white" : "text-white/20")}
                                            >Rp</button>
                                            <button 
                                                onClick={() => setPayBillZiswafType("PERCENTAGE")}
                                                className={cn("px-2 py-0.5 rounded-md text-[8px] font-black transition-all", payBillZiswafType === "PERCENTAGE" ? "bg-white/10 text-white" : "text-white/20")}
                                            >%</button>
                                        </div>
                                    </div>
                                    <div className="relative">
                                        <input
                                            type="number"
                                            placeholder={`Nominal ${payBillZiswafType === "FIXED" ? "Rp" : "%"}`}
                                            value={payBillZiswaf}
                                            onChange={(e) => setPayBillZiswaf(e.target.value)}
                                            className={cn("w-full h-10 bg-white/5 border border-white/5 rounded-xl px-4 text-[10px] font-black text-white outline-none transition-all placeholder:text-white/5", modalTheme.inputFocus)}
                                        />
                                    </div>
                                </div>
                                <div className="h-px bg-white/20"></div>
                                <div className="flex justify-between items-center pt-1 font-black">
                                    <span className="text-[9px] text-white/40 uppercase tracking-widest leading-none">Total Potong Saldo</span>
                                    <span className="text-sm text-white">
                                        {(() => {
                                            const amt = parseFloat(payAmount) || 0
                                            const feeConfig = schoolProfile?.adminFee || 0
                                            const feeType = schoolProfile?.adminFeeType || "FIXED"
                                            const adminFee = feeType === "PERCENTAGE" ? (amt * (feeConfig / 100)) : feeConfig
                                            
                                            const zisAmount = parseFloat(payBillZiswaf) || 0
                                            const calculatedZiswaf = payBillZiswafType === "PERCENTAGE" ? (amt * (zisAmount / 100)) : zisAmount
                                            
                                            return formatRupiah(amt + adminFee + calculatedZiswaf)
                                        })()}
                                    </span>
                                </div>
                            </div>

                            <div className="space-y-2.5">
                                <label className="text-[9px] font-black text-white/40 uppercase tracking-widest ml-1">Pilih Metode</label>
                                <div className="grid grid-cols-1 gap-2">
                                    {schoolProfile?.enableSavings && (
                                        <>
                                            <button
                                                onClick={() => setSelectedBillPayMethod("DEPOSIT")}
                                                className={cn("flex items-center justify-between p-3.5 rounded-xl border transition-all active:scale-[0.98]", selectedBillPayMethod === 'DEPOSIT' ? 'bg-emerald-500/20 border-emerald-500' : 'bg-white/5 border-white/5')}
                                            >
                                                <div className="flex items-center gap-3 text-left">
                                                    <div className="w-9 h-9 rounded-lg bg-emerald-500/20 flex items-center justify-center text-emerald-400">
                                                        <Wallet className="w-5 h-5" />
                                                    </div>
                                                    <div>
                                                        <p className="font-bold text-white text-[13px] leading-tight">Dompet Siswa</p>
                                                        <p className="text-[8px] text-white/40 font-bold uppercase tracking-widest mt-0.5">{formatRupiah((financeData as any)?.savingsBalance || 0)}</p>
                                                    </div>
                                                </div>
                                                {selectedBillPayMethod === 'DEPOSIT' && <CheckCircle className="w-5 h-5 text-emerald-500" />}
                                            </button>

                                            <button
                                                onClick={() => setSelectedBillPayMethod("PURE_SAVINGS")}
                                                className={cn("flex items-center justify-between p-3.5 rounded-xl border transition-all active:scale-[0.98]", selectedBillPayMethod === 'PURE_SAVINGS' ? 'bg-indigo-500/20 border-indigo-500' : 'bg-white/5 border-white/5')}
                                            >
                                                <div className="flex items-center gap-3 text-left">
                                                    <div className="w-9 h-9 rounded-lg bg-indigo-500/20 flex items-center justify-center text-indigo-400">
                                                        <PiggyBank className="w-5 h-5" />
                                                    </div>
                                                    <div>
                                                        <p className="font-bold text-white text-[13px] leading-tight">Tabungan Murni</p>
                                                        <p className="text-[8px] text-white/40 font-bold uppercase tracking-widest mt-0.5">{formatRupiah((financeData as any)?.pureSavingsBalance || 0)}</p>
                                                    </div>
                                                </div>
                                                {selectedBillPayMethod === 'PURE_SAVINGS' && <CheckCircle className="w-5 h-5 text-indigo-500" />}
                                            </button>
                                        </>
                                    )}

                                    {schoolProfile?.enableMidtrans && (
                                        <button
                                            onClick={() => setSelectedBillPayMethod("MIDTRANS")}
                                            className={cn("flex items-center justify-between p-3.5 rounded-xl border transition-all active:scale-[0.98]", selectedBillPayMethod === 'MIDTRANS' ? modalTheme.itemActive : 'bg-white/5 border-white/5')}
                                        >
                                            <div className="flex items-center gap-3 text-left">
                                                <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center text-orange-400", modalTheme.iconBg)}>
                                                    <QrCode className="w-5 h-5" />
                                                </div>
                                                <div>
                                                    <p className="font-bold text-white text-[13px] leading-tight">QRIS / Online</p>
                                                    <p className="text-[8px] text-white/40 font-bold uppercase tracking-widest mt-0.5">Otomatis Terverifikasi</p>
                                                </div>
                                            </div>
                                            {selectedBillPayMethod === 'MIDTRANS' && <CheckCircle className={cn("w-5 h-5", modalTheme.check)} />}
                                        </button>
                                    )}

                                    {schoolProfile?.enableBankTransfer && (
                                        <div className="space-y-2">
                                            <button
                                                onClick={() => setSelectedBillPayMethod("TRANSFER")}
                                                className={`w-full flex items-center justify-between p-4 rounded-2xl border-2 transition-all active:scale-[0.98] ${selectedBillPayMethod === 'TRANSFER' ? 'bg-blue-500/20 border-blue-500' : 'bg-white/5 border-white/5'}`}
                                            >
                                                <div className="flex items-center gap-3 text-left">
                                                    <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center text-blue-400">
                                                        <History className="w-5 h-5" />
                                                    </div>
                                                    <div>
                                                        <p className="font-bold text-white text-sm">Transfer Bank</p>
                                                        <p className="text-[9px] text-white/40 font-bold uppercase tracking-widest">Manual (Admin)</p>
                                                    </div>
                                                </div>
                                                {selectedBillPayMethod === 'TRANSFER' && <CheckCircle className="w-5 h-5 text-blue-500" />}
                                            </button>

                                            {selectedBillPayMethod === 'TRANSFER' && (
                                                <div className="mx-1 p-5 bg-white/5 rounded-[2rem] border border-white/10 animate-in slide-in-from-top-4 duration-500 space-y-4">
                                                    <div className="grid grid-cols-1 gap-2 text-xs">
                                                        <div className="flex justify-between items-center py-1">
                                                            <span className="text-white/40 font-bold">Bank</span>
                                                            <span className="text-white font-black">{paymentSettings?.bankName || "-"}</span>
                                                        </div>
                                                        <div className="flex justify-between items-center py-1">
                                                            <span className="text-white/40 font-bold">No. Rekening</span>
                                                            <div className="flex items-center gap-2">
                                                                <span className="text-white font-black tracking-widest">{paymentSettings?.bankAccountNumber || "-"}</span>
                                                                <button
                                                                    onClick={() => {
                                                                        if (paymentSettings?.bankAccountNumber) {
                                                                            navigator.clipboard.writeText(paymentSettings.bankAccountNumber);
                                                                            toast.success("No. rekening disalin!");
                                                                        }
                                                                    }}
                                                                    className="p-1.5 hover:bg-white/10 rounded-lg transition-colors text-white/40 active:scale-95"
                                                                >
                                                                    <ClipboardCheck className="w-3.5 h-3.5 text-indigo-400" />
                                                                </button>
                                                            </div>
                                                        </div>
                                                        <div className="flex justify-between items-center py-1">
                                                            <span className="text-white/40 font-bold">Atas Nama</span>
                                                            <span className="text-white font-black">{paymentSettings?.bankAccountName || "-"}</span>
                                                        </div>
                                                    </div>

                                                    <div className="space-y-3">
                                                        <label className="text-[9px] font-black text-white/40 uppercase tracking-widest block text-center">Bukti Transfer</label>
                                                        {!proofPreview ? (
                                                            <label className="flex flex-col items-center justify-center w-full h-24 bg-white/5 border-2 border-dashed border-white/10 rounded-2xl cursor-pointer">
                                                                <Camera className="w-5 h-5 text-white/20 mb-1" />
                                                                <span className="text-[9px] font-bold text-white/30 uppercase tracking-widest">Upload Foto</span>
                                                                <input type="file" accept="image/*" className="hidden" onChange={handleProofFileChange} />
                                                            </label>
                                                        ) : (
                                                            <div className="relative w-full aspect-video rounded-2xl overflow-hidden border border-emerald-500/30 group">
                                                                <img src={proofPreview} className="w-full h-full object-cover" />
                                                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                                                    <button onClick={() => { setProofImage(null); setProofPreview(null); }} className="w-8 h-8 rounded-full bg-rose-500 text-white flex items-center justify-center"><X className="w-4 h-4" /></button>
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {schoolProfile?.enableCash && (
                                        <button
                                            onClick={() => setSelectedBillPayMethod("CASH")}
                                            className={`flex items-center justify-between p-4 rounded-2xl border-2 transition-all active:scale-[0.98] ${selectedBillPayMethod === 'CASH' ? 'bg-amber-500/20 border-amber-500' : 'bg-white/5 border-white/5'}`}
                                        >
                                            <div className="flex items-center gap-3 text-left">
                                                <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center text-amber-400">
                                                    <Wallet className="w-5 h-5" />
                                                </div>
                                                <div>
                                                    <p className="font-bold text-white text-sm">Bayar Tunai</p>
                                                    <p className="text-[9px] text-white/40 font-bold uppercase tracking-widest">Admin Sekolah</p>
                                                </div>
                                            </div>
                                            {selectedBillPayMethod === 'CASH' && <CheckCircle className="w-5 h-5 text-amber-500" />}
                                        </button>
                                    )}
                                </div>
                            </div>

                            <Button
                                onClick={() => {
                                    if (!selectedBillPayMethod) return toast.error("Pilih metode pembayaran");
                                    handlePayBill(selectedBillForPay, selectedBillPayMethod);
                                    if (selectedBillPayMethod !== 'TRANSFER' && selectedBillPayMethod !== 'MIDTRANS') setIsPayModalOpen(false);
                                }}
                                disabled={loading || !selectedBillPayMethod}
                                className={cn("w-full h-14 rounded-2xl text-white text-base font-black border mt-2 active:scale-95 transition-all gap-2", modalTheme.button)}
                            >
                                {loading ? (
                                    <><RefreshCcw className="w-5 h-5 animate-spin" /> Memproses...</>
                                ) : (
                                    "Konfirmasi Pembayaran"
                                )}
                            </Button>
                        </div>
                    </div>
                </div>
            )}
            {/* Transfer Modal - Premium Wallet Style */}
            {isTransferModalOpen && (
                <div className="fixed inset-0 z-[150] flex items-end justify-center animate-in fade-in duration-300">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsTransferModalOpen(false)}></div>
                    <div className={cn("relative w-full rounded-t-[2rem] p-6 pb-12 animate-in slide-in-from-bottom duration-500 max-h-[90vh] overflow-y-auto no-scrollbar shadow-2xl border-t", modalTheme.bg, modalTheme.border)}>
                        <div className="w-10 h-1 bg-white/10 rounded-full mx-auto mb-6"></div>

                        <div className="flex items-center gap-3 mb-6">
                            <div className={cn("w-10 h-10 rounded-xl border flex items-center justify-center", modalTheme.iconBg, modalTheme.border, modalTheme.iconText)}>
                                <Send className="w-6 h-6" />
                            </div>
                            <div>
                                <h3 className="text-lg font-black text-white tracking-tight leading-none">Kirim Dana</h3>
                                <p className="text-[9px] font-bold text-white/40 uppercase tracking-widest mt-1">Transfer saldo dompet</p>
                            </div>
                        </div>

                        <div className="space-y-6">
                            {/* Destination Type Toggle */}
                            <div className="flex bg-white/5 p-1 rounded-xl gap-1">
                                <button
                                    onClick={() => { setTransferTarget('FRIEND'); setSelectedFriend(null); }}
                                    className={cn(
                                        "flex-1 py-3 rounded-lg font-black text-[10px] uppercase tracking-widest transition-all active:scale-95",
                                        transferTarget === 'FRIEND' ? "bg-white text-slate-900 shadow-lg" : "text-white/40 border border-transparent hover:text-white"
                                    )}
                                >
                                    Penerima Lain
                                </button>
                                <button
                                    onClick={() => { setTransferTarget('SELF_SAVINGS'); setSelectedFriend(null); }}
                                    className={cn(
                                        "flex-1 py-3 rounded-lg font-black text-[10px] uppercase tracking-widest transition-all active:scale-95",
                                        transferTarget === 'SELF_SAVINGS' ? "bg-white text-slate-900 shadow-lg" : "text-white/40 border border-transparent hover:text-white"
                                    )}
                                >
                                    Tabungan Sendiri
                                </button>
                            </div>

                            {/* Friend Selector */}
                            {transferTarget === 'FRIEND' && (
                                <div className="space-y-4">
                                    <label className="text-[10px] font-black text-white/40 uppercase tracking-[0.25em] ml-1">Nama / NIS Penerima</label>
                                    {!selectedFriend ? (
                                        <div className="relative">
                                            <div className="absolute left-5 top-1/2 -translate-y-1/2 text-white/20">
                                                <Search className="w-5 h-5" />
                                            </div>
                                            <input
                                                type="text"
                                                placeholder="Cari teman di sini..."
                                                className="w-full h-16 bg-white/5 border-2 border-white/10 rounded-2xl pl-14 pr-6 text-base font-black text-white placeholder:text-white/5 focus:border-indigo-500/50 outline-none transition-all"
                                                onChange={(e) => onSearchStudents(e.target.value)}
                                            />
                                            {isSearchingStudents && (
                                                <div className="absolute right-5 top-1/2 -translate-y-1/2">
                                                    <RefreshCcw className="w-5 h-5 text-indigo-400 animate-spin" />
                                                </div>
                                            )}
                                            {/* Results List */}
                                            {studentSearchResults.length > 0 && (
                                                <div className="absolute top-full left-0 right-0 mt-3 bg-slate-800 rounded-3xl border border-white/10 shadow-2xl overflow-hidden z-[160] animate-in fade-in slide-in-from-top-4">
                                                    <div className="max-h-60 overflow-y-auto no-scrollbar py-2">
                                                        {studentSearchResults.map((s, idx) => (
                                                            <button
                                                                key={idx}
                                                                onClick={() => {
                                                                    setSelectedFriend(s);
                                                                    setStudentSearchResults([]);
                                                                }}
                                                                className="w-full flex items-center gap-4 px-6 py-4 hover:bg-white/5 transition-all text-left active:bg-white/10"
                                                            >
                                                                <div className="w-12 h-12 rounded-xl overflow-hidden bg-white/10 flex-shrink-0 border border-white/5">
                                                                    {s.photo ? (
                                                                        <img src={s.photo} className="w-full h-full object-cover" alt="" />
                                                                    ) : (
                                                                        <div className="w-full h-full flex items-center justify-center font-bold text-white/20 text-lg uppercase">{s.name[0]}</div>
                                                                    )}
                                                                </div>
                                                                <div className="flex-1 min-w-0">
                                                                    <p className="font-black text-white text-base truncate">{s.name}</p>
                                                                    <p className="text-[10px] font-bold text-white/30 uppercase tracking-widest mt-0.5">{s.rombel?.name || '-'} • NIS {s.nis}</p>
                                                                </div>
                                                                <Plus className="w-5 h-5 text-white/10" />
                                                            </button>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="flex items-center gap-5 bg-white/5 p-5 rounded-[2rem] border-2 border-indigo-500/30 animate-in zoom-in-95 duration-300">
                                            <div className="w-16 h-16 rounded-2xl overflow-hidden shadow-xl border-2 border-indigo-500/20">
                                                {selectedFriend.photo ? (
                                                    <img src={selectedFriend.photo} className="w-full h-full object-cover" />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center bg-indigo-500/10 text-indigo-400 font-bold text-2xl uppercase">{selectedFriend.name[0]}</div>
                                                )}
                                            </div>
                                            <div className="flex-1">
                                                <p className="font-black text-white text-lg tracking-tight leading-none mb-1.5">{selectedFriend.name}</p>
                                                <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">{selectedFriend.rombel?.name || '-'} • NIS {selectedFriend.nis}</p>
                                            </div>
                                            <button
                                                onClick={() => setSelectedFriend(null)}
                                                className="w-11 h-11 rounded-full bg-white/10 flex items-center justify-center text-white/40 hover:text-white transition-all active:scale-95"
                                            >
                                                <RefreshCcw className="w-5 h-5" />
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )}

                            {transferTarget === 'SELF_SAVINGS' && (
                                <div className="bg-indigo-500/10 p-6 rounded-[2rem] border border-indigo-500/20 flex flex-col items-center text-center gap-4 animate-in fade-in slide-in-from-right-4">
                                    <div className="w-16 h-16 rounded-[1.5rem] bg-indigo-500/20 flex items-center justify-center text-indigo-400 shadow-lg shadow-indigo-900/40">
                                        <PiggyBank className="w-9 h-9" />
                                    </div>
                                    <div>
                                        <h4 className="text-lg font-black text-white tracking-tight">Tabungan Murni</h4>
                                        <p className="text-xs font-bold text-indigo-300/60 leading-relaxed mt-2 max-w-[200px] mx-auto uppercase tracking-tighter">Saldo akan dipindahkan ke tabungan masa depan Anda</p>
                                    </div>
                                </div>
                            )}

                            {/* Amount Input */}
                            <div className="space-y-4">
                                <div className="flex items-center justify-between px-1">
                                    <label className="text-[10px] font-black text-white/40 uppercase tracking-[0.25em]">Nominal Transfer</label>
                                    <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Saldo: {formatRupiah((financeData as any)?.savingsBalance || 0)}</span>
                                </div>
                                <div className="relative">
                                    <div className="absolute left-6 top-1/2 -translate-y-1/2 text-2xl font-black text-indigo-400">Rp</div>
                                    <input
                                        type="number"
                                        placeholder="0"
                                        value={transferAmount}
                                        onChange={(e) => setTransferAmount(e.target.value)}
                                        className="w-full h-20 bg-white/5 border-2 border-white/10 rounded-[2rem] pl-20 pr-8 text-3xl font-black text-white focus:border-indigo-500/50 outline-none transition-all placeholder:text-white/5 shadow-inner"
                                    />
                                </div>
                                {/* Presets */}
                                <div className="grid grid-cols-3 gap-3 pt-2">
                                    {["10000", "50000", "100000"].map(val => (
                                        <button
                                            key={val}
                                            onClick={() => setTransferAmount(val)}
                                            className="py-3 bg-white/5 border border-white/10 rounded-xl text-white font-black text-xs transition-all active:scale-95 hover:bg-white/10"
                                        >
                                            +{formatRupiah(parseInt(val)).replace('Rp ', '')}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <Button
                            onClick={handleTransfer}
                            disabled={isProcessingTransfer}
                            className="w-full h-16 rounded-2xl bg-indigo-500 hover:bg-indigo-600 text-white text-lg font-black shadow-xl shadow-indigo-500/20 border border-indigo-400 mt-5 active:scale-95 transition-all gap-3"
                        >
                            {isProcessingTransfer ? (
                                <><RefreshCcw className="w-6 h-6 animate-spin" /> Memproses...</>
                            ) : (
                                "Kirim Sekarang"
                            )}
                        </Button>
                    </div>
                </div>
            )}
            {/* Withdrawal Modal */}
            {isWithdrawalModalOpen && (
                <div className="fixed inset-0 z-[150] flex flex-col justify-end sm:justify-center items-center px-4">
                    <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xl" onClick={() => {
                        setIsWithdrawalModalOpen(false)
                        setWithdrawalZiswaf("")
                        setWithdrawalZiswafType("FIXED")
                    }}></div>

                    <div className={cn("relative w-full max-w-lg border rounded-[2rem] p-6 shadow-2xl animate-in slide-in-from-bottom duration-500 overflow-hidden", modalTheme.bg, modalTheme.border)}>
                        <div className="w-10 h-1 bg-white/10 rounded-full mx-auto mb-5"></div>

                        {/* Modal Header */}
                        <div className="flex items-center justify-between mb-6 relative z-10">
                            <div className="flex items-center gap-3">
                                <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center", modalTheme.iconBg, modalTheme.accent)}>
                                    <ArrowDownToLine className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-black text-white tracking-tight leading-none">Penarikan Tabungan</h3>
                                    <p className="text-[9px] font-bold text-rose-300/40 uppercase tracking-widest mt-1">Tarik dana dari tabungan murni</p>
                                </div>
                            </div>
                            <button onClick={() => {
                                setIsWithdrawalModalOpen(false)
                                setWithdrawalZiswaf("")
                                setWithdrawalZiswafType("FIXED")
                            }} className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-white/40 active:scale-90 transition-all border border-white/5 hover:text-white">
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <div className="space-y-5 relative z-10">
                            {/* Balance Card */}
                            <div className="bg-white/5 p-4 rounded-2xl border border-white/5 flex flex-col items-center text-center gap-1">
                                <p className="text-[9px] font-black text-white/20 uppercase tracking-widest">Saldo Tersedia</p>
                                <h4 className={cn("text-xl font-black tracking-tighter", modalTheme.accent)}>
                                    {formatRupiah((financeData as any)?.pureSavingsBalance || 0)}
                                </h4>
                            </div>

                            {/* Amount Input */}
                            <div className="space-y-2">
                                <label className="text-[9px] font-black text-white/40 uppercase tracking-widest ml-1">Nominal Penarikan</label>
                                <div className="relative group">
                                    <div className={cn("absolute left-5 top-1/2 -translate-y-1/2 text-lg font-black transition-colors", modalTheme.accent)}>Rp</div>
                                    <input
                                        type="number"
                                        placeholder="0"
                                        value={withdrawalAmount}
                                        onChange={(e) => setWithdrawalAmount(e.target.value)}
                                        className={cn("w-full h-14 bg-white/5 border border-white/10 rounded-2xl pl-16 pr-6 text-xl font-black text-white outline-none transition-all placeholder:text-white/5", modalTheme.inputFocus)}
                                    />
                                </div>
                                {/* Presets */}
                                <div className="grid grid-cols-3 gap-2">
                                    {["50000", "100000", "500000"].map(val => (
                                        <button
                                            key={val}
                                            onClick={() => setWithdrawalAmount(val)}
                                            className="py-2.5 bg-white/5 border border-white/10 rounded-lg text-white font-black text-[9px] transition-all active:scale-95 hover:bg-white/10"
                                        >
                                            {formatRupiah(parseInt(val)).replace('Rp ', '')}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Admin Fee Info & Ziswaf Input */}
                            <div className="space-y-4 bg-white/5 p-5 rounded-[1.5rem] border border-white/5">
                                <div className="flex justify-between items-center">
                                    <p className="text-[9px] font-black text-white/40 uppercase tracking-widest">Biaya Admin</p>
                                    <p className="text-[10px] font-black text-rose-400">
                                        {(() => {
                                            const amt = parseFloat(withdrawalAmount) || 0
                                            const feeConfig = schoolProfile?.adminFee || 0
                                            const feeType = schoolProfile?.adminFeeType || "FIXED"
                                            const fee = feeType === "PERCENTAGE" ? (amt * (feeConfig / 100)) : feeConfig
                                            return formatRupiah(fee)
                                        })()}
                                    </p>
                                </div>

                                <div className="h-px bg-white/5"></div>

                                <div className="space-y-3">
                                    <div className="flex justify-between items-center">
                                        <label className="text-[9px] font-black text-white/40 uppercase tracking-widest">Infaq / ZISWAF</label>
                                        <div className="flex bg-white/5 p-0.5 rounded-lg border border-white/5">
                                            <button 
                                                onClick={() => setWithdrawalZiswafType("FIXED")}
                                                className={cn("px-2 py-1 rounded-md text-[8px] font-black transition-all", withdrawalZiswafType === "FIXED" ? "bg-white/10 text-white" : "text-white/20")}
                                            >Rp</button>
                                            <button 
                                                onClick={() => setWithdrawalZiswafType("PERCENTAGE")}
                                                className={cn("px-2 py-1 rounded-md text-[8px] font-black transition-all", withdrawalZiswafType === "PERCENTAGE" ? "bg-white/10 text-white" : "text-white/20")}
                                            >%</button>
                                        </div>
                                    </div>
                                    <div className="relative">
                                        <div className={cn("absolute left-4 top-1/2 -translate-y-1/2 text-[10px] font-black text-white/20")}>
                                            {withdrawalZiswafType === "FIXED" ? "Rp" : "%"}
                                        </div>
                                        <input
                                            type="number"
                                            placeholder="0"
                                            value={withdrawalZiswaf}
                                            onChange={(e) => setWithdrawalZiswaf(e.target.value)}
                                            className={cn("w-full h-10 bg-white/5 border border-white/5 rounded-xl pl-10 pr-4 text-[11px] font-black text-white outline-none transition-all placeholder:text-white/5", modalTheme.inputFocus)}
                                        />
                                    </div>
                                </div>

                                <div className="h-px bg-white/20"></div>

                                <div className="flex justify-between items-center pt-1">
                                    <p className="text-[9px] font-black text-white/40 uppercase tracking-widest">Total Potong Saldo</p>
                                    <p className="text-sm font-black text-white">
                                        {(() => {
                                            const amt = parseFloat(withdrawalAmount) || 0
                                            const feeConfig = schoolProfile?.adminFee || 0
                                            const feeType = schoolProfile?.adminFeeType || "FIXED"
                                            const adminFee = feeType === "PERCENTAGE" ? (amt * (feeConfig / 100)) : feeConfig
                                            
                                            const zisAmount = parseFloat(withdrawalZiswaf) || 0
                                            const zisType = withdrawalZiswafType
                                            const zisCalculation = zisType === "PERCENTAGE" ? (amt * (zisAmount / 100)) : zisAmount
                                            
                                            return formatRupiah(amt + adminFee + zisCalculation)
                                        })()}
                                    </p>
                                </div>
                            </div>

                            {/* Description Input */}
                            <div className="space-y-2">
                                <label className="text-[9px] font-black text-white/40 uppercase tracking-widest ml-1">Alasan (Optional)</label>
                                <input
                                    type="text"
                                    placeholder="Cth: Keperluan sekolah"
                                    value={withdrawalDesc}
                                    onChange={(e) => setWithdrawalDesc(e.target.value)}
                                    className={cn("w-full h-12 bg-white/5 border border-white/5 rounded-xl px-4 text-xs font-bold text-white outline-none transition-all placeholder:text-white/5", modalTheme.inputFocus)}
                                />
                            </div>

                            <Button
                                onClick={handleWithdrawalRequest}
                                disabled={isProcessingWithdrawal}
                                className={cn("w-full h-16 rounded-2xl text-white text-lg font-black border mt-4 active:scale-95 transition-all gap-3", modalTheme.button)}
                            >
                                {isProcessingWithdrawal ? (
                                    <><RefreshCcw className="w-6 h-6 animate-spin" /> Mengirim...</>
                                ) : (
                                    <><Plus className="w-6 h-6" /> Ajukan Penarikan</>
                                )}
                            </Button>

                            <p className="text-[8px] text-center text-white/20 font-medium px-4 leading-normal">
                                * Penarikan akan diproses maksimal 24 jam setelah diverifikasi oleh admin sekolah.
                            </p>
                        </div>
                    </div>
                </div>
            )}
            {/* Ziswaf Modal */}
            {isZiswafModalOpen && (
                <div className="fixed inset-0 z-[150] flex flex-col justify-end sm:justify-center items-center px-4">
                    <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xl" onClick={() => setIsZiswafModalOpen(false)}></div>

                    <div className={cn("relative w-full max-w-lg border rounded-[2rem] p-6 shadow-2xl animate-in slide-in-from-bottom duration-500 overflow-hidden", modalTheme.bg, modalTheme.border)}>
                        <div className="w-10 h-1 bg-white/10 rounded-full mx-auto mb-5"></div>

                        {/* Modal Header */}
                        <div className="flex items-center justify-between mb-6 relative z-10">
                            <div className="flex items-center gap-3">
                                <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center bg-emerald-500/20 text-emerald-400")}>
                                    <HeartHandshake className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-black text-white tracking-tight leading-none">Setoran ZISWAF</h3>
                                    <p className="text-[9px] font-bold text-emerald-300/40 uppercase tracking-widest mt-1">Zakat, Infak, Sodaqoh, Wakaf</p>
                                </div>
                            </div>
                            <button onClick={() => setIsZiswafModalOpen(false)} className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-white/40 active:scale-90 transition-all border border-white/5 hover:text-white">
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <div className="space-y-4 relative z-10 max-h-[70vh] overflow-y-auto no-scrollbar pb-2">
                            {/* Category Select */}
                            <div className="space-y-2">
                                <label className="text-[9px] font-black text-white/40 uppercase tracking-widest ml-1">Kategori</label>
                                <select 
                                    className="w-full h-12 bg-white/5 border border-white/10 rounded-xl px-4 text-xs font-bold text-white outline-none transition-all focus:border-emerald-500/50"
                                    value={ziswafCategory}
                                    onChange={(e) => setZiswafCategory(e.target.value as any)}
                                >
                                    <option value="INFAK" className="text-slate-900">Infak</option>
                                    <option value="ZAKAT" className="text-slate-900">Zakat</option>
                                    <option value="SODAQAOH" className="text-slate-900">Sodaqoh</option>
                                    <option value="WAKAF" className="text-slate-900">Wakaf</option>
                                </select>
                            </div>

                            {/* Amount Input */}
                            <div className="space-y-2">
                                <label className="text-[9px] font-black text-white/40 uppercase tracking-widest ml-1">Nominal (Rp)</label>
                                <div className="relative group">
                                    <div className="absolute left-5 top-1/2 -translate-y-1/2 text-lg font-black transition-colors text-emerald-400">Rp</div>
                                    <input
                                        type="number"
                                        placeholder="0"
                                        value={ziswafAmount}
                                        onChange={(e) => setZiswafAmount(e.target.value)}
                                        className="w-full h-14 bg-white/5 border border-white/10 rounded-2xl pl-16 pr-6 text-xl font-black text-white outline-none transition-all placeholder:text-white/5 focus:border-emerald-500/50"
                                    />
                                </div>
                            </div>
                            
                            {/* Payment Methods */}
                            <div className="space-y-2">
                                <label className="text-[9px] font-black text-white/40 uppercase tracking-widest ml-1">Metode Pembayaran</label>
                                <div className="grid grid-cols-1 gap-2">
                                    <button
                                        onClick={() => setZiswafPaymentMethod("CASH")}
                                        className={cn("flex items-center justify-between p-3.5 rounded-2xl border transition-all active:scale-[0.98]", ziswafPaymentMethod === 'CASH' ? 'bg-emerald-500/20 border-emerald-500' : 'bg-white/5 border-white/5 hover:border-white/10')}
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center", ziswafPaymentMethod === 'CASH' ? 'bg-emerald-500 text-white' : 'bg-white/10 text-white/50')}>
                                                <Wallet className="w-5 h-5" />
                                            </div>
                                            <div className="text-left">
                                                <p className={cn("text-xs font-black", ziswafPaymentMethod === 'CASH' ? 'text-white' : 'text-white/70')}>Tunai / Langsung</p>
                                                <p className="text-[9px] text-white/40 font-bold uppercase tracking-widest mt-0.5">Serahkan uang secara tunai</p>
                                            </div>
                                        </div>
                                    </button>
                                    <button
                                        onClick={() => setZiswafPaymentMethod("MIDTRANS")}
                                        className={cn("flex items-center justify-between p-3.5 rounded-2xl border transition-all active:scale-[0.98]", ziswafPaymentMethod === 'MIDTRANS' ? 'bg-emerald-500/20 border-emerald-500' : 'bg-white/5 border-white/5 hover:border-white/10')}
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center", ziswafPaymentMethod === 'MIDTRANS' ? 'bg-emerald-500 text-white' : 'bg-white/10 text-white/50')}>
                                                <Globe className="w-5 h-5" />
                                            </div>
                                            <div className="text-left">
                                                <p className={cn("text-xs font-black", ziswafPaymentMethod === 'MIDTRANS' ? 'text-white' : 'text-white/70')}>Midtrans / QRIS / Transfer VA</p>
                                                <p className="text-[9px] text-white/40 font-bold uppercase tracking-widest mt-0.5">Bayar instan online</p>
                                            </div>
                                        </div>
                                    </button>
                                    <button
                                        onClick={() => setZiswafPaymentMethod("DEPOSIT")}
                                        className={cn("flex items-center justify-between p-3.5 rounded-2xl border transition-all active:scale-[0.98]", ziswafPaymentMethod === 'DEPOSIT' ? 'bg-emerald-500/20 border-emerald-500' : 'bg-white/5 border-white/5 hover:border-white/10')}
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center", ziswafPaymentMethod === 'DEPOSIT' ? 'bg-emerald-500 text-white' : 'bg-white/10 text-white/50')}>
                                                <CreditCard className="w-5 h-5" />
                                            </div>
                                            <div className="text-left">
                                                <p className={cn("text-xs font-black", ziswafPaymentMethod === 'DEPOSIT' ? 'text-white' : 'text-white/70')}>Potong Dompet Siswa</p>
                                                <p className="text-[9px] text-white/40 font-bold uppercase tracking-widest mt-0.5">{formatRupiah((financeData as any)?.savingsBalance || 0)}</p>
                                            </div>
                                        </div>
                                    </button>
                                    <button
                                        onClick={() => setZiswafPaymentMethod("PURE_SAVINGS")}
                                        className={cn("flex items-center justify-between p-3.5 rounded-2xl border transition-all active:scale-[0.98]", ziswafPaymentMethod === 'PURE_SAVINGS' ? 'bg-emerald-500/20 border-emerald-500' : 'bg-white/5 border-white/5 hover:border-white/10')}
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center", ziswafPaymentMethod === 'PURE_SAVINGS' ? 'bg-emerald-500 text-white' : 'bg-white/10 text-white/50')}>
                                                <PiggyBank className="w-5 h-5" />
                                            </div>
                                            <div className="text-left">
                                                <p className={cn("text-xs font-black", ziswafPaymentMethod === 'PURE_SAVINGS' ? 'text-white' : 'text-white/70')}>Tabungan Murni</p>
                                                <p className="text-[9px] text-white/40 font-bold uppercase tracking-widest mt-0.5">{formatRupiah((financeData as any)?.pureSavingsBalance || 0)}</p>
                                            </div>
                                        </div>
                                    </button>
                                </div>
                            </div>
                            
                            {/* Notes Input */}
                            <div className="space-y-2">
                                <label className="text-[9px] font-black text-white/40 uppercase tracking-widest ml-1">Catatan / Doa (Opsional)</label>
                                <input
                                    type="text"
                                    placeholder="Atas nama keluarga..."
                                    value={ziswafNotes}
                                    onChange={(e) => setZiswafNotes(e.target.value)}
                                    className="w-full h-12 bg-white/5 border border-white/5 rounded-xl px-4 text-xs font-bold text-white outline-none transition-all placeholder:text-white/5 focus:border-emerald-500/50"
                                />
                            </div>

                            <Button
                                onClick={handleZiswafSubmit}
                                disabled={isProcessingZiswaf}
                                className="w-full h-16 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-lg font-black border border-emerald-500/50 mt-4 active:scale-95 transition-all gap-3 shadow-lg shadow-emerald-600/20"
                            >
                                {isProcessingZiswaf ? (
                                    <><RefreshCcw className="w-6 h-6 animate-spin" /> Memproses...</>
                                ) : (
                                    <><HeartHandshake className="w-6 h-6" /> Ajukan Setoran</>
                                )}
                            </Button>
                        </div>
                    </div>
                </div>
            )}
            {/* Mandatory Notification Prompt Overlay */}
            {showNotificationPrompt && (
                <div className="fixed inset-0 z-[9999] bg-[#0f172a]/80 backdrop-blur-3xl flex items-center justify-center p-6 animate-in fade-in duration-500">
                    <div className="w-full max-w-sm bg-white/10 border border-white/20 rounded-[40px] p-8 text-center flex flex-col items-center gap-6 shadow-2xl relative overflow-hidden">
                        {/* Background Glow */}
                        <div className="absolute -top-10 -right-10 w-32 h-32 bg-orange-500/20 blur-3xl rounded-full" />
                        <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-purple-500/20 blur-3xl rounded-full" />

                        <div className="w-24 h-24 rounded-[32px] bg-gradient-to-br from-orange-500 to-amber-600 flex items-center justify-center text-white shadow-xl shadow-orange-500/30 relative">
                            <Bell className="w-12 h-12 animate-bounce" />
                            <div className="absolute -top-1 -right-1 w-6 h-6 bg-white rounded-full flex items-center justify-center">
                                <Plus className="w-4 h-4 text-orange-500" strokeWidth={4} />
                            </div>
                        </div>

                        <div className="space-y-3 relative z-10">
                            <h3 className="text-white text-2xl font-black leading-tight tracking-tight">Siap Untuk Belajar?</h3>
                            <p className="text-white/60 text-sm font-bold leading-relaxed px-4">
                                Aktifkan notifikasi sekarang agar tidak ketinggalan info jadwal, tugas, dan pengumuman penting langsung di HP-mu!
                            </p>
                        </div>

                        <div className="w-full space-y-4 pt-4">
                            <button
                                onClick={handleRequestNotification}
                                className="w-full bg-orange-500 hover:bg-orange-600 text-white h-14 rounded-2xl font-black text-sm uppercase tracking-[0.1em] shadow-lg shadow-orange-500/20 transition-all active:scale-[0.98] flex items-center justify-center gap-3"
                            >
                                <CheckCircle className="w-5 h-5" /> Mulai Belajar
                            </button>
                            <p className="text-white/30 text-[10px] font-black uppercase tracking-widest">Akses notifikasi wajib bagi seluruh siswa</p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
