import { auth } from "@/auth"
import Link from "next/link"
import { redirect } from "next/navigation"
import { getExamPackages, getSessions, getStudentsForMonitoring, getExamResults, syncSessionStatuses } from "./actions"
import { getSubjects, getSemesters, getTeachers, getSchoolLevels, getRombels, getClasses } from "../../master/actions"
import { getMajors, getSchoolProfile } from "../../settings/actions"
import { AssessmentDash } from "./AssessmentDash"
import { prisma } from "@/lib/prisma"
import { Badge } from "@/components/ui/badge"
import { BookCheck, Timer, Clock, Play } from "lucide-react"

export default async function AssessmentPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
    const { tab } = await searchParams
    const session = await auth()
    if (!session) redirect("/login")

    const userRole = session.user.role

    if (userRole === 'SISWA') {
        const student = await prisma.student.findUnique({
            where: { userId: session.user.id },
            include: { rombel: true }
        })
        if (!student) return (
            <div className="p-8 text-center bg-white rounded-[40px] border border-dashed border-primary/20">
                <div className="text-4xl mb-4">🔍</div>
                <h2 className="text-xl font-bold text-slate-800">Data tidak ditemukan</h2>
                <p className="text-muted-foreground mt-2">Profil siswa Kamu belum terdaftar lengkap di sistem.</p>
            </div>
        )

        await syncSessionStatuses()
        const activeSessions = await prisma.exam_session.findMany({
            where: {
                status: 'RUNNING',
                rombels: { some: { rombelId: student.rombelId } }
            },
            include: { package: { include: { subject: true } }, proctor1: true, proctor2: true }
        })

        return (
            <div className="space-y-10 py-4 px-2">
                <div className="relative overflow-hidden bg-primary rounded-[48px] p-12 text-white shadow-2xl shadow-primary/20 animate-in fade-in zoom-in duration-700">
                    <div className="absolute top-0 right-0 p-12 opacity-10 pointer-events-none">
                        <BookCheck size={280} />
                    </div>
                    <div className="relative z-10 max-w-2xl">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="px-4 py-1.5 bg-white/20 backdrop-blur-md rounded-full text-xs font-black uppercase tracking-widest">
                                Online Exam Portal
                            </div>
                            <div className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                        </div>
                        <h1 className="text-5xl font-black tracking-tight leading-none mb-4">
                            Waktunya Ujian!
                        </h1>
                        <p className="text-white/70 text-lg font-medium leading-relaxed max-w-md">
                            Silahkan pilih sesi ujian yang sedang berlangsung. Pastikan sinyal stabil dan tetap fokus!
                        </p>
                    </div>
                </div>

                <div>
                    <div className="flex items-center justify-between mb-8 px-4">
                        <h2 className="text-2xl font-black flex items-center gap-3">
                            <div className="p-2 bg-primary/10 rounded-xl text-primary"><Timer size={24} /></div>
                            Jadwal Aktif Hari Ini
                        </h2>
                        <Badge variant="outline" className="rounded-full px-4 h-8 font-bold border-primary/20 text-primary">
                            {activeSessions.length} Tersedia
                        </Badge>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {activeSessions.map(sess => (
                            <div key={sess.id} className="group relative bg-white p-8 rounded-[48px] border border-primary/5 shadow-sm hover:shadow-2xl hover:translate-y-[-8px] transition-all duration-500 overflow-hidden">
                                <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-bl-[100px] -mr-8 -mt-8 transition-transform group-hover:scale-125 duration-700" />

                                <div className="relative z-10 space-y-6">
                                    <div className="flex justify-between items-start">
                                        <div className="p-3 bg-primary text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg shadow-primary/20">
                                            {sess.package.subject.code}
                                        </div>
                                        <Badge className="bg-emerald-500 rounded-full text-[10px] font-black tracking-widest animate-pulse h-6 px-3">
                                            {sess.status}
                                        </Badge>
                                    </div>

                                    <div>
                                        <p className="text-[10px] uppercase font-black text-slate-400 tracking-[0.2em] mb-1">{sess.package.subject.name}</p>
                                        <h3 className="text-2xl font-black text-slate-800 leading-tight group-hover:text-primary transition-colors">{sess.name}</h3>
                                    </div>

                                    <div className="bg-slate-50 p-5 rounded-3xl space-y-3">
                                        <div className="flex items-center gap-3 text-sm font-bold text-slate-600">
                                            <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center text-primary shadow-sm"><Clock size={16} /></div>
                                            <span>Mulai: {new Date(sess.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                        </div>
                                        <div className="flex items-center gap-3 text-sm font-bold text-slate-600">
                                            <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center text-red-500 shadow-sm"><Timer size={16} /></div>
                                            <span>Selesai: {new Date(sess.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                        </div>
                                    </div>

                                    <Link href={`/dashboard/academic/assessment/take/${sess.id}`} className="block w-full pt-4">
                                        <button className="w-full h-16 rounded-[24px] bg-slate-900 text-white font-black text-base shadow-xl group-hover:bg-primary group-hover:shadow-primary/30 transition-all active:scale-[0.98] flex items-center justify-center gap-3">
                                            Mulai Sekarang
                                            <div className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center group-hover:translate-x-1 transition-transform">
                                                <Play size={14} fill="currentColor" />
                                            </div>
                                        </button>
                                    </Link>
                                </div>
                            </div>
                        ))}

                        {activeSessions.length === 0 && (
                            <div className="col-span-full bg-white rounded-[60px] border-2 border-dashed border-slate-200 py-32 text-center">
                                <div className="text-8xl mb-8 animate-bounce opacity-40">😴</div>
                                <h3 className="text-3xl font-black text-slate-400">Tidak ada ujian aktif.</h3>
                                <p className="text-slate-400 mt-2 font-medium">Santai dulu! Cek jadwal lagi nanti ya.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        )
    }

    const [packages, sessions, subjects, semesters, teachers, schoolLevels, rombels, classes, students, majors, results, schoolProfile] = await Promise.all([
        getExamPackages(),
        getSessions(),
        getSubjects(),
        getSemesters(),
        getTeachers(),
        getSchoolLevels(),
        getRombels(),
        getClasses(),
        getStudentsForMonitoring(),
        getMajors(),
        getExamResults(),
        getSchoolProfile()
    ])

    let currentTeacherId = ""
    if (userRole === 'GURU' || userRole === 'WALIKELAS') {
        let teacher = await prisma.teacher.findUnique({ where: { userId: session.user.id } })
        if (teacher) currentTeacherId = teacher.id
    }

    return (
        <AssessmentDash
            packages={packages}
            sessions={sessions}
            subjects={subjects}
            semesters={semesters}
            teachers={teachers}
            schoolLevels={schoolLevels}
            rombels={rombels}
            classes={classes}
            currentTeacherId={currentTeacherId}
            isAdmin={userRole === 'ADMIN' || userRole === 'SUPER_ADMIN' || userRole === 'STAFF'}
            students={students}
            majors={majors}
            results={results}
            schoolProfile={schoolProfile}
            initialTab={tab}
        />
    )
}


