import { getBill } from "../actions"
import PaymentForm from "./PaymentForm"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

export default async function PaymentPage({ params }: { params: Promise<{ billId: string }> }) {
    const { billId } = await params
    const bill = await getBill(billId)

    if (!bill) return <div>Tagihan tidak ditemukan</div>

    return (
        <div className="max-w-xl mx-auto py-10">
            <Card>
                <CardHeader>
                    <div className="flex justify-between items-start">
                        <div>
                            <CardTitle>Pembayaran Tagihan</CardTitle>
                            <CardDescription>{bill.title}</CardDescription>
                        </div>
                        <Badge variant="outline">{bill.status}</Badge>
                    </div>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="flex justify-between text-lg font-bold">
                        <span>Total Tagihan</span>
                        <span>Rp {bill.amount.toLocaleString("id-ID")}</span>
                    </div>

                    <PaymentForm bill={bill} />
                </CardContent>
            </Card>
        </div>
    )
}
