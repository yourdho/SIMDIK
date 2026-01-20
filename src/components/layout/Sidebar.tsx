"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import {
    LayoutDashboard,
    Users,
    CreditCard,
    Building,
    FileText,
    Settings,
    LogOut,
    Wallet,
    ShoppingBag,
    BarChart3,
    X,
    IdCard,
    ChevronDown,
    ChevronRight,
    Circle
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { signOut } from "next-auth/react"

interface SidebarProps {
    className?: string
    onClose?: () => void
    schoolName?: string
}

export function Sidebar({ className, onClose, schoolName }: SidebarProps) {
    const pathname = usePathname()
    const [expandedGroups, setExpandedGroups] = useState<string[]>(["Master Data"])

    const toggleGroup = (label: string) => {
        setExpandedGroups(prev =>
            prev.includes(label)
                ? prev.filter(g => g !== label)
                : [...prev, label]
        )
    }

    const routes = [
        {
            label: "Dashboard",
            icon: LayoutDashboard,
            href: "/dashboard",
            active: pathname === "/dashboard",
        },
        {
            label: "Transaksi",
            icon: CreditCard,
            href: "/dashboard/transactions",
            active: pathname.startsWith("/dashboard/transactions"),
        },
        {
            label: "Master Data",
            icon: Building,
            href: "#",
            active: pathname.startsWith("/dashboard/master") || pathname.startsWith("/dashboard/students") || pathname.startsWith("/dashboard/settings"),
            items: [
                {
                    label: "Siswa",
                    href: "/dashboard/students",
                    icon: Users,
                    active: pathname.startsWith("/dashboard/students"),
                },
                {
                    label: "Cetak Kartu Siswa",
                    href: "/dashboard/master/cards",
                    icon: IdCard,
                    active: pathname.startsWith("/dashboard/master/cards"),
                },
                {
                    label: "Pengaturan",
                    href: "/dashboard/settings",
                    icon: Settings,
                    active: pathname.startsWith("/dashboard/settings"),
                }
            ]
        },
        {
            label: "Kas Sekolah",
            icon: Wallet,
            href: "/dashboard/cash",
            active: pathname.startsWith("/dashboard/cash"),
        },
        {
            label: "Tagihan SPP",
            icon: FileText,
            href: "/dashboard/bills",
            active: pathname.startsWith("/dashboard/bills"),
        },
        {
            label: "Penjualan",
            icon: ShoppingBag,
            href: "/dashboard/sales",
            active: pathname.startsWith("/dashboard/sales"),
        },
        {
            label: "Laporan",
            icon: BarChart3,
            href: "/dashboard/reports",
            active: pathname.startsWith("/dashboard/reports"),
        },
    ]
    return (
        <div className={cn("relative flex h-full flex-col bg-sidebar text-sidebar-foreground", className)}>
            <div className="flex h-16 items-center justify-between px-6 border-b border-sidebar-border">
                <Link href="/dashboard" className="flex items-center gap-2" onClick={onClose}>
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-lg shrink-0">
                        <Wallet size={18} />
                    </div>
                    {schoolName ? (
                        <span className="text-lg font-bold tracking-tight text-white truncate max-w-[180px]">
                            {schoolName}
                        </span>
                    ) : (
                        <span className="text-xl font-bold tracking-tight text-white">
                            School<span className="text-primary-foreground/80">Cash</span>
                        </span>
                    )}
                </Link>
                {onClose && (
                    <Button variant="ghost" size="icon" onClick={onClose} className="md:hidden text-sidebar-foreground hover:bg-sidebar-accent">
                        <X size={20} />
                    </Button>
                )}
            </div>


            <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto">
                {routes.map((route) => {
                    const isExpanded = expandedGroups.includes(route.label)
                    const hasItems = route.items && route.items.length > 0

                    if (hasItems) {
                        return (
                            <div key={route.label} className="space-y-1">
                                <button
                                    onClick={() => toggleGroup(route.label)}
                                    className={cn(
                                        "w-full group flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-xl transition-all duration-200",
                                        route.active
                                            ? "text-sidebar-foreground"
                                            : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"
                                    )}
                                >
                                    <div className="flex items-center">
                                        <route.icon
                                            className={cn(
                                                "mr-3 h-5 w-5 transition-colors",
                                                route.active ? "text-sidebar-primary-foreground" : "text-sidebar-foreground/50 group-hover:text-sidebar-foreground"
                                            )}
                                        />
                                        {route.label}
                                    </div>
                                    {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                                </button>

                                {isExpanded && (
                                    <div className="space-y-1 pl-4">
                                        {route.items!.map((item) => (
                                            <Link
                                                key={item.href}
                                                href={item.href}
                                                onClick={onClose}
                                                className={cn(
                                                    "group flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-all duration-200",
                                                    item.active
                                                        ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
                                                        : "text-sidebar-foreground/60 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                                                )}
                                            >
                                                <item.icon className={cn("mr-3 h-4 w-4", item.active ? "text-sidebar-primary-foreground" : "text-sidebar-foreground/40")} />
                                                {item.label}
                                            </Link>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )
                    }

                    return (
                        <Link
                            key={route.href}
                            href={route.href}
                            onClick={onClose}
                            className={cn(
                                "group flex items-center px-3 py-2.5 text-sm font-medium rounded-xl transition-all duration-200",
                                route.active
                                    ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-md"
                                    : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"
                            )}
                        >
                            <route.icon
                                className={cn(
                                    "mr-3 h-5 w-5 transition-colors",
                                    route.active ? "text-sidebar-primary-foreground" : "text-sidebar-foreground/50 group-hover:text-sidebar-foreground"
                                )}
                            />
                            {route.label}
                        </Link>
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
