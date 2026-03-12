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

export function RolePermissionManager({ role, permissions }: { role: any, permissions: any[] }) {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)
    const [selectedIds, setSelectedIds] = useState<string[]>(role.permission.map((p: any) => p.id))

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
            <DialogContent className="sm:max-w-[600px] rounded-[2rem] p-8 max-h-[80vh] flex flex-col">
                <DialogHeader className="space-y-3 pb-4">
                    <DialogTitle className="text-2xl font-black">Atur Izin: {role.name}</DialogTitle>
                    <DialogDescription className="text-slate-500 font-medium">Pilih kunci akses mana saja yang boleh diakses oleh peran ini.</DialogDescription>
                </DialogHeader>
                
                <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
                    {/* Select All / Deselect All */}
                    <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
                        <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                            {selectedIds.length} dari {permissions.length} dipilih
                        </span>
                        <div className="flex gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="rounded-xl text-xs font-bold border-slate-200 h-8 px-3"
                                onClick={() => setSelectedIds(permissions.map(p => p.id))}
                            >
                                Pilih Semua
                            </Button>
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="rounded-xl text-xs font-bold text-slate-500 h-8 px-3"
                                onClick={() => setSelectedIds([])}
                            >
                                Hapus Semua
                            </Button>
                        </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pb-8">
                        {permissions.map((perm) => (
                            <div 
                                key={perm.id} 
                                className={`flex items-start space-x-3 space-y-0 rounded-2xl border p-4 transition-all cursor-pointer hover:bg-slate-50 ${selectedIds.includes(perm.id) ? 'border-primary/30 bg-primary/5' : 'border-slate-100'}`}
                                onClick={() => togglePermission(perm.id)}
                            >
                                <Checkbox 
                                    id={perm.id} 
                                    checked={selectedIds.includes(perm.id)}
                                    className="mt-1 data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                                />
                                <div className="space-y-1 leading-none">
                                    <label htmlFor={perm.id} className="text-xs font-black uppercase tracking-tight text-slate-800 cursor-pointer">
                                        {perm.name}
                                    </label>
                                    <p className="text-[10px] text-slate-500 font-medium leading-tight">
                                        {perm.description || "Tidak ada deskripsi."}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="pt-6 border-t border-slate-100 flex justify-end gap-3">
                    <Button variant="outline" onClick={() => setOpen(false)} className="rounded-xl px-6 font-bold border-slate-200">Batal</Button>
                    <Button onClick={handleSave} disabled={loading} className="rounded-xl px-8 font-black shadow-lg shadow-primary/20">
                        {loading ? "Menyimpan..." : "Simpan Perubahan"}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    )
}
