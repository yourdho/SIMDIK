'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Bell, Send, Users, Smartphone, Globe, RefreshCcw, Filter } from "lucide-react"
import { toast } from "sonner"
import { broadcastPushAction, getBroadcastFilters } from "./actions"

export default function NotificationBroadcastPage() {
    const [title, setTitle] = useState("")
    const [body, setBody] = useState("")
    const [loading, setLoading] = useState(false)
    const [targetRole, setTargetRole] = useState("ALL")
    const [rombelId, setRombelId] = useState("all")
    const [filters, setFilters] = useState<{rombels: any[], roles: any[]}>({ rombels: [], roles: [] })

    useEffect(() => {
        getBroadcastFilters().then(setFilters)
    }, [])

    const handleSend = async () => {
        if (!title || !body) {
            toast.error("Judul dan isi tidak boleh kosong")
            return
        }

        setLoading(true)
        try {
            const res = await broadcastPushAction(title, body, targetRole, rombelId === 'all' ? undefined : rombelId)
            if (res.success) {
                toast.success(`Berhasil mengirim ke ${res.count} perangkat!`)
                setTitle("")
                setBody("")
            } else {
                toast.error(res.error || "Gagal mengirim notifikasi")
            }
        } catch (e: any) {
            toast.error("Gagal sistem: " + e.message)
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="p-6 max-w-4xl mx-auto space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-black tracking-tight flex items-center gap-3">
                        <Bell className="w-8 h-8 text-orange-500" /> Pusat Notifikasi HP (PWA)
                    </h1>
                    <p className="text-slate-500 font-medium tracking-tight">Broadcast pengumuman ke tray HP sesuai target yang Anda pilih.</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card className="lg:col-span-2 shadow-2xl shadow-indigo-900/5 border-none bg-white/80 backdrop-blur-xl">
                    <CardHeader className="pb-0 pt-8">
                        <CardTitle className="text-2xl font-black tracking-tight">Ketik Pengumuman</CardTitle>
                        <CardDescription className="font-medium">Pesan akan langsung muncul di bilah notifikasi target.</CardDescription>
                    </CardHeader>
                    <CardContent className="p-8 space-y-6">
                        {/* Target Filter Section */}
                        <div className="bg-slate-50/50 p-6 rounded-3xl border border-slate-100 space-y-4">
                            <div className="flex items-center gap-2 mb-2">
                                <Filter className="w-4 h-4 text-orange-500" />
                                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Target Penerima</span>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label className="text-[9px] font-black uppercase tracking-widest text-slate-400 ml-1">Kategori Role</label>
                                    <Select value={targetRole} onValueChange={setTargetRole}>
                                        <SelectTrigger className="h-12 font-bold bg-white border-slate-200 rounded-xl">
                                            <SelectValue placeholder="Pilih Role" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="ALL">Semua Pengguna</SelectItem>
                                            <SelectItem value="SISWA">Siswa</SelectItem>
                                            <SelectItem value="GURU">Guru</SelectItem>
                                            <SelectItem value="STAFF">Staff / Admin</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                {targetRole === 'SISWA' && (
                                    <div className="space-y-2 animate-in fade-in slide-in-from-right-2 duration-300">
                                        <label className="text-[9px] font-black uppercase tracking-widest text-slate-400 ml-1">Pilih Rombel (Opsional)</label>
                                        <Select value={rombelId} onValueChange={setRombelId}>
                                            <SelectTrigger className="h-12 font-bold bg-white border-slate-200 rounded-xl">
                                                <SelectValue placeholder="Semua Rombel" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="all">Seluruh Rombel</SelectItem>
                                                {filters.rombels.map(r => (
                                                    <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="space-y-2 mt-4">
                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Judul Notifikasi</label>
                            <Input 
                                placeholder="Cth: Info Libur Sekolah / Pelunasan SPP" 
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                className="h-12 font-bold border-slate-200 rounded-xl focus-visible:ring-orange-500"
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Isi Pesan</label>
                            <Textarea 
                                placeholder="Tulis rincian pengumuman di sini..." 
                                rows={4}
                                value={body}
                                onChange={(e) => setBody(e.target.value)}
                                className="font-medium border-slate-200 rounded-xl focus-visible:ring-orange-500"
                            />
                        </div>

                        <Button 
                            className="w-full h-16 bg-orange-500 hover:bg-orange-600 text-white font-black text-sm uppercase tracking-[0.15em] transition-all active:scale-[0.98] shadow-2xl shadow-orange-500/20 rounded-2xl gap-3"
                            onClick={handleSend}
                            disabled={loading}
                        >
                            {loading ? <RefreshCcw className="w-6 h-6 animate-spin" /> : <Send className="w-5 h-5 shadow-sm" />}
                            Kirim Ke Target
                        </Button>
                    </CardContent>
                </Card>

                <div className="space-y-6">
                    <Card className="border-none shadow-2xl shadow-indigo-900/5 bg-gradient-to-br from-indigo-600 to-blue-700 text-white rounded-3xl overflow-hidden relative">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 blur-3xl rounded-full -mr-10 -mt-10" />
                        <CardContent className="p-8 space-y-6 text-center relative z-10">
                            <div className="p-4 bg-white/10 rounded-2xl inline-block">
                                <Smartphone className="w-10 h-10 text-white" />
                            </div>
                            <div className="space-y-2">
                                <h4 className="text-3xl font-black">Native Push</h4>
                                <p className="text-white/60 text-[10px] font-bold uppercase tracking-widest leading-relaxed px-4">
                                    Target akan menerima pesan di tray HP meskipun aplikasi ditutup.
                                </p>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-none shadow-2xl shadow-indigo-900/5 overflow-hidden group rounded-3xl">
                        <div className="p-6 bg-slate-50 border-b flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Globe className="w-4 h-4 text-emerald-500" />
                                <span className="text-[10px] font-black uppercase tracking-widest">Tips Broadcast</span>
                            </div>
                        </div>
                        <CardContent className="p-6 space-y-4">
                            {[
                                "Gunakan Filter Rombel untuk info spesifik kelas.",
                                "Info dikirim via jalur kriptografi VAPID.",
                                "Sangat efektif untuk pemberitahuan darurat.",
                                "Lebih hemat & efisien dibanding jalur WhatsApp."
                            ].map((tip, i) => (
                                <div key={i} className="flex items-start gap-3">
                                    <div className="w-2 h-2 rounded-full bg-emerald-500 mt-1.5 flex-shrink-0 shadow-sm" />
                                    <p className="text-[11px] font-bold text-slate-500 leading-tight">{tip}</p>
                                </div>
                            ))}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    )
}
