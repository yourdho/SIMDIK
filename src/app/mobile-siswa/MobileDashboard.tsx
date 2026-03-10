"use client"

import { useState, useEffect } from "react"
import { toast } from "sonner"
import { checkIn, checkOut, getFinancialData, getProducts, buyProduct, getTodaySchedule, checkInLesson } from "./actions"
import { LogOut, MapPin, QrCode, User, Home, ShoppingBag, CreditCard, History, Plus, Minus, CheckCircle, Clock, AlertCircle, BookOpen, Fingerprint, GraduationCap, ClipboardList, PenTool, LayoutDashboard } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { signOut } from "next-auth/react"
import { format } from "date-fns"
import { id } from "date-fns/locale"
import Link from "next/link"

export function MobileDashboard({ student, initialAttendance, user }: { student: any, initialAttendance: any, user: any }) {
    const [attendance, setAttendance] = useState(initialAttendance)
    const [loading, setLoading] = useState(false)
    const [activeTab, setActiveTab] = useState("home")

    // Data State
    const [financeData, setFinanceData] = useState<{ bills: any[], transactions: any[] } | null>(null)
    const [products, setProducts] = useState<any[]>([])
    const [cart, setCart] = useState<{ productId: string, quantity: number, product: any }[]>([])
    const [schedule, setSchedule] = useState<any[]>([])

    // Fetch Data on Tab Change
    useEffect(() => {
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

    const handleCheckIn = async () => {
        setLoading(true)
        if (!navigator.geolocation) {
            toast.error("Geolocation is not supported")
            setLoading(false)
            return
        }

        navigator.geolocation.getCurrentPosition(async (position) => {
            try {
                const { latitude, longitude } = position.coords
                const result = await checkIn(latitude, longitude)
                if (result.success) {
                    toast.success(result.message)
                    setAttendance({ ...attendance, checkIn: new Date(), status: "PRESENT" })
                } else {
                    toast.error(result.error)
                }
            } catch (err) {
                toast.error("Failed to get location")
            } finally {
                setLoading(false)
            }
        }, () => {
            toast.error("Please enable location services")
            setLoading(false)
        })
    }

    const handleCheckOut = async () => {
        setLoading(true)
        navigator.geolocation.getCurrentPosition(async (position) => {
            const { latitude, longitude } = position.coords
            const result = await checkOut(latitude, longitude)
            if (result.success) {
                toast.success("Checked out successfully")
                setAttendance({ ...attendance, checkOut: new Date() })
            } else {
                toast.error(result.error)
            }
            setLoading(false)
        }, () => setLoading(false))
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

    return (
        <div className="max-w-md mx-auto bg-gray-50 min-h-screen relative shadow-2xl overflow-hidden pb-24">
            {/* Header */}
            <div className="bg-primary px-6 pt-10 pb-20 rounded-b-[2.5rem] shadow-lg relative overflow-hidden">
                <div className="absolute -top-10 -right-10 opacity-10 rotate-12">
                    <QrCode size={200} className="text-white" />
                </div>

                <div className="flex items-center justify-between text-white relative z-10">
                    <div className="flex items-center gap-3">
                        <div className="h-14 w-14 rounded-full bg-white/20 border-2 border-white/30 flex items-center justify-center text-xl font-bold backdrop-blur-sm">
                            {user.name?.[0]}
                        </div>
                        <div>
                            <p className="text-xs text-white/80 font-medium tracking-wide uppercase">Siswa</p>
                            <h2 className="font-bold text-lg leading-tight truncate max-w-[180px]">{user.name}</h2>
                            <p className="text-[10px] bg-white/20 px-3 py-1 rounded-full inline-block mt-1 font-mono">{student.nis}</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content Area - Overlapping Header */}
            <div className="px-4 -mt-12 relative z-20">

                {activeTab === 'home' && (
                    <div className="space-y-6">
                        {/* Quick Menu Grid */}
                        <div className="bg-white rounded-3xl p-5 shadow-sm">
                            <h3 className="font-bold text-gray-800 mb-4 px-1">Menu Utama</h3>
                            <div className="grid grid-cols-4 gap-y-6 gap-x-2">
                                <button onClick={() => setActiveTab('absen')} className="flex flex-col items-center gap-2 group">
                                    <div className="w-12 h-12 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600 group-active:scale-95 transition-all">
                                        <Fingerprint className="w-6 h-6" />
                                    </div>
                                    <span className="text-[10px] font-semibold text-gray-600 text-center leading-tight">Absensi</span>
                                </button>
                                
                                <Link href="https://app.al-hawari.sch.id/ujian/dashboard" className="flex flex-col items-center gap-2 group">
                                    <div className="w-12 h-12 rounded-2xl bg-orange-50 flex items-center justify-center text-orange-600 group-active:scale-95 transition-all outline-none">
                                        <PenTool className="w-6 h-6" />
                                    </div>
                                    <span className="text-[10px] font-semibold text-gray-600 text-center leading-tight">Ujian</span>
                                </Link>

                                <button onClick={() => setActiveTab('absen')} className="flex flex-col items-center gap-2 group">
                                    <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600 group-active:scale-95 transition-all">
                                        <History className="w-6 h-6" />
                                    </div>
                                    <span className="text-[10px] font-semibold text-gray-600 text-center leading-tight">History<br/>Absen</span>
                                </button>
                                
                                <button onClick={() => setActiveTab('academic')} className="flex flex-col items-center gap-2 group">
                                    <div className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-600 group-active:scale-95 transition-all">
                                        <ClipboardList className="w-6 h-6" />
                                    </div>
                                    <span className="text-[10px] font-semibold text-gray-600 text-center leading-tight">Nilai<br/>Siswa</span>
                                </button>

                                <button onClick={() => setActiveTab('academic')} className="flex flex-col items-center gap-2 group">
                                    <div className="w-12 h-12 rounded-2xl bg-cyan-50 flex items-center justify-center text-cyan-600 group-active:scale-95 transition-all">
                                        <BookOpen className="w-6 h-6" />
                                    </div>
                                    <span className="text-[10px] font-semibold text-gray-600 text-center leading-tight">Jadwal<br/>Pelajaran</span>
                                </button>
                                
                                <button onClick={() => setActiveTab('academic')} className="flex flex-col items-center gap-2 group">
                                    <div className="w-12 h-12 rounded-2xl bg-purple-50 flex items-center justify-center text-purple-600 group-active:scale-95 transition-all">
                                        <LayoutDashboard className="w-6 h-6" />
                                    </div>
                                    <span className="text-[10px] font-semibold text-gray-600 text-center leading-tight">Materi<br/>Pelajaran</span>
                                </button>

                                <button onClick={() => setActiveTab('finance')} className="flex flex-col items-center gap-2 group">
                                    <div className="w-12 h-12 rounded-2xl bg-rose-50 flex items-center justify-center text-rose-600 group-active:scale-95 transition-all">
                                        <CreditCard className="w-6 h-6" />
                                    </div>
                                    <span className="text-[10px] font-semibold text-gray-600 text-center leading-tight">SPP &<br/>Tagihan</span>
                                </button>
                                
                                <button onClick={() => setActiveTab('store')} className="flex flex-col items-center gap-2 group">
                                    <div className="w-12 h-12 rounded-2xl bg-sky-50 flex items-center justify-center text-sky-600 group-active:scale-95 transition-all">
                                        <ShoppingBag className="w-6 h-6" />
                                    </div>
                                    <span className="text-[10px] font-semibold text-gray-600 text-center leading-tight">Pembelian<br/>Seragam</span>
                                </button>
                            </div>
                        </div>

                        {/* Pinned Info (Optional) */}
                        <div className="bg-gradient-to-br from-primary to-indigo-600 rounded-3xl p-5 shadow-lg text-white relative overflow-hidden">
                            <div className="absolute top-0 right-0 opacity-10">
                                <GraduationCap className="w-32 h-32 -mt-4 -mr-4" />
                            </div>
                            <h3 className="font-bold mb-1 relative z-10">Selamat Datang!</h3>
                            <p className="text-sm text-indigo-100 relative z-10">Semangat belajar hari ini. Jangan lupa absensi melalui tombol Fingerprint di tengah bawah layar ya.</p>
                        </div>
                    </div>
                )}

                {activeTab === 'absen' && (
                    <div className="space-y-6">
                        <div className="flex items-center justify-between mb-2">
                            <h2 className="font-bold text-xl text-gray-800">Absensi KBM</h2>
                            <Button variant="ghost" size="sm" onClick={() => setActiveTab('home')}>Kembali</Button>
                        </div>
                        {/* Attendance Card */}
                        <Card className="rounded-3xl border-none shadow-xl bg-white overflow-hidden">
                            <CardContent className="p-6 flex flex-col items-center text-center">
                                <div className="flex items-center gap-2 mb-6">
                                    <Clock className="w-4 h-4 text-primary" />
                                    <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wider">Absensi Hari Ini</h3>
                                </div>

                                <div className="mb-8 flex gap-4 w-full">
                                    <div className="flex-1 bg-gradient-to-br from-green-50 to-green-100/50 rounded-2xl p-4 border border-green-100 flex flex-col items-center">
                                        <p className="text-xs text-green-600 mb-2 font-semibold uppercase">Masuk</p>
                                        <p className="text-xl font-black text-green-700 tracking-tight">
                                            {attendance?.checkIn ? format(new Date(attendance.checkIn), "HH:mm") : "--:--"}
                                        </p>
                                    </div>
                                    <div className="flex-1 bg-gradient-to-br from-red-50 to-red-100/50 rounded-2xl p-4 border border-red-100 flex flex-col items-center">
                                        <p className="text-xs text-red-600 mb-2 font-semibold uppercase">Pulang</p>
                                        <p className="text-xl font-black text-red-700 tracking-tight">
                                            {attendance?.checkOut ? format(new Date(attendance.checkOut), "HH:mm") : "--:--"}
                                        </p>
                                    </div>
                                </div>

                                {!attendance?.checkIn ? (
                                    <div className="relative group">
                                        <div className="absolute -inset-1 bg-gradient-to-r from-primary to-blue-600 rounded-full blur opacity-40 group-hover:opacity-75 transition duration-1000 group-hover:duration-200"></div>
                                        <Button
                                            onClick={handleCheckIn}
                                            disabled={loading}
                                            className="relative h-20 w-20 rounded-full bg-gradient-to-br from-primary to-blue-600 shadow-xl flex items-center justify-center transition-all active:scale-95 border-4 border-white"
                                        >
                                            <MapPin className="h-8 w-8 text-white" />
                                        </Button>
                                    </div>
                                ) : !attendance?.checkOut ? (
                                    <Button
                                        onClick={handleCheckOut}
                                        disabled={loading}
                                        variant="outline"
                                        className="h-20 w-20 rounded-full border-4 border-red-50 bg-red-50 text-red-600 hover:bg-red-100 hover:text-red-700 shadow-sm flex items-center justify-center transition-transform active:scale-95"
                                    >
                                        <LogOut className="h-8 w-8" />
                                    </Button>
                                ) : (
                                    <div className="h-20 w-20 rounded-full bg-green-100 border-4 border-white shadow-inner flex items-center justify-center">
                                        <CheckCircle className="h-10 w-10 text-green-600" />
                                    </div>
                                )}

                                <p className="mt-6 text-xs font-medium text-muted-foreground bg-gray-50 px-4 py-2 rounded-full">
                                    {!attendance?.checkIn ? "Tap tombol untuk Absensi Masuk" :
                                        !attendance?.checkOut ? "Tap tombol untuk Absensi Pulang" : "Absensi hari ini selesai"}
                                </p>
                            </CardContent>
                        </Card>
                        
                        {/* History Absen section placeholder */}
                        <div className="text-center bg-white p-6 rounded-2xl shadow-sm border border-dashed text-gray-400">
                            <History className="w-8 h-8 mx-auto mb-2 opacity-30" />
                            <p className="text-sm font-semibold mb-1">History Absensi</p>
                            <p className="text-xs">Lihat daftar kehadiran lengkapnya di fitur ini yang akan datang.</p>
                        </div>
                    </div>
                )}

                {activeTab === 'academic' && (
                    <div className="space-y-6">
                        <div className="flex items-center justify-between mb-2">
                            <h2 className="font-bold text-xl text-gray-800">Akademik</h2>
                            <Button variant="ghost" size="sm" onClick={() => setActiveTab('home')}>Kembali</Button>
                        </div>

                        {/* Lesson Schedule */}
                        <div>
                            <h3 className="font-bold text-gray-800 mb-3 px-1 flex items-center gap-2">
                                <BookOpen className="w-5 h-5 text-primary" />
                                Jadwal Pelajaran Hari Ini
                            </h3>
                            <div className="space-y-3">
                                {schedule.length === 0 && <p className="text-sm text-gray-500 text-center py-4 bg-white rounded-2xl">Tidak ada jadwal hari ini</p>}
                                {schedule.map(sch => {
                                    const isPresent = sch.lessonAttendances.length > 0
                                    return (
                                        <Card key={sch.id} className="rounded-2xl border-none shadow-sm bg-white overflow-hidden">
                                            <CardContent className="p-4 flex items-center justify-between">
                                                <div>
                                                    <div className="flex items-center gap-2 mb-1">
                                                        <Badge variant="secondary" className="text-[10px] h-5">{sch.startTime} - {sch.endTime}</Badge>
                                                    </div>
                                                    <h4 className="font-bold text-gray-800">{sch.subject.name}</h4>
                                                    <p className="text-xs text-muted-foreground">{sch.teacher?.name || "Guru belum ditentukan"}</p>
                                                </div>
                                                {isPresent ? (
                                                    <div className="flex flex-col items-center">
                                                        <CheckCircle className="w-6 h-6 text-green-500 mb-1" />
                                                        <span className="text-[10px] font-bold text-green-600">Hadir</span>
                                                    </div>
                                                ) : (
                                                    <Button size="sm" onClick={() => handleLessonCheckIn(sch.id)} disabled={loading} className="rounded-xl px-4 h-9">
                                                        Absen Kelas
                                                    </Button>
                                                )}
                                            </CardContent>
                                        </Card>
                                    )
                                })}
                            </div>
                        </div>

                        {/* Nilai / Materi Section Placeholder */}
                        <div className="text-center bg-white p-6 rounded-2xl shadow-sm border border-dashed text-gray-400 mt-6">
                            <ClipboardList className="w-8 h-8 mx-auto mb-2 opacity-30" />
                            <p className="text-sm font-semibold mb-1">Nilai & Materi Pelajaran</p>
                            <p className="text-xs">Segera hadir fitur raport dan unduh materi pelajaran.</p>
                        </div>
                    </div>
                )}

                {activeTab === 'finance' && (
                    <div className="space-y-4 pb-20">
                        <div className="flex items-center justify-between mb-2">
                            <h2 className="font-bold text-xl text-gray-800">Keuangan & SPP</h2>
                            <Button variant="ghost" size="sm" onClick={() => setActiveTab('home')}>Tutup</Button>
                        </div>

                        <Tabs defaultValue="bills" className="w-full">
                            <TabsList className="w-full grid grid-cols-2 rounded-xl bg-white p-1 shadow-sm">
                                <TabsTrigger value="bills" className="rounded-lg data-[state=active]:bg-primary data-[state=active]:text-white">Tagihan</TabsTrigger>
                                <TabsTrigger value="history" className="rounded-lg data-[state=active]:bg-primary data-[state=active]:text-white">Riwayat</TabsTrigger>
                            </TabsList>
                            <TabsContent value="bills" className="space-y-3 mt-4">
                                {loading && <p className="text-center py-4 text-sm text-muted-foreground">Memuat data...</p>}
                                {financeData?.bills.length === 0 && !loading && (
                                    <div className="text-center py-8 bg-white rounded-2xl shadow-sm">
                                        <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-3" />
                                        <p className="font-medium text-gray-900">Tidak ada tagihan</p>
                                        <p className="text-xs text-muted-foreground">Semua administrasi lunas</p>
                                    </div>
                                )}
                                {financeData?.bills.map(bill => (
                                    <Card key={bill.id} className="rounded-2xl border-none shadow-sm bg-white overflow-hidden">
                                        <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-red-500"></div>
                                        <CardContent className="p-4 pl-6">
                                            <div className="flex justify-between items-start mb-2">
                                                <div>
                                                    <h4 className="font-bold text-gray-800">{bill.title}</h4>
                                                    <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold mt-1">{bill.type}</p>
                                                </div>
                                                <Badge variant="outline" className="text-red-600 bg-red-50 border-red-100">UNPAID</Badge>
                                            </div>
                                            <div className="flex justify-between items-end mt-4">
                                                <div>
                                                    <p className="text-xs text-muted-foreground">Jatuh Tempo</p>
                                                    <p className="text-xs font-medium text-red-500">{format(new Date(bill.dueDate), "dd MMM yyyy")}</p>
                                                </div>
                                                <p className="font-bold text-lg text-primary">{formatRupiah(bill.amount)}</p>
                                            </div>
                                        </CardContent>
                                    </Card>
                                ))}
                            </TabsContent>
                            <TabsContent value="history" className="space-y-3 mt-4">
                                {financeData?.transactions.map(tx => (
                                    <div key={tx.id} className="bg-white p-4 rounded-2xl shadow-sm flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <div className="h-10 w-10 rounded-full bg-green-100 flex items-center justify-center text-green-600">
                                                <CheckCircle className="w-5 h-5" />
                                            </div>
                                            <div>
                                                <p className="font-bold text-sm text-gray-800">{tx.category}</p>
                                                <p className="text-xs text-muted-foreground">{format(new Date(tx.date), "dd MMM, HH:mm")}</p>
                                            </div>
                                        </div>
                                        <span className="font-bold text-sm text-gray-700">{formatRupiah(tx.amount)}</span>
                                    </div>
                                ))}
                            </TabsContent>
                        </Tabs>
                    </div>
                )}

                {activeTab === 'store' && (
                    <div className="space-y-4 pb-32">
                        <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                                <h2 className="font-bold text-xl text-gray-800">Pembelian Seragam</h2>
                                <Badge className="bg-primary text-white">{products.length} Item</Badge>
                            </div>
                            <Button variant="ghost" size="sm" onClick={() => setActiveTab('home')}>Tutup</Button>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            {products.map(product => (
                                <Card key={product.id} className="rounded-2xl border-none shadow-sm bg-white overflow-hidden flex flex-col">
                                    <div className="aspect-[4/3] bg-gray-100 flex items-center justify-center relative">
                                        <ShoppingBag className="w-10 h-10 text-gray-300" />
                                        {product.stock <= 5 && (
                                            <Badge className="absolute top-2 right-2 bg-red-500">Sisa {product.stock}</Badge>
                                        )}
                                    </div>
                                    <CardContent className="p-3 flex-1 flex flex-col">
                                        <h4 className="font-bold text-sm text-gray-800 line-clamp-2 leading-tight mb-1">{product.name}</h4>
                                        <p className="text-[10px] text-muted-foreground mb-auto">{product.category}</p>
                                        <div className="mt-3 flex items-center justify-between">
                                            <p className="font-bold text-sm text-primary">{formatRupiah(product.price)}</p>
                                            <Button size="icon" className="h-8 w-8 rounded-full" onClick={() => addToCart(product)}>
                                                <Plus className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    </div>
                )}

                {activeTab === 'profile' && (
                    <div className="space-y-6 pb-24">
                        <div className="flex items-center justify-between mb-2">
                            <h2 className="font-bold text-xl text-gray-800">Profil Saya</h2>
                            <Button variant="ghost" size="sm" onClick={() => setActiveTab('home')}>Tutup</Button>
                        </div>

                        {/* Profile Info Card */}
                        <Card className="rounded-3xl border-none shadow-lg bg-white overflow-hidden relative">
                            {/* Decorative Background */}
                            <div className="absolute top-0 left-0 right-0 h-24 bg-gradient-to-br from-primary to-blue-600"></div>

                            <CardContent className="pt-16 px-6 pb-6 text-center relative z-10">
                                <div className="h-24 w-24 mx-auto rounded-full bg-white p-1 shadow-md mb-4">
                                    <div className="h-full w-full rounded-full bg-gray-100 flex items-center justify-center text-3xl font-bold text-primary">
                                        {user.name?.[0]}
                                    </div>
                                </div>
                                <h3 className="font-bold text-xl text-gray-900">{user.name}</h3>
                                <p className="text-sm text-gray-500 mb-1">{student.nis}</p>
                                <Badge variant="secondary" className="mt-2">{student.rombel.name}</Badge>
                            </CardContent>
                        </Card>

                        {/* Academic Info */}
                        <Card className="rounded-2xl border-none shadow-sm bg-white">
                            <CardContent className="p-5 space-y-4">
                                <div className="flex items-center gap-3">
                                    <div className="h-10 w-10 rounded-full bg-orange-100 flex items-center justify-center text-orange-600">
                                        <BookOpen className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Tahun Ajaran</p>
                                        <p className="font-bold text-gray-800">{student.academicYear.name}</p>
                                    </div>
                                </div>
                                <div className="w-full h-px bg-gray-100"></div>
                                <div className="flex items-center gap-3">
                                    <div className="h-10 w-10 rounded-full bg-green-100 flex items-center justify-center text-green-600">
                                        <CreditCard className="w-5 h-5" />
                                    </div>
                                    <div className="flex-1">
                                        <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Saldo Tabungan</p>
                                        <p className="font-bold text-gray-800">{formatRupiah(student.savingsBalance)}</p>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Account Actions */}
                        <div className="space-y-3">
                            <h4 className="font-bold text-gray-600 px-1 text-sm">Akun</h4>

                            <Button variant="outline" className="w-full justify-start h-12 rounded-xl bg-white border-transparent shadow-sm hover:bg-gray-50 text-red-600 hover:text-red-700" onClick={() => signOut()}>
                                <LogOut className="mr-3 h-5 w-5" />
                                Keluar Aplikasi
                            </Button>
                        </div>

                        <div className="text-center text-xs text-muted-foreground mt-8">
                            <p>School Cash App v1.0.0</p>
                        </div>
                    </div>
                )}

            </div>

            {/* Cart Overlay for Store */}
            {activeTab === 'store' && cart.length > 0 && (
                <div className="fixed bottom-24 left-0 right-0 bg-white border-t rounded-t-[2rem] shadow-[0_-10px_40px_-15px_rgba(0,0,0,0.1)] p-6 z-40 max-w-md mx-auto mb-2">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="font-bold text-lg">Keranjang ({cart.length})</h3>
                        <p className="font-bold text-xl text-primary">{formatRupiah(cartTotal)}</p>
                    </div>
                    <div className="space-y-3 max-h-[150px] overflow-y-auto mb-4">
                        {cart.map(item => (
                            <div key={item.productId} className="flex items-center justify-between">
                                <div className="text-sm">
                                    <p className="font-medium text-gray-800 line-clamp-1">{item.product.name}</p>
                                    <p className="text-xs text-muted-foreground">{formatRupiah(item.product.price)} x {item.quantity}</p>
                                </div>
                                <div className="flex items-center gap-3">
                                    <Button size="icon" variant="outline" className="h-7 w-7 rounded-full" onClick={() => removeFromCart(item.productId)}>
                                        <Minus className="w-3 h-3" />
                                    </Button>
                                    <span className="text-sm font-bold w-4 text-center">{item.quantity}</span>
                                    <Button size="icon" variant="outline" className="h-7 w-7 rounded-full" onClick={() => addToCart(item.product)}>
                                        <Plus className="w-3 h-3" />
                                    </Button>
                                </div>
                            </div>
                        ))}
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <Button
                            className="w-full rounded-xl bg-orange-500 hover:bg-orange-600 font-bold"
                            onClick={() => handleCheckout('INSTALLMENT')}
                            disabled={loading}
                        >
                            Cicilan
                        </Button>
                        <Button
                            className="w-full rounded-xl font-bold"
                            onClick={() => handleCheckout('CASH')}
                            disabled={loading}
                        >
                            Bayar Tunai
                        </Button>
                    </div>
                </div>
            )}

            {/* Bottom Nav 5 Buttons Layout */}
            <div className="fixed bottom-6 left-0 right-0 z-50 px-6 max-w-md mx-auto mb-safe">
                <div className="bg-white/95 backdrop-blur-xl rounded-full shadow-[0_8px_30px_rgb(0,0,0,0.12)] border border-gray-100 p-2 flex justify-between items-center relative h-[72px]">
                    <Button variant="ghost" className={`rounded-full flex-1 h-12 p-0 flex flex-col items-center justify-center gap-1 ${activeTab === 'home' ? 'text-primary bg-primary/5' : 'text-gray-400 hover:bg-transparent hover:text-gray-600'}`} onClick={() => setActiveTab('home')}>
                        <Home className={`${activeTab === 'home' ? 'fill-primary/20 bg-primary h-6 w-6' : 'h-[22px] w-[22px]'}`} />
                        <span className={`text-[9px] font-bold ${activeTab === 'home' ? 'hidden' : 'inline-block'}`}>Home</span>
                    </Button>
                    
                    <Button variant="ghost" className={`rounded-full flex-1 h-12 p-0 flex flex-col items-center justify-center gap-1 ${activeTab === 'academic' ? 'text-primary bg-primary/5' : 'text-gray-400 hover:bg-transparent hover:text-gray-600'}`} onClick={() => setActiveTab('academic')}>
                        <GraduationCap className={`text-blue-500 ${activeTab === 'academic' ? 'fill-blue-500/20 bg-blue-600/10 h-6 w-6' : 'h-[22px] w-[22px]'}`} />
                        <span className={`text-[9px] font-bold ${activeTab === 'academic' ? 'hidden' : 'inline-block'}`}>Akademik</span>
                    </Button>
                    
                    {/* Center Action Button (Absen) */}
                    <div className="relative -top-6 flex-1 flex justify-center w-16 px-1">
                        <Button 
                            className={`rounded-full h-[70px] w-[70px] p-0 shadow-[0_8px_20px_rgba(79,70,229,0.4)] border-4 border-white flex items-center justify-center transition-transform active:scale-95 ${activeTab === 'absen' ? 'bg-indigo-700' : 'bg-indigo-600'}`}
                            onClick={() => setActiveTab('absen')}
                        >
                            <Fingerprint className="h-8 w-8 text-white" />
                        </Button>
                    </div>

                    <Button variant="ghost" className={`rounded-full flex-1 h-12 p-0 flex flex-col items-center justify-center gap-1 ${activeTab === 'finance' ? 'text-primary bg-primary/5' : 'text-gray-400 hover:bg-transparent hover:text-gray-600'}`} onClick={() => setActiveTab('finance')}>
                        <CreditCard className={`text-orange-500 ${activeTab === 'finance' ? 'fill-orange-500/20 bg-orange-600/10 h-6 w-6' : 'h-[22px] w-[22px]'}`} />
                        <span className={`text-[9px] font-bold ${activeTab === 'finance' ? 'hidden' : 'inline-block'}`}>Keuangan</span>
                    </Button>
                    
                    <Button variant="ghost" className={`rounded-full flex-1 h-12 p-0 flex flex-col items-center justify-center gap-1 ${activeTab === 'profile' ? 'text-primary bg-primary/5' : 'text-gray-400 hover:bg-transparent hover:text-gray-600'}`} onClick={() => setActiveTab('profile')}>
                        <User className={`text-emerald-500 ${activeTab === 'profile' ? 'fill-emerald-500/20 bg-emerald-600/10 h-6 w-6' : 'h-[22px] w-[22px]'}`} />
                        <span className={`text-[9px] font-bold ${activeTab === 'profile' ? 'hidden' : 'inline-block'}`}>Profile</span>
                    </Button>
                </div>
            </div>
        </div>
    )
}
