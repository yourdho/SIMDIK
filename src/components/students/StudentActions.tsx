"use client"

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import {
    MoreHorizontal,
    Eye,
    Pencil,
    Trash2,
    Printer,
    UserCheck,
    UserX,
    FileText,
    KeyRound,
    Loader2
} from "lucide-react"
import Link from "next/link"
import { useTransition } from "react"
import { deleteStudent, resetStudentPassword, resetStudentDevice } from "@/app/dashboard/students/actions"
import { toast } from "sonner"
import { StudentForm } from "./StudentForm"

interface StudentActionsProps {
    student: any
    rombels: any[]
    academicYears: any[]
}

export function StudentActions({ student, rombels, academicYears }: StudentActionsProps) {
    const [isPending, startTransition] = useTransition()

    const handleDelete = () => {
        if (!confirm(`Apakah Anda yakin ingin menghapus data siswa ${student.name}?`)) return

        startTransition(async () => {
            const result = await deleteStudent(student.id)
            if (result.success) {
                toast.success("Data siswa berhasil dihapus")
            } else {
                toast.error(result.error || "Gagal menghapus data")
            }
        })
    }

    const handleResetPassword = () => {
        if (!confirm(`Reset password untuk ${student.name} menjadi 'password123'?`)) return

        startTransition(async () => {
            const result = await resetStudentPassword(student.id)
            if (result.success) {
                toast.success("Password berhasil direset")
            } else {
                toast.error(result.error || "Gagal mereset password")
            }
        })
    }

    const handleResetDevice = () => {
        if (!confirm(`Logout paksa dan hapus pengikatan perangkat untuk ${student.name}? Siswa bisa login di perangkat baru setelah ini.`)) return

        startTransition(async () => {
            const result = await resetStudentDevice(student.id)
            if (result.success) {
                toast.success("Berhasil melakukan logout paksa & reset HWID")
            } else {
                toast.error(result.error || "Gagal mereset perangkat")
            }
        })
    }

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8 rounded-xl hover:bg-primary/10 hover:text-primary focus-visible:ring-0 focus-visible:ring-offset-0">
                    {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <MoreHorizontal className="h-4 w-4" />}
                    <span className="sr-only">Open menu</span>
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52 rounded-2xl p-2 shadow-xl border-primary/5 bg-white/95 backdrop-blur-sm">
                <DropdownMenuLabel className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] px-3 py-2">
                    Kontrol Siswa
                </DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-primary/5" />

                <DropdownMenuItem asChild className="rounded-xl cursor-pointer p-0 focus:bg-transparent">
                    <Link
                        href={`/dashboard/students/${student.id}`}
                        className="flex items-center gap-3 py-2.5 px-3 hover:bg-primary/5 transition-colors group w-full rounded-xl"
                    >
                        <Eye className="h-4 w-4 text-blue-500 group-hover:scale-110 transition-transform" />
                        <span className="text-sm font-bold">Lihat Detail</span>
                    </Link>
                </DropdownMenuItem>

                <StudentForm rombels={rombels} academicYears={academicYears} student={student}>
                    <div className="flex items-center rounded-xl cursor-pointer gap-3 py-2.5 px-3 hover:bg-primary/5 transition-colors group w-full outline-none">
                        <Pencil className="h-4 w-4 text-amber-500 group-hover:scale-110 transition-transform" />
                        <span className="text-sm font-bold">Edit Profil</span>
                    </div>
                </StudentForm>

                <DropdownMenuItem className="rounded-xl cursor-pointer gap-3 py-2.5 px-3 focus:bg-primary/5 transition-colors group">
                    <FileText className="h-4 w-4 text-indigo-500 group-hover:scale-110 transition-transform" />
                    <span className="text-sm font-bold">Catatan Siswa</span>
                </DropdownMenuItem>

                <DropdownMenuSeparator className="bg-primary/5" />

                <DropdownMenuItem
                    onClick={handleResetPassword}
                    className="rounded-xl cursor-pointer gap-3 py-2.5 px-3 focus:bg-primary/5 transition-colors group"
                >
                    <KeyRound className="h-4 w-4 text-emerald-500 group-hover:scale-110 transition-transform" />
                    <span className="text-sm font-bold">Reset Password</span>
                </DropdownMenuItem>

                <DropdownMenuItem
                    onClick={handleResetDevice}
                    className="rounded-xl cursor-pointer gap-3 py-2.5 px-3 focus:bg-primary/5 transition-colors group"
                >
                    <UserX className="h-4 w-4 text-orange-500 group-hover:scale-110 transition-transform" />
                    <span className="text-sm font-bold">Logout Paksa (HWID)</span>
                </DropdownMenuItem>

                <DropdownMenuItem className="rounded-xl cursor-pointer gap-3 py-2.5 px-3 focus:bg-primary/5 transition-colors group">
                    <Printer className="h-4 w-4 text-slate-500 group-hover:scale-110 transition-transform" />
                    <span className="text-sm font-bold">Cetak Kartu</span>
                </DropdownMenuItem>

                <DropdownMenuSeparator className="bg-primary/5" />

                <DropdownMenuItem
                    onClick={handleDelete}
                    className="rounded-xl cursor-pointer gap-3 py-2.5 px-3 text-red-500 focus:text-red-600 focus:bg-red-50 transition-colors group"
                >
                    <Trash2 className="h-4 w-4 group-hover:scale-110 transition-transform" />
                    <span className="text-sm font-black">Hapus Permanen</span>
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
