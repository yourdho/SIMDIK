"use client"

import {
    ResponsiveContainer,
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip
} from "recharts"

import { useState, useEffect } from "react"

export function DashboardChart({ data }: { data: any[] }) {
    const [mounted, setMounted] = useState(false);
    useEffect(() => {
        setMounted(true);
    }, []);

    if (!data || data.length === 0) {
        return (
            <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
                Belum ada data transaksi bulan ini.
            </div>
        )
    }

    if (!mounted) return <div className="h-[300px] w-full bg-slate-50/50 animate-pulse rounded-2xl" />;

    return (
        <div className="h-[300px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <defs>
                        <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="colorBills" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#f97316" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                        </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                    <XAxis
                        dataKey="day"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: '#6b7280', fontSize: 12 }}
                        dy={10}
                    />
                    <YAxis
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: '#6b7280', fontSize: 12 }}
                        tickFormatter={(value: number) =>
                            value >= 1000000
                                ? `${(value / 1000000).toFixed(1)}jt`
                                : value >= 1000
                                    ? `${(value / 1000).toFixed(0)}rb`
                                    : value.toString()
                        }
                    />
                    <Tooltip
                        contentStyle={{
                            backgroundColor: '#fff',
                            borderRadius: '12px',
                            border: '1px solid #f3f4f6',
                            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                        }}
                        itemStyle={{ fontWeight: 600 }}
                        formatter={(value: any, name: any) => {
                            let label = "Data"
                            if (name === "income") label = "Pemasukan"
                            if (name === "expense") label = "Pengeluaran"
                            if (name === "bills") label = "Tagihan Baru"

                            return [`Rp ${Number(value).toLocaleString("id-ID")}`, label]
                        }}
                        labelStyle={{ color: '#6b7280', marginBottom: '4px' }}
                    />
                    <Area
                        type="monotone"
                        dataKey="bills"
                        stroke="#f97316"
                        strokeWidth={2}
                        strokeDasharray="5 5"
                        fillOpacity={1}
                        fill="url(#colorBills)"
                        name="bills"
                    />
                    <Area
                        type="monotone"
                        dataKey="income"
                        stroke="#6366f1"
                        strokeWidth={3}
                        fillOpacity={1}
                        fill="url(#colorIncome)"
                        name="income"
                    />
                    <Area
                        type="monotone"
                        dataKey="expense"
                        stroke="#ef4444"
                        strokeWidth={3}
                        fillOpacity={1}
                        fill="url(#colorExpense)"
                        name="expense"
                    />
                </AreaChart>
            </ResponsiveContainer>
        </div>
    )
}
