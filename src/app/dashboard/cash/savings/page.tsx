import { prisma } from "@/lib/prisma"
import { getSavingsTransactions } from "./actions"
import { SavingsManager } from "./SavingsManager"
import { TrendingUp } from "lucide-react"

export default async function SavingsPage() {
    const [transactions, studentsRaw, rombels, schoolProfile] = await Promise.all([
        getSavingsTransactions(),
        prisma.student.findMany({
            select: {
                id: true,
                name: true,
                nis: true,
                pureSavingsBalance: true,
                rombel: { select: { id: true, name: true } },
                pure_savings_transaction: {
                    select: { id: true, type: true, amount: true, description: true, date: true, student: { select: { pureSavingsBalance: true } } },
                    orderBy: { date: 'desc' }
                }
            },
            orderBy: [{ rombel: { name: 'asc' } }, { name: 'asc' }]
        }),
        prisma.rombel.findMany({
            select: { id: true, name: true },
            orderBy: { name: 'asc' }
        }),
        prisma.schoolprofile.findFirst()
    ])

    const students = studentsRaw.map(s => ({
        id: s.id,
        name: s.name,
        nis: s.nis,
        rombelId: s.rombel?.id,
        rombelName: s.rombel?.name || '-',
        pureSavingsBalance: s.pureSavingsBalance,
        transactions: s.pure_savings_transaction
    }))

    const totalBalance = await prisma.student.aggregate({
        _sum: {
            pureSavingsBalance: true
        }
    })

    const depositsToday = transactions.filter(t => {
        const today = new Date()
        const dDate = new Date(t.date)
        return dDate.toDateString() === today.toDateString() && t.type === 'DEPOSIT'
    }).reduce((acc, t) => acc + t.amount, 0)

    const withdrawalsToday = transactions.filter(t => {
        const today = new Date()
        const dDate = new Date(t.date)
        return dDate.toDateString() === today.toDateString() && t.type === 'WITHDRAWAL'
    }).reduce((acc, t) => acc + t.amount, 0)

    const formatRp = (val: number) => `Rp ${(val || 0).toLocaleString("id-ID")}`

    return (
        <div className="space-y-8 max-w-[1600px] mx-auto pb-10 animate-in fade-in duration-700">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 px-1">
                <div className="space-y-1">
                    <h1 className="text-2xl font-black tracking-tight text-foreground flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-orange-100 flex items-center justify-center shadow-sm">
                            <TrendingUp className="h-5 w-5 text-orange-600" />
                        </div>
                        Tabungan Siswa
                    </h1>
                    
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 mt-4">
                        <p className="text-sm text-muted-foreground flex items-center gap-2">
                            <span className="flex h-2 w-2 rounded-full bg-primary" />
                            Total Saldo: <span className="font-bold text-foreground">{formatRp(totalBalance._sum.pureSavingsBalance || 0)}</span>
                        </p>
                        <div className="hidden md:block h-4 w-px bg-slate-200" />
                        <p className="text-sm text-muted-foreground flex items-center gap-2">
                            <span className="flex h-2 w-2 rounded-full bg-emerald-500" />
                            Setoran Hari Ini: <span className="font-bold text-foreground text-emerald-600">{formatRp(depositsToday)}</span>
                        </p>
                        <div className="hidden md:block h-4 w-px bg-slate-200" />
                        <p className="text-sm text-muted-foreground flex items-center gap-2">
                            <span className="flex h-2 w-2 rounded-full bg-rose-500" />
                            Penarikan Hari Ini: <span className="font-bold text-foreground text-rose-600">{formatRp(withdrawalsToday)}</span>
                        </p>
                    </div>
                </div>
            </div>

            <SavingsManager transactions={transactions} students={students} rombels={rombels} schoolProfile={schoolProfile} />
        </div>
    )
}
