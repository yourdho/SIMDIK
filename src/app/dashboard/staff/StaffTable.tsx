"use client"

import { useState } from "react"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Search, Filter, Users, ShieldCheck, UserCog } from "lucide-react"
import { Button } from "@/components/ui/button"
import { DeleteStaffButton } from "./DeleteStaffButton"
import { StaffForm } from "./StaffForm"
import { Card, CardHeader } from "@/components/ui/card"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { jsPDF } from "jspdf"
import autoTable from "jspdf-autotable"
import { FileDown } from "lucide-react"
import { format } from "date-fns"
import { id } from "date-fns/locale"

interface StaffTableProps {
    staffList: any[]
    roles: any[]
    jabatans: any[]
    availableUsers?: any[]
    defaultDomain?: string
    schoolName?: string
}

export function StaffTable({ staffList, roles, jabatans, availableUsers = [], defaultDomain = "@sekolah.id", schoolName = "Sistem Informasi Sekolah" }: StaffTableProps) {
    const [searchTerm, setSearchTerm] = useState("")
    const [roleFilter, setRoleFilter] = useState("all")
    const [jabatanFilter, setJabatanFilter] = useState("all")

    const handleExportPDF = () => {
        const doc = new jsPDF()
        
        // Title
        doc.setFontSize(18)
        doc.text("DAFTAR DATA PEGAWAI / STAFF", 14, 20)
        doc.setFontSize(11)
        doc.text(`Dicetak pada: ${format(new Date(), "dd MMMM yyyy HH:mm", { locale: id })}`, 14, 28)
        doc.text(`Sekolah: ${schoolName}`, 14, 34)

        const tableBody = filteredStaff.map((staff, index) => {
            const roleName = staff.user?.role?.name || "-"
            const jabatanName = staff.jabatan?.name || "-"
            const username = staff.user?.username 
                ? (staff.user.username.split('@')[0])
                : "-"

            return [
                index + 1,
                staff.nip || "-",
                staff.name,
                username,
                staff.nip || "sekolah123"
            ]
        })

        autoTable(doc, {
            startY: 40,
            head: [['No', 'NIP', 'Nama', 'Username', 'Password']],
            body: tableBody,
            theme: 'grid',
            headStyles: { fillColor: [79, 70, 229], textColor: [255, 255, 255], fontStyle: 'bold' },
            styles: { fontSize: 10, cellPadding: 4 },
            columnStyles: {
                0: { cellWidth: 10 },
                1: { cellWidth: 40 },
                2: { cellWidth: 60 },
                3: { cellWidth: 50 },
                4: { cellWidth: 35 },
            }
        })

        doc.save(`Data_Staff_${format(new Date(), "yyyyMMdd")}.pdf`)
    }

    const filteredStaff = staffList.filter((s: any) => {
        const searchStr = searchTerm.toLowerCase()
        const name = (s.name || "").toLowerCase()
        const username = (s.user?.username || "").toLowerCase()
        const nip = (s.nip || "").toLowerCase()
        
        const matchesSearch = name.includes(searchStr) || username.includes(searchStr) || nip.includes(searchStr)
        const matchesRole = roleFilter === "all" || s.user?.role?.id === roleFilter
        const matchesJabatan = jabatanFilter === "all" || s.jabatanId === jabatanFilter

        return matchesSearch && matchesRole && matchesJabatan
    })

    // Brief counts
    const totalCount = staffList.length
    const adminCount = staffList.filter((s: any) => s.user?.role?.name?.includes("ADMIN")).length
    const guruCount = staffList.filter((s: any) => s.user?.role?.name === "GURU").length

    return (
        <div className="space-y-4">
            {/* Minimalist Info Labels */}
            <div className="flex flex-wrap items-center gap-6 px-4 py-2 bg-white/50 backdrop-blur-sm rounded-2xl border border-primary/5 inline-flex">
                <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-primary" />
                    <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Total: <span className="text-foreground">{totalCount}</span></span>
                </div>
                <div className="h-3 w-[1px] bg-muted-foreground/20" />
                <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                    <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Admin: <span className="text-foreground">{adminCount}</span></span>
                </div>
                <div className="h-3 w-[1px] bg-muted-foreground/20" />
                <div className="flex items-center gap-2">
                    <UserCog className="h-4 w-4 text-amber-600" />
                    <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Guru: <span className="text-foreground">{guruCount}</span></span>
                </div>
            </div>

            <Card className="border-none shadow-sm rounded-3xl overflow-hidden bg-white">
                <CardHeader className="bg-muted/30 border-b border-primary/5 flex flex-col sm:flex-row items-center justify-between p-4 space-y-4 sm:space-y-0">
                    <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
                        {/* Search on Left */}
                        <div className="relative w-full sm:w-64">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <input
                                placeholder="Cari nama, NIP atau username..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-11 pr-4 py-2.5 rounded-2xl bg-white border border-primary/10 shadow-sm text-sm focus:ring-2 focus:ring-primary/20 outline-none w-full transition-all"
                            />
                        </div>

                        {/* Jabatan Filter */}
                        <Select value={jabatanFilter} onValueChange={setJabatanFilter}>
                            <SelectTrigger className="w-full sm:w-[160px] rounded-2xl bg-white border border-primary/10 h-[42px] shadow-sm">
                                <div className="flex items-center gap-2">
                                    <Filter size={14} className="text-muted-foreground" />
                                    <SelectValue placeholder="Semua Jabatan" />
                                </div>
                            </SelectTrigger>
                            <SelectContent className="rounded-2xl border-none shadow-xl">
                                <SelectItem value="all">Semua Jabatan</SelectItem>
                                {jabatans.map(j => (
                                    <SelectItem key={j.id} value={j.id}>{j.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        {/* Role Filter */}
                        <Select value={roleFilter} onValueChange={setRoleFilter}>
                            <SelectTrigger className="w-full sm:w-[150px] rounded-2xl bg-white border border-primary/10 h-[42px] shadow-sm">
                                <div className="flex items-center gap-2">
                                    <ShieldCheck size={14} className="text-muted-foreground" />
                                    <SelectValue placeholder="Semua Akses" />
                                </div>
                            </SelectTrigger>
                            <SelectContent className="rounded-2xl border-none shadow-xl">
                                <SelectItem value="all">Semua Akses</SelectItem>
                                {roles.map(role => (
                                    <SelectItem key={role.id} value={role.id}>{role.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        {/* Export Button */}
                        <Button 
                            variant="outline" 
                            onClick={handleExportPDF}
                            className="w-full sm:w-auto rounded-2xl border-primary/20 text-primary hover:bg-primary/5 font-bold h-[42px] px-6 gap-2"
                        >
                            <FileDown size={16} />
                            Export PDF
                        </Button>
                    </div>

                    <Badge variant="secondary" className="hidden md:flex bg-primary/10 text-primary border-none font-bold px-4 py-1.5 rounded-full">
                        {filteredStaff.length} Hasil
                    </Badge>
                </CardHeader>
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader className="bg-slate-50/50">
                            <TableRow className="hover:bg-transparent border-none">
                                <TableHead className="py-5 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Informasi Pegawai</TableHead>
                                <TableHead className="py-5 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-center">NIP / Username</TableHead>
                                <TableHead className="py-5 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-center">Jabatan / Role</TableHead>
                                <TableHead className="py-5 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-center">Kontak & Alamat</TableHead>
                                <TableHead className="py-5 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-right">Opsi</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredStaff.map((staff: any) => (
                                <TableRow key={staff.id} className="group hover:bg-muted/20 border-primary/5 transition-colors">
                                    <TableCell className="py-4 px-6">
                                        <div className="flex items-center gap-3">
                                            <div className={`h-11 w-11 rounded-2xl flex items-center justify-center font-bold text-base shadow-sm bg-primary/10 text-primary`}>
                                                {staff.name.charAt(0)}
                                            </div>
                                            <div>
                                                <p className="font-bold text-sm text-foreground">{staff.name}</p>
                                                <div className="flex items-center gap-2 mt-0.5">
                                                    {staff.user?.username ? (
                                                        <span className="text-[11px] text-muted-foreground font-medium">
                                                            {staff.user.username.includes('@') ? staff.user.username : `${staff.user.username}${defaultDomain}`}
                                                        </span>
                                                    ) : null}
                                                    {staff.user?.role?.name === "GURU" && (
                                                        <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 h-4 text-[9px] border-none font-black leading-none px-1.5">GURU</Badge>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell className="py-4 px-6 text-center">
                                        <div className="flex flex-col items-center gap-1.5">
                                            {staff.nip ? (
                                                <code className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded text-[10px] font-bold font-mono border border-blue-100">NIP: {staff.nip}</code>
                                            ) : (
                                                !staff.user?.username && <span className="text-muted-foreground text-[10px] italic">Belum diset</span>
                                            )}
                                            {staff.user?.username && (
                                                <code className="bg-muted/50 px-2 py-0.5 rounded text-[11px] font-mono text-muted-foreground">
                                                    {staff.user.username.includes('@') ? staff.user.username : `${staff.user.username}${defaultDomain}`}
                                                </code>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell className="py-4 px-6 text-center">
                                        <div className="flex flex-col items-center gap-1.5">
                                            {staff.jabatan && (
                                                <Badge className="bg-primary/10 text-primary border-none font-bold px-3 py-1 rounded-full text-[10px] uppercase">
                                                    {staff.jabatan.name}
                                                </Badge>
                                            )}
                                            {staff.user?.role && (
                                                <Badge
                                                    variant="outline"
                                                    className={`rounded-full border-none font-bold px-4 py-1.5 text-[10px] shadow-sm uppercase ${staff.user.role.name.includes("ADMIN") ? "bg-rose-50 text-rose-600" :
                                                        staff.user.role.name === "GURU" ? "bg-amber-50 text-amber-600" :
                                                            "bg-blue-50 text-blue-600"
                                                        }`}
                                                >
                                                    {staff.user.role.name}
                                                </Badge>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell className="py-4 px-6 text-center">
                                        <div className="flex flex-col items-center">
                                            <span className="text-xs font-bold text-foreground">{staff.phone || "-"}</span>
                                            <span className="text-[10px] text-muted-foreground line-clamp-1 max-w-[150px] font-medium mt-0.5">{staff.address || "Alamat belum diisi"}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="py-4 px-6 text-right">
                                        <div className="flex justify-end gap-1">
                                            <StaffForm roles={roles} jabatans={jabatans} availableUsers={availableUsers} staff={staff} defaultDomain={defaultDomain} />
                                            <DeleteStaffButton id={staff.id} name={staff.name} />
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {filteredStaff.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={5} className="py-24 text-center">
                                        <div className="flex flex-col items-center gap-2 text-muted-foreground">
                                            <Users size={40} className="opacity-20 mb-2" />
                                            <p className="text-sm font-bold">Data tidak ditemukan</p>
                                            <p className="text-xs italic opacity-70">
                                                {searchTerm ? `Tidak ditemukan hasil untuk "${searchTerm}"` : "Belum ada data staff tercatat."}
                                            </p>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>
            </Card>
        </div>
    )
}
