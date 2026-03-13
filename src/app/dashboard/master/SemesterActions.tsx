"use client"

import { useState } from "react"
import { deleteSemester } from "./actions"
import { Button } from "@/components/ui/button"
import { Pencil, Trash2, MoreHorizontal } from "lucide-react"
import { toast } from "sonner"
import { getSemesterStats } from "./actions"
import { SemesterForm } from "./SemesterForm"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

interface SemesterActionsProps {
    semester: any
    academicYears: any[]
}

export function SemesterActions({ semester, academicYears }: SemesterActionsProps) {
    const [editOpen, setEditOpen] = useState(false)
    const [loading, setLoading] = useState(false)

    async function handleDelete() {
        setLoading(true)
        try {
            const stats = await getSemesterStats(semester.id)
            
            let message = `Hapus semester "${semester.name}"?`
            if (stats.studentCount > 0 || stats.rombelCount > 0 || stats.billCount > 0) {
                message = `HATI-HATI! Semester "${semester.name}" memiliki ${stats.rombelCount} rombel, ${stats.studentCount} siswa, dan ${stats.billCount} tagihan.\n\n` +
                          `Menghapus semester ini akan menghapus SELURUH rombel dan data siswa terkait tersebut secara permanen.\n\n` +
                          `Apakah Anda yakin ingin melanjutkan?`
            }

            if (!confirm(message)) return

            const res = await deleteSemester(semester.id)
            if (res.success) {
                toast.success("Semester dan seluruh data terkait berhasil dihapus")
            } else {
                toast.error(res.error || "Gagal menghapus semester")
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

            <SemesterForm
                mode="edit"
                initialData={semester}
                academicYears={academicYears}
                startOpen={editOpen}
                onOpenChange={setEditOpen}
                trigger={<span className="hidden" />}
            />
        </>
    )
}
