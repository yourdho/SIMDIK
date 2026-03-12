"use client"

import { SessionProvider } from "next-auth/react"
import { Toaster } from "sonner"
import { PWAInstallPrompt } from "@/components/PWAInstallPrompt"
import { DeviceRedirector } from "@/components/DeviceRedirector"

export function Providers({ children }: { children: React.ReactNode }) {
    return (
        <SessionProvider>
            <DeviceRedirector />
            {children}
            <PWAInstallPrompt />
            <Toaster position="top-center" richColors />
        </SessionProvider>
    )
}
