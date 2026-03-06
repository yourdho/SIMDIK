"use client"

import { useState } from "react"
import { deleteRombel } from "./actions"
import { Button } from "@/components/ui/button"
import { Pencil, Trash2, MoreHorizontal } from "lucide-react"
import { toast } from "sonner"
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
        if (!confirm(`Hapus rombel "${rombel.name}"?`)) return

        setLoading(true)
        try {
            const res = await deleteRombel(rombel.id)
            if (res.success) {
                toast.success("Rombel berhasil dihapus")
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
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="rounded-full">
                        <MoreHorizontal size={18} />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="rounded-xl p-2 w-40">
                    <DropdownMenuItem
                        onClick={() => setEditOpen(true)}
                        className="rounded-lg gap-2 cursor-pointer py-2"
                    >
                        <Pencil size={14} className="text-indigo-500" />
                        <span>Edit</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                        onClick={handleDelete}
                        disabled={loading}
                        className="rounded-lg gap-2 cursor-pointer py-2 text-red-600 focus:text-red-700 focus:bg-red-50"
                    >
                        <Trash2 size={14} />
                        <span>Hapus</span>
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>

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
