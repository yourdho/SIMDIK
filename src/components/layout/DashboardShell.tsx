"use client"
import { Suspense, useEffect, useState } from "react"
import { usePathname } from "next/navigation"

import { Sidebar } from "@/components/layout/Sidebar"
import { Navbar } from "@/components/layout/Navbar"
import { useSidebar } from "./SidebarContext"
import { cn } from "@/lib/utils"

export function DashboardShell({
    children,
    schoolName,
    schoolLogo,
    activePeriod
}: {
    children: React.ReactNode,
    schoolName?: string,
    schoolLogo?: string,
    activePeriod?: { semester: string, academicYear: string } | null
}) {
    const { isOpen } = useSidebar()
    const pathname = usePathname()
    const [isMounted, setIsMounted] = useState(false)
    
    useEffect(() => {
        setIsMounted(true)
    }, [])

    const isScanPage = pathname?.endsWith('/attendance/scan')

    if (isMounted && isScanPage) {
        return (
            <div className="flex h-screen w-full bg-slate-950 overflow-hidden relative">
                <main className="flex-1 overflow-hidden h-full">
                    {children}
                </main>
            </div>
        )
    }

    return (
        <div className="flex h-screen w-full bg-background overflow-hidden relative">
            <aside
                className={cn(
                    "hidden md:flex flex-col shrink-0 border-r shadow-sm transition-all duration-300 ease-in-out h-full overflow-hidden",
                    isOpen ? "w-72 translate-x-0" : "w-0 -translate-x-full opacity-0"
                )}
            >
                <div className="w-72 h-full">
                    <Suspense fallback={<div className="w-72 h-full bg-sidebar animate-pulse" />}>
                        <Sidebar schoolName={schoolName} schoolLogo={schoolLogo} />
                    </Suspense>
                </div>
            </aside>

            <div className="flex flex-1 flex-col h-full min-w-0 transition-all duration-300">
                <Suspense fallback={<div className="h-16 w-full border-b bg-background animate-pulse" />}>
                    <Navbar schoolName={schoolName} logo={schoolLogo} activePeriod={activePeriod} />
                </Suspense>
                <main className="flex-1 overflow-x-hidden overflow-y-auto bg-background/50 custom-scrollbar">
                    <div className="mx-auto h-full w-full animate-in fade-in slide-in-from-bottom-3 duration-500">
                        <div className="p-4 md:p-6 w-full h-full">
                            {children}
                        </div>
                    </div>
                </main>
            </div>
        </div>
    )
}
