"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { submitPayment } from "../actions"
import { useRouter } from "next/navigation"
import { Upload, CheckCircle } from "lucide-react"

export default function PaymentForm({ bill }: { bill: any }) {
    const router = useRouter()
    const [method, setMethod] = useState("TRANSFER")
    const [loading, setLoading] = useState(false)
    const [success, setSuccess] = useState(false)

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault()
        setLoading(true)

        const formData = new FormData(e.currentTarget)
        formData.append("method", method)

        const res = await submitPayment(bill.id, formData)

        if (res?.success) {
            setSuccess(true)
            setTimeout(() => {
                router.push("/dashboard/bills")
                router.refresh()
            }, 2000)
        }
        setLoading(false)
    }

    if (success) {
        return (
            <div className="flex flex-col items-center justify-center py-10 space-y-4">
                <CheckCircle className="h-16 w-16 text-green-500" />
                <h2 className="text-xl font-bold">Pembayaran Diterima!</h2>
                <p>Mohon tunggu verifikasi admin.</p>
            </div>
        )
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-4">
                <Label>Metode Pembayaran</Label>
                <RadioGroup defaultValue="TRANSFER" onValueChange={setMethod} className="grid grid-cols-2 gap-4">
                    <div>
                        <RadioGroupItem value="TRANSFER" id="transfer" className="peer sr-only" />
                        <Label
                            htmlFor="transfer"
                            className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary"
                        >
                            <Upload className="mb-3 h-6 w-6" />
                            Transfer Bank
                        </Label>
                    </div>
                    <div>
                        <RadioGroupItem value="QRIS" id="qris" className="peer sr-only" />
                        <Label
                            htmlFor="qris"
                            className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary"
                        >
                            <svg className="mb-3 h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                            </svg>
                            QRIS Scan
                        </Label>
                    </div>
                </RadioGroup>
            </div>

            {method === "TRANSFER" && (
                <div className="p-4 bg-gray-50 rounded border">
                    <p className="text-sm font-bold">Rekening Sekolah:</p>
                    <p className="text-lg font-mono mb-2">BCA 1234567890</p>
                    <p className="text-sm text-gray-500">A.n Yayasan Sekolah Hebat</p>
                </div>
            )}

            {method === "QRIS" && (
                <div className="flex justify-center p-4 bg-gray-50 rounded border">
                    {/* QRIS Placeholder */}
                    <div className="h-48 w-48 bg-white border flex items-center justify-center">
                        <span className="text-xs text-gray-400">QR CODE HERE</span>
                    </div>
                </div>
            )}

            <div className="space-y-2">
                <Label>Upload Bukti Pembayaran</Label>
                <Input name="proof" type="file" required />
            </div>

            <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Mengirim..." : "Kirim Bukti Pembayaran"}
            </Button>
        </form>
    )
}
