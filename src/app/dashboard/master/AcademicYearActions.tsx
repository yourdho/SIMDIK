"use client"

import { useState } from "react"
import { deleteAcademicYear } from "./actions"
import { Button } from "@/components/ui/button"
import { Pencil, Trash2, MoreHorizontal } from "lucide-react"
import { toast } from "sonner"
import { getAcademicYearStats } from "./actions"
import { AcademicYearForm } from "./AcademicYearForm"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

interface AcademicYearActionsProps {
    year: any
}

export function AcademicYearActions({ year }: AcademicYearActionsProps) {
    const [editOpen, setEditOpen] = useState(false)
    const [loading, setLoading] = useState(false)

    async function handleDelete() {
        setLoading(true)
        try {
            const stats = await getAcademicYearStats(year.id)
            
            let message = `Hapus tahun ajaran "${year.name}"?`
            if (stats.studentCount > 0 || stats.rombelCount > 0 || stats.semesterCount > 0) {
                message = `HATI-HATI! Tahun ajaran "${year.name}" memiliki ${stats.semesterCount} semester, ${stats.rombelCount} rombel, dan ${stats.studentCount} siswa.\n\n` +
                          `Menghapus tahun ajaran ini akan menghapus SELURUH data terkait tersebut secara permanen.\n\n` +
                          `Apakah Anda yakin ingin melanjutkan?`
            }

            if (!confirm(message)) return

            const res = await deleteAcademicYear(year.id)
            if (res.success) {
                toast.success("Tahun ajaran dan seluruh data terkait berhasil dihapus")
            } else {
                toast.error(res.error || "Gagal menghapus tahun ajaran")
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

            <AcademicYearForm
                mode="edit"
                initialData={year}
                startOpen={editOpen}
                onOpenChange={setEditOpen}
                trigger={<span className="hidden" />}
            />
        </>
    )
}
