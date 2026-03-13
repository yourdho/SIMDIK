"use client"

import { useEffect } from "react"
import { usePathname } from "next/navigation"
import { useSession } from "next-auth/react"
import { updateLastActive } from "@/app/dashboard/settings/user-activity/actions"

export function ActivityTracker() {
    const pathname = usePathname()
    const { data: session } = useSession()

    useEffect(() => {
        if (session?.user?.id && pathname) {
            // Update last active and current path
            updateLastActive(pathname)
        }
    }, [pathname, session?.user?.id])

    return null
}
