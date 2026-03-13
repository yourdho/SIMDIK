"use client"

import { useState } from "react"
import { deleteSchoolLevel } from "./actions"
import { Button } from "@/components/ui/button"
import { Pencil, Trash2, MoreHorizontal } from "lucide-react"
import { toast } from "sonner"
import { getSchoolLevelStats } from "./actions"
import { SchoolLevelForm } from "./SchoolLevelForm"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

interface SchoolLevelActionsProps {
    level: any
}

export function SchoolLevelActions({ level }: SchoolLevelActionsProps) {
    const [editOpen, setEditOpen] = useState(false)
    const [loading, setLoading] = useState(false)

    async function handleDelete() {
        setLoading(true)
        try {
            const stats = await getSchoolLevelStats(level.id)
            
            let message = `Hapus tingkatan "${level.name}"?`
            if (stats.studentCount > 0 || stats.rombelCount > 0 || stats.classCount > 0) {
                message = `HATI-HATI! Tingkatan "${level.name}" memiliki ${stats.classCount} kelas, ${stats.rombelCount} rombel, dan ${stats.studentCount} siswa.\n\n` +
                          `Menghapus tingkatan ini akan menghapus SELURUH data terkait tersebut secara permanen.\n\n` +
                          `Apakah Anda yakin ingin melanjutkan?`
            }

            if (!confirm(message)) return

            const res = await deleteSchoolLevel(level.id)
            if (res.success) {
                toast.success("Tingkatan dan seluruh data terkait berhasil dihapus")
            } else {
                toast.error(res.error || "Gagal menghapus tingkatan")
            }
        } catch (error) {
            toast.error("Terjadi kesalahan sistem")
        } finally {
            setLoading(false)
        }
    }

    return (
        <>
            <div className="flex items-center justify-end gap-2">
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setEditOpen(true)}
                    className="h-8 w-8 rounded-full text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50"
                >
                    <Pencil size={16} />
                </Button>
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleDelete}
                    disabled={loading}
                    className="h-8 w-8 rounded-full text-red-600 hover:text-red-700 hover:bg-red-50"
                >
                    <Trash2 size={16} />
                </Button>
            </div>

            <SchoolLevelForm
                mode="edit"
                initialData={level}
                startOpen={editOpen}
                onOpenChange={setEditOpen}
                trigger={<span className="hidden" />}
            />
        </>
    )
}
