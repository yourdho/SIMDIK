"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { Checkbox } from "@/components/ui/checkbox"
import { syncRolePermissions } from "./actions"
import { toast } from "sonner"
import { PERMISSION_GROUPS } from "@/config/permissions"

export function RolePermissionManager({ role, permissions }: { role: any, permissions: any[] }) {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)
    const [selectedIds, setSelectedIds] = useState<string[]>(role.permission.map((p: any) => p.id))

    // Grouping logic
    const groupedPermissions = PERMISSION_GROUPS.map(group => {
        return {
            ...group,
            items: permissions.filter(p => group.permissions.includes(p.name))
        }
    }).filter(g => g.items.length > 0)

    // Find permissions that are not in any group
    const groupedIds = new Set(groupedPermissions.flatMap(g => g.items.map(p => p.id)))
    const otherPermissions = permissions.filter(p => !groupedIds.has(p.id))
    
    if (otherPermissions.length > 0) {
        groupedPermissions.push({
            name: "Lainnya",
            permissions: [],
            items: otherPermissions
        })
    }

    async function handleSave() {
        setLoading(true)
        try {
            const result = await syncRolePermissions(role.id, selectedIds)
            if (result.error) {
                toast.error(result.error)
            } else {
                toast.success("Permission berhasil diperbarui")
                setOpen(false)
            }
        } catch (error) {
            toast.error("Gagal sinkronisasi data")
        } finally {
            setLoading(false)
        }
    }

    const togglePermission = (id: string) => {
        setSelectedIds(prev => 
            prev.includes(id) 
                ? prev.filter(item => item !== id) 
                : [...prev, id]
        )
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="ghost" size="sm" className="rounded-lg text-primary font-bold hover:bg-primary/5">
                    Atur Izin
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[700px] w-[95vw] p-0 overflow-hidden border-none shadow-2xl rounded-[2rem] !block">
                <div className="flex flex-col max-h-[85vh] md:max-h-[75vh] w-full relative">
                    {/* STICKY HEADER */}
                    <div className="px-8 pt-8 pb-4 border-b border-primary/5 bg-white shrink-0">
                        <DialogHeader className="space-y-1">
                            <DialogTitle className="text-2xl font-black text-slate-900 tracking-tight">Atur Izin: {role.name}</DialogTitle>
                            <DialogDescription className="text-sm text-slate-500 font-medium">Pilih konfigurasi akses mana saja yang boleh diakses oleh profil sistem ini.</DialogDescription>
                        </DialogHeader>
                    </div>
                    
                    {/* SCROLLABLE BODY */}
                    <div className="flex-1 overflow-y-auto px-8 py-6 custom-scrollbar bg-slate-50/30 min-h-0">
                        {/* Select All / Deselect All */}
                        <div className="flex items-center justify-between mb-8 bg-white p-4 rounded-2xl shadow-sm border border-slate-100 sticky top-0 z-10">
                            <span className="text-xs font-bold text-primary uppercase tracking-widest pl-2">
                                {selectedIds.length} dari {permissions.length} izin dipilih
                            </span>
                            <div className="flex gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="rounded-xl text-xs font-bold border-slate-200 hover:bg-primary hover:border-primary hover:text-primary-foreground h-9 px-4 transition-all"
                                    onClick={() => setSelectedIds(permissions.map(p => p.id))}
                                >
                                    Pilih Semua
                                </Button>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="rounded-xl text-xs font-bold text-slate-500 hover:text-red-600 hover:bg-red-50 h-9 px-4 transition-all"
                                    onClick={() => setSelectedIds([])}
                                >
                                    Hapus Semua
                                </Button>
                            </div>
                        </div>

                        <div className="space-y-10 pb-8">
                            {groupedPermissions.map((group) => (
                                <div key={group.name} className="space-y-4">
                                    <div className="flex items-center gap-3 px-1">
                                        <div className="h-1.5 w-1.5 rounded-full bg-primary shadow-[0_0_8px_rgba(var(--primary),0.5)]" />
                                        <h3 className="text-sm font-black uppercase tracking-[0.2em] text-slate-400">
                                            {group.name}
                                        </h3>
                                        <div className="h-[1px] flex-1 bg-slate-200/60" />
                                    </div>
                                    
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        {group.items.map((perm) => (
                                            <div 
                                                key={perm.id} 
                                                className={`flex items-start space-x-3 space-y-0 rounded-2xl border p-4 transition-all cursor-pointer hover:shadow-md ${selectedIds.includes(perm.id) ? 'border-primary/40 bg-primary/[0.03] shadow-sm' : 'border-slate-200/60 bg-white hover:border-slate-300'}`}
                                                onClick={() => togglePermission(perm.id)}
                                            >
                                                <Checkbox 
                                                    id={perm.id} 
                                                    checked={selectedIds.includes(perm.id)}
                                                    className="mt-1 flex-shrink-0 data-[state=checked]:bg-primary data-[state=checked]:border-primary rounded-md"
                                                />
                                                <div className="space-y-1.5 leading-none overflow-hidden">
                                                    <label htmlFor={perm.id} className="text-[11px] font-black uppercase tracking-tight text-slate-800 cursor-pointer block truncate pr-2">
                                                        {perm.name.replace('Menu ', '')}
                                                    </label>
                                                    <p className="text-[10px] text-slate-400 font-medium leading-[1.4] line-clamp-2 first-letter:uppercase">
                                                        {perm.description
                                                            ? perm.description.replace(/^Akses ke (halaman |menu |fitur |manajemen |rekap |pengaturan )?/i, '').replace(/^Akses /i, '')
                                                            : "Akses ke fitur terkait."}
                                                    </p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* STICKY FOOTER */}
                    <div className="px-8 py-5 border-t border-slate-100 bg-white flex justify-end gap-3 shrink-0">
                        <Button variant="outline" onClick={() => setOpen(false)} className="rounded-xl px-6 font-bold border-slate-200 hover:bg-slate-50">Batal</Button>
                        <Button onClick={handleSave} disabled={loading} className="rounded-xl px-8 font-black shadow-lg shadow-primary/20">
                            {loading ? "Menyimpan..." : "Simpan Perubahan"}
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    )
}
