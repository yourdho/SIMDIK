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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CategoryForm } from "./CategoryForm"
import { deleteTransactionCategory } from "./actions"
import { Pencil, Trash2, Tag, Loader2 } from "lucide-react"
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

interface CategoryManagerProps {
    categories: any[]
}

export function CategoryManager({ categories }: CategoryManagerProps) {
    const [isDeleting, setIsDeleting] = useState(false)
    const [categoryToDelete, setCategoryToDelete] = useState<string | null>(null)

    async function handleDelete() {
        if (!categoryToDelete) return
        setIsDeleting(true)
        try {
            const res = await deleteTransactionCategory(categoryToDelete)
            if (res.success) {
                toast.success("Kategori berhasil dihapus")
            } else {
                toast.error(res.error)
            }
        } catch (error) {
            toast.error("Terjadi kesalahan")
        } finally {
            setIsDeleting(false)
            setCategoryToDelete(null)
        }
    }

    return (
        <Card className="border-none shadow-sm rounded-3xl overflow-hidden bg-white">
            <CardHeader className="bg-muted/30 border-b border-primary/5 flex flex-row items-center justify-between py-4">
                <CardTitle className="text-lg flex items-center gap-2">
                    <Tag className="h-5 w-5 text-primary" />
                    Kategori Transaksi
                </CardTitle>
                <CategoryForm />
            </CardHeader>
            <Table>
                <TableHeader>
                    <TableRow className="hover:bg-transparent border-none">
                        <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Nama Kategori</TableHead>
                        <TableHead className="py-4 px-6 text-right font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Aksi</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {categories.length === 0 ? (
                        <TableRow>
                            <TableCell colSpan={2} className="text-center py-8 text-muted-foreground">
                                Belum ada kategori transaksi.
                            </TableCell>
                        </TableRow>
                    ) : (
                        categories.map((cat) => (
                            <TableRow key={cat.id} className="group hover:bg-muted/20 border-primary/5">
                                <TableCell className="py-4 px-6 font-bold text-foreground">{cat.name}</TableCell>
                                <TableCell className="py-4 px-6 text-right">
                                    <div className="flex justify-end gap-2">
                                        <CategoryForm 
                                            mode="edit" 
                                            initialData={cat} 
                                            trigger={
                                                <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full text-muted-foreground hover:text-primary">
                                                    <Pencil size={16} />
                                                </Button>
                                            }
                                        />
                                        <Button 
                                            variant="ghost" 
                                            size="icon" 
                                            className="h-8 w-8 rounded-full text-muted-foreground hover:text-destructive"
                                            onClick={() => setCategoryToDelete(cat.id)}
                                        >
                                            <Trash2 size={16} />
                                        </Button>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ))
                    )}
                </TableBody>
            </Table>

            <AlertDialog open={!!categoryToDelete} onOpenChange={(open) => !open && setCategoryToDelete(null)}>
                <AlertDialogContent className="rounded-2xl">
                    <AlertDialogHeader>
                        <AlertDialogTitle>Hapus Kategori?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Tindakan ini tidak dapat dibatalkan. Pastikan tidak ada transaksi yang menggunakan kategori ini.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={isDeleting} className="rounded-xl">Batal</AlertDialogCancel>
                        <AlertDialogAction 
                            onClick={(e) => { e.preventDefault(); handleDelete(); }} 
                            disabled={isDeleting}
                            className="bg-destructive text-white hover:bg-destructive/90 rounded-xl"
                        >
                            {isDeleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
                            Hapus
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </Card>
    )
}
