import { Card } from "@/components/ui/card"
import { getPurchaseHistory } from "../../sales/history-actions"
import { getProducts } from "../../sales/actions"
import { getSuppliers } from "../../sales/purchase-actions"
import { PurchaseHistoryTable } from "../../sales/PurchaseHistoryTable"
import { History, CircleDollarSign } from "lucide-react"

interface DebtPaymentPageProps {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

export default async function DebtPaymentPage({
    searchParams
}: DebtPaymentPageProps) {
    const params = await searchParams
    const search = typeof params.search === 'string' ? params.search : undefined
    const page = typeof params.page === 'string' ? parseInt(params.page) : 1

    const [purchasesRes, products, suppliersRes] = await Promise.all([
        getPurchaseHistory({ page, search }),
        getProducts(),
        getSuppliers()
    ])

    const purchases = (purchasesRes.success ? purchasesRes.purchases : [])
        .filter((p: any) => p.status !== 'PAID')
    const suppliers = suppliersRes.success ? suppliersRes.suppliers : []

    return (
        <div className="space-y-8 max-w-[1600px] mx-auto animate-in fade-in duration-500">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
                        <CircleDollarSign className="text-primary h-8 w-8" />
                        Pembayaran Hutang Supplier
                    </h1>
                    <p className="text-sm text-muted-foreground mt-1 font-medium">
                        Kelola pelunasan hutang pembelian barang ke supplier / vendor.
                    </p>
                </div>
            </div>

            <Card className="border-none shadow-sm rounded-3xl overflow-hidden bg-white">
                <div className="p-0">
                    <PurchaseHistoryTable 
                        purchases={purchases} 
                        products={products} 
                        suppliers={suppliers}
                    />
                </div>
            </Card>
        </div>
    )
}
