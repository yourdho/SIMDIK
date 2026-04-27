"use client"

import { useState, useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { registerPpdbAccount } from "@/app/dashboard/ppdb/actions"
import { Button } from "@/components/ui/button"
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { toast } from "sonner"
import { Loader2, ArrowLeft, UserPlus, ShieldCheck } from "lucide-react"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { useRouter } from "next/navigation"

const RegisterAccountSchema = z.object({
    nik: z.string().min(16, "NIK harus 16 digit").max(16, "NIK harus 16 digit"),
    name: z.string().min(3, "Nama terlalu pendek"),
    email: z.string().email("Format email salah").optional().or(z.literal("")),
    phone: z.string().min(10, "Nomor HP tidak valid"),
    password: z.string().min(6, "Password minimal 6 karakter")
})

export default function PublicRegistrationPage() {
    const [loading, setLoading] = useState(false)
    const [captchaText, setCaptchaText] = useState("")
    const [captchaAnswer, setCaptchaAnswer] = useState("")
    const [userCaptcha, setUserCaptcha] = useState("")
    const router = useRouter()

    const generateCaptcha = () => {
        const num1 = Math.floor(Math.random() * 10) + 1;
        const num2 = Math.floor(Math.random() * 10) + 1;
        setCaptchaText(`${num1} + ${num2} = ?`);
        setCaptchaAnswer((num1 + num2).toString());
        setUserCaptcha("");
    }

    useEffect(() => {
        generateCaptcha();
    }, [])

    const form = useForm<z.infer<typeof RegisterAccountSchema>>({
        resolver: zodResolver(RegisterAccountSchema),
        defaultValues: {
            nik: "",
            name: "",
            email: "",
            phone: "",
            password: ""
        }
    })

    async function onSubmit(values: z.infer<typeof RegisterAccountSchema>) {
        if (userCaptcha !== captchaAnswer) {
            toast.error("Verifikasi Keamanan Salah!", { 
                description: "Jawaban matematika tidak tepat. Silakan coba lagi." 
            });
            generateCaptcha();
            return;
        }

        setLoading(true)
        const res = await registerPpdbAccount(values)
        setLoading(false)

        if (res.error) {
            toast.error(res.error)
        } else {
            toast.success("Akun Berhasil Dibuat!", {
                description: "Silakan login menggunakan NIK dan Password Anda."
            })
            router.push('/login')
        }
    }

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900 selection:bg-emerald-500/30 p-6 flex items-center justify-center relative overflow-hidden">
            {/* Ambient Background */}
            <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-emerald-100 rounded-full blur-[120px] pointer-events-none" />
            <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-indigo-100 rounded-full blur-[120px] pointer-events-none" />

            <div className="max-w-xl w-full space-y-8 z-10">
                <Link href="/ppdb/info" className="flex items-center gap-2 text-slate-500 hover:text-emerald-600 transition-colors group w-fit">
                    <ArrowLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform" />
                    <span className="text-xs font-black uppercase tracking-widest">Kembali ke Informasi</span>
                </Link>

                <div className="space-y-2">
                    <h1 className="text-4xl font-black text-emerald-600">Buat Akun PPDB</h1>
                    <p className="text-slate-600">Tahap 1: Daftarkan akun Anda terlebih dahulu untuk memulai pengisian formulir pendaftaran.</p>
                </div>

                <Card className="bg-white border-0 rounded-[2rem] shadow-xl shadow-slate-200/50">
                    <CardHeader className="border-b border-slate-100 pb-6">
                        <CardTitle className="text-slate-800">Data Login</CardTitle>
                        <CardDescription className="text-slate-500">Gunakan NIK Siswa yang valid sebagai Username Anda.</CardDescription>
                    </CardHeader>
                    <CardContent className="pt-6">
                        <Form {...form}>
                            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                                <FormField
                                    control={form.control}
                                    name="nik"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className="text-slate-700 font-semibold">NIK Calon Siswa (16 Digit) *</FormLabel>
                                            <FormControl>
                                                <Input placeholder="320..." {...field} className="bg-white border-slate-200 text-slate-900 h-12 shadow-sm focus:ring-emerald-500" />
                                            </FormControl>
                                            <FormMessage className="text-red-500" />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="name"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className="text-slate-700 font-semibold">Nama Lengkap *</FormLabel>
                                            <FormControl>
                                                <Input placeholder="Sesuai Akta Kelahiran" {...field} className="bg-white border-slate-200 text-slate-900 h-12 shadow-sm focus:ring-emerald-500" />
                                            </FormControl>
                                            <FormMessage className="text-red-500" />
                                        </FormItem>
                                    )}
                                />
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <FormField
                                        control={form.control}
                                        name="email"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="text-slate-700 font-semibold">Email (Opsional)</FormLabel>
                                                <FormControl>
                                                    <Input type="email" placeholder="email@contoh.com" {...field} className="bg-white border-slate-200 text-slate-900 h-12 shadow-sm focus:ring-emerald-500" />
                                                </FormControl>
                                                <FormMessage className="text-red-500" />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="phone"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="text-slate-700 font-semibold">No. HP / WA Aktif *</FormLabel>
                                                <FormControl>
                                                    <Input placeholder="0812..." {...field} className="bg-white border-slate-200 text-slate-900 h-12 shadow-sm focus:ring-emerald-500" />
                                                </FormControl>
                                                <FormMessage className="text-red-500" />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                                    <FormField
                                        control={form.control}
                                        name="password"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="text-slate-700 font-semibold">Password Akun *</FormLabel>
                                                <FormControl>
                                                    <Input type="password" placeholder="Minimal 6 karakter" {...field} className="bg-white border-slate-200 text-slate-900 h-12 shadow-sm focus:ring-emerald-500" />
                                                </FormControl>
                                                <FormMessage className="text-red-500" />
                                            </FormItem>
                                        )}
                                    />

                                    {/* Simple Math Captcha */}
                                    <div className="pt-2">
                                        <div className="p-4 rounded-xl border border-emerald-100 bg-emerald-50/50 space-y-3">
                                            <FormLabel className="text-slate-700 font-semibold flex items-center gap-2">
                                                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                                                Verifikasi Keamanan (Anti-Bot)
                                            </FormLabel>
                                            <div className="flex gap-4 items-center">
                                                <div className="h-12 px-6 flex items-center justify-center bg-white border border-slate-200 rounded-lg text-lg font-black tracking-wider text-slate-800 shadow-sm select-none">
                                                    {captchaText}
                                                </div>
                                                <Input 
                                                    placeholder="Jawaban" 
                                                    value={userCaptcha}
                                                    onChange={(e) => setUserCaptcha(e.target.value)}
                                                    className="bg-white border-slate-200 text-slate-900 h-12 shadow-sm focus:ring-emerald-500 w-full font-bold" 
                                                    required
                                                />
                                            </div>
                                            <p className="text-xs text-slate-500">Silakan hitung penjumlahan di atas untuk membuktikan Anda bukan robot.</p>
                                        </div>
                                    </div>

                                <div className="pt-6">
                                    <Button type="submit" disabled={loading} size="lg" className="w-full h-14 rounded-xl text-lg font-black bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/30">
                                        {loading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <UserPlus className="mr-2 h-5 w-5" />}
                                        Buat Akun Sekarang
                                    </Button>
                                </div>
                                
                                <div className="text-center pt-4">
                                    <p className="text-sm text-slate-600">
                                        Sudah punya akun?{" "}
                                        <Link href="/login" className="text-emerald-600 font-bold hover:underline">
                                            Login di sini
                                        </Link>
                                    </p>
                                </div>
                            </form>
                        </Form>
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
