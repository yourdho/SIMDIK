"use client"

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Search, Filter, Users, ShieldCheck, UserCog, User, Shield, Briefcase, Phone, MapPin, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { DeleteStaffButton } from "./DeleteStaffButton"
import { StaffForm } from "./StaffForm"
import { jsPDF } from "jspdf"
import autoTable from "jspdf-autotable"
import { FileDown } from "lucide-react"
import { format } from "date-fns"
import { id } from "date-fns/locale"
import Link from "next/link"

interface StaffTableProps {
    staff: any[]
    pagination: {
        page: number
        pageSize: number
        total: number
        totalPages: number
    }
    roles: any[]
    jabatans: any[]
    availableUsers?: any[]
    defaultDomain?: string
    schoolName?: string
    params: any
}

export function StaffTable({ 
    staff, 
    pagination,
    roles, 
    jabatans, 
    availableUsers = [], 
    defaultDomain = "@sekolah.id", 
    schoolName = "Sistem Informasi Sekolah",
    params
}: StaffTableProps) {

    const handleExportPDF = () => {
        const doc = new jsPDF()
        
        doc.setFontSize(18)
        doc.text("DAFTAR DATA PEGAWAI / STAFF", 14, 20)
        doc.setFontSize(11)
        doc.text(`Dicetak pada: ${format(new Date(), "dd MMMM yyyy HH:mm", { locale: id })}`, 14, 28)
        doc.text(`Sekolah: ${schoolName}`, 14, 34)

        const tableBody = staff.map((s, index) => {
            const username = s.user?.username 
                ? (s.user.username.split('@')[0])
                : "-"

            return [
                (pagination.page - 1) * pagination.pageSize + index + 1,
                s.nip || "-",
                s.name,
                username,
                s.nip || "sekolah123"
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

    return (
        <div className="space-y-4">
            <div className="bg-white rounded-2xl shadow-md border border-border/40 overflow-hidden">
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader className="bg-slate-900 border-b-2 border-primary/20">
                            <TableRow className="hover:bg-transparent border-none">
                                <TableHead className="w-[60px] py-4 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em]">No</TableHead>
                                <TableHead className="py-5 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em]">Profil Pegawai</TableHead>
                                <TableHead className="py-5 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em] text-center">NIP / Username</TableHead>
                                <TableHead className="py-5 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em] text-center">Jabatan & Akses</TableHead>
                                <TableHead className="py-5 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em] text-center">Kontak</TableHead>
                                <TableHead className="py-5 px-6 font-black text-white uppercase text-[10px] tracking-[0.2em] text-right">Opsi</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {staff.map((s: any, index: number) => (
                                <TableRow key={s.id} className="group hover:bg-primary/[0.02] border-primary/5 transition-all duration-200">
                                    <TableCell className="py-4 px-6 font-bold text-muted-foreground/60 text-xs">
                                        {(pagination.page - 1) * pagination.pageSize + index + 1}
                                    </TableCell>
                                    <TableCell className="py-4 px-6">
                                        <div className="flex items-center gap-4">
                                            <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center font-black text-primary text-lg border-2 border-white shadow-sm ring-1 ring-primary/5 group-hover:scale-105 transition-transform">
                                                {s.name.charAt(0)}
                                            </div>
                                            <div className="flex flex-col">
                                                <span className="font-bold text-foreground group-hover:text-primary transition-colors leading-tight text-sm">
                                                    {s.name}
                                                </span>
                                                <div className="flex items-center gap-2 mt-1">
                                                    <Badge variant="outline" className="h-4 text-[9px] font-black px-1.5 border-primary/20 text-primary/70">
                                                        {s.user?.role?.name || "NON-USER"}
                                                    </Badge>
                                                </div>
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell className="py-4 px-6 text-center">
                                        <div className="flex flex-col items-center gap-1.5">
                                            {s.nip ? (
                                                <code className="bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-lg text-[10px] font-black border border-indigo-100/50 shadow-sm">
                                                    NIP: {s.nip}
                                                </code>
                                            ) : (
                                                <span className="text-[10px] text-muted-foreground font-bold italic opacity-40">NIP BELUM DISET</span>
                                            )}
                                            <span className="text-[11px] font-mono text-muted-foreground bg-muted/30 px-2 py-0.5 rounded-md">
                                                {s.user?.username || "-"}
                                            </span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="py-4 px-6 text-center">
                                        <div className="flex flex-col items-center gap-2">
                                            {s.jabatan ? (
                                                <Badge className="bg-slate-900 text-white border-none font-black px-3 py-1 rounded-lg text-[10px] uppercase tracking-wider shadow-sm">
                                                    {s.jabatan.name}
                                                </Badge>
                                            ) : (
                                                <span className="text-[10px] text-muted-foreground font-bold opacity-40 uppercase tracking-tighter">STAF UMUM</span>
                                            )}
                                            <div className="flex items-center gap-1.5">
                                                <Shield className="h-3 w-3 text-emerald-500" />
                                                <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">{s.user?.role?.name || "Akses Terbatas"}</span>
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell className="py-4 px-6 text-center">
                                        <div className="flex flex-col items-center gap-1">
                                            <div className="flex items-center gap-1.5 text-xs font-bold text-foreground/80">
                                                <Phone className="h-3 w-3 text-muted-foreground/60" />
                                                {s.phone || "-"}
                                            </div>
                                            <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground font-medium max-w-[150px] truncate">
                                                <MapPin className="h-3 w-3 flex-shrink-0" />
                                                {s.address || "Alamat belum diisi"}
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell className="py-4 px-6 text-right">
                                        <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                            <StaffForm roles={roles} jabatans={jabatans} availableUsers={availableUsers} staff={s} defaultDomain={defaultDomain} />
                                            <DeleteStaffButton id={s.id} name={s.name} />
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {staff.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={6} className="text-center py-32">
                                        <div className="flex flex-col items-center gap-3">
                                            <div className="h-16 w-16 rounded-full bg-muted/30 flex items-center justify-center">
                                                <Users className="h-8 w-8 text-muted-foreground/50" />
                                            </div>
                                            <div className="space-y-1">
                                                <p className="text-lg font-bold text-foreground">Data pegawai tidak ditemukan</p>
                                                <p className="text-sm text-muted-foreground max-w-xs mx-auto">
                                                    Coba sesuaikan filter atau cari dengan kata kunci lain untuk menemukan pegawai yang Anda cari.
                                                </p>
                                            </div>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>

                {/* Pagination */}
                <div className="flex flex-col md:flex-row items-center justify-between px-8 py-6 border-t border-primary/5 bg-muted/20 gap-4">
                    <div className="text-sm text-muted-foreground font-medium flex items-center gap-2">
                        Menampilkan <span className="text-foreground font-bold">{(pagination.page - 1) * pagination.pageSize + 1} - {Math.min(pagination.page * pagination.pageSize, pagination.total)}</span> dari <span className="text-primary font-bold">{pagination.total}</span> data
                    </div>

                    <div className="flex items-center gap-1.5">
                        {/* First Page */}
                        <Button
                            variant="outline"
                            size="icon"
                            className="h-9 w-9 rounded-xl border-primary/10 shadow-sm bg-background hover:bg-primary/5"
                            disabled={pagination.page <= 1}
                            asChild
                        >
                            <Link href={`?${new URLSearchParams({ ...Object.fromEntries(Object.entries(params).filter(([_, v]) => v !== undefined)), page: '1' }).toString()}`}>
                                <ChevronsLeft className="h-4 w-4" />
                            </Link>
                        </Button>

                        {/* Prev Page */}
                        <Button
                            variant="outline"
                            size="icon"
                            className="h-9 w-9 rounded-xl border-primary/10 shadow-sm bg-background hover:bg-primary/5"
                            disabled={pagination.page <= 1}
                            asChild
                        >
                            <Link href={`?${new URLSearchParams({ ...Object.fromEntries(Object.entries(params).filter(([_, v]) => v !== undefined)), page: (pagination.page - 1).toString() }).toString()}`}>
                                <ChevronLeft className="h-4 w-4" />
                            </Link>
                        </Button>

                        {/* Page Numbers */}
                        <div className="flex items-center gap-1.5 mx-1">
                            {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                                let pageNum = pagination.page;
                                if (pagination.page <= 3) pageNum = i + 1;
                                else if (pagination.page >= pagination.totalPages - 2) pageNum = pagination.totalPages - 4 + i;
                                else pageNum = pagination.page - 2 + i;

                                if (pageNum < 1 || pageNum > pagination.totalPages) return null;

                                const isActive = pagination.page === pageNum;

                                return (
                                    <Button
                                        key={pageNum}
                                        variant={isActive ? "default" : "outline"}
                                        size="icon"
                                        className={`h-9 w-9 rounded-xl font-bold shadow-sm transition-all duration-200 ${isActive
                                            ? "bg-primary text-primary-foreground shadow-primary/20 scale-110 z-10"
                                            : "border-primary/10 bg-background hover:bg-primary/5"
                                            }`}
                                        asChild={!isActive}
                                    >
                                        {isActive ? (
                                            <span>{pageNum}</span>
                                        ) : (
                                            <Link href={`?${new URLSearchParams({ ...Object.fromEntries(Object.entries(params).filter(([_, v]) => v !== undefined)), page: pageNum.toString() }).toString()}`}>
                                                {pageNum}
                                            </Link>
                                        )}
                                    </Button>
                                );
                            })}
                        </div>

                        {/* Next Page */}
                        <Button
                            variant="outline"
                            size="icon"
                            className="h-9 w-9 rounded-xl border-primary/10 shadow-sm bg-background hover:bg-primary/5"
                            disabled={pagination.page >= pagination.totalPages}
                            asChild
                        >
                            <Link href={`?${new URLSearchParams({ ...Object.fromEntries(Object.entries(params).filter(([_, v]) => v !== undefined)), page: (pagination.page + 1).toString() }).toString()}`}>
                                <ChevronRight className="h-4 w-4" />
                            </Link>
                        </Button>

                        {/* Last Page */}
                        <Button
                            variant="outline"
                            size="icon"
                            className="h-9 w-9 rounded-xl border-primary/10 shadow-sm bg-background hover:bg-primary/5"
                            disabled={pagination.page >= pagination.totalPages}
                            asChild
                        >
                            <Link href={`?${new URLSearchParams({ ...Object.fromEntries(Object.entries(params).filter(([_, v]) => v !== undefined)), page: pagination.totalPages.toString() }).toString()}`}>
                                <ChevronsRight className="h-4 w-4" />
                            </Link>
                        </Button>
                    </div>
                </div>
                
                {/* Export Button floating at bottom right of card */}
                <div className="absolute right-8 bottom-24">
                     <Button 
                        variant="outline" 
                        onClick={handleExportPDF}
                        className="rounded-2xl border-primary/20 text-primary bg-white/80 backdrop-blur-sm hover:bg-primary/5 font-black h-11 px-6 shadow-xl shadow-primary/10 flex items-center gap-2"
                    >
                        <FileDown size={18} />
                        Export Data Pegawai
                    </Button>
                </div>
            </div>
        </div>
    )
}
