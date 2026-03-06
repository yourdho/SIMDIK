'use client'

import { useEffect } from "react"
import { useRouter } from "next/navigation"

export function AutoRefresh({ interval = 5000 }: { interval?: number }) {
    const router = useRouter()

    useEffect(() => {
        const timer = setInterval(() => {
            if (document.hidden) return
            router.refresh()
        }, interval)
        return () => clearInterval(timer)
    }, [router, interval])

    return null
}
