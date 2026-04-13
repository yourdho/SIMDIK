"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { updateAdminFeeSettings } from "./actions"
import { toast } from "sonner"
import { Loader2, Save, CreditCard, Wallet, AlertCircle, Percent, Hash } from "lucide-react"
import { 
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"

export function AdminFeeForm({ initialData }: { initialData: any }) {
    const [loading, setLoading] = useState(false)
    const [fee, setFee] = useState(initialData?.adminFee || 2500)
    const [feeType, setFeeType] = useState(initialData?.adminFeeType || "FIXED")

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        setLoading(true)

        try {
            const result = await updateAdminFeeSettings(Number(fee), feeType)
            if (result.success) {
                toast.success("Biaya admin berhasil diperbarui")
            } else {
                toast.error(result.error || "Gagal menyimpan")
            }
        } catch (error) {
            toast.error("Terjadi kesalahan sistem")
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="max-w-3xl mx-auto space-y-6">
            <Card className="border-primary/10 shadow-lg rounded-2xl overflow-hidden">
                <CardHeader className="bg-primary/5 border-b border-primary/10 p-8">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
                            <CreditCard size={24} />
                        </div>
                        <div>
                            <CardTitle className="text-2xl font-bold">Konfigurasi Biaya Admin</CardTitle>
                            <CardDescription>
                                Atur biaya layanan otomatis untuk setiap transaksi keuangan di sistem.
                            </CardDescription>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-8">
                    <form onSubmit={handleSubmit} className="space-y-8">
                        <div className="bg-amber-50 border border-amber-100 p-4 rounded-xl flex items-start gap-3">
                            <AlertCircle className="text-amber-600 shrink-0 mt-0.5" size={18} />
                            <p className="text-xs text-amber-800 font-medium leading-relaxed">
                                Biaya ini akan dikenakan secara otomatis pada setiap transaksi penarikan tabungan, pembayaran tagihan via saldo, dan ZISWAF. 
                                <strong className="block mt-1 text-amber-900">Pengecualian: Dompet Siswa (Top Up) dan Transfer Internal tidak dikenakan biaya.</strong>
                            </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-3">
                                <Label className="text-sm font-bold text-slate-700">Jenis Biaya Admin</Label>
                                <Select value={feeType} onValueChange={setFeeType}>
                                    <SelectTrigger className="h-14 rounded-xl border-slate-200 font-bold">
                                        <SelectValue placeholder="Pilih Jenis" />
                                    </SelectTrigger>
                                    <SelectContent className="rounded-xl">
                                        <SelectItem value="FIXED" className="font-bold">
                                            <div className="flex items-center gap-2">
                                                <Hash size={16} /> Nominal (Rp)
                                            </div>
                                        </SelectItem>
                                        <SelectItem value="PERCENTAGE" className="font-bold">
                                            <div className="flex items-center gap-2">
                                                <Percent size={16} /> Persentase (%)
                                            </div>
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-3">
                                <Label htmlFor="adminFee" className="text-sm font-bold text-slate-700">
                                    {feeType === "FIXED" ? "Nominal Biaya (Rp)" : "Persentase Biaya (%)"}
                                </Label>
                                <div className="relative group">
                                    <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-slate-400 group-focus-within:text-primary transition-colors">
                                        {feeType === "FIXED" ? "Rp" : "%"}
                                    </span>
                                    <Input
                                        id="adminFee"
                                        type="number"
                                        step={feeType === "PERCENTAGE" ? "0.01" : "1"}
                                        value={fee}
                                        onChange={(e) => setFee(e.target.value)}
                                        className="pl-12 h-14 rounded-xl border-slate-200 focus:ring-primary/20 text-lg font-bold"
                                        placeholder={feeType === "FIXED" ? "Cth: 2500" : "Cth: 2.5"}
                                    />
                                </div>
                                <p className="text-[10px] text-muted-foreground font-medium italic">
                                    {feeType === "FIXED" ? "* Gunakan angka saja tanpa titik/koma." : "* Gunakan titik untuk desimal (Cth: 2.5)."}
                                </p>
                            </div>
                        </div>

                        <div className="pt-4 flex justify-end">
                            <Button 
                                type="submit" 
                                disabled={loading} 
                                className="w-full md:w-auto rounded-xl px-10 h-12 font-bold shadow-lg shadow-primary/20"
                            >
                                {loading && <Loader2 className="mr-2 h-5 w-5 animate-spin" />}
                                {!loading && <Save className="mr-2 h-5 w-5" />}
                                Simpan Biaya Admin
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card className="rounded-2xl border-indigo-50 bg-indigo-50/20">
                    <CardContent className="p-6 flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center text-indigo-600">
                            <Wallet size={20} />
                        </div>
                        <div>
                            <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest">Transaksi Terkait</p>
                            <a href="/dashboard/cash/savings" className="text-sm font-bold text-indigo-700 hover:underline">Tabungan Murni &rarr;</a>
                        </div>
                    </CardContent>
                </Card>
                <Card className="rounded-2xl border-emerald-50 bg-emerald-50/20">
                    <CardContent className="p-6 flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-600">
                            <CreditCard size={20} />
                        </div>
                        <div>
                            <p className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest">Transaksi Terkait</p>
                            <a href="/dashboard/bills" className="text-sm font-bold text-emerald-700 hover:underline">Pembayaran Tagihan &rarr;</a>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
