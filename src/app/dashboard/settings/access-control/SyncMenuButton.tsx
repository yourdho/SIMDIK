"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { RefreshCw, Check } from "lucide-react"
import { initMenuPermissions } from "./actions"
import { toast } from "sonner"
import { useRouter } from "next/navigation"

export function SyncMenuButton() {
    const [loading, setLoading] = useState(false)
    const router = useRouter()

    async function handleSync() {
        setLoading(true)
        try {
            const result = await initMenuPermissions()
            if (result.success) {
                toast.success("Menu Permissions berhasil diinisialisasi")
                router.refresh()
            } else {
                toast.error(result.error || "Gagal sinkronisasi")
            }
        } catch (error) {
            toast.error("Terjadi kesalahan sistem")
        } finally {
            setLoading(false)
        }
    }

    return (
        <Button 
            variant="outline" 
            size="sm" 
            onClick={handleSync} 
            disabled={loading}
            className="rounded-xl font-bold border-primary/20 text-primary hover:bg-primary/5 h-11 px-6 shadow-sm flex items-center gap-2"
        >
            {loading ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
            ) : (
                <RefreshCw className="h-4 w-4" />
            )}
            Synchronize Menu Permissions
        </Button>
    )
}
