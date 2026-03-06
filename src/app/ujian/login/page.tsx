'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { loginSiswa } from '../actions'

export default function UjianLoginPage() {
    const router = useRouter()
    const [nis, setNis] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault()
        setLoading(true)
        setError('')
        const res = await loginSiswa(nis, password)
        setLoading(false)
        if (res.error) {
            setError(res.error)
        } else {
            router.push('/ujian/selfie')
        }
    }

    return (
        <div className="min-h-screen flex flex-col items-center justify-center p-6">
            {/* Logo / Header */}
            <div className="mb-10 text-center">
                <div className="w-20 h-20 rounded-3xl bg-white/10 backdrop-blur-sm border border-white/20 flex items-center justify-center mx-auto mb-4 shadow-2xl">
                    <svg className="w-10 h-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                </div>
                <h1 className="text-3xl font-black text-white tracking-tight">Portal Ujian</h1>
                <p className="text-white/60 text-sm mt-1 font-medium tracking-wide">Masuk dengan NIS & Password kamu</p>
            </div>

            {/* Card */}
            <div className="w-full max-w-sm">
                <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-7 shadow-2xl">
                    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                        <div className="flex flex-col gap-2">
                            <label className="text-xs font-bold uppercase tracking-widest text-white/60">NIS</label>
                            <input
                                type="text"
                                value={nis}
                                onChange={e => setNis(e.target.value)}
                                placeholder="Masukkan NIS kamu..."
                                required
                                className="w-full h-12 rounded-xl bg-white/10 border border-white/20 px-4 text-white placeholder-white/30 text-base font-medium focus:outline-none focus:border-white/50 focus:bg-white/15 transition-all"
                            />
                        </div>
                        <div className="flex flex-col gap-2">
                            <label className="text-xs font-bold uppercase tracking-widest text-white/60">Password</label>
                            <input
                                type="password"
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                placeholder="••••••••"
                                required
                                className="w-full h-12 rounded-xl bg-white/10 border border-white/20 px-4 text-white placeholder-white/30 text-base font-medium focus:outline-none focus:border-white/50 focus:bg-white/15 transition-all"
                            />
                        </div>

                        {error && (
                            <div className="bg-red-500/20 border border-red-400/30 rounded-xl px-4 py-3 text-red-200 text-sm font-medium flex items-center gap-2">
                                <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                                </svg>
                                {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full h-14 rounded-2xl bg-white text-indigo-900 font-black text-base tracking-wide shadow-xl hover:bg-white/90 active:scale-95 transition-all disabled:opacity-60 disabled:cursor-not-allowed mt-2"
                        >
                            {loading ? (
                                <span className="flex items-center justify-center gap-2">
                                    <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                                    </svg>
                                    Memverifikasi...
                                </span>
                            ) : 'Masuk →'}
                        </button>
                    </form>
                </div>

                <p className="text-center text-white/30 text-xs mt-6 font-medium">
                    Hubungi guru/admin jika lupa password
                </p>
            </div>
        </div>
    )
}
