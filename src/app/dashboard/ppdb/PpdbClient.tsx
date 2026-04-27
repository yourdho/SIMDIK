"use client"

import { useState, useMemo } from "react"
import {
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem,
    DropdownMenuTrigger, DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
    MoreVertical, UserCheck, UserX, Trash2, GraduationCap,
    Phone, School, Clock, Search, X, Users, ClipboardList, UserPlus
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
    schoolLevels: any[]
    majors: any[]
}

export default function PpdbClient({ initialData, rombels, academicYears, schoolLevels, majors }: PpdbClientProps) {
    const [selectedReg, setSelectedReg] = useState<any>(null)
    const [graduateModalOpen, setGraduateModalOpen] = useState(false)
    const [verificationModalOpen, setVerificationModalOpen] = useState(false)

    // Filters
    const [search, setSearch] = useState("")
    const [filterSchool, setFilterSchool] = useState("ALL")
    const [filterLevel, setFilterLevel] = useState("ALL")
    const [filterMajor, setFilterMajor] = useState("ALL")
    const [filterStatus, setFilterStatus] = useState("ALL")

    async function handleStatusChange(id: string, status: string) {
        const res = await updateRegistrationStatus(id, status)
        if (res.success) toast.success(`Status berhasil diubah ke ${status}`)
        else toast.error(res.error)
    }

    async function handleDelete(id: string) {
        if (!confirm("Apakah Anda yakin ingin menghapus data ini?")) return
        const res = await deleteRegistration(id)
        if (res.success) toast.success("Data berhasil dihapus")
        else toast.error(res.error)
    }

    // Unique school origins for filter dropdown
    const uniqueSchools = useMemo(() => {
        const schools = initialData.map(r => r.previousSchool).filter(Boolean)
        return [...new Set(schools)].sort()
    }, [initialData])

    // Filtered data
    const filtered = useMemo(() => {
        return initialData.filter(reg => {
            const q = search.toLowerCase()
            const matchSearch = !search ||
                reg.name?.toLowerCase().includes(q) ||
                reg.registrationNumber?.toLowerCase().includes(q)
            const matchSchool = filterSchool === "ALL" || reg.previousSchool === filterSchool
            const matchLevel = filterLevel === "ALL" || reg.schoolLevelId === filterLevel
            const matchMajor = filterMajor === "ALL" || reg.majorChoiceId === filterMajor
            const matchStatus = filterStatus === "ALL" || reg.status === filterStatus
            return matchSearch && matchSchool && matchLevel && matchMajor && matchStatus
        })
    }, [initialData, search, filterSchool, filterLevel, filterMajor, filterStatus])

    const hasFilter = search || filterSchool !== "ALL" || filterLevel !== "ALL" || filterMajor !== "ALL" || filterStatus !== "ALL"

    function clearFilters() {
        setSearch("")
        setFilterSchool("ALL")
        setFilterLevel("ALL")
        setFilterMajor("ALL")
        setFilterStatus("ALL")
    }

    // Compact stats derived from filtered data
    const stats = useMemo(() => ({
        total: initialData.length,
        pending: initialData.filter(r => r.status === 'PENDING').length,
        verified: initialData.filter(r => r.status === 'VERIFIED').length,
        accepted: initialData.filter(r => r.status === 'ACCEPTED').length,
        rejected: initialData.filter(r => r.status === 'REJECTED').length,
    }), [initialData])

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
        <div className="space-y-5">
            {/* Compact Stats Bar */}
            <div className="grid grid-cols-5 gap-3">
                {[
                    { label: "Total", value: stats.total, color: "text-primary", bg: "bg-primary/5 border-primary/20" },
                    { label: "Pending", value: stats.pending, color: "text-amber-600", bg: "bg-amber-50 border-amber-200" },
                    { label: "Terverifikasi", value: stats.verified, color: "text-blue-600", bg: "bg-blue-50 border-blue-200" },
                    { label: "Diterima", value: stats.accepted, color: "text-emerald-600", bg: "bg-emerald-50 border-emerald-200" },
                    { label: "Ditolak", value: stats.rejected, color: "text-rose-600", bg: "bg-rose-50 border-rose-200" },
                ].map(s => (
                    <div key={s.label} className={`rounded-2xl border ${s.bg} px-4 py-3 flex items-center justify-between`}>
                        <span className="text-xs font-bold text-slate-500">{s.label}</span>
                        <span className={`text-xl font-black ${s.color}`}>{s.value}</span>
                    </div>
                ))}
            </div>

            {/* Header + Add Button */}
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-xl font-black text-slate-900">Manajemen Pendaftar</h2>
                    <p className="text-sm text-slate-500">
                        Menampilkan {filtered.length} dari {initialData.length} pendaftar
                    </p>
                </div>
                <RegistrationForm />
            </div>

            {/* Filter Bar */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-sm">
                <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                    {/* Search */}
                    <div className="relative md:col-span-2">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <Input
                            placeholder="Cari nama / no. registrasi..."
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            className="pl-9 h-10 rounded-xl border-slate-200"
                        />
                    </div>

                    {/* Filter Asal Sekolah */}
                    <Select value={filterSchool} onValueChange={setFilterSchool}>
                        <SelectTrigger className="h-10 rounded-xl border-slate-200 text-sm">
                            <SelectValue placeholder="Asal Sekolah" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="ALL">Semua Asal Sekolah</SelectItem>
                            {uniqueSchools.map(s => (
                                <SelectItem key={s} value={s}>{s}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    {/* Filter Tingkatan */}
                    <Select value={filterLevel} onValueChange={setFilterLevel}>
                        <SelectTrigger className="h-10 rounded-xl border-slate-200 text-sm">
                            <SelectValue placeholder="Tingkatan" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="ALL">Semua Tingkatan</SelectItem>
                            {schoolLevels.map((l: any) => (
                                <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    {/* Filter Status */}
                    <Select value={filterStatus} onValueChange={setFilterStatus}>
                        <SelectTrigger className="h-10 rounded-xl border-slate-200 text-sm">
                            <SelectValue placeholder="Status" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="ALL">Semua Status</SelectItem>
                            <SelectItem value="PENDING">Pending</SelectItem>
                            <SelectItem value="VERIFIED">Terverifikasi</SelectItem>
                            <SelectItem value="ACCEPTED">Diterima</SelectItem>
                            <SelectItem value="REJECTED">Ditolak</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                {/* Filter Jurusan (row 2 if majors exist) */}
                {majors.length > 0 && (
                    <div className="flex items-center gap-3">
                        <Select value={filterMajor} onValueChange={setFilterMajor}>
                            <SelectTrigger className="h-10 rounded-xl border-slate-200 text-sm w-72">
                                <SelectValue placeholder="Jurusan" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="ALL">Semua Jurusan</SelectItem>
                                {majors.map((m: any) => (
                                    <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        {hasFilter && (
                            <Button variant="ghost" size="sm" onClick={clearFilters} className="text-slate-400 hover:text-slate-600 gap-1">
                                <X className="h-3 w-3" /> Reset Filter
                            </Button>
                        )}
                    </div>
                )}

                {!majors.length && hasFilter && (
                    <div className="flex justify-end">
                        <Button variant="ghost" size="sm" onClick={clearFilters} className="text-slate-400 hover:text-slate-600 gap-1">
                            <X className="h-3 w-3" /> Reset Filter
                        </Button>
                    </div>
                )}
            </div>

            {/* Table */}
            <div className="bg-white rounded-[2rem] shadow-xl shadow-slate-200/50 border border-slate-200/60 overflow-hidden">
                <Table>
                    <TableHeader className="bg-slate-50">
                        <TableRow>
                            <TableHead className="font-bold py-4">Pendaftar</TableHead>
                            <TableHead className="font-bold">Kontak</TableHead>
                            <TableHead className="font-bold">Asal Sekolah</TableHead>
                            <TableHead className="font-bold">Berkas</TableHead>
                            <TableHead className="font-bold">Status</TableHead>
                            <TableHead className="text-right font-bold">Aksi</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {filtered.map((reg) => (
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
                                <TableCell>{getStatusBadge(reg.status)}</TableCell>
                                <TableCell className="text-right">
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" size="icon" className="rounded-xl">
                                                <MoreVertical className="h-4 w-4" />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end" className="rounded-2xl p-2 w-56">
                                            <DropdownMenuItem
                                                onClick={() => { setSelectedReg(reg); setVerificationModalOpen(true) }}
                                                className="rounded-xl gap-2 cursor-pointer text-blue-600 font-bold"
                                            >
                                                <UserCheck className="h-4 w-4" />
                                                Lihat & Verifikasi Berkas
                                            </DropdownMenuItem>
                                            <DropdownMenuItem
                                                onClick={() => { setSelectedReg(reg); setGraduateModalOpen(true) }}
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
                        {filtered.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={6} className="text-center py-16 text-slate-400 italic">
                                    {hasFilter ? "Tidak ada data yang sesuai filter." : "Belum ada data pendaftar."}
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
