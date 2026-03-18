"use client";

import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { 
    MessageSquare, 
    Save, 
    Settings2,
    Loader2
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { saveTemplate } from "./actions";
import { PhonePreview } from "./PhonePreview";

export function TemplateEditor({ templates, onRefresh }: any) {
    const [selectedTemplate, setSelectedTemplate] = useState(templates[0] || null);
    const [content, setContent] = useState(selectedTemplate?.content || "");
    const [isActive, setIsActive] = useState(selectedTemplate?.isActive || false);
    const [loading, setLoading] = useState(false);

    if (!selectedTemplate) return <div>No templates found</div>;

    const handleSave = async () => {
        setLoading(true);
        try {
            await saveTemplate(selectedTemplate.slug, content, isActive);
            toast.success("Template berhasil disimpan!");
            onRefresh();
        } catch (err) {
            toast.error("Gagal menyimpan template");
        } finally {
            setLoading(false);
        }
    };

    const handleSelectTemplate = (t: any) => {
        setSelectedTemplate(t);
        setContent(t.content);
        setIsActive(t.isActive);
    };

    const VariableBadge = ({ name, description }: { name: string, description: string }) => (
        <button 
            className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-200 hover:border-blue-400 hover:bg-blue-50 transition-colors text-left"
            onClick={() => setContent((prev: string) => prev + ` {{${name}}}`)}
        >
            <code className="text-[10px] font-bold text-blue-600 bg-blue-100/50 px-1.5 py-0.5 rounded">{`{{${name}}}`}</code>
            <span className="text-[10px] text-slate-500 font-medium">{description}</span>
        </button>
    );

    const variables: Record<string, {name: string, desc: string}[]> = {
        attendance_notification: [
            { name: "nama", desc: "Nama Siswa" },
            { name: "status", desc: "Status Hadir" },
            { name: "jam", desc: "Jam Masuk" },
            { name: "tgl", desc: "Tanggal" }
        ],
        sale_notification: [
            { name: "nama", desc: "Nama Siswa" },
            { name: "total", desc: "Total Belanja" },
            { name: "tgl", desc: "Tanggal" }
        ],
        savings_notification: [
            { name: "nama", desc: "Nama Siswa" },
            { name: "tipe", desc: "Setoran/Penarikan" },
            { name: "jumlah", desc: "Nominal" },
            { name: "saldo", desc: "Sisa Saldo" },
            { name: "tgl", desc: "Tanggal" }
        ]
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-3 space-y-3">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest px-1">Daftar Modul</p>
                <div className="space-y-2">
                    {templates.map((t: any) => (
                        <button
                            key={t.id}
                            onClick={() => handleSelectTemplate(t)}
                            className={`w-full text-left p-3 rounded-xl border transition-all ${
                                selectedTemplate.id === t.id 
                                ? "bg-slate-900 border-slate-900 text-white shadow-md" 
                                : "bg-white border-slate-200 hover:bg-slate-50 text-slate-600"
                            }`}
                        >
                            <div className="flex items-center gap-3">
                                <MessageSquare className={`h-4 w-4 ${selectedTemplate.id === t.id ? "text-blue-400" : "text-slate-400"}`} />
                                <div className="flex-1 min-w-0">
                                    <p className="text-xs font-bold truncate">{t.name}</p>
                                    <Badge variant={t.isActive ? "default" : "secondary"} className="text-[9px] h-4 mt-1">
                                        {t.isActive ? "AKTIF" : "OFF"}
                                    </Badge>
                                </div>
                            </div>
                        </button>
                    ))}
                </div>
            </div>

            <div className="lg:col-span-6 space-y-6">
                <Card className="shadow-sm border-slate-200 rounded-xl overflow-hidden bg-white">
                    <CardHeader className="p-5 border-b border-slate-100 bg-slate-50/50">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <Settings2 className="h-5 w-5 text-blue-600" />
                                <div>
                                    <CardTitle className="text-base font-bold">Konfigurasi Template</CardTitle>
                                    <CardDescription className="text-xs">{selectedTemplate.name}</CardDescription>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <Label htmlFor="active-toggle" className="text-[10px] font-bold text-slate-500 uppercase">Status</Label>
                                <Switch id="active-toggle" checked={isActive} onCheckedChange={setIsActive} />
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="p-6 space-y-4">
                        <div className="space-y-2">
                            <Label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Isi Pesan</Label>
                            <Textarea
                                value={content}
                                onChange={(e) => setContent(e.target.value)}
                                placeholder="Tulis template di sini..."
                                className="min-h-[200px] border-slate-200 rounded-lg text-sm resize-none"
                            />
                        </div>

                        <div className="space-y-3 pt-4 border-t border-slate-100">
                            <Label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Variabel Tersedia</Label>
                            <div className="grid grid-cols-2 gap-2">
                                {variables[selectedTemplate.slug]?.map((v: any, i: number) => (
                                    <VariableBadge key={i} name={v.name} description={v.desc} />
                                ))}
                            </div>
                        </div>

                        <Button 
                            onClick={handleSave} 
                            disabled={loading}
                            className="w-full h-10 bg-slate-900 hover:bg-black text-white font-bold rounded-lg mt-4"
                        >
                            {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
                            Simpan Perubahan
                        </Button>
                    </CardContent>
                </Card>
            </div>

            <div className="lg:col-span-3">
                <div className="sticky top-6">
                    <PhonePreview text={content} />
                </div>
            </div>
        </div>
    );
}
