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
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Button } from "@/components/ui/button"
import { Trash2, Loader2 } from "lucide-react"
import { RombelActions } from "./RombelActions"
import { bulkDeleteRombels } from "./actions"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

interface RombelListProps {
    rombels: any[]
    classes: any[]
    semesters: any[]
    teachers: any[]
    majors: any[]
}

export function RombelList({ rombels, classes, semesters, teachers, majors }: RombelListProps) {
    const [selectedIds, setSelectedIds] = useState<string[]>([])
    const [loading, setLoading] = useState(false)

    const handleBulkDelete = async () => {
        if (selectedIds.length === 0) return
        if (!confirm(`Hapus ${selectedIds.length} rombel terpilih?`)) return

        setLoading(true)
        try {
            const res = await bulkDeleteRombels(selectedIds)
            if (res.success) {
                toast.success(`${selectedIds.length} rombel berhasil dihapus`)
                setSelectedIds([])
            } else {
                toast.error(res.error)
            }
        } catch (error) {
            toast.error("Terjadi kesalahan sistem")
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="space-y-4">
            {selectedIds.length > 0 && (
                <div className="flex justify-between items-center bg-destructive/5 p-4 rounded-2xl border border-destructive/10 animate-in slide-in-from-top-2 duration-300">
                    <span className="text-sm font-bold text-destructive flex items-center gap-2">
                        <Trash2 size={16} />
                        {selectedIds.length} Rombel terpilih
                    </span>
                    <Button
                        variant="destructive"
                        size="sm"
                        className="rounded-xl font-bold h-9 shadow-lg shadow-destructive/20"
                        onClick={handleBulkDelete}
                        disabled={loading}
                    >
                        {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Hapus Semua Terpilih
                    </Button>
                </div>
            )}

            <div className="border rounded-3xl overflow-hidden bg-white shadow-sm border-primary/5">
                <Table>
                    <TableHeader>
                        <TableRow className="hover:bg-transparent border-none bg-muted/30">
                            <TableHead className="w-12 px-6">
                                <Checkbox
                                    checked={selectedIds.length === rombels.length && rombels.length > 0}
                                    onCheckedChange={(checked) => {
                                        if (checked) setSelectedIds(rombels.map(r => r.id))
                                        else setSelectedIds([])
                                    }}
                                />
                            </TableHead>
                            <TableHead className="py-4 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-left">Nama Rombel</TableHead>
                            <TableHead className="py-4 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-left">Wali Kelas</TableHead>
                            <TableHead className="py-4 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-left">Semester</TableHead>
                            <TableHead className="py-4 text-right px-6"></TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {rombels.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={5} className="py-12 text-center text-muted-foreground font-medium italic">
                                    Belum ada data rombel.
                                </TableCell>
                            </TableRow>
                        ) : rombels.map((r) => (
                            <TableRow key={r.id} className={cn("group hover:bg-muted/20 border-primary/5 transition-colors", selectedIds.includes(r.id) && "bg-primary/5 hover:bg-primary/5")}>
                                <TableCell className="px-6">
                                    <Checkbox
                                        checked={selectedIds.includes(r.id)}
                                        onCheckedChange={(checked) => {
                                            if (checked) setSelectedIds([...selectedIds, r.id])
                                            else setSelectedIds(selectedIds.filter(id => id !== r.id))
                                        }}
                                    />
                                </TableCell>
                                <TableCell className="py-4 font-bold text-foreground">
                                    <div className="flex flex-col">
                                        <span>{r.name}</span>
                                        <span className="text-[10px] text-muted-foreground font-normal">{r.class?.name} • {r.major?.name || "UMUM"}</span>
                                    </div>
                                </TableCell>
                                <TableCell className="py-4">
                                    <div className="flex items-center gap-2">
                                        <div className="w-8 h-8 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 font-bold text-[10px] shrink-0">
                                            {r.homeroomTeacher?.name?.split(' ').map((n: string) => n[0]).join('') || '-'}
                                        </div>
                                        <span className="text-sm font-medium">
                                            {r.homeroomTeacher?.name || <span className="text-muted-foreground italic text-xs">Belum diatur</span>}
                                        </span>
                                    </div>
                                </TableCell>
                                <TableCell className="py-4">
                                    <Badge variant="secondary" className="rounded-full bg-indigo-50 text-indigo-700 font-bold text-[10px] border-none px-3">
                                        {r.semester.name}
                                    </Badge>
                                </TableCell>
                                <TableCell className="py-4 text-right px-6">
                                    <RombelActions
                                        rombel={r}
                                        classes={classes}
                                        semesters={semesters}
                                        teachers={teachers}
                                        majors={majors}
                                    />
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
        </div>
    )
}
