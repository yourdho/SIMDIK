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
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { 
    DropdownMenu, 
    DropdownMenuContent, 
    DropdownMenuItem, 
    DropdownMenuLabel, 
    DropdownMenuSeparator, 
    DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu"
import { UserForm } from "./UserForm"
import { 
    MoreVertical, 
    Trash2, 
    UserCog, 
    ShieldCheck, 
    AlertCircle,
    RotateCcw,
    ChevronUp,
    ChevronDown,
    ArrowUpDown,
    Filter,
    UserX
} from "lucide-react"
import { bulkDeleteUsers, deleteUser, generateTeacherUsers, forceResetUser } from "./actions"
import { toast } from "sonner"
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Input } from "@/components/ui/input"

export function UserTable({ users, roles }: { users: any[], roles: any[] }) {
    const [selectedIds, setSelectedIds] = useState<string[]>([])
    const [isDeleting, setIsDeleting] = useState(false)
    const [isGenerating, setIsGenerating] = useState(false)
    const [showDeleteDialog, setShowDeleteDialog] = useState(false)
    
    // Sorting & Filtering State
    const [sortConfig, setSortConfig] = useState<{ key: string, direction: 'asc' | 'desc' | null }>({ key: 'name', direction: 'asc' })
    const [roleFilter, setRoleFilter] = useState<string>('all')
    const [statusFilter, setStatusFilter] = useState<string>('all')
    const [searchQuery, setSearchQuery] = useState('')

    const filteredUsers = users
        .filter(u => {
            const matchesRole = roleFilter === 'all' || u.role.id === roleFilter
            const matchesStatus = statusFilter === 'all' || 
                                 (statusFilter === 'active' && u.isActive) || 
                                 (statusFilter === 'inactive' && !u.isActive)
            const displayName = u.teacher?.name || u.student?.name || u.name
            const matchesSearch = displayName.toLowerCase().includes(searchQuery.toLowerCase()) || 
                                 u.username.toLowerCase().includes(searchQuery.toLowerCase())
            return matchesRole && matchesStatus && matchesSearch
        })
        .sort((a, b) => {
            if (!sortConfig.key || !sortConfig.direction) return 0
            
            let valA = a[sortConfig.key]
            let valB = b[sortConfig.key]

            if (sortConfig.key === 'role') {
                valA = a.role.name
                valB = b.role.name
            } else if (sortConfig.key === 'name') {
                valA = a.teacher?.name || a.student?.name || a.name
                valB = b.teacher?.name || b.student?.name || b.name
            }

            if (valA < valB) return sortConfig.direction === 'asc' ? -1 : 1
            if (valA > valB) return sortConfig.direction === 'asc' ? 1 : -1
            return 0
        })

    const toggleSort = (key: string) => {
        setSortConfig(prev => ({
            key,
            direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
        }))
    }

    const toggleAll = () => {
        if (selectedIds.length === filteredUsers.length) {
            setSelectedIds([])
        } else {
            setSelectedIds(filteredUsers.map(u => u.id))
        }
    }

    const toggleOne = (id: string) => {
        setSelectedIds(prev => 
            prev.includes(id) 
                ? prev.filter(item => item !== id) 
                : [...prev, id]
        )
    }

    const handleBulkDelete = async () => {
        setIsDeleting(true)
        try {
            const result = await bulkDeleteUsers(selectedIds)
            if (result.success) {
                toast.success(`${selectedIds.length} user berhasil dihapus`)
                setSelectedIds([])
            } else {
                toast.error(result.error)
            }
        } catch (e) {
            toast.error("Gagal menghapus data")
        } finally {
            setIsDeleting(false)
            setShowDeleteDialog(false)
        }
    }

    const handleGenerateAccount = async () => {
        setIsGenerating(true)
        try {
            const result = await generateTeacherUsers()
            if (result.success) {
                toast.success(`Berhasil generate ${result.count} akun guru`)
            } else {
                toast.error(result.error)
            }
        } catch (e) {
            toast.error("Gagal generate akun")
        } finally {
            setIsGenerating(false)
        }
    }

    const handleForceLogout = async (userId: string, userName: string) => {
        if (!confirm(`Logout paksa & reset HWID untuk user ${userName}?`)) return
        
        try {
            const result = await forceResetUser(userId)
            if (result.success) {
                toast.success("User berhasil dilogout paksa")
            } else {
                toast.error(result.error)
            }
        } catch (e) {
            toast.error("Gagal melakukan reset")
        }
    }

    return (
        <div className="space-y-4">
            {/* Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 px-2">
                <div className="flex items-center gap-3">
                    <div className="relative">
                        <Input 
                            placeholder="Cari user..." 
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="rounded-xl h-10 w-[200px] lg:w-[300px] pl-4 border-slate-200 focus:ring-primary/20"
                        />
                    </div>
                    <Select value={roleFilter} onValueChange={setRoleFilter}>
                        <SelectTrigger className="w-[160px] h-10 rounded-xl border-slate-200">
                            <SelectValue placeholder="Semua Role" />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl">
                            <SelectItem value="all">Semua Role</SelectItem>
                            {roles.map(r => (
                                <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    <Select value={statusFilter} onValueChange={setStatusFilter}>
                        <SelectTrigger className="w-[140px] h-10 rounded-xl border-slate-200">
                            <SelectValue placeholder="Semua Status" />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl">
                            <SelectItem value="all">Semua Status</SelectItem>
                            <SelectItem value="active">Aktif</SelectItem>
                            <SelectItem value="inactive">Non-Aktif</SelectItem>
                        </SelectContent>
                    </Select>
                    
                    {selectedIds.length > 0 && (
                        <div className="flex items-center gap-2 animate-in slide-in-from-left-2 duration-300">
                            <span className="text-sm font-bold text-slate-500 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200">
                                {selectedIds.length} Terpilih
                            </span>
                            <Button 
                                variant="destructive" 
                                size="sm" 
                                className="rounded-xl px-4 font-black shadow-lg shadow-red-100"
                                onClick={() => setShowDeleteDialog(true)}
                                disabled={isDeleting}
                            >
                                <Trash2 className="mr-2 h-4 w-4" /> Hapus
                            </Button>
                        </div>
                    )}
                </div>
                
                <div className="flex items-center gap-3">
                    <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={handleGenerateAccount}
                        disabled={isGenerating}
                        className="rounded-xl font-bold border-indigo-200 text-indigo-600 hover:bg-indigo-50"
                    >
                        <RotateCcw className={`mr-2 h-4 w-4 ${isGenerating ? 'animate-spin' : ''}`} />
                        Generate Akun Guru
                    </Button>
                </div>
            </div>

            <div className="overflow-x-auto">
                <Table>
                    <TableHeader className="bg-slate-50 border-none">
                        <TableRow className="hover:bg-transparent border-none">
                            <TableHead className="w-[50px] py-4 px-8">
                                <Checkbox 
                                    checked={selectedIds.length === filteredUsers.length && filteredUsers.length > 0}
                                    onCheckedChange={toggleAll}
                                    className="data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                                />
                            </TableHead>
                            <TableHead 
                                className="py-4 px-4 font-black text-slate-500 uppercase text-[10px] tracking-widest cursor-pointer group/h"
                                onClick={() => toggleSort('name')}
                            >
                                <div className="flex items-center gap-2">
                                    Pengguna
                                    {sortConfig.key === 'name' ? (
                                        sortConfig.direction === 'asc' ? <ChevronUp size={12} /> : <ChevronDown size={12} />
                                    ) : (
                                        <ArrowUpDown size={12} className="opacity-0 group-hover/h:opacity-100 transition-opacity" />
                                    )}
                                </div>
                            </TableHead>
                            <TableHead 
                                className="py-4 px-4 font-black text-slate-500 uppercase text-[10px] tracking-widest cursor-pointer group/h"
                                onClick={() => toggleSort('role')}
                            >
                                <div className="flex items-center gap-2">
                                    Role
                                    {sortConfig.key === 'role' ? (
                                        sortConfig.direction === 'asc' ? <ChevronUp size={12} /> : <ChevronDown size={12} />
                                    ) : (
                                        <ArrowUpDown size={12} className="opacity-0 group-hover/h:opacity-100 transition-opacity" />
                                    )}
                                </div>
                            </TableHead>
                            <TableHead className="py-4 px-4 font-black text-slate-500 uppercase text-[10px] tracking-widest">Status</TableHead>
                            <TableHead className="py-4 px-8 text-right"></TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {filteredUsers.map((user) => (
                            <TableRow 
                                key={user.id} 
                                className={`group hover:bg-slate-50/80 border-slate-100 transition-all ${selectedIds.includes(user.id) ? 'bg-primary/5' : ''}`}
                            >
                                <TableCell className="py-5 px-8">
                                    <Checkbox 
                                        checked={selectedIds.includes(user.id)}
                                        onCheckedChange={() => toggleOne(user.id)}
                                        className="data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                                    />
                                </TableCell>
                                <TableCell className="py-5 px-4">
                                    <div className="flex items-center gap-4">
                                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold shadow-sm ring-2 ring-white">
                                            {(user.teacher?.name || user.student?.name || user.name)[0].toUpperCase()}
                                        </div>
                                        <div className="flex flex-col">
                                            <span className="font-bold text-slate-900">{user.teacher?.name || user.student?.name || user.name}</span>
                                            <span className="text-xs text-slate-400">@{user.username}</span>
                                        </div>
                                    </div>
                                </TableCell>
                                <TableCell className="py-5 px-4">
                                    <Badge variant="outline" className="rounded-lg px-3 py-1 font-bold border-indigo-100 bg-indigo-50/50 text-indigo-600 shadow-none">
                                        {user.role.name}
                                    </Badge>
                                </TableCell>
                                <TableCell className="py-5 px-4">
                                    <div className="flex items-center gap-2">
                                        <div className={`h-2 w-2 rounded-full ${user.isActive ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
                                        <span className="text-xs font-bold text-slate-600">{user.isActive ? 'Aktif' : 'Non-Aktif'}</span>
                                    </div>
                                </TableCell>
                                <TableCell className="py-5 px-8 text-right">
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" size="icon" className="rounded-full hover:bg-slate-100">
                                                <MoreVertical className="h-4 w-4 text-slate-400 font-bold" />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end" className="rounded-xl border-slate-200">
                                            <DropdownMenuLabel>Aksi User</DropdownMenuLabel>
                                            <DropdownMenuSeparator />
                                            <UserForm 
                                                roles={roles} 
                                                user={user} 
                                                trigger={
                                                    <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="cursor-pointer">
                                                        <UserCog className="mr-2 h-4 w-4" /> Edit Pengguna
                                                    </DropdownMenuItem>
                                                }
                                            />
                                            <DropdownMenuSeparator />
                                            <DropdownMenuItem 
                                                className="cursor-pointer text-orange-600 focus:text-orange-600 focus:bg-orange-50 font-bold"
                                                onClick={() => handleForceLogout(user.id, user.teacher?.name || user.student?.name || user.name)}
                                            >
                                                <UserX className="mr-2 h-4 w-4" /> Logout Paksa (HWID)
                                            </DropdownMenuItem>
                                            <DropdownMenuSeparator />
                                            <DropdownMenuItem 
                                                className="cursor-pointer text-red-500 focus:text-red-500 focus:bg-red-50 font-bold"
                                                onClick={() => {
                                                    setSelectedIds([user.id])
                                                    setShowDeleteDialog(true)
                                                }}
                                            >
                                                Hapus User
                                            </DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>

            <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
                <AlertDialogContent className="rounded-[2rem]">
                    <AlertDialogHeader>
                        <AlertDialogTitle className="text-xl font-black flex items-center gap-2 text-red-600">
                            <AlertCircle className="h-6 w-6" /> Konfirmasi Hapus
                        </AlertDialogTitle>
                        <AlertDialogDescription className="font-medium text-slate-500">
                            Langkah ini tidak dapat dibatalkan. Menghapus {selectedIds.length} user akan menghilangkan semua data terkait dari sistem.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter className="pt-4">
                        <AlertDialogCancel className="rounded-xl border-slate-200 font-bold">Batal</AlertDialogCancel>
                        <AlertDialogAction 
                            onClick={handleBulkDelete}
                            className="rounded-xl bg-red-600 hover:bg-red-700 font-black shadow-lg shadow-red-100"
                        >
                            Ya, Hapus Sekarang
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
