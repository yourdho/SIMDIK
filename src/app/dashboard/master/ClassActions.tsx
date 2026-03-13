"use client"

import { useState } from "react"
import { deleteClass } from "./actions"
import { Button } from "@/components/ui/button"
import { Pencil, Trash2, MoreHorizontal } from "lucide-react"
import { toast } from "sonner"
import { getClassStats } from "./actions"
import { ClassForm } from "./ClassForm"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

interface ClassActionsProps {
    classItem: any
    schoolLevels: any[]
    majors: any[]
}

export function ClassActions({ classItem, schoolLevels, majors }: ClassActionsProps) {
    const [editOpen, setEditOpen] = useState(false)
    const [loading, setLoading] = useState(false)

    async function handleDelete() {
        setLoading(true)
        try {
            const stats = await getClassStats(classItem.id)
            
            let message = `Hapus kelas "${classItem.name}"?`
            if (stats.studentCount > 0 || stats.rombelCount > 0) {
                message = `HATI-HATI! Kelas "${classItem.name}" memiliki ${stats.rombelCount} rombel dan ${stats.studentCount} siswa.\n\n` +
                          `Menghapus kelas ini akan menghapus SEMUA rombel dan data terkait seluruh siswa tersebut (Akun, Nilai, Absensi, dan Keuangan) secara permanen.\n\n` +
                          `Apakah Anda yakin ingin melanjutkan?`
            }

            if (!confirm(message)) return

            const res = await deleteClass(classItem.id)
            if (res.success) {
                toast.success("Kelas dan seluruh data terkait berhasil dihapus")
            } else {
                toast.error(res.error || "Gagal menghapus kelas")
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

            <ClassForm
                mode="edit"
                initialData={classItem}
                schoolLevels={schoolLevels}
                majors={majors}
                startOpen={editOpen}
                onOpenChange={setEditOpen}
                trigger={<span className="hidden" />}
            />
        </>
    )
}
