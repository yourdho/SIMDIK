import { notFound } from "next/navigation"
import { getStudentById } from "../actions"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ArrowLeft, User, BookOpen, Wallet, Clock } from "lucide-react"
import Link from "next/link"
import { StudentAvatar } from "@/components/students/StudentAvatar"

export default async function StudentDetailPage(props: { params: Promise<{ id: string }> }) {
    const params = await props.params;
    const student = await getStudentById(params.id) as any

    if (!student) {
        notFound()
    }

    return (
        <div className="p-4 md:p-8 space-y-8 max-w-7xl mx-auto pb-20">
            <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" asChild className="rounded-xl">
                    <Link href="/dashboard/students">
                        <ArrowLeft className="h-5 w-5" />
                    </Link>
                </Button>
                <div>
                    <h1 className="text-3xl font-black tracking-tight">Profil Siswa</h1>
                    <p className="text-muted-foreground font-medium">Informasi lengkap data akademik dan keuangan siswa</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Profile Card */}
                <div className="lg:col-span-1 space-y-6">
                    <div className="bg-white rounded-3xl shadow-xl shadow-primary/5 border border-primary/5 p-8 text-center relative overflow-hidden group">
                        <div className="absolute top-0 left-0 w-full h-24 bg-primary/5 group-hover:bg-primary/10 transition-colors" />
                        <div className="relative mt-4 mb-6 inline-block">
                            <StudentAvatar
                                name={student.name}
                                nis={student.nis}
                                src={student.photo}
                                className="justify-center"
                                avatarClassName="h-32 w-32 border-4 border-white shadow-2xl rounded-2xl"
                                showDetails={false}
                            />
                        </div>
                        <h2 className="text-2xl font-black text-foreground mb-1">{student.name}</h2>
                        <p className="text-muted-foreground font-bold tracking-widest text-xs uppercase mb-6">NIS: {student.nis}</p>

                        <div className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-600 rounded-full font-black text-xs uppercase tracking-wider mb-8">
                            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                            Aktif
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="bg-muted/30 p-4 rounded-2xl text-left">
                                <p className="text-[10px] uppercase font-black text-muted-foreground mb-1">Rombel</p>
                                <p className="font-bold text-sm truncate">{student.rombel?.name}</p>
                            </div>
                            <div className="bg-muted/30 p-4 rounded-2xl text-left">
                                <p className="text-[10px] uppercase font-black text-muted-foreground mb-1">Semester</p>
                                <p className="font-bold text-sm truncate">{student.rombel?.semester?.name}</p>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-3xl shadow-xl shadow-primary/5 border border-primary/5 p-6 md:p-8">
                        <h3 className="text-lg font-black mb-6 flex items-center gap-3">
                            <div className="p-2 rounded-xl bg-primary/10 text-primary">
                                <User className="h-5 w-5" />
                            </div>
                            Detail Akun
                        </h3>
                        <div className="space-y-6">
                            <div className="flex justify-between items-center pb-4 border-b border-muted/50">
                                <span className="text-muted-foreground font-bold text-sm">Username</span>
                                <span className="font-black text-sm">{student.user?.username}</span>
                            </div>
                            <div className="flex justify-between items-center pb-4 border-b border-muted/50">
                                <span className="text-muted-foreground font-bold text-sm">Role</span>
                                <Badge className="rounded-lg font-black bg-primary text-[10px]">
                                    {student.user?.role?.name}
                                </Badge>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-muted-foreground font-bold text-sm">Terdaftar Sejak</span>
                                <span className="font-black text-sm">
                                    {new Date(student.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Main Content Area */}
                <div className="lg:col-span-2 space-y-8">
                    {/* Financial Summary */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="bg-blue-600 rounded-3xl p-8 text-white relative overflow-hidden shadow-2xl shadow-blue-500/20">
                            <Wallet className="absolute -bottom-6 -right-6 h-32 w-32 text-white/10" />
                            <p className="text-white/80 font-bold mb-2 uppercase tracking-widest text-xs">Saldo Tabungan</p>
                            <h4 className="text-4xl font-black mb-4">Rp {student.savingsBalance.toLocaleString('id-ID')}</h4>
                            <Button variant="secondary" className="bg-white/20 hover:bg-white/30 border-0 text-white rounded-xl font-black text-xs uppercase px-6 py-4">
                                Top Up Manual
                            </Button>
                        </div>
                        <div className="bg-slate-900 rounded-3xl p-8 text-white relative overflow-hidden shadow-2xl shadow-slate-900/20">
                            <div className="absolute top-0 right-0 p-8">
                                <div className="h-12 w-12 rounded-2xl bg-white/10 flex items-center justify-center">
                                    <Clock className="h-6 w-6 text-white/60" />
                                </div>
                            </div>
                            <p className="text-white/60 font-bold mb-2 uppercase tracking-widest text-xs">Informasi Akademik</p>
                            <h4 className="text-2xl font-black mb-2">{student.rombel?.name || "Belum ada Rombel"}</h4>
                            <p className="text-white/40 font-bold text-sm mb-6">{student.academicYear?.name || "Tahun Ajaran -"}</p>
                            <div className="flex items-center gap-3">
                                <span className="text-xs font-black px-3 py-1 bg-white/10 rounded-full text-white/80">
                                    {student.rombel?.semester?.name || "Semester -"}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Bills and Transactions Tabs placeholder */}
                    <div className="bg-white rounded-3xl shadow-xl shadow-primary/5 border border-primary/5 overflow-hidden">
                        <div className="p-8 border-b border-primary/5 flex items-center justify-between">
                            <h3 className="text-lg font-black flex items-center gap-3">
                                <div className="p-2 rounded-xl bg-orange-100 text-orange-600">
                                    <Wallet className="h-5 w-5" />
                                </div>
                                Tagihan & Transaksi Terakhir
                            </h3>
                            <Link href="#" className="text-xs font-black text-primary hover:underline uppercase tracking-widest">
                                Lihat Semua
                            </Link>
                        </div>
                        <div className="p-8">
                            <div className="flex flex-col items-center justify-center py-12 text-center">
                                <div className="h-20 w-20 rounded-3xl bg-muted/30 flex items-center justify-center mb-4">
                                    <BookOpen className="h-8 w-8 text-muted-foreground/30" />
                                </div>
                                <h4 className="font-black text-muted-foreground">Belum ada data tersedia</h4>
                                <p className="text-sm text-muted-foreground/60 font-medium">Siswa ini belum memiliki riwayat tagihan atau transaksi apapun.</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
