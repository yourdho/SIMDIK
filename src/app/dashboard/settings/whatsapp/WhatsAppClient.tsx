"use client";

import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
    MessageSquare,
    QrCode,
    Settings2,
    History,
    Send,
    RefreshCcw,
    LogOut,
    Smartphone,
    CheckCircle2,
    XCircle,
    Loader2,
    Zap,
    MessageCircle
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
    fetchWAStatus,
    logoutWA,
    getTemplates,
    getMessageLogs
} from "./actions";
import { QuickStatus } from "./StatusTab";
import { TemplateEditor } from "./TemplateTab";
import { LogsTable } from "./LogsTab";
import { TestMessage } from "./TestTab";

export function WhatsAppClient({ initialTemplates, initialStatus, initialLogs }: any) {
    const [templates, setTemplates] = useState(initialTemplates);
    const [status, setStatus] = useState(initialStatus);
    const [logs, setLogs] = useState(initialLogs);
    const [activeTab, setActiveTab] = useState("status");
    const [loading, setLoading] = useState(false);

    const refreshStatus = async () => {
        setLoading(true);
        try {
            const newStatus = await fetchWAStatus();
            setStatus(newStatus);
            if (newStatus.status === 'connected') {
                toast.success("WhatsApp Terhubung!");
            }
        } catch (err) {
            toast.error("Gagal sinkronisasi status");
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = async () => {
        if (!confirm("Apakah anda yakin ingin memutuskan koneksi WhatsApp?")) return;
        setLoading(true);
        try {
            await logoutWA();
            setStatus({ status: 'disconnected', number: null });
            toast.success("Berhasil diputuskan");
        } catch (err) {
            toast.error("Gagal logout");
        } finally {
            setLoading(false);
        }
    };

    // Real-time auto refresh (Status & Logs) - Only runs when in WA Menu
    useEffect(() => {
        const interval = setInterval(async () => {
            try {
                // Parallel fetch for efficiency
                const [newStatus, newLogs] = await Promise.all([
                    fetchWAStatus(),
                    getMessageLogs()
                ]);
                
                setStatus(newStatus);
                setLogs(newLogs);

                // Stop polling if we just got connected (optional, but status will keep syncing)
            } catch (err) {
                console.error("Auto-sync failed", err);
            }
        }, 5000); // 5 seconds polling

        return () => {
            console.log("[WA-MENU] Cleaning up real-time refresh");
            clearInterval(interval);
        };
    }, []);

    return (
        <div className="max-w-7xl mx-auto space-y-6">
            {/* Standard Header */}
            <Card className="border-none shadow-sm bg-slate-900 text-white rounded-xl overflow-hidden">
                <CardContent className="p-6">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                            <div className={cn(
                                "h-12 w-12 rounded-lg flex items-center justify-center bg-white/10 border border-white/20",
                                status.status === 'connected' ? "text-emerald-400" : "text-slate-400"
                            )}>
                                <MessageSquare className="h-6 w-6" />
                            </div>
                            <div>
                                <h1 className="text-xl font-bold flex items-center gap-2">
                                    WhatsApp Gateway
                                    {status.status === 'connected' && (
                                        <Badge className="bg-emerald-500 hover:bg-emerald-600 text-[10px] h-5 uppercase tracking-tighter">ONLINE</Badge>
                                    )}
                                </h1>
                                <p className="text-sm text-slate-400">Sistem Notifikasi Sekolah</p>
                            </div>
                        </div>

                        <div className="flex items-center gap-3">
                            {status.status === 'connected' && (
                                <div className="hidden md:block text-right mr-3 pr-3 border-r border-white/10">
                                    <p className="text-[10px] text-slate-500 uppercase font-bold">Terhubung</p>
                                    <p className="text-sm font-mono text-emerald-400">{status.number}</p>
                                </div>
                            )}
                            <div className="flex gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={refreshStatus}
                                    disabled={loading}
                                    className="border-white/10 bg-white/5 hover:bg-white/10 text-white h-9"
                                >
                                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCcw className="h-4 w-4 mr-2" />}
                                    Refresh
                                </Button>
                                {status.status === 'connected' && (
                                    <Button
                                        variant="destructive"
                                        size="sm"
                                        onClick={handleLogout}
                                        className="h-9"
                                    >
                                        <LogOut className="h-4 w-4 mr-2" />
                                        Disconnect
                                    </Button>
                                )}
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Standard Tabs */}
            <Tabs defaultValue="status" className="w-full" onValueChange={setActiveTab}>
                <TabsList className="grid grid-cols-2 md:grid-cols-4 w-full h-auto p-1 bg-slate-100 rounded-lg">
                    <TabsTrigger value="status" className="py-2.5 rounded-md text-xs font-semibold uppercase tracking-wider">
                        <QrCode size={16} className="mr-2 hidden sm:inline" /> Koneksi
                    </TabsTrigger>
                    <TabsTrigger value="templates" className="py-2.5 rounded-md text-xs font-semibold uppercase tracking-wider">
                        <Settings2 size={16} className="mr-2 hidden sm:inline" /> Template
                    </TabsTrigger>
                    <TabsTrigger value="logs" className="py-2.5 rounded-md text-xs font-semibold uppercase tracking-wider">
                        <History size={16} className="mr-2 hidden sm:inline" /> Riwayat
                    </TabsTrigger>
                    <TabsTrigger value="test" className="py-2.5 rounded-md text-xs font-semibold uppercase tracking-wider">
                        <Send size={16} className="mr-2 hidden sm:inline" /> Uji Kirim
                    </TabsTrigger>
                </TabsList>

                <div className="mt-6">
                    <TabsContent value="status" className="mt-0 focus-visible:ring-0">
                        <QuickStatus status={status} onRefresh={refreshStatus} />
                    </TabsContent>

                    <TabsContent value="templates" className="mt-0 focus-visible:ring-0">
                        <TemplateEditor templates={templates} onRefresh={async () => {
                            const t = await getTemplates();
                            setTemplates(t);
                        }} />
                    </TabsContent>

                    <TabsContent value="logs" className="mt-0 focus-visible:ring-0">
                        <LogsTable initialLogs={logs} />
                    </TabsContent>

                    <TabsContent value="test" className="mt-0 focus-visible:ring-0">
                        <TestMessage />
                    </TabsContent>
                </div>
            </Tabs>
        </div>
    );
}
