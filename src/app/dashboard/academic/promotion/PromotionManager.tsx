"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { toast } from "sonner"
import { ArrowRight, CheckCircle, Loader2, RefreshCw, Shuffle, Users, Plus, Trash2 } from "lucide-react"
import { getPromotionPreview, executePromotion, executeRandomDistribution } from "./actions"

interface PromotionManagerProps {
    semesters: any[]
    classes: any[]
}

export function PromotionManager({ semesters, classes }: PromotionManagerProps) {
    const [sourceSemId, setSourceSemId] = useState<string>("")
    const [targetSemId, setTargetSemId] = useState<string>("")
    const [isLoading, setIsLoading] = useState(false)
    const [previewData, setPreviewData] = useState<any[]>([])

    // Shuffle State
    const [shuffleSourceIds, setShuffleSourceIds] = useState<string[]>([])
    const [targetRombelConfigs, setTargetRombelConfigs] = useState<{ id: string, name: string, classId: string, limit: number }[]>([])

    // Only fetch when both are selected and different
    useEffect(() => {
        if (sourceSemId && targetSemId && sourceSemId !== targetSemId) {
            loadPreview()
        } else {
            setPreviewData([])
        }
    }, [sourceSemId, targetSemId])

    async function loadPreview() {
        setIsLoading(true)
        try {
            const data = await getPromotionPreview(sourceSemId, targetSemId)
            // Initialize form state
            const formatted = data.map((item: any) => ({
                ...item,
                targetAction: item.suggestedAction, // MOVE or CREATE
                targetInputs: {
                    rombelId: item.targetMatch?.id || "",
                    newName: item.source.name // Default new name is same as old
                }
            }))
            setPreviewData(formatted)
        } catch (e) {
            toast.error("Gagal memuat preview data")
        } finally {
            setIsLoading(false)
        }
    }

    async function handleExecute() {
        if (!confirm("Apakah anda yakin ingin memproses pergantian semester ini? Data siswa akan dipindahkan.")) return

        setIsLoading(true)
        try {
            const mappings = previewData.map(p => ({
                sourceRombelId: p.source.id,
                targetRombelId: p.targetAction === 'MOVE' ? p.targetInputs.rombelId : undefined,
                action: p.targetAction,
                newRombelName: p.targetAction === 'CREATE' ? p.targetInputs.newName : undefined
            }))

            const res = await executePromotion({
                targetSemesterId: targetSemId,
                mappings
            })

            if (res.success) {
                toast.success("Pergantian semester berhasil diproses!")
                setPreviewData([])
            } else {
                toast.error(res.error || "Gagal memproses")
            }
        } catch (e) {
            toast.error("Terjadi kesalahan sistem")
        } finally {
            setIsLoading(false)
        }
    }

    const updateMapping = (index: number, field: string, value: any) => {
        const newData = [...previewData]
        if (field === 'action') newData[index].targetAction = value
        if (field === 'newName') newData[index].targetInputs.newName = value
        setPreviewData(newData)
    }

    // --- Shuffle Logic ---
    const toggleShuffleSource = (id: string) => {
        setShuffleSourceIds(prev =>
            prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
        )
    }

    const addTargetConfig = () => {
        setTargetRombelConfigs(prev => [
            ...prev,
            { id: Math.random().toString(), name: "", classId: "", limit: 30 }
        ])
    }

    const removeTargetConfig = (id: string) => {
        setTargetRombelConfigs(prev => prev.filter(x => x.id !== id))
    }

    const updateTargetConfig = (id: string, field: string, value: any) => {
        setTargetRombelConfigs(prev => prev.map(x => x.id === id ? { ...x, [field]: value } : x))
    }

    const handleShuffleExecute = async () => {
        if (shuffleSourceIds.length === 0) return toast.error("Pilih minimal satu kelas asal")
        if (targetRombelConfigs.length === 0) return toast.error("Buat minimal satu kelas tujuan")

        // Validation
        const totalSourceStudents = previewData
            .filter(p => shuffleSourceIds.includes(p.source.id))
            .reduce((sum, p) => sum + p.source._count.students, 0)

        const totalCapacity = targetRombelConfigs.reduce((sum, c) => sum + (parseInt(c.limit as any) || 0), 0)

        if (totalCapacity < totalSourceStudents) {
            if (!confirm(`Kapasitas total (${totalCapacity}) lebih kecil dari jumlah siswa (${totalSourceStudents}). Beberapa siswa mungkin tidak mendapatkan kelas. Lanjutkan?`)) return
        }

        if (!confirm("Konfirmasi pengacakan kelas? Siswa akan didistribusikan ulang.")) return

        setIsLoading(true)
        try {
            const res = await executeRandomDistribution(shuffleSourceIds, targetRombelConfigs, targetSemId)
            if (res.success) {
                toast.success("Distribusi acak berhasil!")
                setShuffleSourceIds([])
                setTargetRombelConfigs([])
            } else {
                toast.error(res.error || "Gagal mendistribusikan siswa")
            }
        } catch (e) {
            toast.error("Terjadi kesalahan sistem")
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <div className="space-y-6">
            {/* Configuration Card */}
            <Card className="border-none shadow-sm bg-white rounded-2xl overflow-hidden">
                <CardHeader className="bg-muted/30 border-b border-primary/5 pb-4">
                    <CardTitle className="flex items-center gap-2">
                        <RefreshCw className="h-5 w-5 text-primary" />
                        Konfigurasi Perpindahan
                    </CardTitle>
                    <CardDescription>
                        Pilih semester asal dan semester tujuan untuk memproses kenaikan.
                    </CardDescription>
                </CardHeader>
                <CardContent className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6 items-end">
                    <div className="space-y-2">
                        <Label>Dari Semester (Sumber)</Label>
                        <Select value={sourceSemId} onValueChange={setSourceSemId}>
                            <SelectTrigger className="h-10 rounded-xl">
                                <SelectValue placeholder="Pilih Semester Asal" />
                            </SelectTrigger>
                            <SelectContent>
                                {semesters.map(s => (
                                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="flex justify-center items-center pb-2">
                        <ArrowRight className="text-muted-foreground h-6 w-6" />
                    </div>

                    <div className="space-y-2">
                        <Label>Ke Semester (Tujuan)</Label>
                        <Select value={targetSemId} onValueChange={setTargetSemId}>
                            <SelectTrigger className="h-10 rounded-xl">
                                <SelectValue placeholder="Pilih Semester Tujuan" />
                            </SelectTrigger>
                            <SelectContent>
                                {semesters.map(s => (
                                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </CardContent>
            </Card>

            {/* Main Content Area */}
            {sourceSemId && targetSemId && (
                <Tabs defaultValue="regular" className="w-full">
                    <TabsList className="bg-white p-1 rounded-xl border mb-6">
                        <TabsTrigger value="regular" className="rounded-lg gap-2 data-[state=active]:bg-primary data-[state=active]:text-white">
                            <RepeatIcon /> Pergantian Otomatis
                        </TabsTrigger>
                        <TabsTrigger value="shuffle" className="rounded-lg gap-2 data-[state=active]:bg-primary data-[state=active]:text-white">
                            <Shuffle className="h-4 w-4" /> Acak Kelas (Random)
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="regular" className="space-y-6">
                        <Card className="border-none shadow-sm bg-white rounded-2xl">
                            <CardHeader>
                                <CardTitle>Preview Pemetaan Kelas</CardTitle>
                                <CardDescription>
                                    Tinjau bagaimana kelas akan dipindahkan. Sistem secara otomatis mencocokkan kelas berdasarkan Nama dan Jurusan.
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                {isLoading && previewData.length === 0 ? (
                                    <div className="p-8 text-center text-muted-foreground">
                                        <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2" />
                                        Memuat data kelas...
                                    </div>
                                ) : previewData.length > 0 ? (
                                    <div className="rounded-xl border border-primary/10 overflow-hidden">
                                        <Table>
                                            <TableHeader className="bg-muted/30">
                                                <TableRow>
                                                    <TableHead className="font-bold">Kelas Asal</TableHead>
                                                    <TableHead className="font-bold">Siswa</TableHead>
                                                    <TableHead className="font-bold text-center"><ArrowRight className="h-4 w-4 mx-auto" /></TableHead>
                                                    <TableHead className="font-bold">Aksi Tujuan</TableHead>
                                                    <TableHead className="font-bold">Nama Kelas Baru</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {previewData.map((item, idx) => (
                                                    <TableRow key={item.source.id} className="hover:bg-muted/5">
                                                        <TableCell className="font-medium">
                                                            {item.source.name}
                                                            <div className="text-xs text-muted-foreground">{item.source.major?.name || "-"}</div>
                                                        </TableCell>
                                                        <TableCell>
                                                            <Badge variant="secondary" className="bg-blue-50 text-blue-700">
                                                                {item.source._count.students} Siswa
                                                            </Badge>
                                                        </TableCell>
                                                        <TableCell className="text-center">
                                                            <ArrowRight className="h-4 w-4 mx-auto text-muted-foreground opacity-50" />
                                                        </TableCell>
                                                        <TableCell>
                                                            <div className="flex items-center gap-2">
                                                                {item.targetMatch ? (
                                                                    <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100">
                                                                        Dipindah ke {item.targetMatch.name}
                                                                    </Badge>
                                                                ) : (
                                                                    <Badge variant="outline" className="border-primary/30 text-primary bg-primary/5">
                                                                        Buat Baru
                                                                    </Badge>
                                                                )}
                                                            </div>
                                                        </TableCell>
                                                        <TableCell>
                                                            <Input
                                                                value={item.targetInputs.newName}
                                                                onChange={(e) => updateMapping(idx, 'newName', e.target.value)}
                                                                className="h-8 text-sm"
                                                                placeholder="Nama Kelas Baru"
                                                            />
                                                        </TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    </div>
                                ) : (
                                    <div className="p-8 text-center text-muted-foreground border-dashed border-2 rounded-xl">
                                        Tidak ada rombel ditemukan di semester asal.
                                    </div>
                                )}

                                <div className="mt-6 flex justify-end">
                                    <Button
                                        size="lg"
                                        onClick={handleExecute}
                                        disabled={isLoading || previewData.length === 0}
                                        className="font-bold px-8 shadow-lg shadow-primary/20"
                                    >
                                        {isLoading ? <Loader2 className="animate-spin mr-2" /> : <CheckCircle className="mr-2 h-5 w-5" />}
                                        Proses Perpindahan ({previewData.length} Kelas)
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </TabsContent>

                    <TabsContent value="shuffle" className="space-y-6">
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            {/* Source Selection */}
                            <Card className="border-none shadow-sm bg-white rounded-2xl h-fit">
                                <CardHeader className="bg-indigo-50/50 border-b border-indigo-100 pb-4">
                                    <CardTitle className="text-indigo-950">1. Pilih Kelas Asal</CardTitle>
                                    <CardDescription>Pilih kelas yang siswanya akan diacak.</CardDescription>
                                </CardHeader>
                                <CardContent className="p-0">
                                    <div className="max-h-[400px] overflow-y-auto p-4 space-y-2">
                                        {previewData.length > 0 ? previewData.map((item) => (
                                            <div
                                                key={item.source.id}
                                                className={`flex items-center space-x-3 p-3 rounded-xl border transition-all cursor-pointer ${shuffleSourceIds.includes(item.source.id)
                                                        ? "bg-indigo-50 border-indigo-200"
                                                        : "hover:bg-muted/50 border-transparent"
                                                    }`}
                                                onClick={() => toggleShuffleSource(item.source.id)}
                                            >
                                                <Checkbox checked={shuffleSourceIds.includes(item.source.id)} onCheckedChange={() => toggleShuffleSource(item.source.id)} />
                                                <div className="flex-1">
                                                    <p className="font-bold text-sm text-foreground">{item.source.name}</p>
                                                    <p className="text-xs text-muted-foreground">{item.source.major?.name || "Umum"} • {item.source._count.students} Siswa</p>
                                                </div>
                                            </div>
                                        )) : (
                                            <div className="text-center p-4 text-muted-foreground text-sm">Tidak ada data kelas</div>
                                        )}
                                    </div>
                                    <div className="p-4 border-t bg-muted/10">
                                        <p className="text-sm font-medium text-muted-foreground text-right">
                                            Total Siswa Dipilih: <span className="text-foreground font-bold">{
                                                previewData
                                                    .filter(p => shuffleSourceIds.includes(p.source.id))
                                                    .reduce((sum, p) => sum + p.source._count.students, 0)
                                            }</span>
                                        </p>
                                    </div>
                                </CardContent>
                            </Card>

                            {/* Target Configuration */}
                            <Card className="border-none shadow-sm bg-white rounded-2xl h-fit">
                                <CardHeader className="bg-emerald-50/50 border-b border-emerald-100 pb-4">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <CardTitle className="text-emerald-950">2. Buat Kelas Tujuan</CardTitle>
                                            <CardDescription>Tentukan kelas-kelas baru hasil acakan.</CardDescription>
                                        </div>
                                        <Button size="sm" variant="outline" onClick={addTargetConfig} className="gap-2 border-emerald-200 text-emerald-700 hover:bg-emerald-50">
                                            <Plus className="h-4 w-4" /> Tambah
                                        </Button>
                                    </div>
                                </CardHeader>
                                <CardContent className="p-4 space-y-4">
                                    {targetRombelConfigs.length === 0 && (
                                        <div className="text-center p-8 border-dashed border-2 rounded-xl text-muted-foreground text-sm">
                                            Belum ada kelas tujuan. Klik Tambah untuk membuat kelas baru.
                                        </div>
                                    )}
                                    {targetRombelConfigs.map((config, idx) => (
                                        <div key={config.id} className="p-4 rounded-xl border border-muted bg-card space-y-3 relative group">
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="absolute top-2 right-2 h-6 w-6 text-muted-foreground hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                                                onClick={() => removeTargetConfig(config.id)}
                                            >
                                                <Trash2 className="h-3 w-3" />
                                            </Button>

                                            <div className="grid grid-cols-2 gap-3">
                                                <div className="space-y-1">
                                                    <Label className="text-xs">Nama Kelas</Label>
                                                    <Input
                                                        value={config.name}
                                                        onChange={(e) => updateTargetConfig(config.id, 'name', e.target.value)}
                                                        placeholder="Ex: X-A"
                                                        className="h-8 text-sm"
                                                    />
                                                </div>
                                                <div className="space-y-1">
                                                    <Label className="text-xs">Kapasitas</Label>
                                                    <Input
                                                        type="number"
                                                        value={config.limit}
                                                        onChange={(e) => updateTargetConfig(config.id, 'limit', e.target.value)}
                                                        className="h-8 text-sm"
                                                    />
                                                </div>
                                            </div>
                                            <div className="space-y-1">
                                                <Label className="text-xs">Induk Kelas (Master)</Label>
                                                <Select value={config.classId} onValueChange={(val) => updateTargetConfig(config.id, 'classId', val)}>
                                                    <SelectTrigger className="h-8 text-sm">
                                                        <SelectValue placeholder="Pilih Kelas Master" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {classes.map(c => (
                                                            <SelectItem key={c.id} value={c.id}>{c.name} ({c.major?.name || 'Umum'})</SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                        </div>
                                    ))}
                                </CardContent>
                                <CardFooter className="pt-2 pb-6 border-t bg-emerald-50/10">
                                    <Button
                                        className="w-full font-bold shadow-lg shadow-emerald-500/20 bg-emerald-600 hover:bg-emerald-700"
                                        size="lg"
                                        onClick={handleShuffleExecute}
                                        disabled={isLoading || targetRombelConfigs.length === 0}
                                    >
                                        {isLoading ? <Loader2 className="animate-spin mr-2" /> : <Shuffle className="mr-2 h-4 w-4" />}
                                        Eksekusi Pengacakan
                                    </Button>
                                </CardFooter>
                            </Card>
                        </div>
                    </TabsContent>
                </Tabs>
            )}
        </div>
    )
}

function RepeatIcon() {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <path d="m17 2 4 4-4 4" />
            <path d="M3 11v-1a4 4 0 0 1 4-4h14" />
            <path d="m7 22-4-4 4-4" />
            <path d="M21 13v1a4 4 0 0 1-4 4H3" />
        </svg>
    )
}
