import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { MobileDashboard } from "./MobileDashboard"
import { getStudentData, getTodayAttendance, getSchoolProfile } from "./actions"
import { getAvailableSessions } from "./ujian/actions"
import { Suspense } from "react"

export default async function MobilePage() {
    const session = await auth()
    if (!session || session.user.role !== 'SISWA') {
        redirect('/force-logout?type=siswa')
    }

    const student = await getStudentData()
    if (!student) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[100dvh] p-6 text-center text-white bg-gradient-to-br from-indigo-950 via-purple-900 to-indigo-900 bg-fixed">
                <div className="bg-white/10 p-8 rounded-3xl border border-white/20 backdrop-blur-xl max-w-sm w-full shadow-2xl">
                    <div className="w-20 h-20 bg-rose-500/20 text-rose-400 rounded-[24px] flex items-center justify-center mx-auto mb-6 border border-rose-500/30 shadow-inner">
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                    </div>
                    <h2 className="text-2xl font-black mb-2 tracking-tight">Akun Tidak Valid</h2>
                    <p className="text-white/60 text-sm mb-8 leading-relaxed font-medium">Berdasarkan data dari database, akun Anda tidak memiliki profil siswa yang terkait. Silakan hubungi staf/admin sekolah.</p>
                    <a href="/force-logout?type=siswa" className="flex items-center justify-center w-full py-4 bg-rose-500 hover:bg-rose-600 text-white font-black rounded-2xl transition-all shadow-lg shadow-rose-500/20 active:scale-95 gap-2 uppercase tracking-widest text-sm">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
                        Logout Sekarang
                    </a>
                </div>
            </div>
        )
    }

    // ALLOW: Let students choose to enter exam or stay in dashboard
    const sessions = await getAvailableSessions()

    const [attendance, schoolProfile] = await Promise.all([
        getTodayAttendance(student.id),
        getSchoolProfile()
    ])

    return (
        <main className="min-h-screen pb-20">
            <Suspense fallback={<div className="min-h-screen bg-indigo-950 flex items-center justify-center text-white font-black uppercase tracking-widest">Memuat Dashboard...</div>}>
                <MobileDashboard
                    student={student}
                    initialAttendance={attendance}
                    user={session.user}
                    initialSchoolProfile={schoolProfile}
                />
            </Suspense>
        </main>
    )
}
