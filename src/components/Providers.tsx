"use client"

import { SessionProvider } from "next-auth/react"
import { Toaster } from "sonner"
import { PWAInstallPrompt } from "@/components/PWAInstallPrompt"

export function Providers({ children }: { children: React.ReactNode }) {
    return (
        <SessionProvider>
            {children}
            <PWAInstallPrompt />
            <Toaster position="top-center" richColors />
        </SessionProvider>
    )
}
