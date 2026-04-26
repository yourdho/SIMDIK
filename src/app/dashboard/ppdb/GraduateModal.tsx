"use client"

import { useState } from "react"
import { graduateToStudent } from "./actions"
import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"
import { Loader2, GraduationCap } from "lucide-react"

interface GraduateModalProps {
    registration: any
    rombels: any[]
    academicYears: any[]
    open: boolean
    onOpenChange: (open: boolean) => void
}

export function GraduateModal({ 
    registration, 
    rombels, 
    academicYears, 
    open, 
    onOpenChange 
}: GraduateModalProps) {
    const [loading, setLoading] = useState(false)
    const [nis, setNis] = useState("")
    const [rombelId, setRombelId] = useState("")
    const [academicYearId, setAcademicYearId] = useState("")

    async function handleGraduate() {
        if (!nis || !rombelId || !academicYearId) {
            toast.error("Harap isi semua field wajib")
            return
        }

        setLoading(true)
        const res = await graduateToStudent(registration.id, {
            nis,
            rombelId,
            academicYearId
        })
        setLoading(false)

        if (res.error) {
            toast.error(res.error)
        } else {
            toast.success(`${registration.name} telah resmi menjadi siswa.`)
            onOpenChange(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[425px] rounded-[2rem]">
                <DialogHeader>
                    <DialogTitle className="text-2xl font-black flex items-center gap-2">
                        <GraduationCap className="h-6 w-6 text-primary" />
                        Terima Sebagai Siswa
                    </DialogTitle>
                    <DialogDescription>
                        Konfirmasi penerimaan <strong>{registration?.name}</strong>. Silakan tentukan NIS dan Rombel.
                    </DialogDescription>
                </DialogHeader>

                <div className="grid gap-6 py-4">
                    <div className="space-y-2">
                        <Label htmlFor="nis" className="font-bold">NIS (Nomor Induk Siswa)</Label>
                        <Input 
                            id="nis" 
                            placeholder="Contoh: 2024001" 
                            value={nis}
                            onChange={(e) => setNis(e.target.value)}
                        />
                    </div>

                    <div className="space-y-2">
                        <Label className="font-bold">Pilih Rombel / Kelas</Label>
                        <Select onValueChange={setRombelId}>
                            <SelectTrigger>
                                <SelectValue placeholder="Pilih rombel" />
                            </SelectTrigger>
                            <SelectContent>
                                {rombels.map((r) => (
                                    <SelectItem key={r.id} value={r.id}>
                                        {r.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label className="font-bold">Tahun Ajaran</Label>
                        <Select onValueChange={setAcademicYearId}>
                            <SelectTrigger>
                                <SelectValue placeholder="Pilih tahun ajaran" />
                            </SelectTrigger>
                            <SelectContent>
                                {academicYears.map((y) => (
                                    <SelectItem key={y.id} value={y.id}>
                                        {y.name} {y.isActive ? "(Aktif)" : ""}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                <DialogFooter>
                    <Button onClick={handleGraduate} disabled={loading} className="w-full rounded-xl py-6 font-bold shadow-lg shadow-primary/20">
                        {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Konfirmasi & Generate Akun Siswa
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
