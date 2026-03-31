"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { toast } from "sonner"
import { processBulkPayment } from "./bulk-actions"
import { Wallet } from "lucide-react"

export function BulkPayDialog({ student, totalRemaining, schoolProfile }: { student: any, totalRemaining: number, schoolProfile: any }) {
    const [open, setOpen] = useState(false)
    const [amount, setAmount] = useState<string>("")
    const [method, setMethod] = useState("CASH")
    const [loading, setLoading] = useState(false)

    const handlePayment = async () => {
        const numAmount = parseFloat(amount)
        if (!amount || isNaN(numAmount) || numAmount <= 0) {
            toast.error("Masukkan nominal yang valid")
            return
        }

        setLoading(true)
        try {
            const result = await processBulkPayment({
                studentId: student.id,
                amount: numAmount,
                paymentMethod: method
            })

            if (result.success) {
                toast.success(`Berhasil! ${result.paidBillsCount} tagihan dibayar.`, {
                    description: result.savingsDeposit > 0 ? `Rp ${result.savingsDeposit.toLocaleString('id-ID')} masuk ke dompet siswa.` : undefined
                })
                setOpen(false)
                setAmount("")
            }
        } catch (error) {
            toast.error("Gagal memproses pembayaran")
            console.error(error)
        } finally {
            setLoading(false)
        }
    }

    const estimatedSavings = (parseFloat(amount) || 0) - totalRemaining
    const showSavings = estimatedSavings > 0

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button size="sm" className="h-8 gap-2 bg-emerald-600 hover:bg-emerald-700">
                    <Wallet className="h-3.5 w-3.5" />
                    Bayar
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Pembayaran Tagihan</DialogTitle>
                    <DialogDescription>
                        Proses pembayaran untuk {student.name} ({student.nis})
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="p-4 bg-muted/50 rounded-xl space-y-2">
                        <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Sisa Tagihan</span>
                            <span className="font-bold text-red-600">Rp {totalRemaining.toLocaleString('id-ID')}</span>
                        </div>
                    </div>

                    <div className="grid gap-2">
                        <Label>Metode Pembayaran</Label>
                        <Select value={method} onValueChange={setMethod}>
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {schoolProfile?.enableCash && <SelectItem value="CASH">Tunai (Cash)</SelectItem>}
                                {schoolProfile?.enableBankTransfer && <SelectItem value="TRANSFER">Transfer Bank</SelectItem>}
                                {schoolProfile?.enableMidtrans && <SelectItem value="QRIS">QRIS / Online</SelectItem>}
                                {schoolProfile?.enableSavings && <SelectItem value="DEPOSIT">Saldo Dompet Siswa</SelectItem>}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="grid gap-2">
                        <Label>Nominal Pembayaran</Label>
                        <Input
                            type="number"
                            placeholder="0"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            className="text-lg font-bold"
                        />
                        {showSavings && (
                            <p className="text-xs text-emerald-600 font-medium">
                                + Rp {estimatedSavings.toLocaleString('id-ID')} akan masuk ke Dompet Siswa
                            </p>
                        )}
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="ghost" onClick={() => setOpen(false)}>Batal</Button>
                    <Button onClick={handlePayment} disabled={loading} className="bg-emerald-600 hover:bg-emerald-700">
                        {loading ? "Memproses..." : "Proses Pembayaran"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
