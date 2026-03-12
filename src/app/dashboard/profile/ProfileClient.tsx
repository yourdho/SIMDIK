"use client"

import { useState, useRef } from "react"
import { updateMyProfile } from "./actions"
import { toast } from "sonner"
import { Camera, Save, Loader2, User, Phone, MapPin, Heart, Book, Briefcase, Calendar, CreditCard } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

const RELIGIONS = ["Islam", "Kristen", "Katolik", "Hindu", "Buddha", "Konghucu"]
const GENDERS = [{ value: "L", label: "Laki-laki" }, { value: "P", label: "Perempuan" }]
const MARITAL = ["Belum Menikah", "Menikah", "Cerai Hidup", "Cerai Mati"]

export default function ProfileClient({ teacher, jabatanList }: { teacher: any, jabatanList: any[] }) {
    const [form, setForm] = useState({
        name: teacher?.name ?? "",
        nip: teacher?.nip ?? "",
        nik: teacher?.nik ?? "",
        gender: teacher?.gender ?? "",
        pob: teacher?.pob ?? "",
        dob: teacher?.dob ? new Date(teacher.dob).toISOString().split('T')[0] : "",
        religion: teacher?.religion ?? "",
        nationality: teacher?.nationality ?? "WNI",
        phone: teacher?.phone ?? "",
        address: teacher?.address ?? "",
        maritalStatus: teacher?.maritalStatus ?? "",
        jabatanId: teacher?.jabatanId ?? "",
    })
    const [photo, setPhoto] = useState<string>(teacher?.photo ?? "")
    const [photoBase64, setPhotoBase64] = useState("")
    const [saving, setSaving] = useState(false)
    const fileRef = useRef<HTMLInputElement>(null)

    const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return
        if (file.size > 3 * 1024 * 1024) { toast.error("Foto terlalu besar. Maksimal 3MB."); return }
        const reader = new FileReader()
        reader.onloadend = () => {
            const b64 = reader.result as string
            setPhotoBase64(b64)
            setPhoto(b64)
        }
        reader.readAsDataURL(file)
    }

    const handleSave = async () => {
        if (!form.name.trim()) { toast.error("Nama tidak boleh kosong!"); return }
        setSaving(true)
        const fd = new FormData()
        Object.entries(form).forEach(([k, v]) => fd.append(k, v))
        if (photoBase64) fd.append("photoBase64", photoBase64)
        const res = await updateMyProfile(fd)
        setSaving(false)
        if (res.success) {
            toast.success("Profil berhasil diperbarui!")
            setPhotoBase64("")
        } else {
            toast.error(res.error || "Gagal menyimpan profil")
        }
    }

    const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
        setForm(f => ({ ...f, [k]: e.target.value }))

    if (!teacher) {
        return (
            <div className="flex flex-col items-center justify-center h-96 text-center text-gray-400">
                <User size={64} className="opacity-20 mb-4" />
                <h2 className="text-xl font-bold text-gray-600">Profil Pegawai Belum Terdaftar</h2>
                <p className="text-sm mt-2 max-w-sm">Akun Anda belum dihubungkan ke data pegawai. Silakan hubungi Administrator untuk menautkan profil.</p>
            </div>
        )
    }

    return (
        <div className="max-w-4xl mx-auto space-y-6">

            {/* Header Card with Photo */}
            <div className="relative bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 rounded-2xl overflow-hidden shadow-xl">
                <div className="absolute inset-0 bg-[url('/hero-pattern.svg')] opacity-10" />
                <div className="relative p-8 flex flex-col sm:flex-row items-center gap-6">
                    {/* Photo */}
                    <div className="relative group shrink-0">
                        <div className="h-28 w-28 rounded-2xl overflow-hidden border-4 border-white/30 shadow-xl bg-white/10">
                            {photo ? (
                                <img src={photo} className="h-full w-full object-cover" alt="Foto Profil" />
                            ) : (
                                <div className="h-full w-full flex items-center justify-center text-white text-4xl font-black">
                                    {form.name?.[0] ?? "P"}
                                </div>
                            )}
                        </div>
                        <button
                            onClick={() => fileRef.current?.click()}
                            className="absolute inset-0 rounded-2xl bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                        >
                            <Camera className="text-white" size={28} />
                        </button>
                        <button
                            onClick={() => fileRef.current?.click()}
                            className="absolute -bottom-2 -right-2 h-8 w-8 rounded-full bg-blue-500 border-2 border-white flex items-center justify-center text-white shadow-lg hover:bg-blue-600 transition-colors"
                        >
                            <Camera size={14} />
                        </button>
                        <input type="file" accept="image/*" hidden ref={fileRef} onChange={handlePhotoChange} />
                    </div>

                    <div className="text-center sm:text-left">
                        <h1 className="text-2xl font-black text-white">{form.name || "Nama Pegawai"}</h1>
                        <p className="text-blue-200 font-medium mt-1">
                            {jabatanList.find(j => j.id === form.jabatanId)?.name || teacher?.jabatan?.name || "Staf"}
                        </p>
                        {form.nip && <p className="text-blue-300 text-sm mt-1">NIP: {form.nip}</p>}
                        <p className="text-blue-300 text-xs mt-2 bg-white/10 rounded-full px-3 py-1 inline-block">
                            {photoBase64 ? "📸 Foto baru dipilih — simpan untuk menerapkan" : "Klik foto untuk mengganti"}
                        </p>
                    </div>
                </div>
            </div>

            {/* Form */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                {/* Identitas */}
                <div className="bg-white dark:bg-card rounded-2xl shadow-sm border p-6 space-y-4">
                    <div className="flex items-center gap-2 mb-2">
                        <User size={18} className="text-blue-500" />
                        <h2 className="font-bold text-lg">Identitas Diri</h2>
                    </div>

                    <div className="space-y-1">
                        <Label>Nama Lengkap <span className="text-red-500">*</span></Label>
                        <Input value={form.name} onChange={set("name")} placeholder="Nama lengkap" />
                    </div>
                    <div className="space-y-1">
                        <Label>NIP</Label>
                        <Input value={form.nip} onChange={set("nip")} placeholder="Nomor Induk Pegawai" />
                    </div>
                    <div className="space-y-1">
                        <Label>NIK</Label>
                        <Input value={form.nik} onChange={set("nik")} placeholder="Nomor Induk Kependudukan" />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                            <Label>Jenis Kelamin</Label>
                            <select value={form.gender} onChange={set("gender")}
                                className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring">
                                <option value="">— Pilih —</option>
                                {GENDERS.map(g => <option key={g.value} value={g.value}>{g.label}</option>)}
                            </select>
                        </div>
                        <div className="space-y-1">
                            <Label>Status Nikah</Label>
                            <select value={form.maritalStatus} onChange={set("maritalStatus")}
                                className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring">
                                <option value="">— Pilih —</option>
                                {MARITAL.map(m => <option key={m} value={m}>{m}</option>)}
                            </select>
                        </div>
                    </div>
                </div>

                {/* Kelahiran & Agama */}
                <div className="bg-white dark:bg-card rounded-2xl shadow-sm border p-6 space-y-4">
                    <div className="flex items-center gap-2 mb-2">
                        <Calendar size={18} className="text-purple-500" />
                        <h2 className="font-bold text-lg">Kelahiran & Agama</h2>
                    </div>

                    <div className="space-y-1">
                        <Label>Tempat Lahir</Label>
                        <Input value={form.pob} onChange={set("pob")} placeholder="Kota kelahiran" />
                    </div>
                    <div className="space-y-1">
                        <Label>Tanggal Lahir</Label>
                        <Input type="date" value={form.dob} onChange={set("dob")} />
                    </div>
                    <div className="space-y-1">
                        <Label>Agama</Label>
                        <select value={form.religion} onChange={set("religion")}
                            className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring">
                            <option value="">— Pilih —</option>
                            {RELIGIONS.map(r => <option key={r} value={r}>{r}</option>)}
                        </select>
                    </div>
                    <div className="space-y-1">
                        <Label>Kewarganegaraan</Label>
                        <Input value={form.nationality} onChange={set("nationality")} placeholder="WNI / WNA" />
                    </div>
                </div>

                {/* Kontak */}
                <div className="bg-white dark:bg-card rounded-2xl shadow-sm border p-6 space-y-4">
                    <div className="flex items-center gap-2 mb-2">
                        <Phone size={18} className="text-green-500" />
                        <h2 className="font-bold text-lg">Kontak & Alamat</h2>
                    </div>

                    <div className="space-y-1">
                        <Label>No. HP / WhatsApp</Label>
                        <Input value={form.phone} onChange={set("phone")} placeholder="08xx-xxxx-xxxx" type="tel" />
                    </div>
                    <div className="space-y-1">
                        <Label>Alamat Lengkap</Label>
                        <textarea
                            value={form.address}
                            onChange={set("address")}
                            rows={4}
                            placeholder="Jl. ..."
                            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                        />
                    </div>
                </div>

                {/* Jabatan */}
                <div className="bg-white dark:bg-card rounded-2xl shadow-sm border p-6 space-y-4">
                    <div className="flex items-center gap-2 mb-2">
                        <Briefcase size={18} className="text-orange-500" />
                        <h2 className="font-bold text-lg">Data Kepegawaian</h2>
                    </div>

                    <div className="space-y-1">
                        <Label>Jabatan / Posisi</Label>
                        <select value={form.jabatanId} onChange={set("jabatanId")}
                            className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring">
                            <option value="">— Pilih Jabatan —</option>
                            {jabatanList.map(j => <option key={j.id} value={j.id}>{j.name}</option>)}
                        </select>
                    </div>

                    {/* Info card */}
                    <div className="bg-blue-50 dark:bg-blue-500/10 rounded-xl p-4 border border-blue-100 dark:border-blue-500/20 mt-4">
                        <p className="text-xs text-blue-600 dark:text-blue-400 font-medium leading-relaxed">
                            ℹ️ Untuk mengubah data kepegawaian lainnya seperti rombel wali kelas, jadwal mengajar, atau absensi — silakan hubungi Administrator atau akses menu <strong>Kepegawaian</strong>.
                        </p>
                    </div>
                </div>
            </div>

            {/* Save Button */}
            <div className="flex justify-end">
                <Button
                    onClick={handleSave}
                    disabled={saving}
                    className="h-12 px-8 text-base font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-lg shadow-blue-500/30 transition-all"
                >
                    {saving ? <><Loader2 className="animate-spin mr-2" size={18} /> Menyimpan...</> : <><Save className="mr-2" size={18} /> Simpan Profil</>}
                </Button>
            </div>
        </div>
    )
}
