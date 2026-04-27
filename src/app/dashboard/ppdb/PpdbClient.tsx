"use client"

import { useState } from "react"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
    DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { 
    MoreVertical, 
    UserCheck, 
    UserX, 
    Trash2, 
    GraduationCap, 
    Phone, 
    School,
    Clock
} from "lucide-react"
import { updateRegistrationStatus, deleteRegistration } from "./actions"
import { toast } from "sonner"
import { RegistrationForm } from "./RegistrationForm"
import { GraduateModal } from "./GraduateModal"
import { VerificationModal } from "./VerificationModal"

interface PpdbClientProps {
    initialData: any[]
    rombels: any[]
    academicYears: any[]
}

export default function PpdbClient({ initialData, rombels, academicYears }: PpdbClientProps) {
    const [data, setData] = useState(initialData)
    const [selectedReg, setSelectedReg] = useState<any>(null)
    const [graduateModalOpen, setGraduateModalOpen] = useState(false)
    const [verificationModalOpen, setVerificationModalOpen] = useState(false)

    async function handleStatusChange(id: string, status: string) {
        const res = await updateRegistrationStatus(id, status)
        if (res.success) {
            toast.success(`Status berhasil diubah ke ${status}`)
        } else {
            toast.error(res.error)
        }
    }

    async function handleDelete(id: string) {
        if (!confirm("Apakah Anda yakin ingin menghapus data ini?")) return
        const res = await deleteRegistration(id)
        if (res.success) {
            toast.success("Data berhasil dihapus")
        } else {
            toast.error(res.error)
        }
    }

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'PENDING': return <Badge variant="outline" className="bg-amber-50 text-amber-600 border-amber-200">Pending</Badge>
            case 'VERIFIED': return <Badge variant="outline" className="bg-blue-50 text-blue-600 border-blue-200">Terverifikasi</Badge>
            case 'ACCEPTED': return <Badge variant="outline" className="bg-emerald-50 text-emerald-600 border-emerald-200">Diterima</Badge>
            case 'REJECTED': return <Badge variant="outline" className="bg-rose-50 text-rose-600 border-rose-200">Ditolak</Badge>
            default: return <Badge variant="outline">{status}</Badge>
        }
    }

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div className="flex items-center gap-4">
                    <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center border border-primary/20">
                        <Clock className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                        <h2 className="text-xl font-black">Manajemen Pendaftar</h2>
                        <p className="text-sm text-slate-500">Total {initialData.length} calon siswa terdaftar</p>
                    </div>
                </div>
                <RegistrationForm />
            </div>

            <div className="bg-white rounded-[2rem] shadow-xl shadow-slate-200/50 border border-slate-200/60 overflow-hidden">
                <Table>
                    <TableHeader className="bg-slate-50">
                        <TableRow>
                            <TableHead className="font-bold py-4">Pendaftar</TableHead>
                            <TableHead className="font-bold">Kontak</TableHead>
                            <TableHead className="font-bold">Sekolah Asal</TableHead>
                            <TableHead className="font-bold">Berkas</TableHead>
                            <TableHead className="font-bold">Status</TableHead>
                            <TableHead className="text-right font-bold">Aksi</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {initialData.map((reg) => (
                            <TableRow key={reg.id} className="group hover:bg-slate-50/50 transition-colors">
                                <TableCell className="py-4">
                                    <div className="flex flex-col">
                                        <span className="font-bold text-slate-900">{reg.name}</span>
                                        <span className="text-xs font-mono text-slate-400">{reg.registrationNumber}</span>
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <div className="flex items-center gap-2 text-sm text-slate-600">
                                        <Phone className="h-3 w-3 opacity-40" />
                                        {reg.phone || reg.parentPhone || "-"}
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <div className="flex items-center gap-2 text-sm text-slate-600">
                                        <School className="h-3 w-3 opacity-40" />
                                        {reg.previousSchool || "-"}
                                    </div>
                                </TableCell>
                                <TableCell>
                                    {(() => {
                                        const docs = reg.docs || {}
                                        const count = [docs.kkUrl, docs.birthCertificateUrl, docs.diplomaUrl].filter(Boolean).length
                                        return (
                                            <div className="flex items-center gap-1.5">
                                                <div className={`h-2 w-2 rounded-full ${count === 3 ? 'bg-emerald-500' : count > 0 ? 'bg-amber-400' : 'bg-slate-200'}`} />
                                                <span className={`text-xs font-bold ${count === 3 ? 'text-emerald-600' : count > 0 ? 'text-amber-600' : 'text-slate-400'}`}>
                                                    {count}/3 wajib
                                                </span>
                                            </div>
                                        )
                                    })()}
                                </TableCell>
                                <TableCell>
                                    {getStatusBadge(reg.status)}
                                </TableCell>
                                <TableCell className="text-right">
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" size="icon" className="rounded-xl">
                                                <MoreVertical className="h-4 w-4" />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end" className="rounded-2xl p-2 w-56">
                                            <DropdownMenuItem 
                                                onClick={() => {
                                                    setSelectedReg(reg)
                                                    setVerificationModalOpen(true)
                                                }}
                                                className="rounded-xl gap-2 cursor-pointer text-blue-600 font-bold"
                                            >
                                                <UserCheck className="h-4 w-4" />
                                                Lihat & Verifikasi Berkas
                                            </DropdownMenuItem>
                                            
                                            <DropdownMenuItem 
                                                onClick={() => {
                                                    setSelectedReg(reg)
                                                    setGraduateModalOpen(true)
                                                }}
                                                className="rounded-xl gap-2 cursor-pointer font-bold text-emerald-600"
                                            >
                                                <GraduationCap className="h-4 w-4" />
                                                Terima Sebagai Siswa
                                            </DropdownMenuItem>

                                            <DropdownMenuItem 
                                                onClick={() => handleStatusChange(reg.id, 'REJECTED')}
                                                className="rounded-xl gap-2 cursor-pointer text-rose-500"
                                            >
                                                <UserX className="h-4 w-4" />
                                                Tolak Pendaftaran
                                            </DropdownMenuItem>

                                            <DropdownMenuSeparator />
                                            
                                            <DropdownMenuItem 
                                                onClick={() => handleDelete(reg.id)}
                                                className="rounded-xl gap-2 cursor-pointer text-slate-400"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                                Hapus Data
                                            </DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </TableCell>
                            </TableRow>
                        ))}
                        {initialData.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={5} className="text-center py-20 text-slate-400 italic">
                                    Belum ada data pendaftar.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>

            <GraduateModal 
                registration={selectedReg}
                rombels={rombels}
                academicYears={academicYears}
                open={graduateModalOpen}
                onOpenChange={setGraduateModalOpen}
            />

            <VerificationModal
                registration={selectedReg}
                open={verificationModalOpen}
                onOpenChange={setVerificationModalOpen}
            />
        </div>
    )
}
