import { notFound } from "next/navigation"
import { getStudentById } from "../actions"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
    ArrowLeft, User, BookOpen, Wallet, Clock, ArrowUpCircle,
    ArrowDownCircle, PiggyBank, CreditCard, ShoppingCart, History, Search
} from "lucide-react"
import Link from "next/link"
import { StudentAvatar } from "@/components/students/StudentAvatar"
import { format } from "date-fns"
import { id as localeId } from "date-fns/locale"
import { cn } from "@/lib/utils"

export default async function StudentDetailPage(props: { params: Promise<{ id: string }> }) {
    const params = await props.params;
    const student = await getStudentById(params.id) as any

    if (!student) {
        notFound()
    }

    const transactions: any[] = student.transactions || []
    const pureTransactions: any[] = student.pureSavingsTransactions || []

    // Stats for wallet
    const totalIn = transactions
        .filter((t: any) => 
            t.type === "IN" && 
            t.status === "SUCCESS" && 
            !['SAVINGS', 'DEPOSIT', 'BALANCE', 'TABUNGAN'].includes((t.paymentMethod || '').toUpperCase())
        )
        .reduce((acc: number, t: any) => acc + t.amount, 0)

    const totalOut = transactions
        .filter((t: any) => 
            t.status === "SUCCESS" && 
            (t.type === "OUT" || ['SAVINGS', 'DEPOSIT', 'BALANCE', 'TABUNGAN'].includes((t.paymentMethod || '').toUpperCase()))
        )
        .reduce((acc: number, t: any) => acc + t.amount, 0)

    // Stats for pure savings
    const totalPureIn = pureTransactions
        .filter((t: any) => t.type === "DEPOSIT")
        .reduce((acc: number, t: any) => acc + t.amount, 0)

    const totalPureOut = pureTransactions
        .filter((t: any) => t.type === "WITHDRAWAL")
        .reduce((acc: number, t: any) => acc + t.amount, 0)

    const formatRp = (val: number) => `Rp ${(val || 0).toLocaleString("id-ID")}`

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
                {/* Left: Profile Card */}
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
                                <Badge className="rounded-lg font-black bg-primary text-[10px]">SISWA</Badge>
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

                {/* Right: Main Content */}
                <div className="lg:col-span-2 space-y-8">
                    {/* Financial Summary */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="bg-blue-600 rounded-3xl p-8 text-white relative overflow-hidden shadow-2xl shadow-blue-500/20">
                            <Wallet className="absolute -bottom-6 -right-6 h-32 w-32 text-white/10" />
                            <p className="text-white/80 font-bold mb-2 uppercase tracking-widest text-xs">Saldo Dompet Siswa</p>
                            <h4 className="text-4xl font-black mb-4">{formatRp(student.savingsBalance)}</h4>
                            <Link
                                href="/dashboard/cash/deposit"
                                className="inline-flex items-center gap-2 px-4 py-2 bg-white/20 hover:bg-white/30 text-white rounded-xl font-black text-xs uppercase transition-all"
                            >
                                <CreditCard className="h-4 w-4" /> Kelola Dompet
                            </Link>
                        </div>
                        <div className="bg-indigo-600 rounded-3xl p-8 text-white relative overflow-hidden shadow-2xl shadow-indigo-500/20">
                            <PiggyBank className="absolute -bottom-6 -right-6 h-32 w-32 text-white/10" />
                            <p className="text-white/80 font-bold mb-2 uppercase tracking-widest text-xs">Saldo Tabungan Siswa</p>
                            <h4 className="text-4xl font-black mb-4">{formatRp(student.pureSavingsBalance)}</h4>
                            <Link
                                href="/dashboard/cash/savings"
                                className="inline-flex items-center gap-2 px-4 py-2 bg-white/20 hover:bg-white/30 text-white rounded-xl font-black text-xs uppercase transition-all"
                            >
                                <ArrowUpCircle className="h-4 w-4" /> Kelola Tabungan
                            </Link>
                        </div>
                    </div>

                    {/* Transaction History Section */}
                    <div className="bg-white rounded-3xl shadow-xl shadow-primary/5 border border-primary/5 overflow-hidden p-8">
                        <div className="flex items-center justify-between mb-8">
                            <h3 className="text-xl font-black flex items-center gap-3">
                                <div className="p-2 rounded-xl bg-orange-100 text-orange-600">
                                    <History className="h-5 w-5" />
                                </div>
                                Riwayat Keuangan
                            </h3>
                        </div>

                        <div className="space-y-8">
                            {/* Wallet History */}
                            <div className="space-y-4">
                                <div className="flex items-center justify-between">
                                    <h4 className="text-sm font-black uppercase tracking-widest text-primary">1. Dompet Siswa</h4>
                                    <div className="flex gap-2 text-[10px] font-bold">
                                        <div className="px-2 py-1 bg-emerald-50 text-emerald-600 rounded-md">Masuk: {formatRp(totalIn)}</div>
                                        <div className="px-2 py-1 bg-rose-50 text-rose-600 rounded-md">Keluar: {formatRp(totalOut)}</div>
                                    </div>
                                </div>
                                <div className="divide-y divide-muted/20 bg-slate-50/50 rounded-2xl overflow-hidden px-4">
                                    {transactions.length === 0 ? (
                                        <div className="py-8 text-center text-xs text-muted-foreground font-bold uppercase italic tracking-widest">Belum ada transaksi dompet.</div>
                                    ) : (
                                        transactions.slice(0, 5).map((tx: any) => {
                                            const ik = tx.paymentMethod === 'SAVINGS' || tx.paymentMethod === 'DEPOSIT'
                                            const isIN = tx.type === "IN" && !ik
                                            return (
                                                <div key={tx.id} className="flex items-center gap-4 py-4">
                                                    <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${ik ? 'bg-orange-50 text-orange-500' : isIN ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                                                        {ik ? <ShoppingCart className="h-5 w-5" /> : isIN ? <ArrowUpCircle className="h-5 w-5" /> : <ArrowDownCircle className="h-5 w-5" />}
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <p className="font-bold text-sm text-foreground truncate">{tx.description || tx.category}</p>
                                                        <p className="text-[10px] text-muted-foreground font-medium uppercase">{format(new Date(tx.date), "dd MMM yyyy, HH:mm", { locale: localeId })}</p>
                                                    </div>
                                                    <div className="text-right">
                                                        <p className={cn("font-black text-sm", isIN ? "text-emerald-600" : "text-rose-600")}>
                                                            {isIN ? "+" : "-"} {formatRp(tx.amount)}
                                                        </p>
                                                    </div>
                                                </div>
                                            )
                                        })
                                    )}
                                </div>
                            </div>

                            {/* Savings History */}
                            <div className="space-y-4">
                                <div className="flex items-center justify-between">
                                    <h4 className="text-sm font-black uppercase tracking-widest text-indigo-600">2. Tabungan</h4>
                                    <div className="flex gap-2 text-[10px] font-bold">
                                        <div className="px-2 py-1 bg-emerald-50 text-emerald-600 rounded-md">Total In: {formatRp(totalPureIn)}</div>
                                        <div className="px-2 py-1 bg-rose-50 text-rose-600 rounded-md">Total Out: {formatRp(totalPureOut)}</div>
                                    </div>
                                </div>
                                <div className="divide-y divide-muted/20 bg-indigo-50/20 rounded-2xl overflow-hidden px-4">
                                    {pureTransactions.length === 0 ? (
                                        <div className="py-8 text-center text-xs text-muted-foreground font-bold uppercase italic tracking-widest">Belum ada transaksi tabungan.</div>
                                    ) : (
                                        pureTransactions.slice(0, 5).map((tx: any) => (
                                            <div key={tx.id} className="flex items-center gap-4 py-4">
                                                <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${tx.type === "DEPOSIT" ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"}`}>
                                                    {tx.type === "DEPOSIT" ? <ArrowUpCircle className="h-5 w-5" /> : <ArrowDownCircle className="h-5 w-5" />}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <p className="font-bold text-sm text-foreground truncate">{tx.description || "Transaksi Tabungan"}</p>
                                                    <p className="text-[10px] text-muted-foreground font-medium uppercase">{format(new Date(tx.date || tx.createdAt), "dd MMM yyyy, HH:mm", { locale: localeId })}</p>
                                                </div>
                                                <div className="text-right">
                                                    <p className={cn("font-black text-sm", tx.type === "DEPOSIT" ? "text-emerald-600" : "text-rose-600")}>
                                                        {tx.type === "DEPOSIT" ? "+" : "-"} {formatRp(tx.amount)}
                                                    </p>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
