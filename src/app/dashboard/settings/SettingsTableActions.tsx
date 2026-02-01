"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { MoreHorizontal, Pencil, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { deleteSchoolLevel, deleteClass, deleteAcademicYear, deleteSemester, deleteRombel } from "../master/actions"

// Import Forms for Editing
import { ClassForm } from "../master/ClassForm"
import { AcademicYearForm } from "../master/AcademicYearForm"
import { SemesterForm } from "../master/SemesterForm"
import { RombelForm } from "../master/RombelForm"

interface SettingsTableActionsProps {
    id: string
    type: "schoolLevel" | "class" | "academicYear" | "semester" | "rombel"
    initialData?: any
    propArgs?: any // Extra args for forms like schoolLevels, majors
}

export function SettingsTableActions({ id, type, initialData, propArgs }: SettingsTableActionsProps) {
    const [open, setOpen] = useState(false)
    const [isLoading, setIsLoading] = useState(false)
    const [isEditOpen, setIsEditOpen] = useState(false)

    const handleDelete = async () => {
        if (!confirm("Apakah anda yakin ingin menghapus data ini? Aksi ini tidak dapat dibatalkan.")) return

        setIsLoading(true)
        let res
        try {
            switch (type) {
                case "schoolLevel": res = await deleteSchoolLevel(id); break;
                case "class": res = await deleteClass(id); break;
                case "academicYear": res = await deleteAcademicYear(id); break;
                case "semester": res = await deleteSemester(id); break;
                case "rombel": res = await deleteRombel(id); break;
            }

            if (res?.success) {
                toast.success("Data berhasil dihapus")
            } else {
                toast.error(res?.error || "Gagal menghapus data")
            }
        } catch (e) {
            toast.error("Terjadi kesalahan sistem")
        } finally {
            setIsLoading(false)
            setOpen(false)
        }
    }

    return (
        <>
            <DropdownMenu open={open} onOpenChange={setOpen}>
                <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full p-0">
                        <span className="sr-only">Open menu</span>
                        <MoreHorizontal className="h-4 w-4" />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                    {(type === "class" || type === "academicYear" || type === "semester" || type === "rombel") && (
                        <DropdownMenuItem onSelect={(e) => { e.preventDefault(); setIsEditOpen(true); setOpen(false); }}>
                            <Pencil className="mr-2 h-4 w-4" />
                            Edit
                        </DropdownMenuItem>
                    )}
                    {type !== "academicYear" && type !== "semester" && (
                        <DropdownMenuItem className="text-red-600 focus:text-red-600 focus:bg-red-50" onSelect={(e) => { e.preventDefault(); handleDelete(); }}>
                            <Trash2 className="mr-2 h-4 w-4" />
                            Hapus
                        </DropdownMenuItem>
                    )}
                </DropdownMenuContent>
            </DropdownMenu>

            {/* Edit Dialogs */}
            {isEditOpen && type === "class" && (
                <ClassForm
                    mode="edit"
                    initialData={initialData}
                    schoolLevels={propArgs?.schoolLevels || []}
                    majors={propArgs?.majors || []}
                    startOpen={true}
                    onSuccess={() => setIsEditOpen(false)}
                    onOpenChange={(val) => !val && setIsEditOpen(false)}
                    trigger={<span className="hidden"></span>}
                />
            )}

            {isEditOpen && type === "academicYear" && (
                <AcademicYearForm
                    mode="edit"
                    initialData={initialData}
                    startOpen={true}
                    onSuccess={() => setIsEditOpen(false)}
                    onOpenChange={(val) => !val && setIsEditOpen(false)}
                    trigger={<span className="hidden"></span>}
                />
            )}

            {isEditOpen && type === "semester" && (
                <SemesterForm
                    mode="edit"
                    initialData={initialData}
                    academicYears={propArgs?.academicYears || []}
                    startOpen={true}
                    onSuccess={() => setIsEditOpen(false)}
                    onOpenChange={(val) => !val && setIsEditOpen(false)}
                    trigger={<span className="hidden"></span>}
                />
            )}

            {isEditOpen && type === "rombel" && (
                <RombelForm
                    mode="edit"
                    initialData={initialData}
                    classes={propArgs?.classes || []}
                    semesters={propArgs?.semesters || []}
                    teachers={propArgs?.teachers || []}
                    majors={propArgs?.majors || []}
                    startOpen={true}
                    onSuccess={() => setIsEditOpen(false)}
                    onOpenChange={(val) => !val && setIsEditOpen(false)}
                    trigger={<span className="hidden"></span>}
                />
            )}
        </>
    )
}
