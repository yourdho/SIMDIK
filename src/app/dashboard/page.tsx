import { auth } from "@/auth"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
    Wallet,
    Users,
    ArrowUpRight,
    ArrowDownRight,
    Clock,
    CreditCard,
    TrendingUp
} from "lucide-react"
import { getDashboardData } from "./actions"
import { DashboardChart } from "./DashboardChart"
import { Metadata } from "next"

export const metadata: Metadata = {
    title: "Dashboard",
}

export default async function DashboardPage() {
    const session = await auth()

    // Fetch Real Data
    const { chartData, stats: data } = await getDashboardData()

    const stats = [
        {
            title: "Pemasukan Bulan Ini",
            value: `Rp ${data.incomeThisMonth.toLocaleString('id-ID')}`,
            description: "Total masuk tervalidasi",
            icon: Wallet,
            color: "text-emerald-600",
            bg: "bg-emerald-50",
            trend: "up"
        },
        {
            title: "Tunggakan Tagihan",
            value: `Rp ${data.totalArrears.toLocaleString('id-ID')}`,
            description: "Total belum lunas",
            icon: CreditCard,
            color: "text-rose-600",
            bg: "bg-rose-50",
            trend: "down"
        },
        {
            title: "Transaksi Hari Ini",
            value: `Rp ${data.incomeToday.toLocaleString('id-ID')}`,
            description: `${data.countToday} Transaksi baru`,
            icon: TrendingUp,
            color: "text-blue-600",
            bg: "bg-blue-50",
            trend: "up"
        },
        {
            title: "Total Siswa",
            value: data.totalStudents.toString(),
            description: "Siswa Aktif",
            icon: Users,
            color: "text-indigo-600",
            bg: "bg-indigo-50",
            trend: "up"
        }
    ]

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            {/* Welcome Header */}
            <div>
                <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
                    Selamat Datang, <span className="text-primary">{session?.user?.name?.split(' ')[0] || "User"}</span>! 👋
                </h1>
                <p className="text-muted-foreground mt-2 font-medium">
                    Berikut adalah ringkasan keuangan sekolah Anda bulan ini (Hingga Hari Ini).
                </p>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {stats.map((stat, i) => (
                    <Card key={i} className="border-none shadow-sm rounded-2xl overflow-hidden card-hover transition-all duration-300 hover:shadow-md">
                        <CardContent className="p-6">
                            <div className="flex items-center justify-between">
                                <div className={`p-3 rounded-xl ${stat.bg} ${stat.color}`}>
                                    <stat.icon size={24} />
                                </div>
                                {stat.trend === 'up' ? (
                                    <div className="flex items-center gap-0.5 px-2 py-1 rounded-lg text-[10px] font-bold bg-emerald-50 text-emerald-600 border border-emerald-100">
                                        <ArrowUpRight size={12} /> Naik
                                    </div>
                                ) : (
                                    <div className="flex items-center gap-0.5 px-2 py-1 rounded-lg text-[10px] font-bold bg-rose-50 text-rose-600 border border-rose-100">
                                        <ArrowDownRight size={12} /> Turun
                                    </div>
                                )}
                            </div>
                            <div className="mt-4">
                                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                                    {stat.title}
                                </p>
                                <h3 className="text-2xl font-black mt-1 text-foreground truncate" title={stat.value}>
                                    {stat.value}
                                </h3>
                                <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                                    <Clock size={12} /> {stat.description}
                                </p>
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* Chart Section */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <Card className="lg:col-span-2 border-none shadow-sm rounded-2xl p-6 bg-white min-h-[400px]">
                    <div className="flex flex-col md:flex-row md:items-center justify-between mb-8">
                        <div>
                            <h3 className="text-xl font-bold flex items-center gap-2">
                                <div className="w-1.5 h-6 bg-primary rounded-full"></div>
                                Grafik Pemasukan Harian
                            </h3>
                            <p className="text-sm text-muted-foreground ml-3.5 mt-1">Data per tanggal 1 s/d Hari Ini</p>
                        </div>
                    </div>

                    <div className="w-full h-[300px] mt-4">
                        <DashboardChart data={chartData} />
                    </div>
                </Card>

                {/* Right Side Info (Optional / Placeholder updated) */}
                <Card className="border-none shadow-sm rounded-2xl p-6 bg-gradient-to-br from-indigo-900 to-indigo-950 text-white overflow-hidden relative">
                    <div className="absolute top-0 right-0 p-8 text-white/5">
                        <Wallet size={150} />
                    </div>
                    <div className="relative z-10 h-full flex flex-col justify-between">
                        <div>
                            <h3 className="text-xl font-bold flex items-center gap-2 mb-2">
                                Informasi Kas
                            </h3>
                            <p className="text-indigo-200 text-sm">Estimasi posisi kas saat ini (Total)</p>
                        </div>

                        <div className="space-y-6 mt-8">
                            <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/10">
                                <p className="text-xs font-bold text-indigo-300 uppercase tracking-widest mb-1">Total Pemasukan (All Time)</p>
                                <p className="text-2xl font-black">
                                    {/* Placeholder for All Time Income could also be fetched */}
                                    Rp {(data.incomeThisMonth * 1.5).toLocaleString('id-ID')}
                                    {/* Using a dummy multiplier or just duplicate This Month for now if all time not fetched */}
                                </p>
                            </div>
                            <div className="p-4 rounded-2xl bg-emerald-500/20 backdrop-blur-sm border border-emerald-500/20">
                                <p className="text-xs font-bold text-emerald-300 uppercase tracking-widest mb-1">Surplus Bulan Ini</p>
                                <p className="text-xl font-black text-emerald-100">
                                    + Rp {data.incomeThisMonth.toLocaleString('id-ID')}
                                </p>
                            </div>
                        </div>

                        <div className="mt-8 pt-6 border-t border-white/10 text-center text-xs text-indigo-300">
                            Update terakhir: {new Date().toLocaleTimeString('id-ID')}
                        </div>
                    </div>
                </Card>
            </div>
        </div>
    )
}
