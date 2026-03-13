"use client"

import { useState, useEffect, useMemo, useRef } from "react"
import { toast } from "sonner"
import { checkIn, checkOut, getFinancialData, getProducts, buyProduct, getTodaySchedule, checkInLesson, getAttendanceHistory, getLastScheduleTime, updateStudentProfile, getStudentActivities, uploadActivity, getAllStudentActivities, searchAndGetFriends, deleteStudentActivity, recordStoryView, fetchPublicProfile, getPaymentSettings, requestDeposit, createMidtransSnapToken, recordActivity, getFollowStats, getSchoolProfile, getHolidayToday, payBillAction, getStudentAcademicInsights, getStudentGrades } from "./actions"
import { toggleLike, addComment, getComments, toggleFollow } from "../dashboard/social/actions"
import CameraCapture from "./CameraCapture"
import { Globe, LogOut, MapPin as MapPinIcon, QrCode, User, Home, ShoppingBag, CreditCard, History, Plus, Minus, CheckCircle, Clock, AlertCircle, BookOpen, Fingerprint, GraduationCap, ClipboardList, PenTool, LayoutDashboard, ClipboardCheck, RefreshCcw, X, ChevronLeft, Camera, Save, Phone, Briefcase, Users, Heart, Edit3, Image as ImageIcon, MoreVertical, Settings, ToggleLeft, ToggleRight, Share2, Info, MessageSquare, Search, Bell, MessageCircle, ThumbsUp, Video, Trash2, Wallet, PiggyBank, Smile, MoreHorizontal, Send, Palmtree, MapPin, Trophy } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { signOut } from "next-auth/react"
import { format, formatDistanceToNow } from "date-fns"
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
    const [financeData, setFinanceData] = useState<{ bills: any[], transactions: any[] } | null>(null)
    const [products, setProducts] = useState<any[]>([])
    const [followStats, setFollowStats] = useState<{ followers: any[], following: any[], followerCount: number, followingCount: number }>({ followers: [], following: [], followerCount: 0, followingCount: 0 })
    const [isFriendsListOpen, setIsFriendsListOpen] = useState(false)
    const [friendTab, setFriendTab] = useState<'followers' | 'following'>('following')
    const [friendListMode, setFriendListMode] = useState<'view' | 'share'>('view')
    const [cart, setCart] = useState<{ productId: string, quantity: number, product: any }[]>([])
    const [schedule, setSchedule] = useState<any[]>([])
    const [now, setNow] = useState<Date | null>(null)
    const [financeView, setFinanceView] = useState<'bills' | 'history' | 'deposit'>('bills')
    const [attendanceHistory, setAttendanceHistory] = useState<{ daily: any[], lessons: any[] }>({ daily: [], lessons: [] })
    const [lastSchedTime, setLastSchedTime] = useState<string>("15:00")
    const [gradesData, setGradesData] = useState<any>(null)
    const [gradesSubTab, setGradesSubTab] = useState<'per-subject' | 'recap' | 'remedial'>('per-subject')
    const [confirmModal, setConfirmModal] = useState<{
        isOpen: boolean;
        title: string;
        message: string;
        onConfirm: () => void;
        type?: 'danger' | 'info';
    }>({ isOpen: false, title: '', message: '', onConfirm: () => { } })
    
    useEffect(() => {
        loadFollowStats()
        // Listen for internal profile updates
        const handler = () => loadFollowStats()
        window.addEventListener('refreshFollowers', handler)
        // Bind global function for share icon access in PostCard
        ;(window as any).openFriendsList = (tab: any, mode: 'view' | 'share' = 'view') => {
            setFriendTab(tab || 'following')
            setFriendListMode(mode)
            setIsFriendsListOpen(true)
        }
        return () => window.removeEventListener('refreshFollowers', handler)
    }, [])

    const loadFollowStats = async () => {
        const stats: any = await getFollowStats()
        if (stats.success) {
            setFollowStats({
                followers: stats.followers,
                following: stats.following,
                followerCount: stats.followerCount,
                followingCount: stats.followingCount
            })
        }
    }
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
    const [academicInsights, setAcademicInsights] = useState<any>(null)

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
    const [storyViewer, setStoryViewer] = useState({
        isOpen: false,
        activeUserIndex: 0,
        activeSegmentIndex: 0
    })
    const [storyProgress, setStoryProgress] = useState(0)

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

    // Fetch Data on Tab Change
    useEffect(() => {
        setNow(new Date())
        const t = setInterval(() => setNow(new Date()), 1000)

        // Fetch core status regardless of tab to ensure consistent "Locked" state
        getTodaySchedule().then(setSchedule)
        getHolidayToday().then(setHoliday)

        if ((activeTab === 'home' || activeTab === 'finance') && !financeData) {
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
        if (activeTab === 'absen') {
            getAttendanceHistory().then(setAttendanceHistory)
            getLastScheduleTime().then(t => setLastSchedTime(t || "15:00"))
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

        if (activeTab === 'home') {
            getStudentAcademicInsights().then(setAcademicInsights)
        }
        if (activeTab === 'grades' && !gradesData) {
            setLoading(true)
            getStudentGrades().then(data => {
                setGradesData(data)
                setLoading(false)
            })
        }

        return () => clearInterval(t)
    }, [activeTab])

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
                
                const active = sessionsData.find(s => s.status === 'RUNNING' && s.participation && !s.isSubmitted);
                if (active) {
                    router.replace(`/mobile-siswa/ujian/dashboard`);
                }
            } catch (e) {}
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

        if (menuName === 'Nilai') {
            setLoading(true)
            const grades = await getStudentGrades()
            setGradesData(grades)
            setLoading(false)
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

    const nowTime = now ? format(now, "HH:mm") : "00:00"
    const canCheckOut = attendance?.checkIn && !attendance?.checkOut && nowTime >= lastSchedTime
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
        if (remaining <= 0) return

        if (method === 'DEPOSIT') {
            const balance = (financeData as any)?.savingsBalance || 0
            if (balance < remaining) {
                return toast.error(`Saldo tidak mencukupi. Saldo: ${formatRupiah(balance)}`)
            }

            if (!confirm(`Bayar tagihan "${bill.title}" sebesar ${formatRupiah(remaining)} menggunakan saldo deposit?`)) return
        }

        setLoading(true)
        try {
            const res = await payBillAction(bill.id, remaining, method)
            if (res.success) {
                toast.success("Pembayaran berhasil!")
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

    const handleToggleFollow = async (id: string, isFromTagModal: boolean = false) => {
        const toggleRes = await toggleFollow(id);
        if (toggleRes.success) {
            setSearchResults(prev => prev.map(f => f.id === id ? { ...f, isFollowing: toggleRes.isFollowing } : f));
            
            toast.success(toggleRes.isFollowing ? "Berhasil mengikuti pengguna ini" : "Batal mengikuti.");
            
            // Refresh stats
            loadFollowStats();

            if (!isFromTagModal) {
                // Refresh activities to include/exclude friend
                getAllStudentActivities().then(res => {
                    if (res.success && res.activities) setAllActivities(res.activities)
                })
            }
        }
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
                const res = await createMidtransSnapToken(amount)
                if (res.success && res.token) {
                    // @ts-ignore
                    window.snap.pay(res.token, {
                        onSuccess: function(result: any) {
                            toast.success("Pembayaran berhasil!")
                            setIsDepositModalOpen(false)
                            setDepositAmount("")
                            setSelectedPaymentMethod(null)
                            getFinancialData().then(setFinanceData)
                        },
                        onPending: function(result: any) {
                            toast.info("Pembayaran tertunda. Harap selesaikan pembayaran.")
                            setIsDepositModalOpen(false)
                            setDepositAmount("")
                            setSelectedPaymentMethod(null)
                            getFinancialData().then(setFinanceData)
                        },
                        onError: function(result: any) {
                            toast.error("Pembayaran gagal.")
                        },
                        onClose: function() {
                            toast.info("Pembayaran ditutup.")
                        }
                    })
                } else {
                    toast.error(res.error || "Gagal membuat sesi pembayaran")
                }
                return
            }

            const res = await requestDeposit(amount, selectedPaymentMethod)
            if (res.success) {
                toast.success("Permintaan deposit berhasil dikirim. Tunggu verifikasi admin.")
                setIsDepositModalOpen(false)
                setDepositAmount("")
                setSelectedPaymentMethod(null)
                // Refresh data
                getFinancialData().then(setFinanceData)
            } else {
                toast.error(res.error || "Gagal memproses deposit")
            }
        } catch (e) {
            toast.error("Terjadi kesalahan sistem")
        } finally {
            setIsProcessingDeposit(false)
        }
    }

    return (
        <div className={`min-h-screen flex flex-col transition-colors duration-300 overflow-x-hidden pb-24 ${activeTab === 'social' ? 'bg-[#f0f2f5] text-slate-900' : 'bg-gradient-to-br from-indigo-950 via-purple-900 to-indigo-900 text-white'}`}>
            {/* Header */}
            <header className={`pt-safe px-4 pt-4 pb-2 z-40 relative transition-all duration-300 ${activeTab === 'aktivitas' ? 'bg-white border-b border-gray-100 sticky top-0' : ''}`}>
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 w-full">
                        {activeTab === 'social' ? (
                            <div className="flex justify-between items-center w-full">
                                <div className="flex items-center gap-2">
                                    <div className="w-10 h-10 rounded-xl bg-white border border-gray-100 flex items-center justify-center overflow-hidden shadow-sm">
                                        <img src={schoolProfile?.logo || "/logo.jpg"} alt="Logo" className="w-7 h-7 object-contain" />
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
                                <div className="w-11 h-11 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center overflow-hidden">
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

            {/* Main Content Area */}
            <div className={`flex-1 ${activeTab === 'social' ? 'px-0' : 'px-5'}`}>
                {/* Holiday Announcement (Top Priority) */}
                {holiday && (
                    <div className="bg-amber-500/20 border border-amber-500/40 rounded-3xl p-5 relative overflow-hidden text-amber-100 flex items-center gap-4 mb-6 mt-2">
                        <Palmtree className="w-10 h-10 text-amber-400 relative z-10" />
                        <div className="relative z-10">
                            <h3 className="text-amber-300 font-black text-base shadow-sm">Libur: {holiday.name}</h3>
                            <p className="text-[10px] font-semibold tracking-wide text-amber-300/80 mt-1 uppercase">{holiday.description || "Kegiatan belajar mengajar diliburkan."}</p>
                        </div>
                        <div className="absolute right-0 bottom-0 opacity-10 pointer-events-none w-32 h-32 transform translate-x-8 translate-y-8 bg-amber-500 rounded-full blur-3xl"></div>
                    </div>
                )}

                {/* Shared User Info Card (Like UjianDashboard) */}
                {activeTab !== 'profile' && activeTab !== 'social' && (
                    <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-5 flex items-center gap-4 mb-6 shadow-lg shadow-black/20">
                        <div className="flex-1">
                            <p className="text-white/50 text-xs font-bold uppercase tracking-widest mb-1">Kelas</p>
                            <p className="text-white font-black text-lg">{student.rombel?.name || '-'}</p>
                            <p className="text-white/50 text-xs font-medium mt-0.5">NIS: {student.nis}</p>
                        </div>
                        <div className="text-right" suppressHydrationWarning>
                            <div className="text-3xl font-black text-white tabular-nums" suppressHydrationWarning>
                                {now?.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) ?? '--:--:--'}
                            </div>
                            <p className="text-white/40 text-[10px] font-medium" suppressHydrationWarning>{now ? formatDate(now) : ''}</p>
                        </div>
                    </div>
                )}

                {activeTab === 'home' && (
                    <div className="space-y-6">
                        {/* Exam Banner Alert */}
                        {sessions.some(s => s.status === 'RUNNING' && !s.participation && !s.isSubmitted) && (
                            <Link 
                                href="/mobile-siswa/ujian/dashboard"
                                className="flex items-center gap-4 p-4 bg-orange-500 rounded-3xl shadow-lg border border-orange-400 animate-pulse"
                            >
                                <div className="w-10 h-10 bg-white/20 rounded-2xl flex items-center justify-center text-white flex-shrink-0">
                                    <PenTool className="w-6 h-6" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-white font-black text-sm uppercase">Ujian Sedang Berlangsung!</p>
                                    <p className="text-orange-100 text-[10px] font-bold truncate">
                                        {sessions.find(s => s.status === 'RUNNING' && !s.participation)?.name}
                                    </p>
                                </div>
                                <ChevronLeft className="w-5 h-5 text-white rotate-180" />
                            </Link>
                        )}

                        {/* Status Summary Card */}
                        <div className="grid grid-cols-2 gap-4">
                            <div className="bg-gradient-to-br from-emerald-500/20 to-teal-600/20 backdrop-blur-xl border border-emerald-500/30 rounded-3xl p-4 shadow-lg shadow-black/10">
                                <div className="flex items-center gap-2 mb-2">
                                    <div className="w-7 h-7 rounded-lg bg-emerald-500/20 flex items-center justify-center text-emerald-400">
                                        <Wallet className="w-4 h-4" />
                                    </div>
                                    <span className="text-[10px] font-black uppercase tracking-widest text-emerald-300/70">Tabungan</span>
                                </div>
                                <p className="text-white font-black text-sm truncate">{formatRupiah((financeData as any)?.savingsBalance || student.savingsBalance || 0)}</p>
                            </div>
                            <div className="bg-gradient-to-br from-rose-500/20 to-pink-600/20 backdrop-blur-xl border border-rose-500/30 rounded-3xl p-4 shadow-lg shadow-black/10">
                                <div className="flex items-center gap-2 mb-2">
                                    <div className="w-7 h-7 rounded-lg bg-rose-500/20 flex items-center justify-center text-rose-400">
                                        <History className="w-4 h-4" />
                                    </div>
                                    <span className="text-[10px] font-black uppercase tracking-widest text-rose-300/70">Tagihan</span>
                                </div>
                                <p className="text-white font-black text-sm truncate">{formatRupiah(financeData?.bills.reduce((acc, b) => acc + (b.amount - b.paidAmount), 0) || 0)}</p>
                            </div>
                        </div>
                        {/* Quick Menu Grid */}
                        <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-5 shadow-lg shadow-black/20">
                            <h3 className="text-white font-black text-lg leading-tight mb-4 px-1">Menu Utama</h3>
                            <div className="grid grid-cols-4 gap-y-6 gap-x-2">
                                <button onClick={() => handleMenuClick('Jadwal Pelajaran', 'academic')} className="flex flex-col items-center gap-2 group">
                                    <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/10 flex items-center justify-center text-cyan-300 group-active:scale-95 transition-all">
                                        <BookOpen className="w-6 h-6 drop-shadow-md" />
                                    </div>
                                    <span className="text-[10px] font-bold text-white/70 text-center leading-tight">Jadwal<br />Pelajaran</span>
                                </button>

                                <button onClick={() => handleMenuClick('Ujian', undefined, '/mobile-siswa/ujian/dashboard')} className="flex flex-col items-center gap-2 group">
                                    <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/10 flex items-center justify-center text-orange-300 group-active:scale-95 transition-all outline-none">
                                        <PenTool className="w-6 h-6 drop-shadow-md" />
                                    </div>
                                    <span className="text-[10px] font-bold text-white/70 text-center leading-tight">Ujian</span>
                                </button>

                                <button onClick={() => handleMenuClick('Nilai', 'grades')} className="flex flex-col items-center gap-2 group">
                                    <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/10 flex items-center justify-center text-blue-300 group-active:scale-95 transition-all">
                                        <ClipboardList className="w-6 h-6 drop-shadow-md" />
                                    </div>
                                    <span className="text-[10px] font-bold text-white/70 text-center leading-tight">Nilai</span>
                                </button>

                                <button onClick={() => handleMenuClick('Social Feed', 'social')} className="flex flex-col items-center gap-2 group">
                                    <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/10 flex items-center justify-center text-rose-300 group-active:scale-95 transition-all">
                                        <Globe className="w-6 h-6 drop-shadow-md" />
                                    </div>
                                    <span className="text-[10px] font-bold text-white/70 text-center leading-tight">Social<br />Feed</span>
                                </button>

                                {/* Row 2 */}
                                <button onClick={() => { handleMenuClick('Tabungan', 'savings'); setFinanceView('deposit'); setActiveTab('finance'); }} className="flex flex-col items-center gap-2 group">
                                    <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/10 flex items-center justify-center text-emerald-300 group-active:scale-95 transition-all">
                                        <PiggyBank className="w-6 h-6 drop-shadow-md" />
                                    </div>
                                    <span className="text-[10px] font-bold text-white/70 text-center leading-tight">Tabungan</span>
                                </button>

                                <button onClick={() => handleMenuClick('Keuangan', 'finance')} className="flex flex-col items-center gap-2 group">
                                    <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/10 flex items-center justify-center text-teal-400 group-active:scale-95 transition-all">
                                        <Wallet className="w-6 h-6 drop-shadow-md" />
                                    </div>
                                    <span className="text-[10px] font-bold text-white/70 text-center leading-tight">Keuangan</span>
                                </button>

                                <button onClick={() => { handleMenuClick('Tagihan & Spp', 'finance'); setFinanceView('bills'); }} className="flex flex-col items-center gap-2 group">
                                    <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/10 flex items-center justify-center text-rose-400 group-active:scale-95 transition-all">
                                        <CreditCard className="w-6 h-6 drop-shadow-md" />
                                    </div>
                                    <span className="text-[10px] font-bold text-white/70 text-center leading-tight">Tagihan<br />& Spp</span>
                                </button>

                                <button onClick={() => handleMenuClick('Toko Sekolah', 'store')} className="flex flex-col items-center gap-2 group">
                                    <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/10 flex items-center justify-center text-sky-300 group-active:scale-95 transition-all">
                                        <ShoppingBag className="w-6 h-6 drop-shadow-md" />
                                    </div>
                                    <span className="text-[10px] font-bold text-white/70 text-center leading-tight">Toko<br />Sekolah</span>
                                </button>
                            </div>
                        </div>


                        {/* Pinned Info */}
                        {!holiday && (
                            <div className={cn(
                                "border rounded-3xl p-5 relative overflow-hidden flex items-center gap-4",
                                (schedule.length === 0 || isOutOfOperationalHours) 
                                    ? "bg-slate-500/20 border-slate-500/40 text-slate-100"
                                    : "bg-emerald-500/20 border-emerald-500/40 text-emerald-100"
                            )}>
                                <span className="text-3xl relative z-10 drop-shadow-md">💡</span>
                                <div className="relative z-10">
                                    {schedule.length === 0 ? (
                                        <>
                                            <h3 className="text-slate-300 font-black text-base shadow-sm">Tidak Ada Jadwal</h3>
                                            <p className="text-[10px] font-semibold tracking-wide text-slate-300/80 mt-1 uppercase">Kamu bebas dari jadwal pelajaran hari ini.</p>
                                        </>
                                    ) : isOutOfOperationalHours ? (
                                        <>
                                            <h3 className="text-slate-300 font-black text-base shadow-sm">Sistem Terkunci</h3>
                                            <p className="text-[10px] font-semibold tracking-wide text-slate-300/80 mt-1 uppercase">Absensi hanya aktif saat rentang jam pelajaran sekolah.</p>
                                        </>
                                    ) : (
                                        <>
                                            <h3 className="text-emerald-300 font-black text-base shadow-sm">Selamat Belajar!</h3>
                                            <p className="text-[10px] font-semibold tracking-wide text-emerald-300/80 mt-1 uppercase">
                                                {!attendance?.checkIn 
                                                    ? "Jangan lupa absen melalui tombol sidik jari di bawah layar." 
                                                    : !attendance?.checkOut 
                                                        ? "Jangan lupa absen pulang setelah jam pelajaran selesai." 
                                                        : "Terima kasih sudah menyelesaikan absensi hari ini."}
                                            </p>
                                        </>
                                    )}
                                </div>
                                <div className={cn(
                                    "absolute right-0 bottom-0 opacity-10 pointer-events-none w-32 h-32 transform translate-x-8 translate-y-8 rounded-full blur-3xl",
                                    (schedule.length === 0 || isOutOfOperationalHours) ? "bg-slate-500" : "bg-emerald-500"
                                )}></div>
                            </div>
                        )}
                        {/* Academic Insights Sections */}
                        {academicInsights && (
                            <div className="space-y-8 pb-10">
                                {/* My Academic Summary */}
                                <div className="bg-gradient-to-br from-blue-600/30 via-indigo-600/20 to-purple-600/30 backdrop-blur-2xl border border-white/20 rounded-[2.5rem] p-6 shadow-2xl relative overflow-hidden">
                                    <div className="flex items-center justify-between mb-6 relative z-10">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-2xl bg-blue-500/20 flex items-center justify-center text-blue-300">
                                                <GraduationCap className="w-6 h-6" />
                                            </div>
                                            <h3 className="text-white font-black text-lg tracking-tight">Ringkasan Akademik</h3>
                                        </div>
                                        <Badge className="bg-white/10 text-white/70 border-white/10 text-[9px] font-black uppercase tracking-widest px-3 py-1">Semester Aktif</Badge>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4 relative z-10">
                                        <div className="bg-white/5 rounded-3xl p-4 border border-white/10 flex flex-col items-center text-center">
                                            <p className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em] mb-2">Rata-rata Nilai</p>
                                            <div className="text-3xl font-black text-white">{academicInsights.myStats.avgScore.toFixed(1)}</div>
                                            <div className="flex items-center gap-1 mt-2 text-[10px] font-bold text-blue-300">
                                                <Trophy className="w-3 h-3" /> Peringkat #{academicInsights.myStats.scoreRank}
                                            </div>
                                        </div>
                                        <div className="bg-white/5 rounded-3xl p-4 border border-white/10 flex flex-col items-center text-center">
                                            <p className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em] mb-2">Kehadiran Mapel</p>
                                            <div className="text-3xl font-black text-white">{academicInsights.myStats.attendanceCount}</div>
                                            <div className="flex items-center gap-1 mt-2 text-[10px] font-bold text-emerald-300">
                                                <Users className="w-3 h-3" /> Peringkat #{academicInsights.myStats.attendanceRank}
                                            </div>
                                        </div>
                                    </div>
                                    
                                    <div className="mt-4 px-2">
                                        <p className="text-[10px] text-white/40 font-medium italic text-center">
                                            Kamu berada di peringkat #{academicInsights.myStats.scoreRank} dari {academicInsights.myStats.totalGradeStudents} siswa di {academicInsights.studentInfo.gradeLevel}.
                                        </p>
                                    </div>
                                    <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-3xl -translate-y-8 translate-x-8"></div>
                                </div>

                                {/* Top Students in Grade (Juara Umum) */}
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between px-1">
                                        <h3 className="text-white font-black text-base uppercase tracking-widest flex items-center gap-2">
                                            <Trophy className="w-4 h-4 text-yellow-400" /> Juara Umum {academicInsights.studentInfo.gradeLevel}
                                        </h3>
                                    </div>
                                    <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide -mx-1 px-1">
                                        {academicInsights.gradeRankings.map((s: any, idx: number) => (
                                            <div key={s.id} className="min-w-[140px] bg-white/10 backdrop-blur-xl border border-white/20 rounded-[2rem] p-4 flex flex-col items-center text-center relative overflow-hidden group">
                                                <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center overflow-hidden mb-3 group-hover:scale-105 transition-transform">
                                                    {s.photo ? <img src={s.photo} className="w-full h-full object-cover" /> : <div className="text-xs font-black text-white/30">{s.name.substring(0, 2)}</div>}
                                                </div>
                                                <div className="absolute top-2 left-2 w-6 h-6 rounded-full bg-yellow-500 flex items-center justify-center text-[10px] font-black text-indigo-950 shadow-lg border-2 border-indigo-900 leading-none">
                                                    {idx + 1}
                                                </div>
                                                <p className="text-xs font-black text-white truncate w-full mb-1">{s.name?.split(' ')[0]}</p>
                                                <p className="text-[9px] font-bold text-white/40 uppercase tracking-widest mb-2">{s.rombelName}</p>
                                                <Badge className="bg-yellow-500/20 text-yellow-400 border-none text-[8px] font-black px-2 py-0.5 rounded-full">{s.avg.toFixed(1)}</Badge>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Top Students in Class (Juara Kelas) */}
                                <div className="space-y-4">
                                    <h3 className="text-white font-black text-base uppercase tracking-widest flex items-center gap-2 px-1">
                                        <CheckCircle className="w-4 h-4 text-emerald-400" /> Bintang Kelas {academicInsights.studentInfo.rombelName}
                                    </h3>
                                    <div className="grid grid-cols-1 gap-3">
                                        {academicInsights.rombelRankings.slice(0, 3).map((s: any, idx: number) => (
                                            <div key={s.id} className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-4 flex items-center gap-4">
                                                <div className="w-12 h-12 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center overflow-hidden">
                                                    {s.photo ? <img src={s.photo} className="w-full h-full object-cover" /> : <User className="w-5 h-5 text-white/20" />}
                                                </div>
                                                <div className="flex-1">
                                                    <p className="text-sm font-black text-white">{s.name}</p>
                                                    <p className="text-[9px] font-bold text-white/40 uppercase tracking-widest mt-0.5">Nilai Rata: {s.avg.toFixed(1)}</p>
                                                </div>
                                                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-black ${idx === 0 ? 'bg-yellow-500 text-indigo-950' : idx === 1 ? 'bg-slate-300 text-indigo-950' : 'bg-amber-600 text-white'}`}>
                                                    {idx + 1}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Attendance & Punctuality */}
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-3">
                                        <h3 className="text-white font-black text-[10px] uppercase tracking-widest px-1">Paling Rajin</h3>
                                        {academicInsights.rombelAttendance.slice(0, 3).map((s: any) => (
                                            <div key={s.id} className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-3 flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-lg overflow-hidden border border-emerald-500/20 flex-shrink-0">
                                                    {s.photo ? <img src={s.photo} className="w-full h-full object-cover" /> : <User className="w-4 h-4 text-emerald-300/50" />}
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="text-[10px] font-black text-white truncate">{s.name.split(' ')[0]}</p>
                                                    <p className="text-[8px] font-bold text-emerald-400 uppercase">{s.present} Hadir</p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                    <div className="space-y-3">
                                        <h3 className="text-white font-black text-[10px] uppercase tracking-widest px-1">Tepat Waktu</h3>
                                        {academicInsights.rombelPunctual.slice(0, 3).map((s: any) => (
                                            <div key={s.id} className="bg-blue-500/10 border border-blue-500/20 rounded-2xl p-3 flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-lg overflow-hidden border border-blue-500/20 flex-shrink-0">
                                                    {s.photo ? <img src={s.photo} className="w-full h-full object-cover" /> : <User className="w-4 h-4 text-blue-300/50" />}
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="text-[10px] font-black text-white truncate">{s.name.split(' ')[0]}</p>
                                                    <p className="text-[8px] font-bold text-blue-400 uppercase">{s.late} Terlambat</p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Popular Subjects */}
                                <div className="space-y-4">
                                    <h3 className="text-white font-black text-base uppercase tracking-widest flex items-center gap-2 px-1">
                                        <Heart className="w-4 h-4 text-rose-400" /> Pelajaran Terpopuler
                                    </h3>
                                    <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
                                        {academicInsights.popularSubjects.map((sub: any) => (
                                            <div key={sub.name} className="flex-shrink-0 bg-white/5 border border-white/10 rounded-2xl px-4 py-3 flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-xl bg-rose-500/20 flex items-center justify-center text-rose-300">
                                                    <BookOpen className="w-4 h-4" />
                                                </div>
                                                <div>
                                                    <p className="text-xs font-black text-white truncate">{sub.name}</p>
                                                    <p className="text-[8px] font-bold text-white/30 uppercase tracking-[0.1em]">{sub.count} Partisipasi</p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Punctual Teachers */}
                                <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-[2.5rem] p-6">
                                    <h3 className="text-white font-black text-base uppercase tracking-widest flex items-center gap-2 mb-6">
                                        <Clock className="w-4 h-4 text-emerald-400" /> Guru Paling Tepat Waktu
                                    </h3>
                                    <div className="space-y-4">
                                        {academicInsights.topTeachers.length > 0 ? (
                                            academicInsights.topTeachers.map((t: any, idx: number) => (
                                                <div key={t.id} className="flex items-center gap-4">
                                                    <div className="relative">
                                                      <div className="w-12 h-12 rounded-xl bg-white/5 border border-white/10 overflow-hidden">
                                                          {t.photo ? <img src={t.photo} className="w-full h-full object-cover" /> : <User className="w-5 h-5 text-white/10" />}
                                                      </div>
                                                      {idx === 0 && <span className="absolute -top-1 -right-1 flex h-4 w-4"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span><span className="relative inline-flex rounded-full h-4 w-4 bg-emerald-500 flex items-center justify-center text-[8px] text-white">★</span></span>}
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <p className="text-sm font-black text-white truncate">{t.name}</p>
                                                        <div className="flex items-center gap-2 mt-1">
                                                            <div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden">
                                                                <div className="h-full bg-emerald-500" style={{ width: `${t.ratio * 100}%` }}></div>
                                                            </div>
                                                            <span className="text-[9px] font-black text-emerald-400 uppercase">{(t.ratio * 100).toFixed(0)}%</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))
                                        ) : (
                                            <div className="text-center py-4">
                                                <p className="text-[10px] font-bold text-white/30 uppercase tracking-[0.2em]">Belum ada data presensi guru</p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {activeTab === 'social' && (
                    <SocialFeed 
                        user={user} 
                        profile={student} 
                        type="STUDENT" 
                        setPublicProfileModal={setPublicProfileModal} 
                    />
                )}

                {activeTab === 'absen' && (
                    <div className="space-y-6">
                        <div className="mb-4">
                            <h2 className="text-white font-black text-xl">Absensi Kehadiran</h2>
                        </div>

                        {/* Attendance Card - Hidden if checked in and not yet checkout time, or already finished */}
                        {showAttendanceCard ? (
                            <div className={cn("bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-6 flex flex-col items-center text-center shadow-lg shadow-black/20", (holiday || schedule.length === 0 || isOutOfOperationalHours) && "opacity-80")}>
                                <div className="flex items-center gap-2 mb-6">
                                    <Clock className="w-5 h-5 text-indigo-300" />
                                    <h3 className="text-sm font-bold text-white/90 uppercase tracking-widest">Absensi Hari Ini</h3>
                                </div>

                                <div className="mb-8 flex gap-4 w-full">
                                    <div className="flex-1 bg-gradient-to-br from-emerald-500/10 to-emerald-500/5 rounded-2xl p-4 border border-emerald-500/20 flex flex-col items-center">
                                        <p className="text-[10px] text-emerald-400 mb-2 font-bold uppercase tracking-wider">Masuk</p>
                                        <p className="text-2xl font-black text-emerald-300 tracking-tight drop-shadow-md">
                                            {attendance?.checkIn ? format(new Date(attendance.checkIn), "HH:mm") : "--:--"}
                                        </p>
                                    </div>
                                    <div className="flex-1 bg-gradient-to-br from-rose-500/10 to-rose-500/5 rounded-2xl p-4 border border-rose-500/20 flex flex-col items-center">
                                        <p className="text-[10px] text-rose-400 mb-2 font-bold uppercase tracking-wider">Pulang</p>
                                        <p className="text-2xl font-black text-rose-300 tracking-tight drop-shadow-md">
                                            {attendance?.checkOut ? format(new Date(attendance.checkOut), "HH:mm") : "--:--"}
                                        </p>
                                    </div>
                                </div>

                                {!attendance?.checkIn ? (
                                    <div className="relative group p-2">
                                        {!(holiday || schedule.length === 0 || isOutOfOperationalHours) && <div className="absolute inset-0 bg-indigo-500 rounded-full blur-xl opacity-40 animate-pulse"></div>}
                                        <Button
                                            onClick={handleCheckIn}
                                            disabled={loading || !!holiday || schedule.length === 0 || isOutOfOperationalHours}
                                            className={cn(
                                                "relative h-24 w-24 rounded-full shadow-xl flex items-center justify-center transition-all active:scale-95 border border-white/30 disabled:opacity-50",
                                                (holiday || schedule.length === 0 || isOutOfOperationalHours) 
                                                    ? "bg-slate-500 cursor-not-allowed" 
                                                    : "bg-gradient-to-br from-indigo-500 to-purple-600"
                                            )}
                                        >
                                            <MapPin className="h-10 w-10 text-white drop-shadow-lg" />
                                        </Button>
                                    </div>
                                ) : (
                                    <Button
                                        onClick={() => showConfirm('Absen Keluar', 'Yakin akan melakukan absen keluar sekarang?', () => handleCheckOut())}
                                        disabled={loading || !!holiday || schedule.length === 0 || isOutOfOperationalHours}
                                        className={cn(
                                            "h-24 w-24 rounded-full shadow-xl flex items-center justify-center transition-all active:scale-95 border border-white/30 disabled:opacity-50",
                                            (holiday || schedule.length === 0 || isOutOfOperationalHours)
                                                ? "bg-slate-500 cursor-not-allowed"
                                                : "bg-gradient-to-br from-rose-500 to-red-600"
                                        )}
                                    >
                                        <LogOut className="h-10 w-10 text-white drop-shadow-lg" />
                                    </Button>
                                )}

                                <p className="mt-8 text-xs font-bold text-white/50 bg-white/5 px-5 py-2.5 rounded-full uppercase tracking-widest border border-white/5">
                                    {holiday ? `LIBUR: ${holiday.name}` : schedule.length === 0 ? "TIDAK ADA JADWAL PELAJARAN" : isOutOfOperationalHours ? "DI LUAR JAM SEKOLAH" : !attendance?.checkIn ? "Tap tombol untuk Absensi Masuk" : "Waktunya Pulang! Tap tombol untuk Absen Keluar"}
                                </p>
                            </div>
                        ) : (
                            <div className="bg-emerald-500/20 border border-emerald-500/40 rounded-3xl p-5 text-center shadow-lg shadow-black/20">
                                <div className="flex items-center justify-center gap-2 text-emerald-300 mb-2">
                                    <CheckCircle className="w-5 h-5" />
                                    <span className="font-black text-sm uppercase tracking-widest">Satu Langkah Lagi</span>
                                </div>
                                <p className="text-xs font-bold text-emerald-100/80 leading-relaxed px-4">
                                    {attendance?.checkIn && !attendance?.checkOut ?
                                        `Anda sudah melakukan absen masuk pukul ${format(new Date(attendance.checkIn), "HH:mm")}. Tombol absen pulang akan muncul otomatis saat jadwal berakhir (pukul ${lastSchedTime}).` :
                                        `Absensi hari ini telah selesai dilakukan. Terima kasih!`}
                                </p>
                            </div>
                        )}

                        {/* History Absensi */}
                        <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-6 shadow-lg shadow-black/20">
                            <div className="flex items-center gap-2 mb-6">
                                <History className="w-5 h-5 text-emerald-400" />
                                <h3 className="text-sm font-bold text-white/90 uppercase tracking-widest">History Absensi</h3>
                            </div>

                            <div className="space-y-4">
                                {attendanceHistory.daily.length === 0 && attendanceHistory.lessons.length === 0 ? (
                                    <p className="text-center text-white/40 text-xs font-medium py-4">Belum ada riwayat absensi.</p>
                                ) : (
                                    <div className="space-y-6">
                                        {/* Daily Attendance History */}
                                        <div className="space-y-3">
                                            <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest bg-indigo-500/10 w-fit px-3 py-1 rounded-full border border-indigo-500/20">Harian</p>
                                            {attendanceHistory.daily.map((item, idx) => (
                                                <div key={idx} className="bg-white/5 rounded-2xl p-4 border border-white/5 flex items-center justify-between">
                                                    <div>
                                                        <p className="font-black text-sm text-white">{format(new Date(item.date), "dd MMMM yyyy", { locale: id })}</p>
                                                        <Badge variant="outline" className={`mt-1.5 text-[8px] font-black uppercase tracking-widest px-2 py-0.5 border-none ${item.status === 'PRESENT' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>
                                                            {item.status}
                                                        </Badge>
                                                    </div>
                                                    <div className="text-right">
                                                        <p className="text-xs font-black text-emerald-300">In: {item.checkIn ? format(new Date(item.checkIn), "HH:mm") : '--:--'}</p>
                                                        <p className="text-xs font-black text-rose-300">Out: {item.checkOut ? format(new Date(item.checkOut), "HH:mm") : '--:--'}</p>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        {/* Lesson Attendance History */}
                                        <div className="space-y-3">
                                            <p className="text-[10px] font-black text-cyan-400 uppercase tracking-widest bg-cyan-500/10 w-fit px-3 py-1 rounded-full border border-cyan-500/20">Per Mata Pelajaran</p>
                                            {attendanceHistory.lessons.map((item, idx) => (
                                                <div key={idx} className="bg-white/5 rounded-2xl p-4 border border-white/5 flex items-center justify-between">
                                                    <div>
                                                        <p className="font-black text-sm text-white">{item.schedule?.subject?.name || "Mata Pelajaran"}</p>
                                                        <p className="text-[10px] text-white/40 font-bold uppercase tracking-widest mt-1">{format(new Date(item.date), "dd MMM yyyy", { locale: id })}</p>
                                                    </div>
                                                    <div className="text-right">
                                                        <Badge className="bg-emerald-500/20 text-emerald-400 border-none font-black text-[9px] px-3 py-1">HADIR</Badge>
                                                        <p className="text-[9px] text-white/30 font-bold mt-1 uppercase tracking-widest">{item.schedule?.startTime} - {item.schedule?.endTime}</p>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'academic' && (
                    <div className="space-y-6">
                        <div className="mb-4">
                            <h2 className="text-white font-black text-xl">Akademik</h2>
                        </div>

                        {/* Lesson Schedule */}
                        <div>
                            <div className="flex items-center gap-2 mb-4">
                                <BookOpen className="w-5 h-5 text-cyan-400" />
                                <h3 className="text-white font-black text-lg leading-tight">Jadwal Pelajaran</h3>
                            </div>

                            <div className="space-y-3">
                                {schedule.length === 0 || holiday && (
                                    <div className="bg-white/5 border border-white/10 rounded-3xl p-8 text-center">
                                        <p className="text-white font-bold">{holiday ? "Libur Sekolah" : "Libur"}</p>
                                        <p className="text-white/40 text-sm mt-1">{holiday ? holiday.name : "Tidak ada jadwal mapel hari ini"}</p>
                                    </div>
                                )}
                                {schedule.map(sch => {
                                    const isPresent = sch.lessonAttendances.length > 0

                                    // Check if current Jakarta time is within this schedule's window
                                    const isActive = (() => {
                                        if (!now) return false
                                        const jakartaNow = new Intl.DateTimeFormat('en-GB', {
                                            timeZone: 'Asia/Jakarta',
                                            hour: '2-digit', minute: '2-digit', hour12: false
                                        }).format(now) 
                                        return jakartaNow >= sch.startTime && jakartaNow < sch.endTime
                                    })()

                                    const isPassed = (() => {
                                        if (!now) return false
                                        const jakartaNow = new Intl.DateTimeFormat('en-GB', {
                                            timeZone: 'Asia/Jakarta',
                                            hour: '2-digit', minute: '2-digit', hour12: false
                                        }).format(now) 
                                        return jakartaNow >= sch.endTime
                                    })()

                                    if (holiday) return null
                                    return (
                                        <div key={sch.id} className={cn(
                                            "relative overflow-hidden transition-all duration-300 rounded-3xl p-5 border",
                                            isActive 
                                                ? "bg-emerald-500/20 border-emerald-500/40 shadow-lg shadow-emerald-500/10" 
                                                : "bg-white/10 backdrop-blur-xl border-white/15"
                                        )}>
                                            {isActive && (
                                                <div className="absolute top-0 left-0 bottom-0 w-1.5 bg-emerald-500 animate-pulse"></div>
                                            )}
                                            <div className="flex items-center justify-between relative z-10">
                                                <div>
                                                    <div className={cn(
                                                        "inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-bold tracking-widest uppercase mb-3",
                                                        isActive 
                                                            ? "bg-emerald-500 text-white border-emerald-400 shadow-md" 
                                                            : "bg-white/5 border-white/20 text-white/70"
                                                    )}>
                                                        {sch.startTime} - {sch.endTime}
                                                        {isActive && <span className="ml-1 w-1.5 h-1.5 bg-white rounded-full animate-pulse"></span>}
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        <h4 className="font-black text-white text-lg">{sch.subject.name}</h4>
                                                        {isActive && (
                                                            <Badge className="bg-emerald-500 text-white text-[8px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider">AKTIF</Badge>
                                                        )}
                                                    </div>
                                                    <p className="text-xs text-white/50 font-medium mt-1 uppercase tracking-wide">{sch.teacher?.name || "Guru Belum Diset"}</p>
                                                </div>
                                                {isPresent ? (
                                                    <div className="flex flex-col items-center">
                                                        <CheckCircle className="w-8 h-8 text-emerald-400 mb-1 drop-shadow-md" />
                                                        <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">Hadir</span>
                                                    </div>
                                                ) : (
                                                    <div className="flex flex-col items-end gap-2">
                                                        {isPassed ? (
                                                            <span className="text-[9px] font-bold text-white/50 uppercase tracking-widest px-2 py-1 bg-white/5 rounded-lg border border-white/10 shadow-sm">Sudah Selesai</span>
                                                        ) : !isActive ? (
                                                            <span className="text-[9px] font-bold text-white/50 uppercase tracking-widest px-2 py-1 bg-white/5 rounded-lg border border-white/10 shadow-sm">Belum Waktunya</span>
                                                        ) : sch.teacherAttendance?.checkIn ? (
                                                            <Button 
                                                                size="sm" 
                                                                onClick={() => handleLessonCheckIn(sch.id)} 
                                                                disabled={loading} 
                                                                className="rounded-xl px-4 h-10 font-bold border shadow-md transition-all active:scale-95 bg-emerald-500 hover:bg-emerald-600 text-white border-emerald-400"
                                                            >
                                                                Absen Mapel
                                                            </Button>
                                                        ) : (
                                                            <span className="text-[9px] font-bold text-rose-400/80 uppercase tracking-widest px-2 py-1 bg-rose-500/10 rounded-lg border border-rose-500/20 shadow-sm animate-pulse">Menunggu Guru Absen</span>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        </div>

                        {/* Nilai / Materi Section Cta */}
                        <div className="bg-white/5 p-6 rounded-3xl border border-white/10 text-white/40 mt-6 group active:scale-[0.98] transition-all cursor-pointer" onClick={() => handleMenuClick('Nilai', 'grades')}>
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 flex items-center justify-center text-indigo-400">
                                        <ClipboardList className="w-6 h-6" />
                                    </div>
                                    <div className="text-left">
                                        <p className="text-sm font-black text-white">Laporan Nilai Semester</p>
                                        <p className="text-[10px] font-medium text-white/40">Lihat rekap nilai dan status remedial</p>
                                    </div>
                                </div>
                                <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center text-white/20 group-hover:text-white/60 group-hover:bg-white/10 transition-all">
                                    <ChevronLeft className="w-4 h-4 rotate-180" />
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'savings' && (
                    <div className="space-y-6 pb-24">
                        <div className="flex items-center justify-between">
                            <h2 className="text-white font-black text-xl">Tabungan</h2>
                            <Button 
                                onClick={() => setIsDepositModalOpen(true)}
                                className="rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold h-10 px-5 shadow-lg shadow-emerald-500/20 gap-2 border border-emerald-400"
                            >
                                <Plus className="w-4 h-4" /> Tambah Tabungan
                            </Button>
                        </div>

                        {/* Balance Card */}
                        <div className="bg-gradient-to-br from-emerald-500 via-teal-600 to-emerald-700 rounded-[2.5rem] p-7 shadow-2xl shadow-emerald-950/20 relative overflow-hidden border border-white/20">
                            <div className="relative z-10 flex flex-col gap-1">
                                <p className="text-white/70 text-[10px] font-black uppercase tracking-[0.2em] mb-1">Saldo Tabungan</p>
                                <h3 className="text-4xl font-black text-white tracking-tighter shadow-sm">{formatRupiah((financeData as any)?.savingsBalance || 0)}</h3>
                                <div className="mt-6 flex items-center gap-3 bg-white/10 w-fit px-4 py-1.5 rounded-full border border-white/10 backdrop-blur-md">
                                    <div className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse"></div>
                                    <p className="text-[10px] font-black text-white/80 uppercase tracking-widest">Akun Terverifikasi</p>
                                </div>
                            </div>
                            <PiggyBank className="absolute -bottom-8 -right-8 h-44 w-44 text-white/10 -rotate-12" />
                        </div>

                        {/* Recent Activity */}
                        <div className="space-y-4">
                            <div className="flex items-center justify-between px-1">
                                <h3 className="text-white font-black text-base uppercase tracking-widest flex items-center gap-2">
                                    <History className="w-4 h-4 text-emerald-400" /> Riwayat
                                </h3>
                                <span className="text-[10px] font-bold text-white/30 uppercase tracking-[0.15em]">Last 30 Days</span>
                            </div>

                            <div className="space-y-3">
                                {financeData?.transactions.filter(t => ["DEPOSIT", "WITHDRAWAL"].includes(t.category) || t.paymentMethod === 'SAVINGS' || t.paymentMethod === 'DEPOSIT').length === 0 && (
                                    <div className="bg-white/5 border border-white/5 rounded-[2rem] p-12 text-center">
                                        <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4 border border-white/5">
                                            <PiggyBank className="w-8 h-8 text-white/20" />
                                        </div>
                                        <p className="text-white/40 text-sm font-bold">Belum ada riwayat tabungan.</p>
                                        <p className="text-[10px] text-white/20 uppercase tracking-widest mt-1">Mulai menabung untuk masa depan</p>
                                    </div>
                                )}
                                {financeData?.transactions.filter(t => ["DEPOSIT", "WITHDRAWAL"].includes(t.category) || t.paymentMethod === 'SAVINGS' || t.paymentMethod === 'DEPOSIT').map(tx => {
                                    const isIncrement = tx.category === 'DEPOSIT' && tx.type === 'IN';
                                    return (
                                        <div key={tx.id} className="bg-white/10 backdrop-blur-3xl border border-white/15 rounded-[2rem] p-5 flex items-center justify-between group active:scale-[0.98] transition-all relative overflow-hidden">
                                            <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${isIncrement ? (tx.status === 'SUCCESS' ? 'bg-emerald-500' : 'bg-amber-500') : 'bg-rose-500'}`}></div>
                                            <div className="flex items-center gap-4">
                                                <div className={`h-12 w-12 rounded-2xl flex items-center justify-center shadow-inner border border-white/10 ${isIncrement ? (tx.status === 'SUCCESS' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400') : 'bg-rose-500/20 text-rose-400'}`}>
                                                    {isIncrement ? <PiggyBank className="w-6 h-6" /> : <Wallet className="w-6 h-6" />}
                                                </div>
                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        <p className="font-black text-sm text-white">{tx.description || (tx.category === 'DEPOSIT' ? "Setoran Tabungan" : "Penarikan Tabungan")}</p>
                                                    </div>
                                                    <p className="text-[10px] text-white/40 font-bold uppercase tracking-widest mt-1.5 flex items-center gap-1.5">
                                                        <Clock className="w-3 h-3" /> {format(new Date(tx.date), "dd MMM yyyy, HH:mm", { locale: id })}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <p className={`font-black text-base ${isIncrement ? (tx.status === 'SUCCESS' ? 'text-emerald-400' : 'text-amber-400') : 'text-rose-400'}`}>
                                                    {isIncrement ? '+' : '-'}{formatRupiah(tx.amount).replace("Rp", "").trim()}
                                                </p>
                                                <Badge className={`text-[8px] font-black border-none px-2.5 py-1 mt-1.5 rounded-full shadow-sm tracking-widest ${tx.status === 'SUCCESS' ? (isIncrement ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300') : 'bg-amber-500/20 text-amber-300'}`}>
                                                    {tx.status}
                                                </Badge>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'finance' && (
                    <div className="space-y-6 pb-20">
                        <div className="mb-4">
                            <h2 className="text-white font-black text-xl">Keuangan</h2>
                        </div>

                        <div className="flex p-1 bg-white/10 backdrop-blur-md rounded-2xl border border-white/10">
                            <button
                                className={`flex-1 py-2 rounded-xl text-sm font-bold transition-all ${financeView === 'bills' ? 'bg-white/20 text-white shadow-sm' : 'text-white/50 hover:text-white/80'}`}
                                onClick={() => setFinanceView('bills')}
                            >
                                Tagihan Aktif
                            </button>
                            <button
                                className={`flex-1 py-2 rounded-xl text-sm font-bold transition-all ${financeView === 'history' ? 'bg-white/20 text-white shadow-sm' : 'text-white/50 hover:text-white/80'}`}
                                onClick={() => setFinanceView('history')}
                            >
                                Riwayat
                            </button>
                            <button
                                className={`flex-1 py-2 rounded-xl text-sm font-bold transition-all ${financeView === 'deposit' ? 'bg-white/20 text-white shadow-sm' : 'text-white/50 hover:text-white/80'}`}
                                onClick={() => setFinanceView('deposit')}
                            >
                                Tabungan
                            </button>
                        </div>

                        {/* Balance Card */}
                        <div className="bg-gradient-to-r from-emerald-500 to-teal-600 rounded-3xl p-6 shadow-lg shadow-emerald-500/20 relative overflow-hidden">
                            <div className="relative z-10">
                                <p className="text-white/70 text-[10px] font-black uppercase tracking-widest mb-1">Total Tabungan Anda</p>
                                <h3 className="text-3xl font-black text-white">{formatRupiah((financeData as any)?.savingsBalance || 0)}</h3>
                            </div>
                            <Wallet className="absolute -bottom-6 -right-6 h-32 w-32 text-white/10 rotate-12" />
                        </div>

                        {financeView === 'bills' && (
                            <div className="space-y-4">
                                {loading && <p className="text-center py-8 text-sm font-bold text-white/50 uppercase tracking-widest">Memuat...</p>}
                                {financeData?.bills.length === 0 && !loading && (
                                    <div className="bg-white/5 border border-white/10 rounded-3xl p-8 text-center shadow-lg shadow-black/20">
                                        <CheckCircle className="w-12 h-12 text-emerald-400 mx-auto mb-4 drop-shadow-lg" />
                                        <p className="font-black text-lg text-white">Tidak ada tagihan</p>
                                        <p className="text-sm font-medium text-white/50 mt-1">Semua administrasi telah lunas.</p>
                                    </div>
                                )}
                                {financeData?.bills.map(bill => (
                                    <div key={bill.id} className="bg-white/10 backdrop-blur-xl border border-white/15 rounded-3xl relative overflow-hidden">
                                        <div className={cn(
                                            "absolute left-0 top-0 bottom-0 w-1.5",
                                            bill.type === 'SPP' ? "bg-indigo-500" : "bg-rose-500"
                                        )}></div>
                                        <div className="p-5 pl-6">
                                            <div className="flex justify-between items-start mb-4">
                                                <div>
                                                    <div className="flex items-center gap-2 mb-1">
                                                        <h4 className="font-black text-white text-lg leading-tight">{bill.title}</h4>
                                                        {bill.type === 'SPP' ? (
                                                            <Badge className="bg-indigo-500/20 text-indigo-300 border-none text-[8px] font-black tracking-widest uppercase">SPP</Badge>
                                                        ) : (
                                                            <Badge className="bg-rose-500/20 text-rose-300 border-none text-[8px] font-black tracking-widest uppercase">HUTANG</Badge>
                                                        )}
                                                    </div>
                                                    <p className="text-[10px] text-white/50 font-bold tracking-widest uppercase">{formatDate(bill.dueDate)}</p>
                                                </div>
                                                <Badge variant="outline" className="text-rose-300 bg-rose-500/20 border-rose-500/30 uppercase tracking-widest px-3 py-1 text-[10px] font-black">UNPAID</Badge>
                                            </div>
                                            
                                            <div className="flex items-center justify-between mt-4 mb-4">
                                                <div>
                                                    <p className="text-[10px] font-bold text-white/40 uppercase tracking-widest mb-1">Total Tagihan</p>
                                                    <p className="font-black text-xl text-white">{formatRupiah(bill.amount)}</p>
                                                </div>
                                                <div className="text-right">
                                                    <p className="text-[10px] font-bold text-white/40 uppercase tracking-widest mb-1">Sisa</p>
                                                    <p className="font-black text-lg text-rose-400">{formatRupiah(bill.amount - bill.paidAmount)}</p>
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-1 gap-2 pt-4 border-t border-white/10">
                                                <Button 
                                                    onClick={() => handlePayBill(bill, 'DEPOSIT')}
                                                    disabled={loading}
                                                    className="w-full h-11 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-black text-xs gap-2 shadow-lg shadow-emerald-500/20"
                                                >
                                                    <Wallet className="w-4 h-4" /> Bayar pakai Tabungan
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {financeView === 'history' && (
                            <div className="space-y-3 mt-4">
                                {financeData?.transactions.length === 0 && (
                                    <p className="text-center py-8 text-white/50 text-sm font-bold">Belum ada riwayat transaksi.</p>
                                )}
                                {financeData?.transactions.map(tx => (
                                    <div key={tx.id} className="bg-white/10 backdrop-blur-xl border border-white/15 rounded-3xl p-5 flex items-center justify-between">
                                        <div className="flex items-center gap-4">
                                            <div className="h-12 w-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shadow-inner">
                                                <CheckCircle className="w-6 h-6" />
                                            </div>
                                            <div>
                                                <p className="font-black text-base text-white">{tx.category}</p>
                                                <p className="text-xs text-white/50 font-medium mt-1">{format(new Date(tx.date), "dd MMM, HH:mm")}</p>
                                            </div>
                                        </div>
                                        <span className="font-black text-base text-white bg-white/10 px-3 py-1 rounded-xl border border-white/10">{formatRupiah(tx.amount)}</span>
                                    </div>
                                ))}
                            </div>
                        )}

                        {financeView === 'deposit' && (
                            <div className="space-y-3 mt-4">
                                {financeData?.transactions.filter(t => ["DEPOSIT", "WITHDRAWAL"].includes(t.category) || t.paymentMethod === 'SAVINGS' || t.paymentMethod === 'DEPOSIT').length === 0 && (
                                    <p className="text-center py-8 text-white/50 text-sm font-bold">Belum ada riwayat tabungan.</p>
                                )}
                                {financeData?.transactions.filter(t => ["DEPOSIT", "WITHDRAWAL"].includes(t.category) || t.paymentMethod === 'SAVINGS' || t.paymentMethod === 'DEPOSIT').map(tx => {
                                    const isIncrement = tx.category === 'DEPOSIT' && tx.type === 'IN';
                                    return (
                                        <div key={tx.id} className="bg-white/10 backdrop-blur-xl border border-white/15 rounded-3xl p-5 flex items-center justify-between relative overflow-hidden">
                                            <div className={`absolute left-0 top-0 bottom-0 w-1 ${isIncrement ? 'bg-emerald-500/50' : 'bg-rose-500/50'}`}></div>
                                            <div className="flex items-center gap-4">
                                                <div className={`h-12 w-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center ${isIncrement ? 'text-emerald-300' : 'text-rose-300'}`}>
                                                    {isIncrement ? <PiggyBank className="w-6 h-6" /> : <Wallet className="w-6 h-6" />}
                                                </div>
                                                <div>
                                                    <p className="font-black text-sm text-white">{tx.description || (tx.category === 'DEPOSIT' ? "Setoran Tabungan" : "Penarikan Tabungan")}</p>
                                                    <p className="text-[10px] text-white/50 font-bold uppercase tracking-widest mt-1">{format(new Date(tx.date), "dd MMM yyyy", { locale: id })}</p>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <p className={`font-black text-base ${isIncrement ? 'text-emerald-400' : 'text-rose-400'}`}>
                                                    {isIncrement ? '+' : '-'}{formatRupiah(tx.amount).replace("Rp", "").trim()}
                                                </p>
                                                <Badge className={`text-[8px] font-black border-none px-2 py-0.5 mt-1 ${tx.status === 'SUCCESS' ? (isIncrement ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400') : 'bg-amber-500/20 text-amber-400'}`}>
                                                    {tx.status}
                                                </Badge>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                )}

                {activeTab === 'store' && (
                    <div className="space-y-6 pb-32">
                        <div className="mb-4">
                            <div className="flex items-center gap-3">
                                <h2 className="text-white font-black text-xl">Toko Sekolah</h2>
                                <Badge className="bg-indigo-500 hover:bg-indigo-500 text-white font-black border-indigo-400 border">{products.length} Item</Badge>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            {products.map(product => (
                                <div key={product.id} className="bg-white/10 backdrop-blur-xl border border-white/15 rounded-3xl overflow-hidden flex flex-col relative shadow-lg shadow-black/20">
                                    <div className="aspect-[4/3] bg-white/5 flex items-center justify-center relative border-b border-white/10">
                                        <ShoppingBag className="w-12 h-12 text-white/20" />
                                        {product.stock <= 5 && (
                                            <Badge className="absolute top-3 right-3 bg-rose-500/90 text-white border-none font-bold backdrop-blur-sm text-[10px]">Sisa {product.stock}</Badge>
                                        )}
                                    </div>
                                    <div className="p-4 flex-1 flex flex-col">
                                        <h4 className="font-black text-sm text-white line-clamp-2 leading-snug mb-1">{product.name}</h4>
                                        <p className="text-[10px] uppercase font-bold tracking-widest text-indigo-300 mb-auto">{product.category}</p>
                                        <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between">
                                            <p className="font-black text-sm text-white">{formatRupiah(product.price)}</p>
                                            <Button size="icon" className="h-8 w-8 rounded-full bg-indigo-500 hover:bg-indigo-600 text-white shadow-md border border-indigo-400 disabled:opacity-50" onClick={() => addToCart(product)} disabled={product.stock <= 0}>
                                                <Plus className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {activeTab === 'profile' && (
                    <div className="space-y-6 pb-24 mt-2 animate-in fade-in slide-in-from-bottom-5 duration-700">
                        {/* Facebook Style Header Container */}
                        <div className="bg-white/5 backdrop-blur-2xl border border-white/10 rounded-[32px] overflow-hidden shadow-2xl shadow-black/40">
                            {/* Cover Photo / Banner */}
                            <div className="h-44 bg-gradient-to-br from-indigo-600 via-purple-600 to-indigo-800 relative group overflow-hidden">
                                {profileForm.coverPhoto && (
                                    <img src={profileForm.coverPhoto} className="absolute inset-0 w-full h-full object-cover" alt="Cover" />
                                )}
                                <div className="absolute inset-0 bg-black/10 transition-colors group-hover:bg-black/20"></div>
                                {!profileForm.coverPhoto && (
                                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-white/10 font-black text-6xl tracking-tighter opacity-20 rotate-[-12deg] pointer-events-none select-none">
                                        {student.school?.name || "SCHOOL"}
                                    </div>
                                )}
                                {isEditingProfile && (
                                    <>
                                        <input
                                            type="file"
                                            id="cover-upload-fb"
                                            className="hidden"
                                            accept="image/*"
                                            onChange={handleCoverPhotoChange}
                                        />
                                        <label htmlFor="cover-upload-fb" className="absolute bottom-4 right-4 w-10 h-10 rounded-full bg-black/40 backdrop-blur-md border border-white/20 flex items-center justify-center text-white hover:bg-black/60 transition-all cursor-pointer">
                                            <Camera className="w-5 h-5" />
                                        </label>
                                    </>
                                )}
                            </div>

                            {/* Profile Info Area */}
                            <div className="px-6 pb-8 text-center relative">
                                {/* Overlapping Profile Pic */}
                                <div className="relative -mt-16 mb-4 inline-block">
                                    <div className="h-32 w-32 rounded-full bg-indigo-950 p-1.5 border-4 border-indigo-950 shadow-2xl ring-4 ring-white/10 overflow-hidden group">
                                        {profileForm.photo ? (
                                            <img src={profileForm.photo} className="h-full w-full rounded-full object-cover shadow-inner" alt="Profile" />
                                        ) : (
                                            <div className="h-full w-full rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-4xl font-black text-white">
                                                {initials}
                                            </div>
                                        )}
                                        {isEditingProfile && (
                                            <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                                                <input
                                                    type="file"
                                                    id="profile-upload-fb"
                                                    className="hidden"
                                                    accept="image/*"
                                                    onChange={handleFileChange}
                                                />
                                                <label htmlFor="profile-upload-fb" className="cursor-pointer">
                                                    <Camera className="w-8 h-8 text-white" />
                                                </label>
                                            </div>
                                        )}
                                    </div>
                                    {isEditingProfile && (
                                        <label
                                            htmlFor="profile-upload-fb"
                                            className="absolute bottom-1 right-1 w-9 h-9 rounded-full bg-indigo-500 border-4 border-indigo-950 flex items-center justify-center text-white shadow-xl cursor-pointer hover:scale-110 active:scale-95 transition-all"
                                        >
                                            <Camera className="w-5 h-5" />
                                        </label>
                                    )}
                                </div>

                                <h2 className="text-3xl font-black text-white tracking-tight mb-1">{profileForm.name}</h2>
                                <p className="text-white/60 font-medium mb-3 tracking-wide px-4 leading-relaxed">Siswa {student.rombel?.name || '-'} • NIS {student.nis}</p>

                                {/* Follower Counts */}
                                <div className="flex items-center justify-center gap-6 mb-5">
                                    <button onClick={() => { setFriendTab('followers'); setIsFriendsListOpen(true) }} className="flex flex-col items-center">
                                        <span className="text-white font-black text-lg leading-none">{followStats.followerCount}</span>
                                        <span className="text-white/40 text-[10px] font-bold uppercase tracking-widest mt-1">Followers</span>
                                    </button>
                                    <div className="w-px h-8 bg-white/10"></div>
                                    <button onClick={() => { setFriendTab('following'); setIsFriendsListOpen(true) }} className="flex flex-col items-center">
                                        <span className="text-white font-black text-lg leading-none">{followStats.followingCount}</span>
                                        <span className="text-white/40 text-[10px] font-bold uppercase tracking-widest mt-1">Following</span>
                                    </button>
                                    <div className="w-px h-8 bg-white/10"></div>
                                    <div className="flex flex-col items-center">
                                        <span className="text-white font-black text-lg leading-none">{activities.length}</span>
                                        <span className="text-white/40 text-[10px] font-bold uppercase tracking-widest mt-1">Postingan</span>
                                    </div>
                                </div>

                                {/* Action Buttons */}
                                <div className="flex gap-3 px-2">
                                    <button
                                        onClick={() => setIsEditingProfile(!isEditingProfile)}
                                        className={`flex-1 h-12 rounded-2xl font-black text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.97] shadow-lg shadow-black/10 ${isEditingProfile ? 'bg-rose-500 text-white shadow-rose-500/20 shadow-xl' : 'bg-indigo-500 text-white shadow-indigo-500/20 shadow-xl'}`}
                                    >
                                        {isEditingProfile ? <X className="w-5 h-5" /> : <Edit3 className="w-5 h-5" />}
                                        {isEditingProfile ? 'Batal Edit' : 'Edit Profil'}
                                    </button>
                                    {!isEditingProfile && (
                                        <button
                                            onClick={() => setIsSettingsOpen(true)}
                                            className="w-12 h-12 rounded-2xl bg-white/10 border border-white/10 flex items-center justify-center text-white/80 hover:bg-white/20 transition-all active:scale-[0.97]"
                                        >
                                            <Settings className="w-5 h-5" />
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Navigation Tabs (Functionalized) */}
                        <div className="flex gap-4 px-2 overflow-x-auto no-scrollbar py-1">
                            {['Detail', 'Tentang', 'Foto', 'Keluarga'].map((tab) => (
                                <button
                                    key={tab}
                                    onClick={() => setProfileSubTab(tab)}
                                    className={`px-5 py-2.5 rounded-full text-sm font-black transition-all whitespace-nowrap ${profileSubTab === tab ? 'bg-white/15 text-white shadow-lg ring-1 ring-white/20' : 'text-white/40 hover:text-white/60'}`}
                                >
                                    {tab}
                                </button>
                            ))}
                        </div>

                        {!isEditingProfile ? (
                            <div className="space-y-6 animate-in fade-in zoom-in-95 duration-500">
                                {profileSubTab === 'Detail' && (
                                    <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-[32px] p-8 shadow-xl shadow-black/20 animate-in slide-in-from-bottom-4">
                                        <div className="flex items-center justify-between mb-8">
                                            <h3 className="text-xl font-black text-white tracking-tight">Detail Pribadi</h3>
                                            <button onClick={() => setIsEditingProfile(true)} className="text-indigo-400 font-bold text-sm">Edit</button>
                                        </div>

                                        <div className="space-y-7">
                                            <div className="flex items-start gap-5">
                                                <div className="w-11 h-11 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shrink-0">
                                                    <Heart className="w-5 h-5 text-indigo-400" />
                                                </div>
                                                <div>
                                                    <p className="text-white font-black text-base">{profileForm.religion || 'Belum diisi'}</p>
                                                    <p className="text-white/40 text-[10px] font-bold uppercase tracking-[0.2em] mt-1">Keyakinan / Agama</p>
                                                </div>
                                            </div>

                                            <div className="flex items-start gap-5">
                                                <div className="w-11 h-11 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center shrink-0">
                                                    <MapPinIcon className="w-5 h-5 text-cyan-400" />
                                                </div>
                                                <div>
                                                    <p className="text-white font-black text-base">Lahir di {profileForm.pob || '-'}</p>
                                                    <p className="text-white/40 text-[10px] font-bold uppercase tracking-[0.2em] mt-1">{profileForm.dob ? format(new Date(profileForm.dob), "dd MMMM yyyy", { locale: id }) : 'Alamat'}</p>
                                                </div>
                                            </div>

                                            <div className="flex items-start gap-5">
                                                <div className="w-11 h-11 rounded-2xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center shrink-0">
                                                    <Home className="w-5 h-5 text-purple-400" />
                                                </div>
                                                <div>
                                                    <p className="text-white font-black text-base leading-relaxed">{profileForm.address || 'Alamat belum diatur'}</p>
                                                    <p className="text-white/40 text-[10px] font-bold uppercase tracking-[0.2em] mt-1">Alamat Tinggal</p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {profileSubTab === 'Tentang' && (
                                    <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-[32px] p-8 shadow-xl shadow-black/20 animate-in slide-in-from-bottom-4">
                                        <div className="flex items-center justify-between mb-8">
                                            <h3 className="text-xl font-black text-white tracking-tight">Biografi</h3>
                                        </div>
                                        <div className="p-6 bg-white/5 rounded-3xl border border-white/5 italic text-white/70 leading-relaxed text-sm">
                                            "{profileForm.bio}"
                                        </div>
                                        <div className="mt-8 space-y-6">
                                            <div className="flex items-center gap-4">
                                                <div className="w-12 h-12 rounded-2xl bg-blue-500/10 flex items-center justify-center">
                                                    <Info className="w-5 h-5 text-blue-400" />
                                                </div>
                                                <div>
                                                    <p className="text-white/40 text-[10px] font-black uppercase tracking-widest">Status Siswa</p>
                                                    <p className="text-white font-black">Aktif di {student.school?.name || "SMP IT AL-HAWARI"}</p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-4">
                                                <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center">
                                                    <Share2 className="w-5 h-5 text-emerald-400" />
                                                </div>
                                                <div>
                                                    <p className="text-white/40 text-[10px] font-black uppercase tracking-widest">Mulai Bergabung</p>
                                                    <p className="text-white font-black">{student.academicYear.name}</p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {profileSubTab === 'Foto' && (
                                    <div className="space-y-6 animate-in slide-in-from-bottom-4">
                                        <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-[32px] p-8 shadow-xl shadow-black/20">
                                            <div className="flex items-center justify-between mb-8">
                                                <h3 className="text-xl font-black text-white tracking-tight">Aktifitas & Foto</h3>
                                                <input
                                                    type="file"
                                                    id="activity-upload"
                                                    className="hidden"
                                                    accept="image/*"
                                                    onChange={async (e) => {
                                                        const file = e.target.files?.[0];
                                                        if (!file) return;

                                                        if (file.size > 2 * 1024 * 1024) {
                                                            toast.error("File terlalu besar. Maksimal 2MB.")
                                                            return;
                                                        }

                                                        const reader = new FileReader();
                                                        reader.onloadend = async () => {
                                                            const base64 = reader.result as string;
                                                            toast.loading("Mengunggah foto...", { id: "upload-foto" });
                                                            const res = await uploadActivity(base64, "Aktifitas Siswa");

                                                            if (res.success && res.activity) {
                                                                setActivities(prev => [res.activity, ...prev]);
                                                                toast.success("Foto berhasil diunggah!", { id: "upload-foto" });
                                                            } else {
                                                                toast.error(res.error || "Gagal mengunggah foto", { id: "upload-foto" });
                                                            }
                                                        }
                                                        reader.readAsDataURL(file);
                                                    }}
                                                />
                                                <label htmlFor="activity-upload" className="w-10 h-10 rounded-full bg-indigo-500 flex items-center justify-center text-white shadow-lg cursor-pointer hover:scale-110 active:scale-95 transition-all">
                                                    <Camera className="w-5 h-5" />
                                                </label>
                                            </div>

                                            {activities.length === 0 ? (
                                                <div className="text-center py-12 px-6">
                                                    <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-4 border border-dashed border-white/10">
                                                        <ImageIcon className="w-8 h-8 text-white/20" />
                                                    </div>
                                                    <p className="text-white/40 font-bold text-sm">Belum ada foto aktifitas.</p>
                                                    <p className="text-white/20 text-xs mt-1">Bagikan selfie, pengaduan, atau momen seru di sekolah!</p>
                                                </div>
                                            ) : (
                                                <div className="grid grid-cols-2 gap-4">
                                                    {activities.map(act => (
                                                        <div key={act.id} className="relative aspect-square rounded-[24px] overflow-hidden border border-white/10 group">
                                                            <img src={act.photoUrl || act.photo} className="w-full h-full object-cover transition-transform group-hover:scale-110" alt="Activity" />
                                                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-4 flex items-end">
                                                                <p className="text-white text-[10px] font-black uppercase tracking-widest">{format(new Date(act.date), "dd MMM")}</p>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {profileSubTab === 'Keluarga' && (
                                    <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-[32px] p-8 shadow-xl shadow-black/20 animate-in slide-in-from-bottom-4">
                                        <div className="flex items-center justify-between mb-8">
                                            <h3 className="text-xl font-black text-white tracking-tight">Keluarga</h3>
                                            <Users className="w-6 h-6 text-indigo-400" />
                                        </div>

                                        <div className="grid grid-cols-2 gap-7">
                                            <div className="flex items-start gap-4">
                                                <div className="w-10 h-10 rounded-2xl bg-white/5 flex items-center justify-center shrink-0">
                                                    <Users className="w-4 h-4 text-white/40" />
                                                </div>
                                                <div>
                                                    <p className="text-white font-black text-sm">{profileForm.fatherName || '-'}</p>
                                                    <p className="text-[10px] text-white/30 font-bold uppercase tracking-[0.2em] mt-1">Ayah</p>
                                                </div>
                                            </div>
                                            <div className="flex items-start gap-4">
                                                <div className="w-10 h-10 rounded-2xl bg-white/5 flex items-center justify-center shrink-0">
                                                    <Users className="w-4 h-4 text-white/40" />
                                                </div>
                                                <div>
                                                    <p className="text-white font-black text-sm">{profileForm.motherName || '-'}</p>
                                                    <p className="text-[10px] text-white/30 font-bold uppercase tracking-[0.2em] mt-1">Ibu</p>
                                                </div>
                                            </div>
                                            <div className="col-span-2 flex items-start gap-4 border-t border-white/5 pt-6">
                                                <div className="w-10 h-10 rounded-2xl bg-white/5 flex items-center justify-center shrink-0">
                                                    <Briefcase className="w-4 h-4 text-white/40" />
                                                </div>
                                                <div>
                                                    <p className="text-white font-black text-sm">{profileForm.parentJob || 'Belum diisi'}</p>
                                                    <p className="text-[10px] text-white/30 font-bold uppercase tracking-[0.2em] mt-1">Pekerjaan Wali</p>
                                                </div>
                                            </div>
                                            <div className="col-span-2 flex items-start gap-4 border-t border-white/5 pt-6">
                                                <div className="w-10 h-10 rounded-2xl bg-white/5 flex items-center justify-center shrink-0">
                                                    <Phone className="w-4 h-4 text-white/40" />
                                                </div>
                                                <div>
                                                    <p className="text-white font-black text-sm">{profileForm.parentPhone || '-'}</p>
                                                    <p className="text-[10px] text-white/30 font-bold uppercase tracking-[0.2em] mt-1">Kontak Darurat</p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="space-y-6 animate-in slide-in-from-right-8 fade-in-0 duration-500">
                                {/* Form Fields Redesigned */}
                                <div className="bg-white/5 backdrop-blur-2xl border border-white/20 rounded-[40px] p-8 shadow-2xl space-y-8">
                                    <div className="flex items-center gap-3 mb-2">
                                        <div className="w-1.5 h-6 bg-indigo-500 rounded-full"></div>
                                        <h3 className="text-lg font-black text-white tracking-tight">Perbarui Identitas</h3>
                                    </div>

                                    <div className="space-y-6">
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em] ml-1">Nama Lengkap</label>
                                            <input
                                                type="text"
                                                value={profileForm.name}
                                                onChange={(e) => setProfileForm(p => ({ ...p, name: e.target.value }))}
                                                className="w-full bg-white/[0.03] border border-white/10 rounded-[20px] h-14 px-5 text-base font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:bg-white/[0.08] transition-all"
                                            />
                                        </div>

                                        <div className="grid grid-cols-1 gap-6">
                                            <div className="space-y-2">
                                                <label className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em] ml-1">Agama</label>
                                                <select
                                                    value={profileForm.religion}
                                                    onChange={(e) => setProfileForm(p => ({ ...p, religion: e.target.value }))}
                                                    className="w-full bg-white/[0.03] border border-white/10 rounded-[20px] h-14 px-5 text-base font-bold focus:outline-none appearance-none"
                                                >
                                                    <option value="" className="bg-indigo-950 text-white">Pilih Agama</option>
                                                    <option value="ISLAM" className="bg-indigo-950 text-white">Islam</option>
                                                    <option value="KRISTEN" className="bg-indigo-950 text-white">Kristen</option>
                                                    <option value="KATHOLIK" className="bg-indigo-950 text-white">Katholik</option>
                                                    <option value="HINDU" className="bg-indigo-950 text-white">Hindu</option>
                                                    <option value="BUDHA" className="bg-indigo-950 text-white">Budha</option>
                                                </select>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="space-y-2 text-left">
                                                <label className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em] ml-1">Tempat Lahir</label>
                                                <input
                                                    type="text"
                                                    value={profileForm.pob}
                                                    onChange={(e) => setProfileForm(p => ({ ...p, pob: e.target.value }))}
                                                    className="w-full bg-white/[0.03] border border-white/10 rounded-[20px] h-14 px-5 text-base font-bold focus:outline-none"
                                                />
                                            </div>
                                            <div className="space-y-2 text-left">
                                                <label className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em] ml-1">Tanggal Lahir</label>
                                                <input
                                                    type="date"
                                                    value={profileForm.dob}
                                                    onChange={(e) => setProfileForm(p => ({ ...p, dob: e.target.value }))}
                                                    className="w-full bg-white/[0.03] border border-white/10 rounded-[20px] h-14 px-5 text-base font-bold focus:outline-none"
                                                />
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em] ml-1">Kutipan / Bio Pribadi</label>
                                            <textarea
                                                value={profileForm.bio}
                                                onChange={(e) => setProfileForm(p => ({ ...p, bio: e.target.value }))}
                                                className="w-full bg-white/[0.03] border border-white/10 rounded-[25px] p-5 text-base font-bold focus:outline-none min-h-[100px] leading-relaxed"
                                                placeholder="Tuliskan kata-kata motivasi atau biografimu..."
                                            />
                                        </div>

                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em] ml-1">Alamat Sekarang</label>
                                            <textarea
                                                value={profileForm.address}
                                                onChange={(e) => setProfileForm(p => ({ ...p, address: e.target.value }))}
                                                className="w-full bg-white/[0.03] border border-white/10 rounded-[25px] p-5 text-base font-bold focus:outline-none min-h-[100px] leading-relaxed"
                                            />
                                        </div>
                                    </div>

                                    <div className="pt-4">
                                        <button
                                            onClick={handleSaveProfile}
                                            disabled={loading}
                                            className="w-full h-16 rounded-[24px] bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-black shadow-2xl shadow-indigo-500/30 flex items-center justify-center gap-3 active:scale-95 transition-all text-lg"
                                        >
                                            {loading ? (
                                                <div className="w-6 h-6 border-4 border-white/30 border-t-white rounded-full animate-spin"></div>
                                            ) : (
                                                <>
                                                    <Save className="w-6 h-6" />
                                                    Simpan Perubahan
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Academic Info */}
                        <div className="bg-white/10 backdrop-blur-xl border border-white/15 rounded-3xl shadow-lg shadow-black/20 p-5 space-y-4">
                            <div className="flex items-center gap-4">
                                <div className="h-12 w-12 rounded-2xl bg-orange-500/20 flex items-center justify-center text-orange-400 border border-orange-500/30 shadow-inner">
                                    <GraduationCap className="w-6 h-6 drop-shadow-md" />
                                </div>
                                <div>
                                    <p className="text-[10px] text-white/50 font-bold uppercase tracking-widest mb-0.5">Tahun Ajaran</p>
                                    <p className="font-black text-base text-white">{student.academicYear.name}</p>
                                </div>
                            </div>
                            <div className="w-full h-px bg-white/10"></div>
                            <div className="flex items-center gap-4">
                                <div className="h-12 w-12 rounded-2xl bg-emerald-500/20 flex items-center justify-center text-emerald-400 border border-emerald-500/30 shadow-inner">
                                    <CreditCard className="w-6 h-6 drop-shadow-md" />
                                </div>
                                <div className="flex-1">
                                    <p className="text-[10px] text-white/50 font-bold uppercase tracking-widest mb-0.5">Saldo Tabungan</p>
                                    <p className="font-black text-xl text-white">{formatRupiah(student.savingsBalance)}</p>
                                </div>
                            </div>
                        </div>

                        <div className="text-center text-xs font-bold text-white/30 tracking-widest pb-6">
                            <p>SIMDIK SEKOLAH V1.0</p>
                        </div>
                    </div>
                )}

                {activeTab === 'grades' && (
                    <div className="space-y-6 pb-24">
                        <div className="flex items-center justify-between">
                            <h2 className="text-white font-black text-xl">Laporan Nilai</h2>
                            <Badge className="bg-indigo-500/20 text-indigo-300 border-none font-black text-[10px] px-3 py-1">{gradesData?.semesterName || 'Semester Aktif'}</Badge>
                        </div>

                        {/* Grade Sub-Tabs */}
                        <div className="flex p-1.5 bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl">
                            <button 
                                onClick={() => setGradesSubTab('per-subject')}
                                className={`flex-1 py-2.5 rounded-xl text-xs font-black transition-all ${gradesSubTab === 'per-subject' ? 'bg-indigo-500 text-white shadow-lg' : 'text-white/40 hover:text-white/60'}`}
                            >
                                Pelajaran
                            </button>
                            <button 
                                onClick={() => setGradesSubTab('recap')}
                                className={`flex-1 py-2.5 rounded-xl text-xs font-black transition-all ${gradesSubTab === 'recap' ? 'bg-indigo-500 text-white shadow-lg' : 'text-white/40 hover:text-white/60'}`}
                            >
                                Rekap
                            </button>
                            <button 
                                onClick={() => setGradesSubTab('remedial')}
                                className={`flex-1 py-2.5 rounded-xl text-xs font-black transition-all ${gradesSubTab === 'remedial' ? 'bg-indigo-500 text-white shadow-lg' : 'text-white/40 hover:text-white/60'}`}
                            >
                                Remedial
                                {gradesData?.subjects.filter((s: any) => s.isRemedial).length > 0 && (
                                    <span className="ml-2 w-2 h-2 rounded-full bg-rose-500 inline-block"></span>
                                )}
                            </button>
                        </div>

                        {loading && (
                            <div className="flex flex-col items-center justify-center py-20 gap-4">
                                <RefreshCcw className="w-10 h-10 text-indigo-400 animate-spin" />
                                <p className="text-white/40 font-black text-xs uppercase tracking-widest">Memuat Nilai...</p>
                            </div>
                        )}

                        {!loading && gradesSubTab === 'per-subject' && (
                            <div className="space-y-4">
                                {gradesData?.subjects.length === 0 && (
                                    <div className="bg-white/5 border border-dashed border-white/10 rounded-3xl p-10 text-center">
                                        <ClipboardList className="w-12 h-12 text-white/10 mx-auto mb-4" />
                                        <p className="text-white/40 text-sm font-bold">Belum ada nilai ujian.</p>
                                    </div>
                                )}
                                {gradesData?.subjects.map((s: any) => (
                                    <div key={s.subject} className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-[2rem] overflow-hidden">
                                        <div className="p-5">
                                            <div className="flex items-center justify-between mb-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 rounded-xl bg-indigo-500/20 flex items-center justify-center text-indigo-400">
                                                        <BookOpen className="w-5 h-5" />
                                                    </div>
                                                    <div>
                                                        <h4 className="font-black text-white text-base leading-tight">{s.subject}</h4>
                                                        <p className="text-[10px] text-white/30 font-bold uppercase tracking-widest mt-1">{s.scores.length} Ujian</p>
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <p className={`text-2xl font-black ${s.latest >= 75 ? 'text-emerald-400' : 'text-rose-400'}`}>{s.latest.toFixed(0)}</p>
                                                    <p className="text-[9px] text-white/30 font-black uppercase tracking-widest">Nilai Akhir</p>
                                                </div>
                                            </div>
                                            
                                            <div className="space-y-2 mt-4 pt-4 border-t border-white/5">
                                                {s.scores.map((score: any, idx: number) => (
                                                    <div key={idx} className="flex items-center justify-between text-xs py-2 px-3 rounded-xl bg-white/[0.02]">
                                                        <span className="text-white/60 font-medium">{score.examName}</span>
                                                        <span className="font-black text-white">{score.score?.toFixed(0)}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {!loading && gradesSubTab === 'recap' && (
                            <div className="space-y-6">
                                {/* GPA / Average Card */}
                                <div className="bg-gradient-to-br from-indigo-600 to-purple-700 rounded-[2.5rem] p-8 text-center relative overflow-hidden shadow-2xl">
                                    <Trophy className="absolute -top-6 -left-6 w-32 h-32 text-white/10 -rotate-12" />
                                    <div className="relative z-10">
                                        <p className="text-white/70 text-[10px] font-black uppercase tracking-[0.3em] mb-2">Rata-rata Keseluruhan</p>
                                        <h3 className="text-6xl font-black text-white tracking-tighter shadow-lg mb-2">{gradesData?.overallAvg.toFixed(1)}</h3>
                                        <Badge className="bg-white/20 text-white border-white/10 uppercase tracking-widest text-[9px] px-4 py-1.5 rounded-full backdrop-blur-md">Skala 100</Badge>
                                    </div>
                                </div>

                                {/* Stats Grid */}
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="bg-white/5 border border-white/10 rounded-3xl p-5">
                                        <p className="text-white/40 text-[9px] font-bold uppercase tracking-widest mb-1">Mata Pelajaran</p>
                                        <p className="text-xl font-black text-white">{gradesData?.subjects.length}</p>
                                    </div>
                                    <div className="bg-white/5 border border-white/10 rounded-3xl p-5">
                                        <p className="text-white/40 text-[9px] font-bold uppercase tracking-widest mb-1">Total Ujian</p>
                                        <p className="text-xl font-black text-white">{gradesData?.subjects.reduce((acc: number, s: any) => acc + s.scores.length, 0)}</p>
                                    </div>
                                </div>

                                <div className="bg-white/5 border border-white/10 rounded-[2rem] p-6">
                                    <h4 className="text-white font-black text-sm uppercase tracking-widest mb-6 px-1 flex items-center gap-2">
                                        <LayoutDashboard className="w-4 h-4 text-indigo-400" /> Sebaran Nilai
                                    </h4>
                                    <div className="space-y-5">
                                        {gradesData?.subjects.sort((a: any, b: any) => b.avg - a.avg).map((s: any) => (
                                            <div key={s.subject} className="space-y-2">
                                                <div className="flex justify-between items-end px-1">
                                                    <span className="text-xs font-black text-white">{s.subject}</span>
                                                    <span className="text-[10px] font-black text-white/50">{s.avg.toFixed(1)}</span>
                                                </div>
                                                <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                                                    <div 
                                                        className={`h-full rounded-full transition-all duration-1000 ${s.avg >= 85 ? 'bg-emerald-400' : s.avg >= 75 ? 'bg-indigo-400' : 'bg-rose-500'}`}
                                                        style={{ width: `${s.avg}%` }}
                                                    ></div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}

                        {!loading && gradesSubTab === 'remedial' && (
                            <div className="space-y-4">
                                {gradesData?.subjects.filter((s: any) => s.isRemedial).length === 0 ? (
                                    <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-[2.5rem] p-10 text-center animate-in zoom-in duration-500">
                                        <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-6 border border-emerald-500/30">
                                            <Smile className="w-10 h-10 text-emerald-400" />
                                        </div>
                                        <h3 className="text-white font-black text-xl mb-2">Hebat! Kamu Aman</h3>
                                        <p className="text-white/50 text-xs font-medium px-4">Tidak ada mata pelajaran yang berada di bawah standar minimum (75).</p>
                                    </div>
                                ) : (
                                    <>
                                        <div className="bg-rose-500/10 border border-rose-500/20 rounded-3xl p-5 flex items-center gap-4 mb-2">
                                            <AlertCircle className="w-8 h-8 text-rose-400" />
                                            <div>
                                                <h4 className="text-rose-100 font-black text-sm">Perlu Perhatian</h4>
                                                <p className="text-rose-100/60 text-[10px] font-medium leading-tight mt-0.5">Silakan hubungi guru pengampu untuk melakukan sesi remedial (Susulan/Perbaikan).</p>
                                            </div>
                                        </div>
                                        {gradesData?.subjects.filter((s: any) => s.isRemedial).map((s: any) => (
                                            <div key={s.subject} className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-5 flex items-center justify-between">
                                                <div className="flex items-center gap-4">
                                                    <div className="w-12 h-12 rounded-2xl bg-rose-500/20 border border-rose-500/30 flex items-center justify-center text-rose-400 shadow-inner">
                                                        <PenTool className="w-6 h-6" />
                                                    </div>
                                                    <div>
                                                        <p className="font-black text-base text-white">{s.subject}</p>
                                                        <p className="text-[10px] text-rose-400 font-black uppercase tracking-widest mt-1">Nilai: {s.latest.toFixed(0)}</p>
                                                    </div>
                                                </div>
                                                <Button size="sm" className="bg-white/5 hover:bg-white/10 text-white text-[10px] font-black uppercase tracking-widest rounded-xl border border-white/10">Info</Button>
                                            </div>
                                        ))}
                                    </>
                                )}
                            </div>
                        )}
                    </div>
                )}

            </div>

            {/* Cart Overlay for Store */}
            {
                activeTab === 'store' && cart.length > 0 && (
                    <div className="fixed bottom-24 left-0 right-0 bg-indigo-950/95 backdrop-blur-xl border-t border-white/10 rounded-t-[3rem] shadow-[0_-15px_50px_-15px_rgba(0,0,0,0.5)] p-6 z-40 max-w-md mx-auto mb-1 text-white">
                        <div className="flex items-center justify-between mb-4 px-2">
                            <h3 className="font-black text-lg">Keranjang <span className="text-indigo-400 text-sm bg-indigo-500/20 px-2 py-0.5 rounded-lg ml-1">{cart.length}</span></h3>
                            <p className="font-black text-xl text-white drop-shadow-md">{formatRupiah(cartTotal)}</p>
                        </div>
                        <div className="space-y-3 max-h-[200px] overflow-y-auto mb-6 px-2 custom-scrollbar">
                            {cart.map(item => (
                                <div key={item.productId} className="flex items-center justify-between bg-white/5 p-3 rounded-2xl border border-white/5">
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
                                className="w-full h-14 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-black shadow-lg shadow-emerald-500/30 drop-shadow-md uppercase tracking-widest text-sm border border-emerald-400 gap-2"
                                onClick={() => handleCheckout('DEPOSIT')}
                                disabled={loading}
                            >
                                <Wallet className="w-5 h-5" /> Bayar Pakai Saldo
                            </Button>
                            <div className="grid grid-cols-2 gap-3">
                                <Button
                                    className="w-full h-12 rounded-2xl bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 font-black border border-rose-500/30 uppercase tracking-widest text-[10px]"
                                    onClick={() => handleCheckout('INSTALLMENT')}
                                    disabled={loading}
                                >
                                    Hutang (Cicilan)
                                </Button>
                                <Button
                                    className="w-full h-12 rounded-2xl bg-indigo-500/20 text-indigo-300 hover:bg-indigo-500/30 font-black border border-indigo-500/30 uppercase tracking-widest text-[10px]"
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
            <div className="fixed bottom-6 left-0 right-0 z-50 px-5 max-w-md mx-auto mb-safe">
                <div className="bg-[#0f172a]/90 backdrop-blur-2xl rounded-full shadow-[0_20px_40px_rgba(0,0,0,0.5)] border border-white/10 p-2 flex justify-between items-center relative h-[72px] ring-1 ring-white/5">
                    <Button variant="ghost" className={`rounded-full flex-1 h-12 p-0 flex flex-col items-center justify-center gap-1 transition-all ${activeTab === 'home' ? 'text-white' : 'text-slate-500 hover:bg-white/5 hover:text-white/70'}`} onClick={() => setActiveTab('home')}>
                        <Home className={`${activeTab === 'home' ? 'fill-indigo-500 stroke-indigo-300 drop-shadow-lg h-6 w-6' : 'h-[22px] w-[22px]'}`} />
                        <span className={`text-[9px] font-black uppercase tracking-widest ${activeTab === 'home' ? 'hidden' : 'inline-block'}`}>Home</span>
                    </Button>

                    <Button variant="ghost" className={`rounded-full flex-1 h-12 p-0 flex flex-col items-center justify-center gap-1 transition-all ${activeTab === 'academic' ? 'text-white' : 'text-slate-500 hover:bg-white/5 hover:text-white/70'}`} onClick={() => setActiveTab('academic')}>
                        <BookOpen className={`${activeTab === 'academic' ? 'fill-cyan-500 stroke-cyan-300 drop-shadow-lg h-6 w-6' : 'h-[22px] w-[22px]'}`} />
                        <span className={`text-[9px] font-black uppercase tracking-widest ${activeTab === 'academic' ? 'hidden' : 'inline-block'}`}>Jadwal</span>
                    </Button>

                    {/* Center Action Button (Absen) */}
                    <div className="relative -top-7 flex-1 flex justify-center w-16 px-1">
                        <Button
                            className={`rounded-[2rem] h-[72px] w-[72px] p-0 shadow-[0_15px_30px_rgba(99,102,241,0.4)] border-4 border-[#0f172a] flex items-center justify-center transition-transform active:scale-95 ${(holiday || schedule.length === 0 || isOutOfOperationalHours) ? 'bg-slate-500 opacity-50 cursor-not-allowed' : activeTab === 'absen' ? 'bg-indigo-500 animate-pulse' : 'bg-gradient-to-br from-indigo-500 to-purple-600'}`}
                            onClick={handleNavAbsenClick}
                            disabled={!!holiday || schedule.length === 0 || isOutOfOperationalHours}
                        >
                            <Fingerprint className="h-9 w-9 text-white drop-shadow-lg" strokeWidth={1.5} />
                        </Button>
                    </div>

                    <Button variant="ghost" className={`rounded-full flex-1 h-12 p-0 flex flex-col items-center justify-center gap-1 transition-all ${activeTab === 'grades' ? 'text-white' : 'text-slate-500 hover:bg-white/5 hover:text-white/70'}`} onClick={() => setActiveTab('grades')}>
                        <ClipboardCheck className={`${activeTab === 'grades' ? 'fill-blue-500 stroke-blue-300 drop-shadow-lg h-6 w-6' : 'h-[22px] w-[22px]'}`} />
                        <span className={`text-[9px] font-black uppercase tracking-widest ${activeTab === 'grades' ? 'hidden' : 'inline-block'}`}>Nilai</span>
                    </Button>

                    <Button variant="ghost" className={`rounded-full flex-1 h-12 p-0 flex flex-col items-center justify-center gap-1 transition-all ${activeTab === 'profile' ? 'text-white' : 'text-slate-500 hover:bg-white/5 hover:text-white/70'}`} onClick={() => setActiveTab('profile')}>
                        <User className={`${activeTab === 'profile' ? 'fill-indigo-500 stroke-indigo-300 drop-shadow-lg h-6 w-6' : 'h-[22px] w-[22px]'}`} />
                        <span className={`text-[9px] font-black uppercase tracking-widest ${activeTab === 'profile' ? 'hidden' : 'inline-block'}`}>Profil</span>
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
                                    <button className="w-full h-14 rounded-2xl bg-white/5 border border-white/5 flex items-center px-6 gap-4 text-white/80 font-bold hover:bg-white/10 transition-all">
                                        <Info className="w-5 h-5" />
                                        Syarat & Ketentuan
                                    </button>
                                    <button className="w-full h-14 rounded-2xl bg-rose-500/10 border border-rose-500/10 flex items-center px-6 gap-4 text-rose-400 font-bold hover:bg-rose-500/20 transition-all">
                                        <AlertCircle className="w-5 h-5" />
                                        Pusat Bantuan
                                    </button>
                                    <button 
                                        onClick={() => signOut()}
                                        className="w-full h-14 rounded-2xl bg-white/5 border border-white/10 flex items-center px-6 gap-4 text-white font-black hover:bg-white/10 transition-all mt-4"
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
                            <div className={`w-16 h-16 rounded-3xl mb-6 mx-auto flex items-center justify-center ${confirmModal.type === 'danger' ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' : 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'}`}>
                                {confirmModal.type === 'danger' ? <AlertCircle className="w-8 h-8" /> : <Clock className="w-8 h-8" />}
                            </div>
                            <h3 className="text-xl font-black text-center text-white mb-2">{confirmModal.title}</h3>
                            <p className="text-white/60 text-center text-sm font-medium leading-relaxed mb-8">{confirmModal.message}</p>
                            <div className="grid grid-cols-2 gap-4">
                                <Button
                                    variant="ghost"
                                    className="h-12 rounded-2xl bg-white/5 hover:bg-white/10 text-white font-bold border border-white/10"
                                    onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
                                >
                                    Batal
                                </Button>
                                <Button
                                    className={`h-12 rounded-2xl font-black text-white shadow-lg ${confirmModal.type === 'danger' ? 'bg-rose-500 hover:bg-rose-600 shadow-rose-500/20 border border-rose-400' : 'bg-indigo-500 hover:bg-indigo-600 shadow-indigo-500/20 border border-indigo-400'}`}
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
                                    <MapPinIcon className="w-5 h-5" />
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
                                        <MapPinIcon className="w-6 h-6 fill-rose-500" />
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
                                    <div key={f.id} className="flex items-center justify-between p-3 rounded-2xl border border-gray-100 shadow-sm hover:bg-gray-50 bg-white" onClick={() => {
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
                                        </div>
                                        <button
                                            onClick={() => handleToggleFollow(f.id, false)}
                                            className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${f.isFollowing ? 'text-gray-400 hover:bg-gray-200' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                                        >
                                            {f.isFollowing ? <CheckCircle className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
                                        </button>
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
                                            <div className="absolute right-0 top-12 w-48 bg-white/95 backdrop-blur-xl rounded-2xl shadow-2xl py-2 animate-in zoom-in-95 fade-in duration-200 z-50 overflow-hidden border border-white/20">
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

                            <div className="w-full h-full md:h-[85vh] md:w-[450px] md:rounded-3xl overflow-hidden shadow-2xl relative bg-black/20 backdrop-blur-sm">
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
                                    <button className="w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex flex-col items-center justify-center gap-1 text-white hover:bg-white/20 active:scale-90 transition-all shadow-xl">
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
                                className="flex items-center justify-between p-4 hover:bg-gray-50 rounded-2xl transition-colors active:bg-gray-100 cursor-pointer"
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
                                className="w-full h-16 bg-slate-50 hover:bg-slate-100 rounded-3xl flex items-center px-8 gap-4 transition-all group active:scale-95"
                            >
                                <div className="w-10 h-10 rounded-2xl bg-white border border-slate-100 flex items-center justify-center shadow-sm group-hover:bg-indigo-50 transition-colors">
                                    <User className="w-5 h-5 text-slate-600 group-hover:text-indigo-600" />
                                </div>
                                <span className="text-base font-black text-slate-800">Lihat Profil</span>
                            </button>


                            <button
                                onClick={() => setIsViewerActionsOpen(false)}
                                className="w-full h-16 bg-white border-2 border-slate-100 hover:bg-slate-50 rounded-3xl text-slate-500 font-black transition-all active:scale-95 mt-2"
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
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsDepositModalOpen(false)}></div>
                    <div className="relative w-full bg-[#1e1b4b] rounded-t-[3rem] p-8 pb-12 animate-in slide-in-from-bottom duration-500 max-h-[90vh] overflow-y-auto no-scrollbar shadow-2xl border-t border-white/10">
                        <div className="w-12 h-1.5 bg-white/10 rounded-full mx-auto mb-8"></div>
                        
                        <div className="flex items-center gap-4 mb-8">
                            <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                                <Plus className="w-8 h-8" />
                            </div>
                            <div>
                                <h3 className="text-2xl font-black text-white">Tambah Tabungan</h3>
                                <p className="text-xs font-bold text-white/40 uppercase tracking-widest mt-1">Isi detail tabungan Anda</p>
                            </div>
                        </div>

                        <div className="space-y-8">
                            {/* Amount Input */}
                            <div className="space-y-3">
                                <label className="text-[10px] font-black text-white/40 uppercase tracking-[0.25em] ml-1">Jumlah Setoran (Rp)</label>
                                <div className="relative group">
                                    <div className="absolute left-6 top-1/2 -translate-y-1/2 text-2xl font-black text-emerald-400">Rp</div>
                                    <input 
                                        type="number" 
                                        placeholder="0"
                                        value={depositAmount}
                                        onChange={(e) => setDepositAmount(e.target.value)}
                                        className="w-full h-20 bg-white/5 border-2 border-white/10 rounded-[2rem] pl-20 pr-8 text-3xl font-black text-white focus:border-emerald-500/50 outline-none transition-all placeholder:text-white/5 shadow-inner"
                                    />
                                </div>
                            </div>

                            {/* Payment Method Selector */}
                            <div className="space-y-4">
                                <label className="text-[10px] font-black text-white/40 uppercase tracking-[0.25em] ml-1">Pilih Metode Pembayaran</label>
                                <div className="grid grid-cols-1 gap-3">
                                    {paymentSettings?.enableCash && (
                                        <button 
                                            onClick={() => setSelectedPaymentMethod("CASH")}
                                            className={`flex items-center justify-between p-5 rounded-[2rem] border-2 transition-all active:scale-[0.98] ${selectedPaymentMethod === 'CASH' ? 'bg-emerald-500/20 border-emerald-500' : 'bg-white/5 border-white/5 hover:border-white/10'}`}
                                        >
                                            <div className="flex items-center gap-4 text-left">
                                                <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 flex items-center justify-center text-emerald-400">
                                                    <Wallet className="w-6 h-6" />
                                                </div>
                                                <div>
                                                    <p className="font-black text-white text-base">Tunai (Cash)</p>
                                                    <p className="text-[10px] text-white/40 font-bold uppercase tracking-widest mt-0.5">Bayar di kasir sekolah</p>
                                                </div>
                                            </div>
                                            {selectedPaymentMethod === 'CASH' && <CheckCircle className="w-6 h-6 text-emerald-500" />}
                                        </button>
                                    )}

                                    {paymentSettings?.enableBankTransfer && (
                                        <div className="space-y-3">
                                            <button 
                                                onClick={() => setSelectedPaymentMethod("BANK_TRANSFER")}
                                                className={`w-full flex items-center justify-between p-5 rounded-[2rem] border-2 transition-all active:scale-[0.98] ${selectedPaymentMethod === 'BANK_TRANSFER' ? 'bg-indigo-500/20 border-indigo-500' : 'bg-white/5 border-white/5 hover:border-white/10'}`}
                                            >
                                                <div className="flex items-center gap-4 text-left">
                                                    <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 flex items-center justify-center text-indigo-400">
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
                                                <div className="mx-2 p-5 bg-white/5 rounded-3xl border border-white/10 animate-in slide-in-from-top-2 duration-300">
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
                                                            <span className="text-white font-black tracking-widest">{paymentSettings.bankAccountNumber || "-"}</span>
                                                        </div>
                                                        <div className="flex justify-between items-center text-sm">
                                                            <span className="text-white/40 font-bold">Atas Nama</span>
                                                            <span className="text-white font-black">{paymentSettings.bankAccountName || "-"}</span>
                                                        </div>
                                                    </div>
                                                    <div className="mt-4 p-3 bg-indigo-500/10 rounded-xl border border-indigo-500/20 text-[9px] text-indigo-200 leading-relaxed italic text-center">
                                                        *Cantumkan Nama/NIS di keterangan transfer.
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
                                                <div className="w-12 h-12 rounded-2xl bg-orange-500/20 flex items-center justify-center text-orange-400">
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
                                    "Kirim Permintaan Tabungan"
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

            {/* Modal Daftar Teman */}
            {isFriendsListOpen && (
                <div className="fixed inset-0 z-[400] bg-white flex flex-col animate-in slide-in-from-right duration-300">
                    <div className="flex items-center gap-4 px-4 h-16 border-b border-gray-100 shrink-0">
                        <button onClick={() => setIsFriendsListOpen(false)} className="w-10 h-10 rounded-full hover:bg-gray-100 flex items-center justify-center -ml-2">
                            <ChevronLeft className="w-6 h-6 text-slate-700" />
                        </button>
                        <h2 className="font-fvh-bold text-lg text-slate-900 flex-1">Daftar Teman</h2>
                        <button className="w-10 h-10 rounded-full hover:bg-gray-100 flex items-center justify-center text-slate-500">
                            <Search className="w-5 h-5" />
                        </button>
                    </div>

                    <div className="flex h-12 border-b border-gray-100 shrink-0">
                        <button 
                            onClick={() => setFriendTab('following')}
                            className={`flex-1 font-bold text-sm tracking-tight transition-all relative ${friendTab === 'following' ? 'text-indigo-600' : 'text-slate-500'}`}
                        >
                            Following ({followStats.followingCount})
                            {friendTab === 'following' && <div className="absolute bottom-0 left-1/4 right-1/4 h-1 bg-indigo-600 rounded-t-full"></div>}
                        </button>
                        <button 
                            onClick={() => setFriendTab('followers')}
                            className={`flex-1 font-bold text-sm tracking-tight transition-all relative ${friendTab === 'followers' ? 'text-indigo-600' : 'text-slate-500'}`}
                        >
                            Follower ({followStats.followerCount})
                            {friendTab === 'followers' && <div className="absolute bottom-0 left-1/4 right-1/4 h-1 bg-indigo-600 rounded-t-full"></div>}
                        </button>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 space-y-4">
                        {(friendTab === 'following' ? followStats.following : followStats.followers).length > 0 ? (
                            (friendTab === 'following' ? followStats.following : followStats.followers).map((f: any) => (
                                <div key={f.id} className="flex items-center gap-4 group">
                                    <div className="w-14 h-14 rounded-2xl overflow-hidden bg-slate-100 border border-gray-50 shrink-0 shadow-sm">
                                        {f.photo ? (
                                            <img src={f.photo} className="w-full h-full object-cover" alt="" />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center font-black text-slate-400 text-xl">{f.user?.name?.[0]}</div>
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="font-bold text-slate-900 truncate">{f.user?.name}</p>
                                        <p className="text-xs text-slate-500 font-medium">NIS: {f.nis}</p>
                                    </div>
                                    {friendListMode === 'share' ? (
                                        <button 
                                            onClick={() => {
                                                toast.success(`Berhasil membagikan ke ${f.user?.name}`);
                                                setIsFriendsListOpen(false);
                                            }}
                                            className="h-9 px-4 rounded-xl bg-indigo-600 text-white text-xs font-bold transition-all active:scale-95 flex items-center gap-2"
                                        >
                                            <Send className="w-3.5 h-3.5" />
                                            Kirim
                                        </button>
                                    ) : (
                                        <button 
                                            onClick={() => {
                                                setIsFriendsListOpen(false);
                                                setPublicProfileModal({ isOpen: true, id: f.id, type: 'STUDENT' });
                                            }}
                                            className="h-9 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all active:scale-95"
                                        >
                                            Lihat Profil
                                        </button>
                                    )}
                                </div>
                            ))
                        ) : (
                            <div className="py-20 text-center text-slate-400">
                                <Users className="w-16 h-16 mx-auto mb-4 opacity-10" />
                                <p className="font-medium">Belum ada data teman.</p>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}


