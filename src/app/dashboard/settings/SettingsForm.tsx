"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { updateSchoolProfile } from "./actions"
import { toast } from "sonner"
import { Loader2, Save, Upload, Building2 } from "lucide-react"

/* eslint-disable @next/next/no-img-element */

export function SettingsForm({ initialData }: { initialData: any }) {
    const [loading, setLoading] = useState(false)
    // Keep local state for input values to support controlled components if needed, or simply defaultValue
    // Using defaultValue is simpler if we rely on FormData, but controlled allows "Clear" etc.
    // I'll use controlled to match previous style.
    const [formData, setFormData] = useState({
        name: initialData?.name || "Sistem Informasi Sekolah",
        address: initialData?.address || "",
        village: initialData?.village || "",
        district: initialData?.district || "",
        city: initialData?.city || "",
        province: initialData?.province || "",
        phone: initialData?.phone || "",
        email: initialData?.email || "",
        website: initialData?.website || "",
        latitude: initialData?.latitude || -6.2,
        longitude: initialData?.longitude || 106.816666,
        radius: initialData?.radius || 100
    })

    // Preview for new logo selection
    const [preview, setPreview] = useState<string | null>(initialData?.logo || null)

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (file) {
            const objectUrl = URL.createObjectURL(file)
            setPreview(objectUrl)
        }
    }

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        setLoading(true)

        const payload = new FormData(e.currentTarget)

        try {
            const result = await updateSchoolProfile(payload)
            if (result.success) {
                toast.success("Pengaturan berhasil disimpan")
            } else {
                toast.error(result.error || "Gagal menyimpan")
            }
        } catch (error) {
            toast.error("Terjadi kesalahan sistem")
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="max-w-4xl bg-white p-8 rounded-[2rem] shadow-sm border border-primary/5">
            <h2 className="text-xl font-bold mb-8 flex items-center gap-2">
                <Building2 className="w-6 h-6 text-primary" />
                Informasi Sekolah
            </h2>

            <form onSubmit={handleSubmit} className="space-y-8">
                <div className="flex flex-col md:flex-row gap-8">
                    {/* Logo Section */}
                    <div className="flex flex-col gap-3">
                        <Label>Logo Sekolah</Label>
                        <div className="relative group w-32 h-32 rounded-2xl border-2 border-dashed border-muted-foreground/25 hover:border-primary transition-colors overflow-hidden flex items-center justify-center bg-muted/10">
                            {preview ? (
                                <img src={preview} alt="Logo Preview" className="w-full h-full object-contain p-2" />
                            ) : (
                                <Building2 className="w-10 h-10 text-muted-foreground/40" />
                            )}

                            <label className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer text-white font-medium text-xs">
                                <Upload className="w-5 h-5 mb-1" />
                                Upload
                                <input
                                    type="file"
                                    name="logo"
                                    className="hidden"
                                    accept="image/png, image/jpeg, image/jpg"
                                    onChange={handleFileChange}
                                />
                            </label>
                        </div>
                        <p className="text-[10px] text-muted-foreground text-center max-w-[128px]">
                            Format: PNG/JPG<br />Maks: 2MB
                        </p>
                    </div>

                    {/* Main Fields */}
                    <div className="flex-1 space-y-6">
                        <div className="space-y-2">
                            <Label>Nama Sekolah</Label>
                            <Input
                                name="name"
                                value={formData.name}
                                onChange={e => setFormData({ ...formData, name: e.target.value })}
                                required
                                className="h-11 rounded-xl"
                                placeholder="Cth: SMK Negeri 1 Indonesia"
                            />
                            <p className="text-xs text-muted-foreground">Akan ditampilkan di header aplikasi dan kartu pelajar.</p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <Label>No. Telepon</Label>
                                <Input
                                    name="phone"
                                    value={formData.phone}
                                    onChange={e => setFormData({ ...formData, phone: e.target.value })}
                                    className="h-11 rounded-xl"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Email</Label>
                                <Input
                                    type="email"
                                    name="email"
                                    value={formData.email}
                                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                                    className="h-11 rounded-xl"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label>Website / Portal</Label>
                            <Input
                                name="website"
                                value={formData.website}
                                onChange={e => setFormData({ ...formData, website: e.target.value })}
                                placeholder="https://..."
                                className="h-11 rounded-xl"
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-muted/30">
                            <div className="col-span-full">
                                <Label className="text-primary font-bold">Pengaturan Lokasi Absensi</Label>
                                <p className="text-xs text-muted-foreground mt-1 mb-2">Koordinat pusat sekolah dan jarak toleransi (radius) absen via GPS.</p>
                            </div>
                            <div className="space-y-2">
                                <Label>Latitude (Garis Lintang)</Label>
                                <Input
                                    name="latitude"
                                    type="number"
                                    step="any"
                                    value={formData.latitude}
                                    onChange={e => setFormData({ ...formData, latitude: e.target.value })}
                                    className="h-11 rounded-xl font-mono text-sm"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Longitude (Garis Bujur)</Label>
                                <Input
                                    name="longitude"
                                    type="number"
                                    step="any"
                                    value={formData.longitude}
                                    onChange={e => setFormData({ ...formData, longitude: e.target.value })}
                                    className="h-11 rounded-xl font-mono text-sm"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Radius (Meter)</Label>
                                <Input
                                    name="radius"
                                    type="number"
                                    value={formData.radius}
                                    onChange={e => setFormData({ ...formData, radius: e.target.value })}
                                    className="h-11 rounded-xl font-mono text-sm"
                                />
                            </div>
                        </div>
                    </div>
                </div>

                <div className="space-y-4">
                    <div className="space-y-2">
                        <Label>Alamat Lengkap (Nama Jalan / RT RW)</Label>
                        <Textarea
                            name="address"
                            value={formData.address}
                            onChange={e => setFormData({ ...formData, address: e.target.value })}
                            rows={2}
                            className="rounded-xl min-h-[60px]"
                        />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                        <div className="space-y-2">
                            <Label>Desa / Kelurahan</Label>
                            <Input
                                name="village"
                                value={formData.village}
                                onChange={e => setFormData({ ...formData, village: e.target.value })}
                                className="h-11 rounded-xl"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Kecamatan</Label>
                            <Input
                                name="district"
                                value={formData.district}
                                onChange={e => setFormData({ ...formData, district: e.target.value })}
                                className="h-11 rounded-xl"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Kota / Kabupaten</Label>
                            <Input
                                name="city"
                                value={formData.city}
                                onChange={e => setFormData({ ...formData, city: e.target.value })}
                                className="h-11 rounded-xl"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Provinsi</Label>
                            <Input
                                name="province"
                                value={formData.province}
                                onChange={e => setFormData({ ...formData, province: e.target.value })}
                                className="h-11 rounded-xl"
                                placeholder="Cth: JAWA BARAT"
                            />
                        </div>
                    </div>
                </div>

                <div className="pt-4 border-t flex justify-end">
                    <Button type="submit" disabled={loading} className="w-full md:w-auto rounded-xl px-8 h-11">
                        {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {!loading && <Save className="mr-2 h-4 w-4" />}
                        Simpan Perubahan
                    </Button>
                </div>
            </form>
        </div>
    )
}
