"use client"

import { useState } from "react"
import { toggleSemesterStatus } from "./actions"
import { Switch } from "@/components/ui/switch"
import { toast } from "sonner"
import { Loader2 } from "lucide-react"

export function SemesterStatusToggle({ id, isActive }: { id: string, isActive: boolean }) {
    const [loading, setLoading] = useState(false)

    async function handleToggle() {
        setLoading(true)
        try {
            const res = await toggleSemesterStatus(id)
            if (res.success) {
                toast.success("Status semester diperbarui")
            } else {
                toast.error(res.error || "Gagal mengubah status")
            }
        } catch (error) {
            toast.error("Kesalahan sistem")
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="flex items-center justify-end gap-2">
            {loading && <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />}
            <Switch
                disabled={loading}
                checked={isActive}
                onCheckedChange={handleToggle}
            />
        </div>
    )
}
