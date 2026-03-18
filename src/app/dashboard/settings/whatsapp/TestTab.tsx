"use client";

import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { 
    Send, 
    Smartphone, 
    MessageSquare, 
    ShieldCheck, 
    CheckCircle2, 
    Loader2,
    Zap,
    MessageCircle,
    Activity
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { PhonePreview } from "./PhonePreview";

export function TestMessage() {
    const [phone, setPhone] = useState("");
    const [message, setMessage] = useState("Halo, ini adalah pesan uji coba dari Sistem Gateway WA Cahaya Qolbu.");
    const [loading, setLoading] = useState(false);

    const handleSend = async () => {
        if (!phone) return toast.error("Nomor telepon wajib diisi");
        if (!message) return toast.error("Pesan tidak boleh kosong");

        setLoading(true);
        try {
            const res = await fetch("/api/whatsapp/send-test", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ phone, message })
            });

            const data = await res.json();
            if (data.success) {
                toast.success("Pesan berhasil dikirim!");
            } else {
                toast.error(data.error || "Gagal mengirim pesan");
            }
        } catch (err) {
            toast.error("Terjadi kesalahan sistem");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 space-y-6">
                <Card className="shadow-sm border-slate-200 rounded-xl overflow-hidden bg-white">
                    <CardHeader className="p-5 border-b border-slate-100 bg-slate-50/50">
                        <div className="flex items-center gap-3">
                            <Send className="h-5 w-5 text-blue-600" />
                            <div>
                                <CardTitle className="text-base font-bold">Uji Coba Kirim</CardTitle>
                                <CardDescription className="text-xs">Verifikasi koneksi gateway secara manual</CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="p-6 space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Nomor Tujuan</Label>
                                <div className="relative">
                                    <div className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 border-r border-slate-200 pr-2">
                                        +62
                                    </div>
                                    <Input
                                        placeholder="81234567890"
                                        className="h-10 pl-14 text-sm font-mono"
                                        value={phone}
                                        onChange={(e) => setPhone(e.target.value)}
                                    />
                                </div>
                                <p className="text-[10px] text-slate-400 font-medium">Input tanpa angka 0 di depan (contoh: 813...)</p>
                            </div>
                            <div className="space-y-2">
                                <Label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Metode</Label>
                                <div className="h-10 px-3 flex items-center bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-600">
                                    <Activity className="h-3 w-3 mr-2" /> REST API GATEWAY
                                </div>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Isi Pesan</Label>
                            <Textarea
                                placeholder="Tulis pesan uji coba anda..."
                                className="min-h-[120px] border-slate-200 rounded-lg text-sm resize-none"
                                value={message}
                                onChange={(e) => setMessage(e.target.value)}
                            />
                        </div>

                        <Button 
                            onClick={handleSend} 
                            disabled={loading}
                            className="w-full h-10 bg-slate-900 hover:bg-black text-white font-bold rounded-lg"
                        >
                            {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
                            Kirim Pesan Uji Coba
                        </Button>
                    </CardContent>
                </Card>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <ComplianceItem icon={ShieldCheck} label="ENCRYPTED" />
                    <ComplianceItem icon={CheckCircle2} label="STABLE" />
                    <ComplianceItem icon={Zap} label="REALTIME" />
                </div>
            </div>

            <div className="lg:col-span-4 flex justify-center">
                <div className="sticky top-6">
                    <PhonePreview text={message} />
                </div>
            </div>
        </div>
    );
}

function ComplianceItem({ icon: Icon, label }: any) {
    return (
        <div className="flex items-center gap-3 bg-slate-50 p-3 rounded-lg border border-slate-200">
            <div className="h-8 w-8 rounded-md bg-white border border-slate-200 flex items-center justify-center text-slate-400">
                <Icon size={14} />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-600">{label}</span>
        </div>
    );
}
