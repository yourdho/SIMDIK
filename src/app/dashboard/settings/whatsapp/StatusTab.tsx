"use client";

import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
    QrCode, 
    Smartphone, 
    CheckCircle2, 
    RefreshCcw, 
    Loader2,
    ShieldCheck,
    Lock,
    Zap,
    Cpu,
    Network,
    Terminal
} from "lucide-react";
import { getQR } from "./actions";
import { cn } from "@/lib/utils";

export function QuickStatus({ status, onRefresh }: any) {
    const [qrData, setQrData] = useState<any>(null);
    const [loadingQR, setLoadingQR] = useState(false);

    const loadQR = async () => {
        setLoadingQR(true);
        try {
            const res = await getQR();
            setQrData(res);
        } catch (err) {
            console.error("QR Load Failed", err);
        } finally {
            setLoadingQR(false);
        }
    };

    useEffect(() => {
        let interval: any;
        
        if (status.status === 'disconnected') {
            loadQR();
            interval = setInterval(loadQR, 5000);
        }

        return () => {
            if (interval) clearInterval(interval);
        };
    }, [status.status]);

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="shadow-sm border-slate-200 rounded-xl overflow-hidden bg-white">
                <CardHeader className="p-5 border-b border-slate-100 bg-slate-50/50">
                    <div className="flex items-center gap-3">
                        <QrCode className="h-5 w-5 text-blue-600" />
                        <div>
                            <CardTitle className="text-base font-bold">Status Koneksi</CardTitle>
                            <CardDescription className="text-xs uppercase tracking-tighter">Sinkronisasi Perangkat</CardDescription>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-6">
                    {status.status === 'connected' ? (
                        <div className="flex flex-col items-center justify-center py-8 space-y-6">
                            <div className="h-32 w-32 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center border-2 border-emerald-200">
                                <Smartphone className="h-16 w-16" />
                            </div>
                            <div className="text-center">
                                <h3 className="text-lg font-bold text-slate-900">WhatsApp Terhubung</h3>
                                <p className="text-sm font-medium text-slate-500 mt-1">Nomor Aktif: <span className="font-mono text-emerald-600">+{status.number}</span></p>
                                <div className="mt-4 inline-flex items-center gap-2 px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-[10px] font-bold uppercase tracking-wider">
                                    <CheckCircle2 className="h-3 w-3" /> Ready to use
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center space-y-6">
                            <div className="bg-slate-50 p-4 rounded-xl border-2 border-slate-100 w-full max-w-[240px]">
                                {loadingQR ? (
                                    <div className="aspect-square flex flex-col items-center justify-center text-slate-400 space-y-3">
                                        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
                                        <span className="text-[10px] font-bold uppercase">Memuat QR...</span>
                                    </div>
                                ) : qrData?.qrCode ? (
                                    <img src={qrData.qrCode} alt="WhatsApp QR" className="w-full aspect-square rounded-lg shadow-sm" />
                                ) : (
                                    <div className="aspect-square flex flex-col items-center justify-center text-slate-300 space-y-2">
                                        <QrCode className="h-12 w-12 opacity-20" />
                                        <Button 
                                            size="sm"
                                            onClick={loadQR} 
                                            className="mt-4 bg-blue-600 hover:bg-blue-700 text-[10px] h-8"
                                        >
                                            <RefreshCcw className="h-3 w-3 mr-2" /> Refresh QR
                                        </Button>
                                    </div>
                                )}
                            </div>
                            
                            <div className="w-full space-y-3">
                                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest text-center">Instruksi:</p>
                                <div className="space-y-2 text-xs text-slate-600">
                                    <div className="flex gap-3 items-center bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                                        <span className="w-5 h-5 bg-slate-200 rounded flex items-center justify-center font-bold text-[10px]">1</span>
                                        <span>Buka WhatsApp di HP Anda</span>
                                    </div>
                                    <div className="flex gap-3 items-center bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                                        <span className="w-5 h-5 bg-slate-200 rounded flex items-center justify-center font-bold text-[10px]">2</span>
                                        <span>Pilih Linked Devices / Perangkat Tertaut</span>
                                    </div>
                                    <div className="flex gap-3 items-center bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                                        <span className="w-5 h-5 bg-slate-200 rounded flex items-center justify-center font-bold text-[10px]">3</span>
                                        <span>Scan QR dalam kotak di atas</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>

            <div className="space-y-6">
                <Card className="border-slate-200 shadow-sm rounded-xl overflow-hidden">
                    <CardHeader className="p-5 border-b border-slate-100 bg-slate-50/50">
                        <div className="flex items-center gap-3">
                            <ShieldCheck className="h-5 w-5 text-emerald-600" />
                            <CardTitle className="text-sm font-bold">System Metadata</CardTitle>
                        </div>
                    </CardHeader>
                    <CardContent className="p-5">
                        <div className="grid grid-cols-2 gap-3">
                            <MetaBox label="SECURITY" value="AES-256" icon={Lock} />
                            <MetaBox label="ENGINE" value="BAILEYS V5" icon={Cpu} />
                            <MetaBox label="STABILITY" value="99.9%" icon={Network} />
                            <MetaBox label="PORT" value="3001" icon={Terminal} />
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-slate-200 shadow-sm rounded-xl bg-gradient-to-br from-blue-50 to-white p-6">
                    <div className="flex items-start gap-4">
                        <div className="h-10 w-10 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                            <Lock className="h-5 w-5" />
                        </div>
                        <div>
                            <h4 className="text-sm font-bold text-slate-900">Enkripsi End-to-End</h4>
                            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                                Keamanan data terjamin melalui protokol Signal. Pesan terenkripsi sebelum meninggalkan server.
                            </p>
                            <Button 
                                variant="outline" 
                                size="sm"
                                onClick={onRefresh} 
                                className="mt-4 w-full text-[10px] font-bold uppercase tracking-wider h-9"
                            >
                                <RefreshCcw className="h-3 w-3 mr-2" /> Force Sync System
                            </Button>
                        </div>
                    </div>
                </Card>
            </div>
        </div>
    );
}

function MetaBox({ label, value, icon: Icon }: any) {
    return (
        <div className="p-3 rounded-lg bg-slate-50 border border-slate-100 flex flex-col gap-1">
            <div className="flex items-center gap-1.5 grayscale opacity-50">
                <Icon size={12} />
                <span className="text-[9px] font-bold text-slate-500 uppercase tracking-tighter">{label}</span>
            </div>
            <div className="text-[12px] font-bold text-slate-900">{value}</div>
        </div>
    );
}
