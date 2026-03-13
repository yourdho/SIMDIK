'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { signOut } from 'next-auth/react'
import { enterSession } from '../actions'
import { RefreshCcw, LogOut, ChevronLeft } from 'lucide-react'

type Student = {
    id: string
    name: string
    nis: string
    photo: string | null
    rombel: { name: string; Renamedclass: { name: string } | null } | null
}

type Session = {
    id: string
    name: string
    status: string
    startTime: Date | string
    endTime: Date | string
    duration: number
    canEnter: boolean
    isSubmitted?: boolean
    isLate?: boolean
    isTooLate?: boolean
    participation?: any | null
    package: { title: string; subject: { name: string } }
}

// 2b. Add type for history
type HistoryItem = {
    id: string
    score: number | null
    finishedAt: string | Date | null
    session: {
        id: string
        name: string
        package: { title: string; subject: { name: string } }
    }
}

// 2c. Update component definition to accept history
export default function UjianDashboardClient({ student, sessions, history = [] }: { student: Student; sessions: Session[]; history?: HistoryItem[] }) {
    const router = useRouter()
    const searchParams = useSearchParams()
    const initialView = searchParams.get('view') === 'riwayat' ? 'riwayat' : 'jadwal'

    const [loading, setLoading] = useState<string | null>(null)
    const [now, setNow] = useState<Date | null>(null)
    const [view, setView] = useState<'jadwal' | 'riwayat'>(initialView)

    useEffect(() => {
        setNow(new Date())
        const t = setInterval(() => setNow(new Date()), 1000)
        return () => clearInterval(t)
    }, [])

    const formatTime = (d: Date | string) => new Date(d).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    const formatDate = (d: Date | string) => new Date(d).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    const formatShortDate = (d: Date | string) => new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })

    const getStatusBadge = (sess: Session) => {
        if (!now) return { label: 'Memuat...', color: 'bg-slate-500/20 text-slate-400 border-slate-500/30' }
        if (sess.isSubmitted) return { label: 'Selesai Dikerjakan', color: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' }

        const start = new Date(sess.startTime)
        const end = new Date(sess.endTime)
        if (sess.status === 'RUNNING' || now >= start) {
            if (now <= end) return { label: 'Sedang Berlangsung', color: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' }
        }
        if (now < start) {
            const diff = start.getTime() - now.getTime()
            const mins = Math.floor(diff / 60000)
            if (mins < 60) return { label: `Mulai ${mins} menit lagi`, color: 'bg-amber-500/20 text-amber-300 border-amber-500/30' }
            return { label: `Menunggu: ${formatTime(start)} - ${formatTime(end)}`, color: 'bg-blue-500/20 text-blue-300 border-blue-500/30' }
        }
        return { label: 'Selesai', color: 'bg-slate-500/20 text-slate-400 border-slate-500/30' }
    }

    async function handleEnter(sessionId: string) {
        setLoading(sessionId)
        const selfieUrl = sessionStorage.getItem('ujian_selfie_url') || undefined
        const res = await enterSession(sessionId, selfieUrl)
        if (res.error) {
            alert(res.error)
            setLoading(null)
            return
        }
        router.push(`/mobile-siswa/ujian/sesi/${sessionId}`)
    }

    const initials = student.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()

    return (
        <div className="min-h-screen flex flex-col">
            {/* Header */}
            <header className="pt-safe px-5 pt-8 pb-6">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center overflow-hidden">
                            {student.photo ? (
                                <img src={student.photo} className="w-full h-full object-cover" alt="Profile" />
                            ) : (
                                <span className="text-base font-black text-white">{initials}</span>
                            )}
                        </div>
                        <div>
                            <p className="text-white/50 text-xs font-bold uppercase tracking-widest">Halo,</p>
                            <p className="text-white font-black text-base leading-tight">{student.name.split(' ')[0]}</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        {(!sessions.some(s => !s.isSubmitted && (s.status === 'RUNNING' || (now && new Date(s.startTime) <= now && new Date(s.endTime) >= now))) || 
                          sessions.some(s => s.status === 'RUNNING' && !s.participation && !s.isSubmitted)) && (
                            <Link href="/mobile-siswa" className="px-3 h-10 rounded-xl bg-white/10 border border-white/10 flex items-center justify-center hover:bg-white/20 transition-all text-white/80 font-bold text-xs">
                                <ChevronLeft className="w-4 h-4 mr-1" strokeWidth={2.5} />
                                Back
                            </Link>
                        )}
                        <button onClick={() => window.location.reload()} className="w-10 h-10 rounded-xl bg-white/10 border border-white/10 flex items-center justify-center hover:bg-white/20 transition-all text-white/60 hover:text-white">
                            <RefreshCcw className="h-4 w-4" />
                        </button>
                    </div>
                </div>
            </header>

            {/* Active Exam Banner */}
            {sessions.some(s => !s.isSubmitted && (s.status === 'RUNNING' || (now && new Date(s.startTime) <= now && new Date(s.endTime) >= now))) && (
                <div className="px-5 mb-4 mt-2">
                    <div className="bg-emerald-500/20 border border-emerald-500/40 rounded-2xl p-4 flex items-center justify-between animate-pulse">
                        <div className="flex items-center gap-3">
                            <span className="text-xl">✍️</span>
                            <div>
                                <p className="text-emerald-300 font-black text-sm">Ada Ujian Aktif!</p>
                                <p className="text-emerald-300/60 text-[10px] font-bold uppercase tracking-widest">Segera selesaikan jawabanmu</p>
                            </div>
                        </div>
                        <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center">
                            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                        </div>
                    </div>
                </div>
            )}

            {/* Info Card */}
            <div className="px-5 mb-6">
                <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-5 flex items-center gap-4">
                    <div className="flex-1">
                        <p className="text-white/50 text-xs font-bold uppercase tracking-widest mb-1">Kelas</p>
                        <p className="text-white font-black text-lg">{student.rombel?.name || '-'}</p>
                        <p className="text-white/50 text-xs font-medium mt-0.5">NIS: {student.nis}</p>
                    </div>
                    <div className="text-right" suppressHydrationWarning>
                        <div className="text-3xl font-black text-white tabular-nums" suppressHydrationWarning>
                            {now?.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) ?? '--:--:--'}
                        </div>
                        <p className="text-white/40 text-xs" suppressHydrationWarning>{now ? formatDate(now) : ''}</p>
                    </div>
                </div>
            </div>

            {/* Tabs */}
            <div className="px-5 mb-6">
                <div className="bg-white/5 border border-white/10 p-1 rounded-2xl flex">
                    <button
                        onClick={() => setView('jadwal')}
                        className={`flex-1 h-12 rounded-xl text-sm font-black transition-all ${view === 'jadwal' ? 'bg-indigo-500 text-white shadow-lg' : 'text-white/40 hover:text-white/60'}`}
                    >
                        Jadwal Ujian
                    </button>
                    <button
                        onClick={() => setView('riwayat')}
                        className={`flex-1 h-12 rounded-xl text-sm font-black transition-all ${view === 'riwayat' ? 'bg-indigo-500 text-white shadow-lg' : 'text-white/40 hover:text-white/60'}`}
                    >
                        Riwayat Ujian
                    </button>
                </div>
            </div>

            {/* Content */}
            <div className="flex-1 px-5 pb-8">
                {view === 'jadwal' ? (
                    <>
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-white font-black text-xl">Jadwal Ujian</h2>
                            <div className="text-white/40 text-xs font-bold">{sessions.length} jadwal</div>
                        </div>

                        {sessions.length === 0 ? (
                            <div className="bg-white/5 border border-white/10 rounded-3xl p-10 text-center mb-8">
                                <div className="text-5xl mb-4">📚</div>
                                <p className="text-white font-bold text-lg">Belum ada ujian</p>
                                <p className="text-white/40 text-sm mt-1">Tidak ada jadwal ujian aktif untuk kelasmu saat ini</p>
                            </div>
                        ) : (
                            <div className="flex flex-col gap-4 mb-8">
                                {sessions.map(sess => {
                                    const badge = getStatusBadge(sess)
                                    const isRunning = !sess.isSubmitted && (sess.status === 'RUNNING' || (now && new Date(sess.startTime) <= now && new Date(sess.endTime) >= now))
                                    const isUpcoming = !sess.isSubmitted && (now ? new Date(sess.startTime) > now : false)
                                    const isLateAndNoStart = sess.isTooLate && !sess.participation && !sess.isSubmitted

                                    return (
                                        <div
                                            key={sess.id}
                                            className={`bg-white/10 backdrop-blur-xl border rounded-3xl p-5 transition-all ${isRunning ? 'border-emerald-500/40 shadow-lg shadow-emerald-500/10' : 'border-white/15'}`}
                                        >
                                            {/* Badge */}
                                            <div className="flex flex-wrap gap-2 mb-3">
                                                <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-bold ${badge.color}`}>
                                                    {isRunning && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />}
                                                    {badge.label}
                                                </div>
                                                {isLateAndNoStart && (
                                                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border bg-red-500/20 text-red-300 border-red-500/30 text-xs font-bold">
                                                        ⚠️ Terlambat
                                                    </div>
                                                )}
                                            </div>

                                            <h3 className="text-white font-black text-lg leading-tight">{sess.name}</h3>
                                            <p className="text-white/60 text-sm mt-0.5">{sess.package.subject.name}</p>
                                            <p className="text-white/40 text-xs mt-0.5">{sess.package.title}</p>

                                            <div className="flex items-center gap-4 mt-4 pt-4 border-t border-white/10">
                                                <div className="flex items-center gap-1.5 text-white/50 text-xs">
                                                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                    </svg>
                                                    {formatTime(sess.startTime)} – {formatTime(sess.endTime)}
                                                </div>
                                                <div className="flex items-center gap-1.5 text-white/50 text-xs">
                                                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                    </svg>
                                                    {sess.duration} menit
                                                </div>
                                            </div>

                                            {isRunning && !sess.isSubmitted && sess.canEnter && (
                                                <button
                                                    onClick={() => handleEnter(sess.id)}
                                                    disabled={loading === sess.id}
                                                    className="w-full h-13 mt-4 rounded-2xl bg-white text-indigo-900 font-black text-sm py-3 shadow-xl hover:bg-white/90 active:scale-95 transition-all disabled:opacity-60"
                                                >
                                                    {loading === sess.id ? (
                                                        <span className="flex items-center justify-center gap-2">
                                                            <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                                                            Masuk...
                                                        </span>
                                                    ) : sess.participation ? '✏️  Lanjutkan Ujian' : '✏️  Kerjakan Sekarang'}
                                                </button>
                                            )}

                                            {isLateAndNoStart && (
                                                <div className="w-full mt-4 rounded-2xl bg-red-500/10 border border-red-500/20 py-4 px-5 text-center">
                                                    <p className="text-red-300 text-xs font-black uppercase tracking-widest mb-1">Akses Ditutup</p>
                                                    <p className="text-white/40 text-[10px] font-medium leading-relaxed">
                                                        Kamu melebihi batas waktu mulai ujian. Hubungi pengawas untuk toleransi keterlambatan.
                                                    </p>
                                                </div>
                                            )}

                                            {isUpcoming && !sess.isSubmitted && (
                                                <div className="w-full mt-4 rounded-2xl bg-white/5 border border-white/10 py-3 text-center text-white/40 text-sm font-bold">
                                                    Menunggu dimulai...
                                                </div>
                                            )}

                                            {sess.isSubmitted && (
                                                <button
                                                    onClick={() => router.push(`/mobile-siswa/ujian/hasil/${sess.id}`)}
                                                    className="w-full h-13 mt-4 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 font-black text-sm py-3 hover:bg-emerald-500/30 active:scale-95 transition-all"
                                                >
                                                    ✓  Lihat Hasil
                                                </button>
                                            )}
                                        </div>
                                    )
                                })}
                            </div>
                        )}

                    </>
                ) : (
                    <>
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-white font-black text-xl">Riwayat Ujian</h2>
                            <div className="text-white/40 text-xs font-bold">{history.length} selesai</div>
                        </div>

                        {history.length === 0 ? (
                            <div className="bg-white/5 border border-white/10 rounded-3xl p-10 text-center">
                                <div className="text-5xl mb-4">📜</div>
                                <p className="text-white font-bold text-lg">Belum ada riwayat</p>
                                <p className="text-white/40 text-sm mt-1">Kamu belum menyelesaikan ujian apapun semester ini</p>
                            </div>
                        ) : (
                            <div className="flex flex-col gap-3">
                                {history.map(item => (
                                    <div
                                        key={item.id}
                                        onClick={() => router.push(`/mobile-siswa/ujian/hasil/${item.session.id}`)}
                                        className="bg-white/10 backdrop-blur-xl border border-white/15 rounded-3xl p-5 flex items-center justify-between hover:bg-white/15 active:scale-95 transition-all cursor-pointer shadow-lg shadow-black/10"
                                    >
                                        <div className="flex-1 min-w-0 pr-4">
                                            <h4 className="text-white font-black text-base truncate leading-tight">{item.session.name}</h4>
                                            <p className="text-white/50 text-xs mt-1 truncate font-medium">{item.session.package.subject.name}</p>
                                            <div className="mt-3">
                                                <span className="inline-block px-2 py-1 rounded-lg bg-white/5 text-white/40 text-[10px] uppercase font-black tracking-widest border border-white/5">
                                                    {item.finishedAt ? formatShortDate(item.finishedAt) : 'Selesai'}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="text-right flex-shrink-0 bg-white/5 border border-white/10 rounded-2xl px-4 py-3 min-w-[70px]">
                                            <div className="text-emerald-400 font-black text-2xl leading-none">
                                                {item.score !== null ? Math.round(item.score * 10) / 10 : '-'}
                                            </div>
                                            <div className="text-white/30 text-[10px] font-black uppercase tracking-widest mt-1">Nilai</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    )
}
