"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { Button } from "@/components/ui/button"
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { useState, useEffect } from "react"
import { signIn } from "next-auth/react"
import { useRouter } from "next/navigation"
import Image from "next/image"
import { ArrowUpRight } from "lucide-react"

const formSchema = z.object({
    username: z.string().min(2, {
        message: "Username minimal 2 karakter.",
    }),
    password: z.string().min(1, {
        message: "Password wajib diisi.",
    }),
})

export default function LoginPage() {
    const router = useRouter()
    const [error, setError] = useState<string | null>(null)
    const [isLoading, setIsLoading] = useState(false)
    const [schoolProfile, setSchoolProfile] = useState<any>(null)

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const response = await fetch('/api/school-profile')
                const data = await response.json()
                setSchoolProfile(data)
            } catch (e) {
                console.error("Failed to fetch profile")
            }
        }
        fetchProfile()
    }, [])

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            username: "",
            password: "",
        },
    })

    async function onSubmit(values: z.infer<typeof formSchema>) {
        setError(null)
        setIsLoading(true)

        const { getDeviceId } = await import("@/lib/device")
        const deviceId = await getDeviceId()

        const res = await signIn("credentials", {
            username: values.username,
            password: values.password,
            deviceId: deviceId,
            redirect: false,
        })

        if (res?.error) {
            if (res.error === "USER_ALREADY_LOGGED_IN") {
                setError("Akun Anda sedang aktif di perangkat lain. Silakan logout dulu di perangkat tersebut, atau tunggu beberapa menit.")
            } else if (res.error === "DEVICE_LOCKED") {
                setError("Akun ini hanya bisa digunakan di satu perangkat. Hubungi Admin sekolah untuk mereset perangkat.")
            } else if (res.error === "DEVICE_OWNED_BY_OTHER") {
                setError("Perangkat ini sudah terdaftar untuk akun lain. Satu perangkat hanya bisa digunakan oleh satu pengguna.")
            } else if (res.error === "DEVICE_ID_NOT_FOUND") {
                setError("Perangkat tidak dapat dikenali. Pastikan browser Anda mendukung dan JavaScript aktif.")
            } else if (res.error === "CredentialsSignin") {
                setError("Username atau password salah. Periksa kembali dan coba lagi.")
            } else {
                setError("Terjadi gangguan pada sistem. Silakan coba beberapa saat lagi.")
            }
            setIsLoading(false)
        } else {
            router.push("/")
            router.refresh()
        }
    }

    return (
        <div className="min-h-screen w-full flex flex-col items-center justify-center bg-white p-4 font-sans selection:bg-indigo-100 selection:text-indigo-900">
            <div className="w-full max-w-[440px] animate-in fade-in slide-in-from-bottom-8 duration-1000 ease-out">
                {/* Logo & Header */}
                <div className="flex flex-col items-center mb-12">
                    <div className="w-28 h-28 rounded-[2.5rem] bg-white border border-slate-100 flex items-center justify-center shadow-2xl shadow-slate-200/50 overflow-hidden p-3 mb-8 transition-all hover:scale-110 hover:rotate-3 duration-500">
                        <Image src={schoolProfile?.logo || "/logo.png"} alt="Logo" width={112} height={112} className="object-contain" />
                    </div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tighter text-center">
                        {schoolProfile?.name ? `Portal ${schoolProfile.name}` : "Portal SIMDIK"}
                    </h1>
                    <div className="h-1 w-12 bg-indigo-600 rounded-full mt-4 mb-2" />
                    <p className="text-slate-400 text-[11px] font-black uppercase tracking-[0.4em] text-center">Manajemen Terpadu</p>
                </div>

                <div className="bg-white p-2">
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-7">
                            <div className="space-y-6">
                                <FormField
                                    control={form.control}
                                    name="username"
                                    render={({ field }) => (
                                        <FormItem className="space-y-2.5">
                                            <label className="text-[11px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1">Username</label>
                                            <FormControl>
                                                <Input
                                                    placeholder="Masukkan username anda"
                                                    autoComplete="username"
                                                    {...field}
                                                    className="h-14 bg-slate-50/50 border-slate-200 rounded-2xl focus-visible:ring-indigo-500/20 focus-visible:border-indigo-500 text-slate-900 placeholder:text-slate-300 px-6 transition-all shadow-none font-medium"
                                                />
                                            </FormControl>
                                            <FormMessage className="text-rose-500 text-[10px] font-bold uppercase tracking-wider" />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="password"
                                    render={({ field }) => (
                                        <FormItem className="space-y-2.5">
                                            <label className="text-[11px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1">Password</label>
                                            <FormControl>
                                                <Input
                                                    type="password"
                                                    placeholder="••••••••"
                                                    autoComplete="current-password"
                                                    {...field}
                                                    className="h-14 bg-slate-50/50 border-slate-200 rounded-2xl focus-visible:ring-indigo-500/20 focus-visible:border-indigo-500 text-slate-900 placeholder:text-slate-300 px-6 transition-all shadow-none font-medium"
                                                />
                                            </FormControl>
                                            <FormMessage className="text-rose-500 text-[10px] font-bold uppercase tracking-wider" />
                                        </FormItem>
                                    )}
                                />
                            </div>

                            {error && (
                                <div className="p-4 rounded-2xl bg-rose-50 border border-rose-100 text-rose-600 text-[12px] font-bold flex items-center gap-3 animate-in slide-in-from-left-2 duration-300">
                                    <div className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                                    {error}
                                </div>
                            )}

                            <Button
                                type="submit"
                                disabled={isLoading}
                                className="w-full h-15 bg-indigo-600 hover:bg-slate-900 text-white font-black text-sm rounded-2xl shadow-2xl shadow-indigo-200 transition-all active:scale-[0.98] disabled:opacity-50 mt-4 group"
                            >
                                {isLoading ? (
                                    <span className="flex items-center gap-3">
                                        <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                                        </svg>
                                        Memverifikasi...
                                    </span>
                                ) : (
                                    <span className="flex items-center justify-center gap-2">
                                        MASUK KE DASHBOARD <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
                                    </span>
                                )}
                            </Button>
                        </form>
                    </Form>
                </div>

                <div className="mt-16 text-center">
                    <p className="text-slate-300 text-[10px] font-black uppercase tracking-[0.5em]">
                        &copy; 2026 {schoolProfile?.name || "Sistem Informasi Sekolah"} SYSTEM
                    </p>
                </div>
            </div>
        </div>
    )
}
