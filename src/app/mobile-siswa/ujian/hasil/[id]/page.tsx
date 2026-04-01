import { redirect } from 'next/navigation'
import { getUjianStudent, getAvailableSessions } from '../../actions'
import { prisma } from '@/lib/prisma'
import Link from 'next/link'

export default async function HasilPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params
    const student = await getUjianStudent()
    if (!student) redirect('/mobile-siswa/login')

    // LOCK: Prevent viewing history if there's an active running session
    const sessions = await getAvailableSessions()
    const activeRunning = sessions.find(s => s.status === 'RUNNING' && !s.isSubmitted)
    if (activeRunning && activeRunning.id !== id) {
        redirect(`/mobile-siswa/ujian/dashboard`)
    }

    const participation = await prisma.exam_participation.findUnique({
        where: { sessionId_studentId: { sessionId: id, studentId: student.id } },
        include: {
            session: {
                include: {
                    package: {
                        include: {
                            subject: true,
                            questions: { orderBy: { order: 'asc' } }
                        }
                    }
                }
            },
            answers: {
                include: {
                    question: { select: { id: true, text: true, type: true, correctAnswer: true, weight: true } }
                }
            }
        }
    })

    if (!participation) redirect('/mobile-siswa/ujian/dashboard')

    const allQuestions = participation.session.package.questions
    const pgQuestionsPackage = allQuestions.filter(q => q.type === 'PG')
    const essayQuestionsPackage = allQuestions.filter(q => q.type === 'ESSAY')

    const pgAnswers = participation.answers.filter(a => a.question.type === 'PG')
    const essayAnswers = participation.answers.filter(a => a.question.type === 'ESSAY')

    const pgCorrect = pgAnswers.filter(a => a.isCorrect).length
    const passingGrade = participation.session.package.passingGrade ?? 75
    const score = participation.score ?? 0
    const passed = score >= passingGrade

    // If suddenly the participation is reset by an admin to "STARTED", boot them back to the exam portal instead of keeping them on the results page
    // BUT only if the session is still actually running. Otherwise we get a redirect loop.
    if (participation.status === 'STARTED' && !participation.finishedAt && participation.session.status === 'RUNNING') {
        redirect(`/mobile-siswa/ujian/sesi/${id}`)
    }

    return (
        <div className="min-h-screen flex flex-col items-center justify-start p-5 pt-10 pb-20">
            <div className="w-full max-w-sm">
                <div className="flex justify-end mb-2">
                    <Link href={`/mobile-siswa/ujian/hasil/${id}`} className="text-white/30 text-[10px] font-bold uppercase tracking-widest flex items-center gap-1 hover:text-white transition-colors">
                        Refresh Skor ↻
                    </Link>
                </div>
                {/* Result card */}
                <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-7 text-center mb-5 shadow-2xl relative overflow-hidden">
                    {/* Decorative Background */}
                    <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-16 -mt-16 blur-3xl"></div>
                    <div className="absolute bottom-0 left-0 w-32 h-32 bg-white/5 rounded-full -ml-16 -mb-16 blur-3xl"></div>

                    <div className="text-6xl mb-4 relative z-10">{participation.status === 'SUBMITTED' ? (passed ? '🏆' : '📋') : '⏱️'}</div>
                    <h1 className="text-2xl font-black text-white mb-1 relative z-10">
                        {participation.status === 'SUBMITTED' ? (passed ? 'Lulus!' : 'Belum Lulus') : 'Waktu Habis'}
                    </h1>
                    <p className="text-white/50 text-sm mb-6 relative z-10">{participation.session.name}</p>

                    {participation.score !== null ? (
                        <div className="relative z-10">
                            <div className="text-7xl font-black text-white tabular-nums mb-1">
                                {Math.round(score)}
                            </div>
                            <p className="text-white/40 text-sm mb-4">dari 100 • KKM {passingGrade}</p>
                            <div className={`inline-block px-5 py-2 rounded-xl font-bold text-sm ${passed ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-red-500/20 text-red-300 border border-red-500/30'}`}>
                                {passed ? '✓ TUNTAS' : '✗ BELUM TUNTAS'}
                            </div>
                        </div>
                    ) : (
                        <div className="text-white/50 text-sm relative z-10">Menunggu penilaian guru...</div>
                    )}
                </div>

                {/* Stats */}
                {pgQuestionsPackage.length > 0 && (
                    <div className="grid grid-cols-3 gap-3 mb-5">
                        <div className="bg-white/10 border border-white/15 rounded-2xl p-4 text-center">
                            <div className="text-2xl font-black text-white">{pgQuestionsPackage.length}</div>
                            <p className="text-white/40 text-[10px] uppercase tracking-wider font-bold mt-0.5">Total PG</p>
                        </div>
                        <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-4 text-center">
                            <div className="text-2xl font-black text-emerald-400">{pgCorrect}</div>
                            <p className="text-white/40 text-[10px] uppercase tracking-wider font-bold mt-0.5">Benar</p>
                        </div>
                        <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-4 text-center">
                            <div className="text-2xl font-black text-red-400">{pgQuestionsPackage.length - pgCorrect}</div>
                            <p className="text-white/40 text-[10px] uppercase tracking-wider font-bold mt-0.5">Salah</p>
                        </div>
                    </div>
                )}

                {essayQuestionsPackage.length > 0 && (
                    <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-4 mb-5 text-center">
                        <p className="text-amber-300 text-sm font-bold">📝 {essayAnswers.length} dari {essayQuestionsPackage.length} soal essay dijawab</p>
                        <p className="text-white/40 text-[10px] mt-1 italic">Menunggu penilaian manual oleh guru</p>
                    </div>
                )}

                {/* List Essay Answers */}
                {essayAnswers.length > 0 && (
                    <div className="mb-6">
                        <h3 className="text-white/60 text-xs font-bold uppercase tracking-widest mb-3 ml-1">Jawaban Essay</h3>
                        <div className="space-y-3">
                            {essayAnswers.map((ans, idx) => (
                                <div key={ans.id} className="bg-white/5 border border-white/10 rounded-2xl p-4">
                                    <div className="flex items-start gap-3">
                                        <div className="w-6 h-6 rounded-lg bg-white/10 flex items-center justify-center text-[10px] font-bold text-white shrink-0 mt-0.5">
                                            {idx + 1}
                                        </div>
                                        <div className="flex-1 overflow-hidden">
                                            <div className="text-white/80 text-sm line-clamp-3 mb-3 font-medium opacity-90" dangerouslySetInnerHTML={{ __html: ans.question.text }}></div>

                                            <div className="bg-black/20 rounded-xl p-4 border border-white/5 mb-3">
                                                <p className="text-white text-sm whitespace-pre-wrap leading-relaxed">{ans.answerText || '-'}</p>
                                            </div>

                                            {ans.question.type === 'ESSAY' && (ans.score !== null || ans.aiFeedback) && (
                                                <div className="flex flex-col gap-2">
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-[10px] font-black uppercase tracking-widest text-white/30">Nilai Essay</span>
                                                        <span className="text-sm font-black text-emerald-400">{ans.score || 0} / {ans.question.weight || 0}</span>
                                                    </div>

                                                    {ans.aiFeedback && (
                                                        <div className="bg-slate-500/10 border border-white/10 rounded-xl p-3 relative overflow-hidden group">
                                                            <div className="absolute -right-2 -top-2 text-white/5 group-hover:scale-110 transition-transform">
                                                                <svg className="w-12 h-12" fill="currentColor" viewBox="0 0 24 24"><path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                                            </div>
                                                            <p className="text-[10px] font-black text-white/40 uppercase tracking-widest mb-1 flex items-center gap-1.5">
                                                                <span className="text-xs">📋</span> Hasil Pemeriksaan
                                                            </p>
                                                            <p className="text-white/70 text-xs italic leading-relaxed">{ans.aiFeedback}</p>
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Info */}
                <div className="bg-white/5 border border-white/10 rounded-2xl p-4 mb-6 space-y-2">
                    <div className="flex justify-between text-sm">
                        <span className="text-white/40 font-medium">Mata Pelajaran</span>
                        <span className="text-white font-bold">{participation.session.package.subject.name}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                        <span className="text-white/40 font-medium">Progress</span>
                        <span className="text-white font-bold">{participation.answers.length} dari {allQuestions.length} soal</span>
                    </div>
                    <div className="flex justify-between text-sm">
                        <span className="text-white/40 font-medium">Selesai pada</span>
                        <span className="text-white font-bold">{participation.finishedAt ? new Date(participation.finishedAt).toLocaleTimeString('id-ID') : '-'}</span>
                    </div>
                </div>

                <Link href="/mobile-siswa/ujian/dashboard" className="block w-full h-14 rounded-2xl bg-white text-indigo-900 font-black text-base text-center leading-[3.5rem] shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all">
                    Kembali ke Dashboard
                </Link>
            </div>
        </div>
    )
}
