"use client"

import { useEffect } from "react"
import { useSession } from "next-auth/react"
import { useRouter, usePathname } from "next/navigation"

export function DeviceRedirector() {
    const { data: session } = useSession()
    const router = useRouter()
    const pathname = usePathname()

    useEffect(() => {
        if (!session?.user || session.user.role !== "GURU") return
        if (!pathname) return

        const handleResize = () => {
            const isMobileView = window.innerWidth <= 768
            const isDashboard = pathname.startsWith("/dashboard")
            const isMobileGuru = pathname.startsWith("/mobile-guru")

            if (isMobileView && isDashboard) {
                router.replace("/mobile-guru")
            } else if (!isMobileView && isMobileGuru) {
                router.replace("/dashboard")
            }
        }

        handleResize()
        
        window.addEventListener("resize", handleResize)
        return () => window.removeEventListener("resize", handleResize)
    }, [session?.user, pathname, router])

    return null
}
