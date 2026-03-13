import { redirect } from 'next/navigation'
import { getUjianStudent } from '../actions'
import Link from 'next/link'
import { ShieldAlert } from 'lucide-react'
import { getSchoolProfile } from '../../actions'

export default async function BlockedPage({ searchParams }: { searchParams: Promise<{ session?: string }> }) {
    const student = await getUjianStudent()
    if (!student) redirect('/mobile-siswa/login')

    const [params, profile] = await Promise.all([
        searchParams,
        getSchoolProfile()
    ])

    return (
        <div className="min-h-screen flex flex-col items-center justify-center p-5 text-center">
            <div className="w-full max-w-md bg-white/10 backdrop-blur-xl border border-white/20 rounded-[40px] p-10 shadow-2xl">
                <div className="w-24 h-24 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-8 animate-pulse">
                    <ShieldAlert size={48} className="text-red-500" />
                </div>

                <h1 className="text-3xl font-black text-white mb-4">Akses Diblokir!</h1>
                <p className="text-white/60 mb-8 leading-relaxed">
                    Ujian kamu telah diblokir sementara oleh pengawas.
                    Hal ini biasanya terjadi karena adanya indikasi kecurangan atau pelanggaran tata tertib.
                </p>

                <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl mb-8">
                    <p className="text-red-400 text-sm font-bold italic">
                        "Silakan hubungi pengawas di ruangan untuk membuka blokir."
                    </p>
                </div>

                <div className="space-y-3">
                    <Link
                        href={`/mobile-siswa/ujian/sesi/${params.session || ''}`}
                        className="block w-full h-14 rounded-2xl bg-white text-indigo-900 font-black text-base flex items-center justify-center shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all"
                    >
                        Coba Muat Ulang
                    </Link>
                    <Link
                        href="/mobile-siswa/ujian/dashboard"
                        className="block w-full h-14 rounded-2xl bg-white/5 text-white/60 font-bold text-base flex items-center justify-center hover:bg-white/10 transition-all"
                    >
                        Kembali ke Dashboard
                    </Link>
                </div>
            </div>

            <p className="mt-10 text-white/20 text-xs font-bold uppercase tracking-widest">
                Sistem Monitoring Ujian • {profile?.name || "Sistem Informasi Sekolah"}
            </p>
        </div>
    )
}
