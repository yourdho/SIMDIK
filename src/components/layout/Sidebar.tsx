"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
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
    BookOpen,
    CalendarDays,
    ClipboardList,
    GraduationCap,
    UserPlus,
    UserCog,
    ScrollText,
    BookCheck,
    Briefcase,
    Receipt,
    Database,
    School,
    ArrowUpRight,
    MessageSquare,
    LibraryBig,
    Timer,
    MonitorDot,
    TrendingUp,
    LayoutGrid,
    History as LucideHistory
} from "lucide-react"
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

    // Keep track of expanded sections - default all open for visibility or select ones
    const [expandedSections, setExpandedSections] = useState<string[]>([
        "Akademik", "Keuangan", "Kesiswaan", "Sistem"
    ])

    const toggleSection = (label: string) => {
        setExpandedSections(prev =>
            prev.includes(label)
                ? prev.filter(g => g !== label)
                : [...prev, label]
        )
    }

    const allGroups = [
        {
            groupLabel: "Main",
            items: [
                {
                    label: "Dashboard",
                    icon: LayoutDashboard,
                    href: "/dashboard",
                    active: pathname === "/dashboard",
                },
                {
                    label: "Sosial Feed",
                    icon: MessageSquare,
                    href: "/dashboard/social",
                    active: pathname?.startsWith("/dashboard/social"),
                }
            ]
        },
        {
            groupLabel: "Akademik",
            items: [
                {
                    label: "Jadwal Pelajaran",
                    icon: CalendarDays,
                    href: "/dashboard/academic/schedule",
                    active: pathname.startsWith("/dashboard/academic/schedule"),
                    permission: "academic:schedule"
                },
                {
                    label: "Absensi KBM",
                    icon: ClipboardList,
                    href: "/dashboard/academic/attendance",
                    active: pathname.startsWith("/dashboard/academic/attendance"),
                    permission: "academic:attendance"
                },
                {
                    label: "E-Raport",
                    icon: GraduationCap,
                    href: "/dashboard/academic/raport",
                    active: pathname.startsWith("/dashboard/academic/raport"),
                    permission: "academic:raport"
                },
                {
                    label: "Kenaikan Kelas",
                    icon: ArrowUpRight,
                    href: "/dashboard/academic/promotion",
                    active: pathname.startsWith("/dashboard/academic/promotion"),
                    permission: "academic:promotion"
                }
            ]
        },
        {
            groupLabel: "Ujian & CBT",
            items: [
                {
                    label: "Bank Soal",
                    icon: LibraryBig,
                    href: "/dashboard/academic/assessment?tab=packages",
                    active: pathname.startsWith("/dashboard/academic/assessment") && (!currentTab || currentTab === "packages"),
                    permission: "assessment:packages"
                },
                {
                    label: "Sesi Ujian",
                    icon: Timer,
                    href: "/dashboard/academic/assessment?tab=sessions",
                    active: pathname.startsWith("/dashboard/academic/assessment") && currentTab === "sessions",
                    permission: "assessment:sessions"
                },
                {
                    label: "Monitoring Live",
                    icon: MonitorDot,
                    href: "/dashboard/academic/assessment?tab=monitoring",
                    active: pathname.startsWith("/dashboard/academic/assessment") && currentTab === "monitoring",
                    permission: "assessment:monitoring"
                },
                {
                    label: "Hasil Ujian",
                    icon: BookCheck,
                    href: "/dashboard/academic/assessment?tab=results",
                    active: pathname.startsWith("/dashboard/academic/assessment") && currentTab === "results",
                    permission: "assessment:results"
                }
            ]
        },
        {
            groupLabel: "Kesiswaan",
            items: [
                {
                    label: "Data Siswa",
                    href: "/dashboard/students",
                    icon: Users,
                    active: pathname === "/dashboard/students" || pathname.startsWith("/dashboard/students/detail"),
                    permission: "student:data"
                },
                {
                    label: "PPDB Online",
                    href: "/dashboard/ppdb",
                    icon: UserPlus,
                    active: pathname.startsWith("/dashboard/ppdb"),
                    permission: "student:ppdb"
                },
                {
                    label: "Konseling & Catatan",
                    href: "/dashboard/students/counseling",
                    icon: ScrollText,
                    active: pathname.startsWith("/dashboard/students/counseling"),
                    permission: "student:counseling"
                }
            ]
        },
        {
            groupLabel: "Kepegawaian",
            items: [
                {
                    label: "Data Guru & Staff",
                    icon: UserCog,
                    href: "/dashboard/staff",
                    active: pathname === "/dashboard/staff",
                    permission: "staff:data"
                },
                {
                    label: "Absensi Pegawai",
                    icon: Briefcase,
                    href: "/dashboard/staff/attendance",
                    active: pathname.startsWith("/dashboard/staff/attendance"),
                    permission: "staff:attendance"
                }
            ]
        },
        {
            groupLabel: "Keuangan",
            items: [
                {
                    label: "Tagihan & SPP",
                    icon: FileText,
                    href: "/dashboard/bills",
                    active: pathname.startsWith("/dashboard/bills"),
                    permission: "finance:bills"
                },
                {
                    label: "Transaksi",
                    icon: CreditCard,
                    href: "/dashboard/transactions",
                    active: pathname === "/dashboard/transactions",
                    permission: "finance:transactions"
                },
                {
                    label: "Pembayaran Hutang",
                    icon: LucideHistory,
                    href: "/dashboard/transactions/debts",
                    active: pathname.startsWith("/dashboard/transactions/debts"),
                    permission: "finance:debts"
                },
                {
                    label: "Kas & Dana BOS",
                    icon: Wallet,
                    href: "/dashboard/cash",
                    active: pathname.startsWith("/dashboard/cash") && !pathname.includes("/deposit"),
                    permission: "finance:cash"
                },
                {
                    label: "Tabungan & Deposit",
                    icon: Receipt,
                    href: "/dashboard/cash/deposit",
                    active: pathname.startsWith("/dashboard/cash/deposit"),
                    permission: "finance:savings"
                },
                {
                    label: "Laporan Keuangan",
                    icon: BarChart3,
                    href: "/dashboard/reports",
                    active: pathname.startsWith("/dashboard/reports"),
                    permission: "finance:reports"
                }
            ]
        },
        {
            groupLabel: "Unit Usaha",
            items: [
                {
                    label: "Kantin / Toko",
                    icon: ShoppingBag,
                    href: "/dashboard/sales",
                    active: pathname.startsWith("/dashboard/sales"),
                    permission: "sales:store"
                },
                {
                    label: "Data Barang",
                    icon: Database,
                    href: "/dashboard/inventory?tab=products",
                    active: pathname.startsWith("/dashboard/inventory") && currentTab === "products",
                    permission: "inventory:products"
                },
                {
                    label: "Persediaan Barang",
                    icon: LayoutGrid,
                    href: "/dashboard/inventory",
                    active: pathname.startsWith("/dashboard/inventory") && !currentTab,
                    permission: "inventory:stock"
                }
            ]
        },
        {
            groupLabel: "Sistem",
            items: [
                {
                    label: "Master Data",
                    icon: Database,
                    href: "/dashboard/master",
                    active: pathname.startsWith("/dashboard/master"),
                    permission: "system:academic_year"
                },
                {
                    label: "Cetak Kartu",
                    href: "/dashboard/master/cards",
                    icon: IdCard,
                    active: pathname.startsWith("/dashboard/master/cards"),
                    permission: "system:academic_year"
                },
                {
                    label: "Pengaturan",
                    href: "/dashboard/settings",
                    icon: Settings,
                    active: pathname === "/dashboard/settings",
                    permission: "system:web_settings"
                },
                {
                    label: "Manajemen Akses",
                    href: "/dashboard/settings/access-control",
                    icon: UserCog,
                    active: pathname.startsWith("/dashboard/settings/access-control"),
                    permission: "system:access_control"
                }
            ]
        }
    ]

    // User permissions from session (populated at login from role.permissions)
    const userPermissions: string[] = (session?.user as any)?.permissions ?? []
    const isSuperAdmin = userRole === 'SUPER_ADMIN' || userRole === 'ADMIN'

    // Helper: check if user has permission for a menu item
    const hasPermission = (perm?: string) => {
        if (!perm) return true
        if (isSuperAdmin) return true
        return userPermissions.includes(perm)
    }

    // Filter based on role + permissions
    const menuGroups = userRole === 'SISWA'
        ? allGroups.filter(g => ["Main", "Akademik"].includes(g.groupLabel))
        : userRole === 'GURU'
            ? allGroups
                .filter(g => ["Main", "Akademik"].includes(g.groupLabel))
                .map(group => {
                    if (group.groupLabel === "Akademik") {
                        return {
                            ...group,
                            items: group.items
                                .filter(item => ["Jadwal Pelajaran", "Absensi KBM", "Kegiatan Belajar Mengajar (KBM)", "Bank Soal", "Hasil Ujian", "Ujian & Nilai"].includes(item.label))
                                .map(item => {
                                    if (item.label === "Absensi KBM") {
                                        return { ...item, label: "Kegiatan Belajar Mengajar (KBM)" }
                                    }
                                    return item
                                })
                        }
                    }
                    return group
                })
            : // For admin roles: filter each item by permission, hide empty groups
              allGroups
                .map(group => ({
                    ...group,
                    items: (group.items as any[]).filter(item => hasPermission(item.permission))
                }))
                .filter(group => group.items.length > 0)

    return (
        <div className={cn("relative flex h-full flex-col bg-sidebar text-sidebar-foreground", className)}>
            <div className="flex h-16 items-center justify-between px-6 border-b border-sidebar-border">
                <Link href="/dashboard" className="flex items-center gap-2.5" onClick={onClose}>
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white border border-sidebar-border/10 shadow-sm shrink-0 overflow-hidden">
                        {schoolLogo ? (
                            <img src={schoolLogo} alt="Logo" className="w-6 h-6 object-contain" />
                        ) : (
                            <School size={20} className="text-primary" />
                        )}
                    </div>
                    <div className="flex flex-col">
                        <span className="text-sm font-black tracking-tighter text-white uppercase leading-none">
                            {pathname?.includes('/social') ? "SapaTeman" : (schoolName || "SIMDIK")}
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
                                {group.items.map(item => (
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
                                        <item.icon
                                            className={cn(
                                                "mr-3 h-5 w-5 transition-colors",
                                                item.active ? "text-sidebar-primary-foreground" : "text-sidebar-foreground/50 group-hover:text-sidebar-foreground"
                                            )}
                                        />
                                        {item.label}
                                    </Link>
                                ))}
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
                                    {group.items.map((item) => (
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
                                            <item.icon className={cn("mr-3 h-4 w-4", item.active ? "text-sidebar-primary-foreground" : "text-sidebar-foreground/40")} />
                                            {item.label}
                                        </Link>
                                    ))}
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
