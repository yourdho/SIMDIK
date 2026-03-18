"use client";

import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { 
    Table, 
    TableBody, 
    TableCell, 
    TableHead, 
    TableHeader, 
    TableRow 
} from "@/components/ui/table";
import { 
    History, 
    ArrowUpRight, 
    ArrowDownLeft, 
    CheckCircle2, 
    Clock, 
    MessageCircle,
    UserCircle2,
    Search,
    Download
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Trash2, Loader2 } from "lucide-react";
import { clearLogs } from "./actions";
import { toast } from "sonner";

export function LogsTable({ initialLogs }: any) {
    const [searchTerm, setSearchTerm] = useState("");
    const [isDeleting, setIsDeleting] = useState(false);

    const filteredLogs = initialLogs.filter((log: any) => 
        (log.to && log.to.includes(searchTerm)) || 
        (log.from && log.from.includes(searchTerm)) || 
        (log.content && log.content.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    const handleDelete = async () => {
        if (!confirm("Hapus semua riwayat pesan? Tindakan ini tidak dapat dibatalkan.")) return;
        setIsDeleting(true);
        try {
            await clearLogs();
            toast.success("Riwayat pesan berhasil dibersihkan");
        } catch (err) {
            toast.error("Gagal menghapus riwayat");
        } finally {
            setIsDeleting(false);
        }
    };

    return (
        <Card className="shadow-sm border-slate-200 rounded-xl overflow-hidden bg-white">
            <CardHeader className="p-5 border-b border-slate-100 bg-slate-50/50">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <History className="h-5 w-5 text-slate-600" />
                        <div>
                            <CardTitle className="text-base font-bold">Riwayat Pesan</CardTitle>
                            <CardDescription className="text-xs uppercase tracking-tighter">50 Pesan Terakhir</CardDescription>
                        </div>
                    </div>
                    
                    <div className="flex items-center gap-2 flex-1 max-w-md">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                            <input
                                type="text"
                                placeholder="Cari nomor atau pesan..."
                                className="w-full h-9 pl-9 pr-4 bg-white border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none transition-all"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                        <Button 
                            variant="destructive" 
                            size="sm"
                            disabled={isDeleting || initialLogs.length === 0}
                            onClick={handleDelete}
                            className="h-9 px-3 text-[10px] font-bold uppercase tracking-wider"
                        >
                            {isDeleting ? <Loader2 className="h-3.3 w-3.3 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                        </Button>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto no-scrollbar">
                <Table>
                    <TableHeader className="bg-slate-50">
                        <TableRow className="border-b border-slate-100">
                            <TableHead className="text-[10px] font-bold uppercase text-slate-500 tracking-wider h-10 px-6">Waktu</TableHead>
                            <TableHead className="text-[10px] font-bold uppercase text-slate-500 tracking-wider h-10 px-4">Nomor</TableHead>
                            <TableHead className="text-[10px] font-bold uppercase text-slate-500 tracking-wider h-10 px-4">Pesan</TableHead>
                            <TableHead className="text-[10px] font-bold uppercase text-slate-500 tracking-wider h-10 px-6 text-right">Status</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {filteredLogs.map((log: any) => (
                            <TableRow key={log.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                                <TableCell className="px-6 py-4">
                                    <div className="flex flex-col">
                                        <span className="text-sm font-bold text-slate-700">
                                            {new Date(log.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                                        </span>
                                        <span className="text-[9px] text-slate-400 font-bold uppercase">
                                            {new Date(log.createdAt).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })}
                                        </span>
                                    </div>
                                </TableCell>
                                <TableCell className="px-4 py-4">
                                    <div className="flex items-center gap-2">
                                        <div className={cn(
                                            "h-7 w-7 rounded-lg flex items-center justify-center border",
                                            log.direction === 'OUTGOING' ? "bg-blue-50 border-blue-100 text-blue-600" : "bg-orange-50 border-orange-100 text-orange-600"
                                        )}>
                                            <UserCircle2 className="h-4 w-4" />
                                        </div>
                                        <span className="text-xs font-mono font-bold text-slate-900">
                                            {log.direction === 'OUTGOING' ? log.to : log.from}
                                        </span>
                                    </div>
                                </TableCell>
                                <TableCell className="px-4 py-4 max-w-md">
                                    <p className="text-xs text-slate-600 line-clamp-1 italic hover:line-clamp-none transition-all cursor-default">
                                        {log.content}
                                    </p>
                                </TableCell>
                                <TableCell className="px-6 py-4 text-right">
                                    <div className="flex flex-col items-end gap-1">
                                        <Badge variant={log.status === 'SENT' || log.status === 'RECEIVED' ? 'default' : 'destructive'} 
                                               className="text-[9px] h-4 px-1.5 font-bold uppercase tracking-wider">
                                            {log.status === 'SENT' ? 'SENT' : log.status}
                                        </Badge>
                                        <div className={cn(
                                            "flex items-center gap-1 text-[9px] font-bold uppercase",
                                            log.direction === 'OUTGOING' ? "text-blue-600" : "text-orange-600"
                                        )}>
                                            {log.direction}
                                            {log.direction === 'OUTGOING' ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownLeft className="h-3 w-3" />}
                                        </div>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ))}
                        {filteredLogs.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={4} className="h-48 text-center bg-slate-50/20">
                                    <div className="flex flex-col items-center justify-center space-y-2 opacity-50">
                                        <History size={32} className="text-slate-300" />
                                        <p className="text-xs font-bold text-slate-400 uppercase">Belum ada riwayat</p>
                                    </div>
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
}
