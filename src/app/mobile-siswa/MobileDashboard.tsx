"use client"

import { useState, useEffect } from "react"
import { toast } from "sonner"
import { checkIn, checkOut, getFinancialData, getProducts, buyProduct, getTodaySchedule, checkInLesson } from "./actions"
import CameraCapture from "./CameraCapture"
import { LogOut, MapPin, QrCode, User, Home, ShoppingBag, CreditCard, History, Plus, Minus, CheckCircle, Clock, AlertCircle, BookOpen, Fingerprint, GraduationCap, ClipboardList, PenTool, LayoutDashboard, ClipboardCheck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { signOut } from "next-auth/react"
import { format } from "date-fns"
import { id } from "date-fns/locale"
import Link from "next/link"

export function MobileDashboard({ student, initialAttendance, user }: { student: any, initialAttendance: any, user: any }) {
    const [attendance, setAttendance] = useState(initialAttendance)
    const [loading, setLoading] = useState(false)
    const [cameraState, setCameraState] = useState<{ isOpen: boolean; type: 'CHECKIN' | 'CHECKOUT' }>({ isOpen: false, type: 'CHECKIN' })
    const [activeTab, setActiveTab] = useState("home")

    // Data State
    const [financeData, setFinanceData] = useState<{ bills: any[], transactions: any[] } | null>(null)
    const [products, setProducts] = useState<any[]>([])
    const [cart, setCart] = useState<{ productId: string, quantity: number, product: any }[]>([])
    const [schedule, setSchedule] = useState<any[]>([])
    const [now, setNow] = useState<Date | null>(null)
    const [financeView, setFinanceView] = useState<'bills' | 'history'>('bills')

    // Fetch Data on Tab Change
    useEffect(() => {
        setNow(new Date())
        const t = setInterval(() => setNow(new Date()), 1000)

        if (activeTab === 'home' || activeTab === 'academic') {
            getTodaySchedule().then(setSchedule)
        }
        if (activeTab === 'finance' && !financeData) {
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

        return () => clearInterval(t)
    }, [activeTab])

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
                const result = await action(latitude, longitude, photoUrl)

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

    const handleCheckout = async (method: 'CASH' | 'INSTALLMENT') => {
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
                if (method === 'INSTALLMENT') {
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

    const formatRupiah = (num: number) => {
        return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR" }).format(num)
    }

    const formatDate = (d: Date | string) => new Date(d).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    const initials = user.name?.split(' ').map((n: string) => n[0]).join('').substring(0, 2).toUpperCase() || 'U'

    return (
        <div className="min-h-screen flex flex-col bg-gradient-to-br from-indigo-950 via-purple-900 to-indigo-900 overflow-x-hidden pb-24 text-white">
            {/* Header */}
            <header className="pt-safe px-5 pt-8 pb-6">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center">
                            <span className="text-base font-black text-white">{initials}</span>
                        </div>
                        <div>
                            <p className="text-white/50 text-xs font-bold uppercase tracking-widest">Siswa</p>
                            <p className="text-white font-black text-base leading-tight">{user.name?.split(' ')[0]}</p>
                        </div>
                    </div>
                    <button onClick={() => { if(window.confirm('Yakin ingin log out?')) signOut() }} className="w-10 h-10 rounded-xl bg-white/10 border border-white/10 flex items-center justify-center hover:bg-white/20 transition-all text-white/60 hover:text-white">
                        <LogOut className="h-4 w-4" />
                    </button>
                </div>
            </header>

            {/* Main Content Area */}
            <div className="flex-1 px-5">

                {/* Shared User Info Card (Like UjianDashboard) */}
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

                {activeTab === 'home' && (
                    <div className="space-y-6">
                        {/* Quick Menu Grid */}
                        <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-5 shadow-lg shadow-black/20">
                            <h3 className="text-white font-black text-lg leading-tight mb-4 px-1">Menu Utama</h3>
                            <div className="grid grid-cols-4 gap-y-6 gap-x-2">
                                <button onClick={() => setActiveTab('absen')} className="flex flex-col items-center gap-2 group">
                                    <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/10 flex items-center justify-center text-indigo-300 group-active:scale-95 transition-all">
                                        <Fingerprint className="w-6 h-6 drop-shadow-md" />
                                    </div>
                                    <span className="text-[10px] font-bold text-white/70 text-center leading-tight">Absensi</span>
                                </button>
                                
                                <Link href="/mobile-siswa/ujian/dashboard" className="flex flex-col items-center gap-2 group">
                                    <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/10 flex items-center justify-center text-orange-300 group-active:scale-95 transition-all outline-none">
                                        <PenTool className="w-6 h-6 drop-shadow-md" />
                                    </div>
                                    <span className="text-[10px] font-bold text-white/70 text-center leading-tight">Ujian</span>
                                </Link>

                                <button onClick={() => setActiveTab('absen')} className="flex flex-col items-center gap-2 group">
                                    <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/10 flex items-center justify-center text-emerald-300 group-active:scale-95 transition-all">
                                        <History className="w-6 h-6 drop-shadow-md" />
                                    </div>
                                    <span className="text-[10px] font-bold text-white/70 text-center leading-tight">History<br/>Absen</span>
                                </button>

                                <Link href="/mobile-siswa/ujian/dashboard?view=riwayat" className="flex flex-col items-center gap-2 group">
                                    <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/10 flex items-center justify-center text-rose-400 group-active:scale-95 transition-all outline-none">
                                        <ClipboardCheck className="w-6 h-6 drop-shadow-md" />
                                    </div>
                                    <span className="text-[10px] font-bold text-white/70 text-center leading-tight">History<br/>Ujian</span>
                                </Link>
                                
                                <button onClick={() => setActiveTab('academic')} className="flex flex-col items-center gap-2 group">
                                    <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/10 flex items-center justify-center text-blue-300 group-active:scale-95 transition-all">
                                        <ClipboardList className="w-6 h-6 drop-shadow-md" />
                                    </div>
                                    <span className="text-[10px] font-bold text-white/70 text-center leading-tight">Nilai<br/>Siswa</span>
                                </button>

                                <button onClick={() => setActiveTab('academic')} className="flex flex-col items-center gap-2 group">
                                    <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/10 flex items-center justify-center text-cyan-300 group-active:scale-95 transition-all">
                                        <BookOpen className="w-6 h-6 drop-shadow-md" />
                                    </div>
                                    <span className="text-[10px] font-bold text-white/70 text-center leading-tight">Jadwal<br/>Pelajaran</span>
                                </button>
                                
                                <button onClick={() => setActiveTab('academic')} className="flex flex-col items-center gap-2 group">
                                    <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/10 flex items-center justify-center text-purple-300 group-active:scale-95 transition-all">
                                        <LayoutDashboard className="w-6 h-6 drop-shadow-md" />
                                    </div>
                                    <span className="text-[10px] font-bold text-white/70 text-center leading-tight">Materi<br/>Pelajaran</span>
                                </button>

                                <button onClick={() => setActiveTab('finance')} className="flex flex-col items-center gap-2 group">
                                    <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/10 flex items-center justify-center text-rose-300 group-active:scale-95 transition-all">
                                        <CreditCard className="w-6 h-6 drop-shadow-md" />
                                    </div>
                                    <span className="text-[10px] font-bold text-white/70 text-center leading-tight">SPP &<br/>Tagihan</span>
                                </button>
                                
                                <button onClick={() => setActiveTab('store')} className="flex flex-col items-center gap-2 group">
                                    <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/10 flex items-center justify-center text-sky-300 group-active:scale-95 transition-all">
                                        <ShoppingBag className="w-6 h-6 drop-shadow-md" />
                                    </div>
                                    <span className="text-[10px] font-bold text-white/70 text-center leading-tight">Pembelian<br/>Seragam</span>
                                </button>
                            </div>
                        </div>

                        {/* Pinned Info */}
                        <div className="bg-emerald-500/20 border border-emerald-500/40 rounded-3xl p-5 relative overflow-hidden text-emerald-100 flex items-center gap-4">
                            <span className="text-3xl relative z-10 drop-shadow-md">💡</span>
                            <div className="relative z-10">
                                <h3 className="text-emerald-300 font-black text-base shadow-sm">Selamat Belajar!</h3>
                                <p className="text-[10px] font-semibold tracking-wide text-emerald-300/80 mt-1 uppercase">Jangan lupa absen melalui tombol sidik jari di bawah layar.</p>
                            </div>
                            <div className="absolute right-0 bottom-0 opacity-10 pointer-events-none w-32 h-32 transform translate-x-8 translate-y-8 bg-emerald-500 rounded-full blur-3xl"></div>
                        </div>
                    </div>
                )}

                {activeTab === 'absen' && (
                    <div className="space-y-6">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-white font-black text-xl">Absensi Kehadiran</h2>
                            <Button variant="ghost" size="sm" onClick={() => setActiveTab('home')} className="text-white/60 hover:text-white bg-white/5 hover:bg-white/10 rounded-xl">Kembali</Button>
                        </div>
                        
                        {/* Attendance Card */}
                        <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-6 flex flex-col items-center text-center shadow-lg shadow-black/20">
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
                                    <div className="absolute inset-0 bg-indigo-500 rounded-full blur-xl opacity-40 animate-pulse"></div>
                                    <Button
                                        onClick={handleCheckIn}
                                        disabled={loading}
                                        className="relative h-24 w-24 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 shadow-xl flex items-center justify-center transition-all active:scale-95 border border-white/30"
                                    >
                                        <MapPin className="h-10 w-10 text-white drop-shadow-lg" />
                                    </Button>
                                </div>
                            ) : !attendance?.checkOut ? (
                                <Button
                                    onClick={handleCheckOut}
                                    disabled={loading}
                                    className="h-24 w-24 rounded-full bg-gradient-to-br from-rose-500 to-red-600 shadow-xl flex items-center justify-center transition-all active:scale-95 border border-white/30"
                                >
                                    <LogOut className="h-10 w-10 text-white drop-shadow-lg" />
                                </Button>
                            ) : (
                                <div className="h-24 w-24 rounded-full bg-emerald-500/20 border border-emerald-500/50 shadow-inner flex items-center justify-center">
                                    <CheckCircle className="h-12 w-12 text-emerald-400 drop-shadow-md" />
                                </div>
                            )}

                            <p className="mt-8 text-xs font-bold text-white/50 bg-white/5 px-5 py-2.5 rounded-full uppercase tracking-widest border border-white/5">
                                {!attendance?.checkIn ? "Tap tombol untuk Absensi Masuk" :
                                    !attendance?.checkOut ? "Tap tombol untuk Absensi Pulang" : "Absensi hari ini selesai ✓"}
                            </p>
                        </div>
                        
                        {/* History Absen placeholder */}
                        <div className="text-center bg-white/5 p-6 rounded-3xl border border-dashed border-white/20 text-white/40">
                            <History className="w-8 h-8 mx-auto mb-3 opacity-50" />
                            <p className="text-sm font-bold mb-1">History Absensi</p>
                            <p className="text-xs font-medium">Lihat daftar kehadiran lengkapnya di fitur ini.</p>
                        </div>
                    </div>
                )}

                {activeTab === 'academic' && (
                    <div className="space-y-6">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-white font-black text-xl">Akademik</h2>
                            <Button variant="ghost" size="sm" onClick={() => setActiveTab('home')} className="text-white/60 hover:text-white bg-white/5 hover:bg-white/10 rounded-xl">Kembali</Button>
                        </div>

                        {/* Lesson Schedule */}
                        <div>
                            <div className="flex items-center gap-2 mb-4">
                                <BookOpen className="w-5 h-5 text-cyan-400" />
                                <h3 className="text-white font-black text-lg leading-tight">Jadwal Pelajaran</h3>
                            </div>

                            <div className="space-y-3">
                                {schedule.length === 0 && (
                                    <div className="bg-white/5 border border-white/10 rounded-3xl p-8 text-center">
                                        <p className="text-white font-bold">Libur</p>
                                        <p className="text-white/40 text-sm mt-1">Tidak ada jadwal mapel hari ini</p>
                                    </div>
                                )}
                                {schedule.map(sch => {
                                    const isPresent = sch.lessonAttendances.length > 0
                                    return (
                                        <div key={sch.id} className="bg-white/10 backdrop-blur-xl border border-white/15 rounded-3xl p-5">
                                            <div className="flex items-center justify-between">
                                                <div>
                                                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-white/20 bg-white/5 text-xs font-bold text-white/70 tracking-widest uppercase mb-3">
                                                        {sch.startTime} - {sch.endTime}
                                                    </div>
                                                    <h4 className="font-black text-white text-lg">{sch.subject.name}</h4>
                                                    <p className="text-xs text-white/50 font-medium mt-1 uppercase tracking-wide">{sch.teacher?.name || "Guru Belum Diset"}</p>
                                                </div>
                                                {isPresent ? (
                                                    <div className="flex flex-col items-center">
                                                        <CheckCircle className="w-8 h-8 text-emerald-400 mb-1 drop-shadow-md" />
                                                        <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">Hadir</span>
                                                    </div>
                                                ) : (
                                                    <Button size="sm" onClick={() => handleLessonCheckIn(sch.id)} disabled={loading} className="rounded-xl px-4 h-10 bg-indigo-500 hover:bg-indigo-600 text-white font-bold border border-indigo-400 shadow-md">
                                                        Absen Mapel
                                                    </Button>
                                                )}
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        </div>

                        {/* Nilai / Materi Section Placeholder */}
                        <div className="text-center bg-white/5 p-6 rounded-3xl border border-dashed border-white/20 text-white/40 mt-6">
                            <ClipboardList className="w-8 h-8 mx-auto mb-3 opacity-50" />
                            <p className="text-sm font-bold mb-1">Nilai & Materi Pelajaran</p>
                            <p className="text-xs font-medium">Raport dan e-learning menyusul.</p>
                        </div>
                    </div>
                )}

                {activeTab === 'finance' && (
                    <div className="space-y-6 pb-20">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-white font-black text-xl">Keuangan</h2>
                            <Button variant="ghost" size="sm" onClick={() => setActiveTab('home')} className="text-white/60 hover:text-white bg-white/5 hover:bg-white/10 rounded-xl">Tutup</Button>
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
                                Riwayat Transaksi
                            </button>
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
                                        <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-rose-500/80"></div>
                                        <div className="p-5 pl-6">
                                            <div className="flex justify-between items-start mb-4">
                                                <div>
                                                    <h4 className="font-black text-white text-lg leading-tight">{bill.title}</h4>
                                                    <p className="text-[10px] text-white/50 font-bold tracking-widest uppercase mt-1.5">{bill.type}</p>
                                                </div>
                                                <Badge variant="outline" className="text-rose-300 bg-rose-500/20 border-rose-500/30 uppercase tracking-widest px-3 py-1 text-[10px] font-black">UNPAID</Badge>
                                            </div>
                                            <div className="flex justify-between items-end mt-4 pt-4 border-t border-white/10">
                                                <div>
                                                    <p className="text-[10px] font-bold text-white/40 uppercase tracking-widest mb-1">Jatuh Tempo</p>
                                                    <p className="text-xs font-semibold text-rose-300">{format(new Date(bill.dueDate), "dd MMM yyyy")}</p>
                                                </div>
                                                <p className="font-black text-xl text-white">{formatRupiah(bill.amount)}</p>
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
                    </div>
                )}

                {activeTab === 'store' && (
                    <div className="space-y-6 pb-32">
                        <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-3">
                                <h2 className="text-white font-black text-xl">Koperasi Seragam</h2>
                                <Badge className="bg-indigo-500 hover:bg-indigo-500 text-white font-black border-indigo-400 border">{products.length} Item</Badge>
                            </div>
                            <Button variant="ghost" size="sm" onClick={() => setActiveTab('home')} className="text-white/60 hover:text-white bg-white/5 hover:bg-white/10 rounded-xl">Tutup</Button>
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
                    <div className="space-y-6 pb-24">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-white font-black text-xl">Profil Saya</h2>
                            <Button variant="ghost" size="sm" onClick={() => setActiveTab('home')} className="text-white/60 hover:text-white bg-white/5 hover:bg-white/10 rounded-xl">Tutup</Button>
                        </div>

                        {/* Profile Info Card */}
                        <div className="bg-white/10 backdrop-blur-xl border border-white/15 rounded-3xl relative overflow-hidden shadow-lg shadow-black/20">
                            <div className="h-28 bg-gradient-to-br from-indigo-500/40 to-purple-600/40 border-b border-white/10"></div>
                            <div className="px-6 pb-6 text-center relative z-10 -mt-12">
                                <div className="h-24 w-24 mx-auto rounded-full bg-white/10 backdrop-blur-xl border-4 border-indigo-950 p-1 mb-4 flex items-center justify-center shadow-2xl">
                                    <div className="h-full w-full rounded-full bg-indigo-600/30 flex items-center justify-center text-4xl font-black text-white">
                                        {initials}
                                    </div>
                                </div>
                                <h3 className="font-black text-2xl text-white tracking-tight">{user.name}</h3>
                                <p className="text-sm font-bold text-white/50 tracking-widest uppercase mt-1 mb-3">NIS: {student.nis}</p>
                                <Badge className="bg-indigo-500 border-none text-white font-bold">{student.rombel.name}</Badge>
                            </div>
                        </div>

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

                        {/* Account Actions */}
                        <div className="space-y-3 pt-2">
                            <h4 className="font-bold text-white/60 px-2 text-xs uppercase tracking-widest">Manajemen Akun</h4>

                            <Button variant="outline" className="w-full justify-start h-14 rounded-2xl bg-rose-500/10 border-rose-500/30 hover:bg-rose-500/20 text-rose-300 font-bold shadow-sm backdrop-blur-md transition-all" onClick={() => { if(window.confirm('Yakin ingin log out?')) signOut() }}>
                                <LogOut className="mr-3 h-5 w-5" />
                                Keluar Aplikasi
                            </Button>
                        </div>

                        <div className="text-center text-xs font-bold text-white/30 tracking-widest pb-6">
                            <p>SIMDIK SEKOLAH V1.0</p>
                        </div>
                    </div>
                )}

            </div>

            {/* Cart Overlay for Store */}
            {activeTab === 'store' && cart.length > 0 && (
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
                    <div className="grid grid-cols-2 gap-3 px-2">
                        <Button
                            className="w-full h-12 rounded-2xl bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 font-black border border-rose-500/30 uppercase tracking-widest text-xs"
                            onClick={() => handleCheckout('INSTALLMENT')}
                            disabled={loading}
                        >
                            Cicilan
                        </Button>
                        <Button
                            className="w-full h-12 rounded-2xl bg-indigo-500 hover:bg-indigo-600 text-white font-black shadow-lg shadow-indigo-500/30 drop-shadow uppercase tracking-widest text-xs border border-indigo-400"
                            onClick={() => handleCheckout('CASH')}
                            disabled={loading}
                        >
                            Tunai
                        </Button>
                    </div>
                </div>
            )}

            {/* Bottom Nav 5 Buttons Layout */}
            <div className="fixed bottom-6 left-0 right-0 z-50 px-5 max-w-md mx-auto mb-safe">
                <div className="bg-[#0f172a]/90 backdrop-blur-2xl rounded-full shadow-[0_20px_40px_rgba(0,0,0,0.5)] border border-white/10 p-2 flex justify-between items-center relative h-[72px] ring-1 ring-white/5">
                    <Button variant="ghost" className={`rounded-full flex-1 h-12 p-0 flex flex-col items-center justify-center gap-1 transition-all ${activeTab === 'home' ? 'text-white' : 'text-slate-500 hover:bg-white/5 hover:text-white/70'}`} onClick={() => setActiveTab('home')}>
                        <Home className={`${activeTab === 'home' ? 'fill-indigo-500 stroke-indigo-300 drop-shadow-lg h-6 w-6' : 'h-[22px] w-[22px]'}`} />
                        <span className={`text-[9px] font-black uppercase tracking-widest ${activeTab === 'home' ? 'hidden' : 'inline-block'}`}>Home</span>
                    </Button>
                    
                    <Button variant="ghost" className={`rounded-full flex-1 h-12 p-0 flex flex-col items-center justify-center gap-1 transition-all ${activeTab === 'academic' ? 'text-white' : 'text-slate-500 hover:bg-white/5 hover:text-white/70'}`} onClick={() => setActiveTab('academic')}>
                        <GraduationCap className={`${activeTab === 'academic' ? 'fill-cyan-500 stroke-cyan-300 drop-shadow-lg h-6 w-6' : 'h-[22px] w-[22px]'}`} />
                        <span className={`text-[9px] font-black uppercase tracking-widest ${activeTab === 'academic' ? 'hidden' : 'inline-block'}`}>Mapel</span>
                    </Button>
                    
                    {/* Center Action Button (Absen) */}
                    <div className="relative -top-7 flex-1 flex justify-center w-16 px-1">
                        <Button 
                            className={`rounded-[2rem] h-[72px] w-[72px] p-0 shadow-[0_15px_30px_rgba(99,102,241,0.4)] border-4 border-[#0f172a] flex items-center justify-center transition-transform active:scale-95 ${activeTab === 'absen' ? 'bg-indigo-500 animate-pulse' : 'bg-gradient-to-br from-indigo-500 to-purple-600'}`}
                            onClick={() => setActiveTab('absen')}
                        >
                            <Fingerprint className="h-9 w-9 text-white drop-shadow-lg" strokeWidth={1.5} />
                        </Button>
                    </div>

                    <Button variant="ghost" className={`rounded-full flex-1 h-12 p-0 flex flex-col items-center justify-center gap-1 transition-all ${activeTab === 'finance' ? 'text-white' : 'text-slate-500 hover:bg-white/5 hover:text-white/70'}`} onClick={() => setActiveTab('finance')}>
                        <CreditCard className={`${activeTab === 'finance' ? 'fill-rose-500 stroke-rose-300 drop-shadow-lg h-6 w-6' : 'h-[22px] w-[22px]'}`} />
                        <span className={`text-[9px] font-black uppercase tracking-widest ${activeTab === 'finance' ? 'hidden' : 'inline-block'}`}>Tagihan</span>
                    </Button>
                    
                    <Button variant="ghost" className={`rounded-full flex-1 h-12 p-0 flex flex-col items-center justify-center gap-1 transition-all ${activeTab === 'profile' ? 'text-white' : 'text-slate-500 hover:bg-white/5 hover:text-white/70'}`} onClick={() => setActiveTab('profile')}>
                        <User className={`${activeTab === 'profile' ? 'fill-emerald-500 stroke-emerald-300 drop-shadow-lg h-6 w-6' : 'h-[22px] w-[22px]'}`} />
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
        </div>
    )
}
