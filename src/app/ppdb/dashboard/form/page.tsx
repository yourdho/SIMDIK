"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"
import { savePpdbCompleteData, getCandidateData } from "@/app/ppdb/dashboard/form/actions"
import { Loader2, ArrowLeft, Save, FileCheck, MapPin, Users, GraduationCap, School } from "lucide-react"
import Link from "next/link"

export default function CompleteDataPage() {
    const router = useRouter()
    const [loading, setLoading] = useState(false)
    const [fetching, setFetching] = useState(true)
    const [studentId, setStudentId] = useState("")
    const [masterData, setMasterData] = useState<any>({ schoolLevels: [], majors: [] })
    
    // Form States
    const [formData, setFormData] = useState({
        registrationPath: "ZONASI",
        schoolLevelId: "",
        majorChoiceId: "",
        secondMajorChoiceId: "",
        
        // Pribadi
        gender: "Laki-laki",
        placeOfBirth: "",
        dateOfBirth: "",
        religion: "Islam",
        citizenship: "WNI",
        anakKe: "1",
        jumlahSaudara: "1",
        
        // Alamat
        fullAddress: "",
        rt: "",
        rw: "",
        village: "",
        district: "",
        city: "",
        province: "",
        postalCode: "",
        distanceToSchool: "1",
        
        // Orang Tua
        fatherName: "",
        fatherNik: "",
        fatherJob: "",
        fatherEducation: "",
        fatherIncome: "",
        motherName: "",
        motherNik: "",
        motherJob: "",
        motherEducation: "",
        motherIncome: "",
        guardianPhone: "",
        
        // Sekolah Asal
        schoolName: "",
        npsn: "",
        graduationYear: "",
        unScore: "",
    })

    useEffect(() => {
        async function loadData() {
            try {
                const data = await getCandidateData()
                if (data?.id) {
                    setStudentId(data.id)
                    setMasterData({ schoolLevels: data.schoolLevels || [], majors: data.majors || [] })
                    
                    // Remove null values so defaults are kept and Radix UI doesn't crash
                    const sanitizedData: any = {}
                    for (const key in data) {
                        if (data[key] !== null && data[key] !== undefined && key !== 'schoolLevels' && key !== 'majors') {
                            sanitizedData[key] = String(data[key])
                        }
                    }
                    setFormData(prev => ({ ...prev, ...sanitizedData }))
                }
            } catch (err) {
                console.error(err)
            } finally {
                setFetching(false)
            }
        }
        loadData()
    }, [])

    const handleChange = (field: string, value: string) => {
        setFormData(prev => ({ ...prev, [field]: value }))
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        const res = await savePpdbCompleteData(studentId, formData)
        setLoading(false)

        if (res.error) {
            toast.error(res.error)
        } else {
            toast.success("Data berhasil disimpan!", { description: "Langkah selanjutnya: Lengkapi Berkas Dokumen" })
            router.push("/ppdb/dashboard/documents")
        }
    }

    if (fetching) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center">
                <Loader2 className="h-10 w-10 text-emerald-500 animate-spin" />
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900 selection:bg-emerald-500/30 font-sans pb-20">
            {/* Header */}
            <header className="bg-white border-b border-slate-200 sticky top-0 z-50 shadow-sm">
                <div className="max-w-4xl mx-auto px-6 h-16 flex items-center justify-between">
                    <Link href="/ppdb/dashboard" className="flex items-center gap-2 text-slate-500 hover:text-emerald-600 transition-colors group">
                        <ArrowLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform" />
                        <span className="text-xs font-black uppercase tracking-widest">Kembali</span>
                    </Link>
                    <span className="font-black tracking-tight text-emerald-600">Lengkapi Data</span>
                </div>
            </header>

            <main className="max-w-4xl mx-auto px-6 py-10 space-y-8">
                <div className="space-y-3">
                    <h1 className="text-3xl font-black text-slate-900">Formulir Pendaftaran PPDB</h1>
                    <p className="text-slate-600 leading-relaxed">
                        Silakan isi data di bawah ini dengan lengkap dan benar sesuai dengan dokumen asli (Kartu Keluarga, Akta Kelahiran, dll).
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-8">
                    
                    {/* Jalur Pendaftaran & Jurusan */}
                    <Card className="border-0 shadow-xl shadow-slate-200/50 rounded-3xl overflow-hidden bg-white">
                        <CardHeader className="border-b border-slate-100 bg-emerald-50/50 pb-4">
                            <CardTitle className="text-lg flex items-center gap-2 text-emerald-700">
                                <School className="h-5 w-5" /> Pilihan Pendaftaran
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
                            <div className="space-y-3">
                                <Label className="text-slate-700 font-semibold">Jalur Pendaftaran</Label>
                                <Select value={formData.registrationPath} onValueChange={(val) => handleChange("registrationPath", val)}>
                                    <SelectTrigger className="bg-white border-slate-200 h-12 shadow-sm text-slate-900 focus:ring-emerald-500">
                                        <SelectValue placeholder="Pilih Jalur" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="ZONASI">Jalur Zonasi</SelectItem>
                                        <SelectItem value="PRESTASI">Jalur Prestasi</SelectItem>
                                        <SelectItem value="AFIRMASI">Jalur Afirmasi</SelectItem>
                                        <SelectItem value="PINDAH_TUGAS">Jalur Pindah Tugas Orang Tua</SelectItem>
                                    </SelectContent>
                                </Select>
                                <p className="text-xs text-slate-500">Pilih jalur penerimaan yang sesuai dengan dokumen Anda.</p>
                            </div>

                            {masterData.schoolLevels.length > 0 && (
                                <div className="space-y-3">
                                    <Label className="text-slate-700 font-semibold">Tingkatan Tujuan</Label>
                                    <Select value={formData.schoolLevelId} onValueChange={(val) => handleChange("schoolLevelId", val)}>
                                        <SelectTrigger className="bg-white border-slate-200 h-12 shadow-sm text-slate-900 focus:ring-emerald-500">
                                            <SelectValue placeholder="Pilih Tingkatan Sekolah" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {masterData.schoolLevels.map((lvl: any) => (
                                                <SelectItem key={lvl.id} value={lvl.id}>{lvl.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <p className="text-xs text-slate-500">Pilih SMP / SMK / Sederajat.</p>
                                </div>
                            )}

                            {formData.schoolLevelId && masterData.schoolLevels.find((l: any) => l.id === formData.schoolLevelId)?.name?.toLowerCase().includes("smk") && masterData.majors.length > 0 && (
                                <div className="space-y-3 md:col-span-2">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="space-y-3">
                                            <Label className="text-slate-700 font-semibold">Jurusan Pilihan Pertama</Label>
                                            <Select value={formData.majorChoiceId} onValueChange={(val) => handleChange("majorChoiceId", val)}>
                                                <SelectTrigger className="bg-white border-slate-200 h-12 shadow-sm text-slate-900 focus:ring-emerald-500">
                                                    <SelectValue placeholder="Pilih Jurusan ke-1" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {masterData.majors.map((m: any) => (
                                                        <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="space-y-3">
                                            <Label className="text-slate-700 font-semibold">Jurusan Pilihan Kedua</Label>
                                            <Select value={formData.secondMajorChoiceId} onValueChange={(val) => handleChange("secondMajorChoiceId", val)}>
                                                <SelectTrigger className="bg-white border-slate-200 h-12 shadow-sm text-slate-900 focus:ring-emerald-500">
                                                    <SelectValue placeholder="Pilih Jurusan ke-2" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {masterData.majors.map((m: any) => (
                                                        <SelectItem key={m.id} value={m.id} disabled={m.id === formData.majorChoiceId}>{m.name}</SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </div>
                                    <p className="text-xs text-slate-500">Wajib diisi untuk pendaftaran tingkat SMK. Pastikan Pilihan 1 dan 2 berbeda.</p>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Data Pribadi */}
                    <Card className="border-0 shadow-xl shadow-slate-200/50 rounded-3xl overflow-hidden bg-white">
                        <CardHeader className="border-b border-slate-100 bg-slate-50/50 pb-4">
                            <CardTitle className="text-lg flex items-center gap-2 text-slate-800">
                                <FileCheck className="h-5 w-5 text-indigo-500" /> Identitas Tambahan
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
                            <div className="space-y-3">
                                <Label className="text-slate-700 font-semibold">Jenis Kelamin</Label>
                                <Select value={formData.gender} onValueChange={(val) => handleChange("gender", val)}>
                                    <SelectTrigger className="bg-white border-slate-200 h-12 shadow-sm text-slate-900">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="Laki-laki">Laki-laki</SelectItem>
                                        <SelectItem value="Perempuan">Perempuan</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-3">
                                <Label className="text-slate-700 font-semibold">Agama</Label>
                                <Select value={formData.religion} onValueChange={(val) => handleChange("religion", val)}>
                                    <SelectTrigger className="bg-white border-slate-200 h-12 shadow-sm text-slate-900">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="Islam">Islam</SelectItem>
                                        <SelectItem value="Kristen">Kristen</SelectItem>
                                        <SelectItem value="Katolik">Katolik</SelectItem>
                                        <SelectItem value="Hindu">Hindu</SelectItem>
                                        <SelectItem value="Buddha">Buddha</SelectItem>
                                        <SelectItem value="Konghucu">Konghucu</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-3">
                                <Label className="text-slate-700 font-semibold">Tempat Lahir</Label>
                                <Input required value={formData.placeOfBirth} onChange={(e) => handleChange("placeOfBirth", e.target.value)} className="bg-white border-slate-200 h-12 text-slate-900 shadow-sm" />
                            </div>
                            <div className="space-y-3">
                                <Label className="text-slate-700 font-semibold">Tanggal Lahir</Label>
                                <Input required type="date" value={formData.dateOfBirth} onChange={(e) => handleChange("dateOfBirth", e.target.value)} className="bg-white border-slate-200 h-12 text-slate-900 shadow-sm" />
                            </div>
                            <div className="space-y-3">
                                <Label className="text-slate-700 font-semibold">Anak Ke-</Label>
                                <Input type="number" min="1" value={formData.anakKe} onChange={(e) => handleChange("anakKe", e.target.value)} className="bg-white border-slate-200 h-12 text-slate-900 shadow-sm" />
                            </div>
                            <div className="space-y-3">
                                <Label className="text-slate-700 font-semibold">Jumlah Saudara</Label>
                                <Input type="number" min="0" value={formData.jumlahSaudara} onChange={(e) => handleChange("jumlahSaudara", e.target.value)} className="bg-white border-slate-200 h-12 text-slate-900 shadow-sm" />
                            </div>
                        </CardContent>
                    </Card>

                    {/* Data Alamat */}
                    <Card className="border-0 shadow-xl shadow-slate-200/50 rounded-3xl overflow-hidden bg-white">
                        <CardHeader className="border-b border-slate-100 bg-slate-50/50 pb-4">
                            <CardTitle className="text-lg flex items-center gap-2 text-slate-800">
                                <MapPin className="h-5 w-5 text-blue-500" /> Alamat Lengkap
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-8 space-y-8">
                            <div className="space-y-3">
                                <Label className="text-slate-700 font-semibold">Alamat Rumah (Nama Jalan/Dusun/Perumahan)</Label>
                                <Textarea required value={formData.fullAddress} onChange={(e) => handleChange("fullAddress", e.target.value)} className="bg-white border-slate-200 min-h-[100px] text-slate-900 shadow-sm resize-none" placeholder="Contoh: Jl. Merdeka No. 10 Blok B" />
                            </div>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                                <div className="space-y-3">
                                    <Label className="text-slate-700 font-semibold">RT</Label>
                                    <Input required value={formData.rt} onChange={(e) => handleChange("rt", e.target.value)} className="bg-white border-slate-200 h-12 text-slate-900 shadow-sm" placeholder="001" />
                                </div>
                                <div className="space-y-3">
                                    <Label className="text-slate-700 font-semibold">RW</Label>
                                    <Input required value={formData.rw} onChange={(e) => handleChange("rw", e.target.value)} className="bg-white border-slate-200 h-12 text-slate-900 shadow-sm" placeholder="002" />
                                </div>
                                <div className="space-y-3 md:col-span-2">
                                    <Label className="text-slate-700 font-semibold">Desa / Kelurahan</Label>
                                    <Input required value={formData.village} onChange={(e) => handleChange("village", e.target.value)} className="bg-white border-slate-200 h-12 text-slate-900 shadow-sm" />
                                </div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                <div className="space-y-3">
                                    <Label className="text-slate-700 font-semibold">Kecamatan</Label>
                                    <Input required value={formData.district} onChange={(e) => handleChange("district", e.target.value)} className="bg-white border-slate-200 h-12 text-slate-900 shadow-sm" />
                                </div>
                                <div className="space-y-3">
                                    <Label className="text-slate-700 font-semibold">Kota / Kabupaten</Label>
                                    <Input required value={formData.city} onChange={(e) => handleChange("city", e.target.value)} className="bg-white border-slate-200 h-12 text-slate-900 shadow-sm" />
                                </div>
                                <div className="space-y-3">
                                    <Label className="text-slate-700 font-semibold">Provinsi</Label>
                                    <Input required value={formData.province} onChange={(e) => handleChange("province", e.target.value)} className="bg-white border-slate-200 h-12 text-slate-900 shadow-sm" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Data Orang Tua */}
                    <Card className="border-0 shadow-xl shadow-slate-200/50 rounded-3xl overflow-hidden bg-white">
                        <CardHeader className="border-b border-slate-100 bg-slate-50/50 pb-4">
                            <CardTitle className="text-lg flex items-center gap-2 text-slate-800">
                                <Users className="h-5 w-5 text-amber-500" /> Data Orang Tua
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-8 space-y-10">
                            {/* Ayah */}
                            <div className="space-y-6">
                                <h4 className="font-bold text-slate-800 border-b border-slate-200 pb-3 flex items-center gap-2">
                                    <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded text-xs">A</span> Data Ayah Kandung
                                </h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-3">
                                        <Label className="text-slate-700 font-semibold">Nama Ayah</Label>
                                        <Input required value={formData.fatherName} onChange={(e) => handleChange("fatherName", e.target.value)} className="bg-white border-slate-200 h-12 text-slate-900 shadow-sm" />
                                    </div>
                                    <div className="space-y-3">
                                        <Label className="text-slate-700 font-semibold">NIK Ayah (Sesuai KK)</Label>
                                        <Input value={formData.fatherNik} onChange={(e) => handleChange("fatherNik", e.target.value)} className="bg-white border-slate-200 h-12 text-slate-900 shadow-sm" />
                                    </div>
                                    <div className="space-y-3">
                                        <Label className="text-slate-700 font-semibold">Pekerjaan Ayah</Label>
                                        <Input value={formData.fatherJob} onChange={(e) => handleChange("fatherJob", e.target.value)} className="bg-white border-slate-200 h-12 text-slate-900 shadow-sm" />
                                    </div>
                                    <div className="space-y-3">
                                        <Label className="text-slate-700 font-semibold">Penghasilan Per Bulan</Label>
                                        <Select value={formData.fatherIncome} onValueChange={(val) => handleChange("fatherIncome", val)}>
                                            <SelectTrigger className="bg-white border-slate-200 h-12 shadow-sm text-slate-900">
                                                <SelectValue placeholder="Pilih Range Penghasilan" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="< 1 Juta">&lt; 1 Juta</SelectItem>
                                                <SelectItem value="1 - 3 Juta">1 - 3 Juta</SelectItem>
                                                <SelectItem value="3 - 5 Juta">3 - 5 Juta</SelectItem>
                                                <SelectItem value="> 5 Juta">&gt; 5 Juta</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                            </div>

                            {/* Ibu */}
                            <div className="space-y-6">
                                <h4 className="font-bold text-slate-800 border-b border-slate-200 pb-3 flex items-center gap-2">
                                    <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded text-xs">B</span> Data Ibu Kandung
                                </h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-3">
                                        <Label className="text-slate-700 font-semibold">Nama Ibu</Label>
                                        <Input required value={formData.motherName} onChange={(e) => handleChange("motherName", e.target.value)} className="bg-white border-slate-200 h-12 text-slate-900 shadow-sm" />
                                    </div>
                                    <div className="space-y-3">
                                        <Label className="text-slate-700 font-semibold">NIK Ibu (Sesuai KK)</Label>
                                        <Input value={formData.motherNik} onChange={(e) => handleChange("motherNik", e.target.value)} className="bg-white border-slate-200 h-12 text-slate-900 shadow-sm" />
                                    </div>
                                    <div className="space-y-3">
                                        <Label className="text-slate-700 font-semibold">Pekerjaan Ibu</Label>
                                        <Input value={formData.motherJob} onChange={(e) => handleChange("motherJob", e.target.value)} className="bg-white border-slate-200 h-12 text-slate-900 shadow-sm" />
                                    </div>
                                    <div className="space-y-3">
                                        <Label className="text-slate-700 font-semibold">Penghasilan Per Bulan</Label>
                                        <Select value={formData.motherIncome} onValueChange={(val) => handleChange("motherIncome", val)}>
                                            <SelectTrigger className="bg-white border-slate-200 h-12 shadow-sm text-slate-900">
                                                <SelectValue placeholder="Pilih Range Penghasilan" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="< 1 Juta">&lt; 1 Juta</SelectItem>
                                                <SelectItem value="1 - 3 Juta">1 - 3 Juta</SelectItem>
                                                <SelectItem value="3 - 5 Juta">3 - 5 Juta</SelectItem>
                                                <SelectItem value="> 5 Juta">&gt; 5 Juta</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                            </div>
                            
                            <div className="bg-amber-50 p-6 rounded-2xl border border-amber-100">
                                <div className="space-y-3">
                                    <Label className="text-slate-800 font-bold text-base">Nomor HP/WA Orang Tua yang Bisa Dihubungi *</Label>
                                    <Input required value={formData.guardianPhone} onChange={(e) => handleChange("guardianPhone", e.target.value)} className="bg-white border-amber-200 h-14 text-slate-900 shadow-sm font-semibold text-lg" placeholder="0812..." />
                                    <p className="text-amber-700 text-sm">Nomor ini akan digunakan oleh panitia PPDB untuk memberikan informasi kelulusan.</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Sekolah Asal */}
                    <Card className="border-0 shadow-xl shadow-slate-200/50 rounded-3xl overflow-hidden bg-white">
                        <CardHeader className="border-b border-slate-100 bg-slate-50/50 pb-4">
                            <CardTitle className="text-lg flex items-center gap-2 text-slate-800">
                                <GraduationCap className="h-5 w-5 text-rose-500" /> Data Sekolah Asal
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
                            <div className="space-y-3">
                                <Label className="text-slate-700 font-semibold">Nama Sekolah Asal *</Label>
                                <Input required placeholder="Contoh: SMP Negeri 1 Jakarta" value={formData.schoolName} onChange={(e) => handleChange("schoolName", e.target.value)} className="bg-white border-slate-200 h-12 text-slate-900 shadow-sm" />
                            </div>
                            <div className="space-y-3">
                                <Label className="text-slate-700 font-semibold">NPSN Sekolah Asal</Label>
                                <Input value={formData.npsn} onChange={(e) => handleChange("npsn", e.target.value)} className="bg-white border-slate-200 h-12 text-slate-900 shadow-sm" />
                            </div>
                            <div className="space-y-3">
                                <Label className="text-slate-700 font-semibold">Tahun Lulus</Label>
                                <Input type="number" required value={formData.graduationYear} onChange={(e) => handleChange("graduationYear", e.target.value)} className="bg-white border-slate-200 h-12 text-slate-900 shadow-sm" placeholder="2025" />
                            </div>
                        </CardContent>
                    </Card>

                    <Button type="submit" disabled={loading} size="lg" className="w-full h-16 rounded-2xl text-lg font-black bg-emerald-600 hover:bg-emerald-700 text-white shadow-xl shadow-emerald-600/30 transition-all hover:scale-[1.01]">
                        {loading ? <Loader2 className="mr-2 h-6 w-6 animate-spin" /> : <Save className="mr-2 h-6 w-6" />}
                        Simpan Formulir Pendaftaran
                    </Button>
                </form>
            </main>
        </div>
    )
}
