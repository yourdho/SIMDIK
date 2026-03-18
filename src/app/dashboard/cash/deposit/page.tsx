import { getSavingsTransactions } from "./actions"
import { prisma } from "@/lib/prisma"
import { DepositManager } from "./DepositManager"
import { PiggyBank, Wallet, ArrowUpCircle, History } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default async function DepositPage() {
    const [deposits, studentsRaw] = await Promise.all([
        getSavingsTransactions(),
        prisma.student.findMany({
            select: {
                id: true,
                name: true,
                nis: true,
                savingsBalance: true,
                rombel: { select: { name: true } },
                transaction: {
                    where: { status: 'SUCCESS' },
                    select: { id: true, type: true, amount: true, paymentMethod: true, category: true, description: true, date: true },
                    orderBy: { date: 'desc' }
                }
            },
            orderBy: [{ rombel: { name: 'asc' } }, { name: 'asc' }]
        })
    ])

    const students = studentsRaw.map(s => ({
        id: s.id,
        name: s.name,
        nis: s.nis,
        rombelName: s.rombel?.name || '-',
        savingsBalance: s.savingsBalance,
        // Pure deposits: type IN and paymentMethod is NOT SAVINGS/DEPOSIT/BALANCE (exclude purchases using balance)
        totalIn: s.transaction
            .filter(t => 
                t.type === 'IN' && 
                !['SAVINGS', 'DEPOSIT', 'BALANCE', 'TABUNGAN'].includes((t.paymentMethod || '').toUpperCase())
            )
            .reduce((a, t) => a + t.amount, 0),
        // Dipakai: withdrawals (OUT) + purchases/payments using balance (paymentMethod SAVINGS/DEPOSIT/BALANCE)
        totalOut: s.transaction
            .filter(t => 
                t.type === 'OUT' || 
                ['SAVINGS', 'DEPOSIT', 'BALANCE', 'TABUNGAN'].includes((t.paymentMethod || '').toUpperCase())
            )
            .reduce((a, t) => a + t.amount, 0),
        transactions: s.transaction,
    }))

    const totalBalance = await prisma.student.aggregate({
        _sum: {
            savingsBalance: true
        }
    })

    const pendingDepositsCount = deposits.filter(d => d.status === "PENDING").length
    const totalDepositsToday = deposits.filter(d => {
        const today = new Date()
        const dDate = new Date(d.createdAt)
        const isToday = dDate.getDate() === today.getDate() && 
               dDate.getMonth() === today.getMonth() && 
               dDate.getFullYear() === today.getFullYear()
        return isToday && d.category === 'DEPOSIT' && d.status === 'SUCCESS'
    }).reduce((acc, d) => acc + d.amount, 0)

    const stats = [
        {
            title: "Total Tabungan Siswa",
            value: `Rp ${ (totalBalance._sum.savingsBalance || 0).toLocaleString("id-ID")}`,
            icon: Wallet,
            color: "text-primary",
            bg: "bg-primary/5"
        },
        {
            title: "Setoran Hari Ini",
            value: `Rp ${totalDepositsToday.toLocaleString("id-ID")}`,
            icon: ArrowUpCircle,
            color: "text-emerald-600",
            bg: "bg-emerald-50"
        },
        {
            title: "Deposit Pending",
            value: pendingDepositsCount.toString(),
            icon: History,
            color: "text-amber-600",
            bg: "bg-amber-50"
        }
    ]

    return (
        <div className="space-y-8 max-w-[1600px] mx-auto animate-in fade-in duration-700">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-3">
                        <PiggyBank className="h-9 w-9 text-primary" />
                        Tabungan & Deposit Siswa
                    </h1>
                    <p className="text-sm text-muted-foreground mt-1 font-medium">
                        Kelola saldo tabungan dan verifikasi setoran siswa.
                    </p>
                </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {stats.map((stat, i) => (
                    <Card key={i} className="border-none shadow-sm rounded-[2rem] overflow-hidden bg-white">
                        <CardContent className="p-7">
                            <div className="flex items-center gap-5">
                                <div className={`p-4 rounded-2xl ${stat.bg} ${stat.color}`}>
                                    <stat.icon size={32} />
                                </div>
                                <div className="space-y-1">
                                    <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em]">{stat.title}</p>
                                    <h3 className="text-3xl font-black text-foreground">{stat.value}</h3>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            <DepositManager deposits={deposits} students={students} />
        </div>
    )
}
