"use client"

import { useState } from "react"
import { deleteRombel } from "./actions"
import { Button } from "@/components/ui/button"
import { Pencil, Trash2, MoreHorizontal } from "lucide-react"
import { toast } from "sonner"
import { getRombelStats } from "./actions"
import { RombelForm } from "./RombelForm"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

interface RombelActionsProps {
    rombel: any
    classes: any[]
    semesters: any[]
    teachers: any[]
    majors: any[]
}

export function RombelActions({ rombel, classes, semesters, teachers, majors }: RombelActionsProps) {
    const [editOpen, setEditOpen] = useState(false)
    const [loading, setLoading] = useState(false)

    async function handleDelete() {
        setLoading(true)
        try {
            const stats = await getRombelStats(rombel.id)
            
            let message = `Hapus rombel "${rombel.name}"?`
            if (stats.studentCount > 0) {
                message = `HATI-HATI! Rombel "${rombel.name}" memiliki ${stats.studentCount} siswa.\n\n` +
                          `Menghapus rombel ini akan menghapus SEMUA data terkait siswa tersebut (Akun, Nilai, Absensi, dan Keuangan) secara permanen.\n\n` +
                          `Apakah Anda yakin ingin melanjutkan?`
            }

            if (!confirm(message)) return

            const res = await deleteRombel(rombel.id)
            if (res.success) {
                toast.success("Rombel dan seluruh data terkait berhasil dihapus")
            } else {
                toast.error(res.error || "Gagal menghapus rombel")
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

            <RombelForm
                mode="edit"
                initialData={rombel}
                classes={classes}
                semesters={semesters}
                teachers={teachers}
                majors={majors}
                startOpen={editOpen}
                onOpenChange={setEditOpen}
            />
        </>
    )
}
