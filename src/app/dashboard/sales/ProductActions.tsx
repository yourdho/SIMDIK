"use client"

import { useState } from "react"
import { Pencil, Trash } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ProductForm } from "./ProductForm"
import { deleteProduct } from "./actions"
import { toast } from "sonner"
import { useRouter } from "next/navigation"

export function ProductActions({ product }: { product: any }) {
    const router = useRouter()
    const [editOpen, setEditOpen] = useState(false)

    async function handleDelete() {
        if (!confirm("Yakin ingin menghapus produk ini?")) return
        const res = await deleteProduct(product.id)
        if (res.success) {
            toast.success("Produk dihapus")
            router.refresh()
        } else {
            toast.error(res.error)
        }
    }

    return (
        <>
            <div className="flex items-center justify-end gap-2">
                <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                    onClick={() => setEditOpen(true)}
                    title="Edit Data"
                >
                    <Pencil size={16} />
                </Button>
                <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
                    onClick={handleDelete}
                    title="Hapus Data"
                >
                    <Trash size={16} />
                </Button>
            </div>

            <ProductForm
                product={product}
                open={editOpen}
                onOpenChange={setEditOpen}
                onSuccess={() => router.refresh()}
            />
        </>
    )
}
