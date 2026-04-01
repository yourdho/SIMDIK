"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import { cn } from "@/lib/utils"
import {
    X,
    ChevronDown,
    ChevronRight,
    LogOut,
    Lock
} from "lucide-react"
import { getMenuGroups } from "@/config/menu"
import { MenuGroup, MenuItem } from "@/config/menu"
import { Button } from "@/components/ui/button"
import { signOut, useSession } from "next-auth/react"
import Image from "next/image"

interface SidebarProps {
    className?: string
    onClose?: () => void
    schoolName?: string
    schoolLogo?: string
}

export function Sidebar({ className, onClose, schoolName, schoolLogo }: SidebarProps) {
    const { data: session } = useSession()
    const pathname = usePathname()
    const searchParams = useSearchParams()
    const currentTab = searchParams.get("tab")
    const userRole = session?.user?.role

    // Auto-expand only the group that contains the active menu item
    const [expandedSections, setExpandedSections] = useState<string[]>(() => {
        const menuGroups = getMenuGroups(pathname || "", searchParams)
        const activeGroup = menuGroups.find(g => g.items.some(i => i.active))
        return activeGroup && activeGroup.groupLabel !== "Main" ? [activeGroup.groupLabel] : []
    })

    // Sync expanded section when URL changes
    useEffect(() => {
        const menuGroups = getMenuGroups(pathname || "", searchParams)
        const activeGroup = menuGroups.find(g => g.items.some(i => i.active))
        if (activeGroup && activeGroup.groupLabel !== "Main") {
            setExpandedSections([activeGroup.groupLabel])
        } else {
            setExpandedSections([])
        }
    }, [pathname, searchParams])

    const toggleSection = (label: string) => {
        setExpandedSections(prev =>
            prev.includes(label)
                ? prev.filter(g => g !== label)
                : [label] // Auto-close other sections when one is manually opened (true accordion)
        )
    }

    const menuGroupsRaw: MenuGroup[] = getMenuGroups(pathname || "", searchParams)
    const userPermissions: string[] = (session?.user as any)?.permissions ?? []
    const isSuperAdmin = userRole === 'SUPER_ADMIN' || userRole === 'ADMIN'

    const hasPermission = (perm?: string) => {
        if (!perm) return true
        if (isSuperAdmin) return true
        return userPermissions.includes(perm)
    }

    const menuGroups = userRole === 'SISWA'
        ? menuGroupsRaw.filter((g: MenuGroup) => ["Main", "Akademik"].includes(g.groupLabel))
        : menuGroupsRaw
            .map((group: MenuGroup) => ({
                ...group,
                items: group.items.filter((item: MenuItem) => hasPermission(item.permission))
            }))
            .filter((group: MenuGroup) => group.items.length > 0)

    return (
        <div className={cn("relative flex h-full flex-col bg-sidebar text-sidebar-foreground", className)}>
            <div className="flex h-16 items-center justify-between px-6 border-b border-sidebar-border">
                <Link href="/dashboard" className="flex items-center gap-2.5" onClick={onClose}>
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white border border-sidebar-border/10 shadow-sm shrink-0 overflow-hidden">
                        <img src={schoolLogo || "/logo.png"} alt="Logo" className="w-6 h-6 object-contain" />
                    </div>
                    <div className="flex flex-col">
                        <span className="text-sm font-black tracking-tighter text-white uppercase leading-none">
                            {pathname?.includes('/social') ? "SapaTeman" : (schoolName || "Sistem Informasi Sekolah")}
                        </span>
                        <span className="text-[10px] font-bold tracking-[0.2em] text-primary-foreground/60 uppercase leading-none mt-1">
                            SEKOLAH
                        </span>
                    </div>
                </Link>
                {onClose && (
                    <Button variant="ghost" size="icon" onClick={onClose} className="md:hidden text-sidebar-foreground hover:bg-sidebar-accent">
                        <X size={20} />
                    </Button>
                )}
            </div>

            <nav className="flex-1 px-3 py-4 overflow-y-auto space-y-6">
                {menuGroups.map((group, index) => {
                    const isMain = group.groupLabel === "Main"
                    if (isMain) {
                        return (
                            <div key={index} className="space-y-1">
                                {group.items.map(item => {
                                    const content = (
                                        <>
                                            <item.icon
                                                className={cn(
                                                    "mr-3 h-5 w-5 transition-colors",
                                                    item.active && !item.locked ? "text-sidebar-primary-foreground" : "text-sidebar-foreground/50 group-hover:text-sidebar-foreground"
                                                )}
                                            />
                                            <span className="flex-1">{item.label}</span>
                                            {item.locked && <Lock size={12} className="ml-2 text-amber-500" />}
                                            {item.locked && <span className="ml-1 text-[8px] font-black bg-amber-500/10 text-amber-500 px-1.5 py-0.5 rounded uppercase leading-none">PRO</span>}
                                        </>
                                    )

                                    if (item.locked) {
                                        return (
                                            <div
                                                key={item.href}
                                                className="group flex items-center px-3 py-2.5 text-sm font-medium rounded-xl transition-all duration-200 opacity-60 cursor-not-allowed text-sidebar-foreground/40"
                                            >
                                                {content}
                                            </div>
                                        )
                                    }

                                    return (
                                        <Link
                                            key={item.href}
                                            href={item.href}
                                            onClick={onClose}
                                            className={cn(
                                                "group flex items-center px-3 py-2.5 text-sm font-medium rounded-xl transition-all duration-200",
                                                item.active
                                                    ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-md"
                                                    : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"
                                            )}
                                        >
                                            {content}
                                        </Link>
                                    )
                                })}
                            </div>
                        )
                    }

                    const isExpanded = expandedSections.includes(group.groupLabel)

                    return (
                        <div key={index} className="space-y-1">
                            <button
                                type="button"
                                suppressHydrationWarning
                                onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    toggleSection(group.groupLabel);
                                }}
                                className="w-full flex items-center justify-between px-3 py-2 text-[10px] font-bold uppercase tracking-[0.15em] text-sidebar-foreground/40 hover:text-sidebar-foreground transition-all group outline-none focus:bg-sidebar-accent/30 rounded-lg"
                            >
                                <span>{group.groupLabel}</span>
                                <ChevronDown
                                    className={cn(
                                        "h-3 w-3 transition-transform duration-300",
                                        isExpanded ? "rotate-0" : "-rotate-90",
                                        "opacity-40 group-hover:opacity-100"
                                    )}
                                />
                            </button>

                            {isExpanded && (
                                <div className="space-y-1 animate-in slide-in-from-top-1 duration-200">
                                    {group.items.map((item) => {
                                        const content = (
                                            <>
                                                <item.icon className={cn("mr-3 h-4 w-4", item.active ? "text-sidebar-primary-foreground" : "text-sidebar-foreground/40")} />
                                                <span className="flex-1">{item.label}</span>
                                                {item.locked && <Lock size={12} className="ml-2 text-amber-500" />}
                                                {item.locked && <span className="ml-1 text-[8px] font-black bg-amber-500/10 text-amber-500 px-1.5 py-0.5 rounded uppercase leading-none">PRO</span>}
                                            </>
                                        );

                                        if (item.locked) {
                                            return (
                                                <div
                                                    key={item.href}
                                                    className="group flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-all duration-200 opacity-60 cursor-not-allowed text-sidebar-foreground/40"
                                                >
                                                    {content}
                                                </div>
                                            )
                                        }

                                        return (
                                            <Link
                                                key={item.href}
                                                href={item.href}
                                                onClick={onClose}
                                                className={cn(
                                                    "group flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-all duration-200",
                                                    item.active
                                                        ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
                                                        : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                                                )}
                                            >
                                                {content}
                                            </Link>
                                        )
                                    })}
                                </div>
                            )}
                        </div>
                    )
                })}
            </nav>

            <div className="border-t border-sidebar-border p-4">
                <Button
                    variant="ghost"
                    className="w-full justify-start text-red-400 hover:text-red-500 hover:bg-red-500/10 rounded-xl px-3 py-6"
                    onClick={() => signOut()}
                >
                    <LogOut className="mr-3 h-5 w-5" />
                    <span className="font-semibold">Logout</span>
                </Button>
            </div>
        </div>
    )
}
