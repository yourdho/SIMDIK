"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { PurchaseForm } from "./PurchaseForm"
import { PurchaseHistoryTable } from "./PurchaseHistoryTable"
import { Plus, ArrowLeft, History, Store, Truck } from "lucide-react"

interface PurchaseSectionProps {
    products: any[]
    suppliers: any[]
    purchases: any[]
}

export function PurchaseSection({ products, suppliers, purchases }: PurchaseSectionProps) {
    const [isCreating, setIsCreating] = useState(false)
    const [editingPurchase, setEditingPurchase] = useState<any>(null)

    const handleFormClose = () => {
        setIsCreating(false)
        setEditingPurchase(null)
    }

    const showForm = isCreating || !!editingPurchase

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-xl font-bold flex items-center gap-2">
                        {showForm ? (
                            <>
                                <Truck className="text-primary" /> {editingPurchase ? "Edit Data Pembelian" : "Input Stok Masuk"}
                            </>
                        ) : (
                            <>
                                <History className="text-primary" /> Riwayat Pembelian & Stok Masuk
                            </>
                        )}
                    </h2>
                    <p className="text-sm text-muted-foreground mt-1">
                        {showForm
                            ? (editingPurchase ? "Ubah data detail transaksi pembelian barang" : "Formulir transaksi pembelian barang dari supplier")
                            : "Daftar riwayat transaksi pembelian dan status hutang supplier"}
                    </p>
                </div>
                <div>
                    {showForm ? (
                        <Button
                            variant="outline"
                            onClick={handleFormClose}
                            className="gap-2 rounded-xl border-primary/20 text-primary hover:bg-primary/5"
                        >
                            <ArrowLeft size={16} /> Kembali ke Riwayat
                        </Button>
                    ) : (
                        <Button
                            onClick={() => setIsCreating(true)}
                            className="gap-2 bg-primary hover:bg-primary/90 rounded-xl px-6 shadow-md shadow-primary/20"
                        >
                            <Plus size={16} /> Transaksi Baru
                        </Button>
                    )}
                </div>
            </div>

            <div className="mt-6">
                {showForm ? (
                    <div className="animate-in slide-in-from-right-4 duration-300">
                        <PurchaseForm 
                            products={products} 
                            suppliers={suppliers} 
                            purchase={editingPurchase}
                            onSuccess={handleFormClose}
                            onCancel={handleFormClose}
                        />
                    </div>
                ) : (
                    <Card className="border-none shadow-sm rounded-3xl overflow-hidden bg-white animate-in slide-in-from-left-4 duration-300">
                        <div className="p-0">
                            <PurchaseHistoryTable 
                                purchases={purchases} 
                                products={products} 
                                suppliers={suppliers} 
                                onEdit={(p) => setEditingPurchase(p)}
                                hidePayment={true}
                            />
                        </div>
                    </Card>
                )}
            </div>
        </div>
    )
}
