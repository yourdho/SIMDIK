"use client"

import { useEffect, useState, useCallback } from "react"
import { getZiswafSummary, approveZiswaf } from "./actions"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { formatRupiah } from "@/lib/utils"
import { Check, X, RefreshCcw } from "lucide-react"
import { toast } from "sonner"

export default function ZiswafManagerPage() {
    const [summary, setSummary] = useState<{ validated: number, pending: number } | null>(null)
    const [transactions, setTransactions] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [processingId, setProcessingId] = useState<string | null>(null)

    const fetchData = useCallback(async () => {
        setLoading(true)
        const res = await getZiswafSummary()
        if (res.summary) setSummary(res.summary)
        if (res.transactions) setTransactions(res.transactions)
        setLoading(false)
    }, [])

    useEffect(() => {
        fetchData()
    }, [fetchData])

    const handleApprove = async (id: string, status: "VALIDATED" | "REJECTED") => {
        setProcessingId(id)
        try {
            const formData = new FormData()
            const res = await approveZiswaf(id, status, formData)
            if (res.success) {
                toast.success(status === "VALIDATED" ? "Setoran diterima!" : "Setoran ditolak.")
                fetchData()
            } else {
                toast.error(res.error || "Gagal memproses")
            }
        } catch {
            toast.error("Terjadi kesalahan")
        } finally {
            setProcessingId(null)
        }
    }

    return (
        <div className="p-6 space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold">Admin ZISWAF</h1>
                <Button variant="outline" size="sm" onClick={fetchData} disabled={loading}>
                    <RefreshCcw className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`} />
                    Refresh
                </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card className="bg-emerald-500/10 border-emerald-500/20">
                    <CardHeader>
                        <CardTitle className="text-emerald-700 dark:text-emerald-400">Total Tervalidasi</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-black text-emerald-600 dark:text-emerald-500">
                            {formatRupiah(summary?.validated || 0)}
                        </div>
                    </CardContent>
                </Card>
                <Card className="bg-amber-500/10 border-amber-500/20">
                    <CardHeader>
                        <CardTitle className="text-amber-700 dark:text-amber-400">Total Tertunda</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-black text-amber-600 dark:text-amber-500">
                            {formatRupiah(summary?.pending || 0)}
                        </div>
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Riwayat Setoran ZISWAF</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="text-xs uppercase bg-muted text-muted-foreground">
                                <tr>
                                    <th className="px-4 py-3">Tanggal</th>
                                    <th className="px-4 py-3">Siswa</th>
                                    <th className="px-4 py-3">Kategori</th>
                                    <th className="px-4 py-3">Nominal</th>
                                    <th className="px-4 py-3">Status</th>
                                    <th className="px-4 py-3">Validator</th>
                                    <th className="px-4 py-3">Aksi</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading && (
                                    <tr>
                                        <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                                            <RefreshCcw className="w-5 h-5 animate-spin mx-auto" />
                                        </td>
                                    </tr>
                                )}
                                {!loading && transactions.map((tx) => (
                                    <tr key={tx.id} className="border-b border-border/50">
                                        <td className="px-4 py-3">{new Date(tx.createdAt).toLocaleDateString("id-ID")}</td>
                                        <td className="px-4 py-3 font-semibold">{tx.student?.name ?? "-"}</td>
                                        <td className="px-4 py-3"><Badge variant="outline">{tx.category}</Badge></td>
                                        <td className="px-4 py-3 font-bold text-emerald-600">{formatRupiah(tx.amount)}</td>
                                        <td className="px-4 py-3">
                                            {tx.status === "PENDING" && <Badge variant="secondary" className="bg-amber-500/10 text-amber-500">Pending</Badge>}
                                            {tx.status === "VALIDATED" && <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-500">Valid</Badge>}
                                            {tx.status === "REJECTED" && <Badge variant="destructive">Ditolak</Badge>}
                                        </td>
                                        <td className="px-4 py-3 text-xs text-muted-foreground">
                                            {tx.validatedBy?.name || "-"}
                                        </td>
                                        <td className="px-4 py-3">
                                            {tx.status === "PENDING" && (
                                                <div className="flex gap-2">
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        disabled={processingId === tx.id}
                                                        onClick={() => handleApprove(tx.id, "VALIDATED")}
                                                        className="bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 border-emerald-500/20 h-8 px-2"
                                                    >
                                                        <Check className="w-4 h-4 mr-1" /> Terima
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        disabled={processingId === tx.id}
                                                        onClick={() => handleApprove(tx.id, "REJECTED")}
                                                        className="bg-red-500/10 hover:bg-red-500/20 text-red-600 border-red-500/20 h-8 px-2"
                                                    >
                                                        <X className="w-4 h-4 mr-1" /> Tolak
                                                    </Button>
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                                {!loading && transactions.length === 0 && (
                                    <tr>
                                        <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                                            Belum ada transaksi ZISWAF.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}
