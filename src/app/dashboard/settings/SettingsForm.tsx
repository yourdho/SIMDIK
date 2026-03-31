"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { updateSchoolProfile } from "./actions"
import { toast } from "sonner"
import { Loader2, Save, Upload, Building2, MapPin, Wallet, CreditCard, Banknote } from "lucide-react"
import { Switch } from "@/components/ui/switch"

/* eslint-disable @next/next/no-img-element */

export function SettingsForm({ initialData }: { initialData: any }) {
    const [loading, setLoading] = useState(false)
    const [isLocating, setIsLocating] = useState(false)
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
        radius: initialData?.radius || 100,
        enableMidtrans: initialData?.enableMidtrans || false,
        enableCash: initialData?.enableCash || true,
        enableSavings: initialData?.enableSavings || true,
        enableBankTransfer: initialData?.enableBankTransfer || false,
        midtransClientKey: initialData?.midtransClientKey || "",
        midtransServerKey: initialData?.midtransServerKey || "",
        bankName: initialData?.bankName || "",
        bankAccountName: initialData?.bankAccountName || "",
        bankAccountNumber: initialData?.bankAccountNumber || ""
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

    const getCurrentLocation = () => {
        if (!navigator.geolocation) {
            return toast.error("Browser Anda tidak mendukung geolokasi")
        }

        setIsLocating(true)
        navigator.geolocation.getCurrentPosition(
            (position) => {
                setFormData(prev => ({
                    ...prev,
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude
                }))
                toast.success("Lokasi berhasil didapatkan!")
                setIsLocating(false)
            },
            (error) => {
                toast.error("Gagal mendapatkan lokasi. Pastikan izin lokasi diberikan.")
                setIsLocating(false)
            },
            { enableHighAccuracy: true }
        )
    }

    return (
        <div className="max-w-4xl bg-white p-8 rounded-[2rem] shadow-sm border border-primary/5">
            <h2 className="text-xl font-bold mb-8 flex items-center gap-2">
                <Building2 className="w-6 h-6 text-primary" />
                Informasi Sekolah
            </h2>

            <form onSubmit={handleSubmit} className="space-y-8">
                <input type="hidden" name="offDays" value={initialData?.offDays || "0"} />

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
                                placeholder="http://sekolah-anda.sch.id"
                                className="h-11 rounded-xl"
                            />
                            <p className="text-[10px] text-muted-foreground">Harus menggunakan awalan http:// atau https://</p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-muted/30">
                            <div className="col-span-full flex items-center justify-between">
                                <div>
                                    <Label className="text-primary font-bold">Pengaturan Lokasi Absensi</Label>
                                    <p className="text-xs text-muted-foreground mt-1 mb-2">Koordinat pusat sekolah dan jarak toleransi (radius) absen via GPS.</p>
                                </div>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={getCurrentLocation}
                                    disabled={isLocating}
                                    className="rounded-xl h-9 border-primary/20 hover:bg-primary/5 text-primary text-xs font-bold"
                                >
                                    {isLocating ? <Loader2 className="w-3 h-3 animate-spin mr-2" /> : <MapPin className="w-3 h-3 mr-2" />}
                                    {isLocating ? "Mencari GPS..." : "Dapatkan Lokasi"}
                                </Button>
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

                {/* Payment Settings Section */}
                <div className="pt-8 border-t border-muted/30">
                    <h2 className="text-xl font-bold mb-8 flex items-center gap-2">
                        <Wallet className="w-6 h-6 text-primary" />
                        Metode Pembayaran (Dompet Siswa)
                    </h2>

                    <div className="space-y-8">
                        {/* Midtrans */}
                        <div className="p-6 rounded-2xl border border-primary/10 bg-primary/5 space-y-4">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                                        <CreditCard className="w-5 h-5 text-primary" />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-sm">Online Payment (Midtrans)</h3>
                                        <p className="text-[10px] text-muted-foreground">Otomatis verifikasi dompet siswa via Gateway.</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Label className="text-xs">Aktifkan</Label>
                                    <Switch 
                                        name="enableMidtrans" 
                                        defaultChecked={formData.enableMidtrans}
                                        onCheckedChange={(checked) => setFormData({...formData, enableMidtrans: checked})}
                                    />
                                </div>
                            </div>
                            
                            {formData.enableMidtrans && (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                                    <div className="space-y-1.5">
                                        <Label className="text-[11px]">Midtrans Client Key</Label>
                                        <Input 
                                            name="midtransClientKey"
                                            value={formData.midtransClientKey}
                                            onChange={e => setFormData({...formData, midtransClientKey: e.target.value})}
                                            className="h-10 rounded-xl text-xs font-mono"
                                            placeholder="SB-Mid-client-..."
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label className="text-[11px]">Midtrans Server Key</Label>
                                        <Input 
                                            name="midtransServerKey"
                                            type="password"
                                            value={formData.midtransServerKey}
                                            onChange={e => setFormData({...formData, midtransServerKey: e.target.value})}
                                            className="h-10 rounded-xl text-xs font-mono"
                                            placeholder="SB-Mid-server-..."
                                        />
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Bank Transfer */}
                        <div className="p-6 rounded-2xl border border-indigo-100 bg-indigo-50/30 space-y-4">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center">
                                        <Building2 className="w-5 h-5 text-indigo-600" />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-sm">Transfer Bank Manual</h3>
                                        <p className="text-[10px] text-muted-foreground">Siswa upload bukti transfer untuk diverifikasi admin.</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Label className="text-xs">Aktifkan</Label>
                                    <Switch 
                                        name="enableBankTransfer" 
                                        defaultChecked={formData.enableBankTransfer}
                                        onCheckedChange={(checked) => setFormData({...formData, enableBankTransfer: checked})}
                                    />
                                </div>
                            </div>

                            {formData.enableBankTransfer && (
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                                    <div className="space-y-1.5">
                                        <Label className="text-[11px]">Nama Bank</Label>
                                        <Input 
                                            name="bankName"
                                            value={formData.bankName}
                                            onChange={e => setFormData({...formData, bankName: e.target.value})}
                                            className="h-10 rounded-xl text-xs"
                                            placeholder="BCA / Mandiri / dll"
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label className="text-[11px]">Atas Nama</Label>
                                        <Input 
                                            name="bankAccountName"
                                            value={formData.bankAccountName}
                                            onChange={e => setFormData({...formData, bankAccountName: e.target.value})}
                                            className="h-10 rounded-xl text-xs"
                                            placeholder="Nama Pemilik Rekening"
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label className="text-[11px]">Nomor Rekening</Label>
                                        <Input 
                                            name="bankAccountNumber"
                                            value={formData.bankAccountNumber}
                                            onChange={e => setFormData({...formData, bankAccountNumber: e.target.value})}
                                            className="h-10 rounded-xl text-xs font-mono"
                                            placeholder="000-000-0000"
                                        />
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Tunai */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="p-6 rounded-2xl border border-emerald-100 bg-emerald-50/30">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center">
                                            <Banknote className="w-5 h-5 text-emerald-600" />
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-sm">Setor Tunai (Offline)</h3>
                                            <p className="text-[10px] text-muted-foreground">Langsung ke bendahara.</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Label className="text-xs">Aktif</Label>
                                        <Switch 
                                            name="enableCash" 
                                            defaultChecked={formData.enableCash}
                                            onCheckedChange={(checked) => setFormData({...formData, enableCash: checked})}
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="p-6 rounded-2xl border border-orange-100 bg-orange-50/30">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center">
                                            <Wallet className="w-5 h-5 text-orange-600" />
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-sm">Gunakan Dompet</h3>
                                            <p className="text-[10px] text-muted-foreground">Memotong saldo dompet siswa.</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Label className="text-xs">Aktif</Label>
                                        <Switch 
                                            name="enableSavings" 
                                            defaultChecked={formData.enableSavings}
                                            onCheckedChange={(checked) => setFormData({...formData, enableSavings: checked})}
                                        />
                                    </div>
                                </div>
                            </div>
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
