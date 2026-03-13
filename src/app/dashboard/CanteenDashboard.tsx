"use client"

import { Card, CardContent } from "@/components/ui/card"
import { 
    ShoppingBag, 
    TrendingUp, 
    Users, 
    Clock, 
    AlertTriangle, 
    ArrowUpRight, 
    ArrowDownRight, 
    Package,
    Store,
    CreditCard
} from "lucide-react"
import { format } from "date-fns"
import { id } from "date-fns/locale"

interface CanteenDashboardProps {
    data: any
}

export function CanteenDashboard({ data }: CanteenDashboardProps) {
    if (!data) return null

    const stats = [
        {
            title: "Penjualan Hari Ini",
            value: `Rp ${data.stats.totalSalesToday.toLocaleString('id-ID')}`,
            description: `${data.stats.countSalesToday} Transaksi`,
            icon: ShoppingBag,
            color: "text-blue-600",
            bg: "bg-blue-50",
            trend: "up"
        },
        {
            title: "Omzet Bulan Ini",
            value: `Rp ${data.stats.totalSalesMonth.toLocaleString('id-ID')}`,
            description: "Total penjualan kotor",
            icon: TrendingUp,
            color: "text-emerald-600",
            bg: "bg-emerald-50",
            trend: "up"
        },
        {
            title: "Stok Menipis",
            value: data.stats.lowStockCount.toString(),
            description: "Item perlu re-stock",
            icon: AlertTriangle,
            color: data.stats.lowStockCount > 0 ? "text-rose-600" : "text-slate-400",
            bg: data.stats.lowStockCount > 0 ? "bg-rose-50" : "bg-slate-50",
            trend: data.stats.lowStockCount > 0 ? "down" : "up"
        },
        {
            title: "Produk Aktif",
            value: data.stats.totalProducts.toString(),
            description: "Tersedia di etalase",
            icon: Package,
            color: "text-indigo-600",
            bg: "bg-indigo-50",
            trend: "up"
        }
    ]

    return (
        <div className="space-y-8">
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
                                        <ArrowUpRight size={12} /> Stabil
                                    </div>
                                ) : (
                                    <div className="flex items-center gap-0.5 px-2 py-1 rounded-lg text-[10px] font-bold bg-rose-50 text-rose-600 border border-rose-100">
                                        <ArrowDownRight size={12} /> Perhatian
                                    </div>
                                )}
                            </div>
                            <div className="mt-4">
                                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                                    {stat.title}
                                </p>
                                <h3 className="text-2xl font-black mt-1 text-foreground truncate">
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

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Top Products */}
                <Card className="lg:col-span-2 border-none shadow-sm rounded-3xl p-8 bg-white overflow-hidden">
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h3 className="text-xl font-black flex items-center gap-3">
                                <div className="w-1.5 h-6 bg-indigo-500 rounded-full"></div>
                                Produk Terlaris
                            </h3>
                            <p className="text-sm text-muted-foreground mt-1 ml-4">Berdasarkan kuantitas penjualan bulan ini</p>
                        </div>
                        <div className="p-2 bg-indigo-50 rounded-xl text-indigo-600">
                            <Store size={20} />
                        </div>
                    </div>

                    <div className="space-y-6">
                        {data.topProducts.map((product: any, idx: number) => (
                            <div key={idx} className="group relative">
                                <div className="flex items-center justify-between mb-2">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center font-bold text-slate-400 group-hover:bg-indigo-500 group-hover:text-white transition-all">
                                            {idx + 1}
                                        </div>
                                        <div>
                                            <p className="font-bold text-foreground group-hover:text-indigo-600 transition-colors">{product.name}</p>
                                            <p className="text-xs text-muted-foreground">{product.quantity} terjual</p>
                                        </div>
                                    </div>
                                    <p className="font-black text-foreground">Rp {product.total.toLocaleString('id-ID')}</p>
                                </div>
                                <div className="w-full h-2 bg-slate-50 rounded-full overflow-hidden border border-slate-100">
                                    <div 
                                        className="h-full bg-indigo-500 transition-all duration-1000 ease-out"
                                        style={{ width: `${(product.quantity / data.topProducts[0]?.quantity) * 100}%` }}
                                    ></div>
                                </div>
                            </div>
                        ))}
                    </div>
                </Card>

                {/* Recent Sales */}
                <Card className="border-none shadow-sm rounded-3xl p-8 bg-slate-900 text-white relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-8 text-white/5">
                        <CreditCard size={150} />
                    </div>
                    
                    <div className="relative z-10 flex flex-col h-full">
                        <h3 className="text-xl font-black flex items-center gap-3 mb-8">
                            <div className="w-1.5 h-6 bg-emerald-400 rounded-full"></div>
                            Transaksi Terakhir
                        </h3>

                        <div className="space-y-6 flex-1">
                            {data.recentSales.map((sale: any, idx: number) => (
                                <div key={idx} className="flex items-center justify-between border-b border-white/5 pb-4 last:border-0">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-emerald-400">
                                            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></div>
                                        </div>
                                        <div>
                                            <p className="text-sm font-bold text-white truncate max-w-[120px]">
                                                {sale.student?.name || sale.customerName || "Umum"}
                                            </p>
                                            <p className="text-[10px] text-white/40 uppercase tracking-widest font-black">
                                                {format(new Date(sale.createdAt), "HH:mm", { locale: id })} • {sale.paymentMethod}
                                            </p>
                                        </div>
                                    </div>
                                    <p className="font-black text-emerald-400">
                                        Rp {sale.totalAmount.toLocaleString('id-ID')}
                                    </p>
                                </div>
                            ))}
                        </div>

                        <div className="mt-8 pt-6 border-t border-white/5 text-center">
                            <p className="text-[10px] text-white/20 font-black uppercase tracking-[0.3em]">Cashing Terminal v1.0</p>
                        </div>
                    </div>
                </Card>
            </div>

            {/* Low Stock Warning */}
            {data.lowStockProducts.length > 0 && (
                <div className="grid grid-cols-1 lg:grid-cols-1 gap-6">
                    <Card className="border-none shadow-sm rounded-3xl p-8 bg-rose-50 border border-rose-100">
                        <div className="flex items-center gap-3 mb-6 text-rose-600">
                            <AlertTriangle size={24} />
                            <h3 className="text-lg font-black tracking-tight">Peringatan: Stok Menipis</h3>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                            {data.lowStockProducts.map((product: any, idx: number) => (
                                <div key={idx} className="bg-white p-4 rounded-2xl border border-rose-100 shadow-sm relative overflow-hidden group">
                                    <div className={`absolute top-0 right-0 p-2 ${product.stock <= 5 ? 'text-rose-500' : 'text-amber-500'} opacity-10 group-hover:scale-110 transition-transform`}>
                                        <Package size={40} />
                                    </div>
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{product.category}</p>
                                    <p className="font-bold text-slate-900 leading-tight mb-3 line-clamp-1">{product.name}</p>
                                    <div className="flex items-center justify-between">
                                        <span className={`text-xs font-black px-3 py-1 rounded-full ${product.stock <= 5 ? 'bg-rose-500 text-white' : 'bg-amber-100 text-amber-700'}`}>
                                            Sisa {product.stock}
                                        </span>
                                        <p className="text-[10px] font-bold text-slate-400 line-through">Rp {product.price.toLocaleString('id-ID')}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </Card>
                </div>
            )}
        </div>
    )
}
