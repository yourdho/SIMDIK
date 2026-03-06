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
import { useState } from "react"
import { signIn } from "next-auth/react"
import { useRouter } from "next/navigation"
import Image from "next/image"

const formSchema = z.object({
    username: z.string().min(2, {
        message: "Username must be at least 2 characters.",
    }),
    password: z.string().min(1, {
        message: "Password is required.",
    }),
})

export default function LoginPage() {
    const router = useRouter()
    const [error, setError] = useState<string | null>(null)
    const [isLoading, setIsLoading] = useState(false)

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
        const res = await signIn("credentials", {
            username: values.username,
            password: values.password,
            redirect: false,
        })

        if (res?.error) {
            if (res.error === "USER_ALREADY_LOGGED_IN") {
                setError("Anda masih login di perangkat lain. Silakan logout terlebih dahulu atau tunggu 2 menit.")
            } else {
                setError("Username atau password salah")
            }
            setIsLoading(false)
        } else {
            // Let the middleware handle redirection by going to root
            router.push("/")
            router.refresh()
        }
    }

    return (
        <div className="min-h-screen w-full flex items-center justify-center bg-background font-sans text-foreground">
            {/* Main Card - Clean Light Style */}
            <div className="z-10 w-[440px] px-11 py-11 bg-card shadow-xl border border-border sm:rounded-xl">
                <div className="flex items-center gap-3 mb-6">
                    <Image
                        src="/logo.jpg"
                        alt="School Logo"
                        width={48}
                        height={48}
                        className="rounded-lg object-contain"
                    />
                    <span className="font-bold text-xl text-foreground/80">Sistem Informasi Sekolah</span>
                </div>

                <div className="space-y-2 mb-8">
                    <h1 className="text-2xl font-bold tracking-tight">Sign in</h1>
                    <p className="text-sm text-muted-foreground">
                        Masuk ke dashboard administrator
                    </p>
                </div>

                <div className="space-y-6">
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                            {/* Input Fields */}
                            <div className="space-y-4">
                                <FormField
                                    control={form.control}
                                    name="username"
                                    render={({ field }) => (
                                        <FormItem className="space-y-1">
                                            <FormControl>
                                                <Input
                                                    placeholder="Username / Email"
                                                    autoComplete="username"
                                                    {...field}
                                                    className="bg-background/50 border-t-0 border-x-0 border-b-2 border-border rounded-none focus-visible:ring-0 focus-visible:border-primary px-0 py-2 h-[40px] placeholder:text-muted-foreground/60 transition-colors"
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="password"
                                    render={({ field }) => (
                                        <FormItem className="space-y-1">
                                            <FormControl>
                                                <Input
                                                    type="password"
                                                    placeholder="Password"
                                                    autoComplete="current-password"
                                                    {...field}
                                                    className="bg-background/50 border-t-0 border-x-0 border-b-2 border-border rounded-none focus-visible:ring-0 focus-visible:border-primary px-0 py-2 h-[40px] placeholder:text-muted-foreground/60 transition-colors"
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>

                            <div className="flex items-center justify-between text-sm">
                                <a href="#" className="text-primary hover:underline font-medium">Buat akun baru</a>
                                <a href="#" className="text-muted-foreground hover:text-primary transition-colors">Lupa password?</a>
                            </div>

                            {error && (
                                <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm font-medium">
                                    {error}
                                </div>
                            )}

                            {/* Buttons */}
                            <div className="pt-4 flex justify-end">
                                <Button
                                    type="submit"
                                    disabled={isLoading}
                                    className="bg-primary hover:bg-primary/90 text-primary-foreground px-8 py-2 h-auto text-sm font-semibold rounded-lg shadow-sm w-full sm:w-auto"
                                >
                                    {isLoading ? "Loading..." : "Masuk"}
                                </Button>
                            </div>
                        </form>
                    </Form>
                </div>
            </div>

            {/* Footer */}
            <div className="absolute bottom-6 text-center text-xs text-muted-foreground">
                <p>&copy; 2026 School Management System. All rights reserved.</p>
            </div>
        </div>
    )
}
