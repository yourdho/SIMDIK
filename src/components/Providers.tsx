"use client"

import { SessionProvider } from "next-auth/react"
import { Toaster } from "sonner"
import { PWAInstallPrompt } from "@/components/PWAInstallPrompt"
import { DeviceRedirector } from "@/components/DeviceRedirector"
import { Onboarding } from "@/components/Onboarding"

export function Providers({ 
    children, 
    schoolLogo, 
    schoolName 
}: { 
    children: React.ReactNode,
    schoolLogo?: string,
    schoolName?: string
}) {
    return (
        <SessionProvider>
            <DeviceRedirector />
            {children}
            <Onboarding schoolLogo={schoolLogo} schoolName={schoolName} />
            <PWAInstallPrompt logo={schoolLogo} name={schoolName} />
            <Toaster position="top-center" richColors />
        </SessionProvider>
    )
}
