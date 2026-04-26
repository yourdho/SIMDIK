import {
    LayoutDashboard,
    Users,
    CreditCard,
    FileText,
    Settings,
    Wallet,
    ShoppingBag,
    BarChart3,
    IdCard,
    CalendarDays,
    ClipboardList,
    UserCog,
    Briefcase,
    Receipt,
    Database,
    ArrowUpRight,
    MessageSquare,
    LibraryBig,
    Timer,
    MonitorDot,
    Activity,
    LucideHistory,
    LayoutGrid,
    BookCheck,
    Bell,
    HeartHandshake,
    UserPlus
} from "lucide-react"

export interface MenuItem {
    label: string
    icon: any
    href: string
    active?: boolean
    permission: string
    locked?: boolean
}

export interface MenuGroup {
    groupLabel: string
    items: MenuItem[]
}

export const allGroups: MenuGroup[] = [
    {
        groupLabel: "Main",
        items: [
            {
                label: "Dashboard",
                icon: LayoutDashboard,
                href: "/dashboard",
                permission: "Menu Dashboard"
            }
        ]
    },
    {
        groupLabel: "Akademik",
        items: [
            {
                label: "Data Siswa",
                href: "/dashboard/students",
                icon: Users,
                permission: "Menu Data Siswa"
            },
            {
                label: "PPDB Online",
                href: "/dashboard/ppdb",
                icon: UserPlus,
                permission: "Menu PPDB Online"
            },
            {
                label: "Jadwal Pelajaran",
                icon: CalendarDays,
                href: "/dashboard/academic/schedule",
                permission: "Menu Jadwal Pelajaran"
            },
            {
                label: "Scan Kehadiran",
                icon: IdCard,
                href: "/dashboard/academic/attendance/scan",
                permission: "Menu Scan Kehadiran"
            },
            {
                label: "Absensi KBM",
                icon: ClipboardList,
                href: "/dashboard/academic/attendance",
                permission: "Menu Absensi KBM"
            },
            {
                label: "Kenaikan Kelas",
                icon: ArrowUpRight,
                href: "/dashboard/academic/promotion",
                permission: "Menu Kenaikan Kelas"
            },
            {
                label: "Master Data",
                icon: Database,
                href: "/dashboard/master",
                permission: "Menu Master Data"
            },
            {
                label: "Cetak Kartu",
                href: "/dashboard/master/cards",
                icon: IdCard,
                permission: "Menu Cetak Kartu"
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
                permission: "Menu Tagihan & SPP"
            },
            {
                label: "Transaksi",
                icon: CreditCard,
                href: "/dashboard/transactions",
                permission: "Menu Transaksi"
            },
            {
                label: "Pembayaran Hutang",
                icon: LucideHistory,
                href: "/dashboard/transactions/debts",
                permission: "Menu Pembayaran Hutang"
            },
            {
                label: "Kas & Dana BOS",
                icon: Wallet,
                href: "/dashboard/cash",
                permission: "Menu Kas & Dana BOS"
            },
            {
                label: "Dompet Siswa",
                icon: Receipt,
                href: "/dashboard/cash/deposit",
                permission: "Menu Dompet Siswa"
            },
            {
                label: "Tabungan Siswa",
                icon: Wallet,
                href: "/dashboard/cash/savings",
                permission: "Menu Tabungan Siswa"
            },
            {
                label: "Admin ZISWAF",
                icon: HeartHandshake,
                href: "/dashboard/ziswaf-manager",
                permission: "Menu Admin ZISWAF"
            },
            {
                label: "Laporan Keuangan",
                icon: BarChart3,
                href: "/dashboard/reports",
                permission: "Menu Laporan Keuangan"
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
                permission: "Menu Data Guru & Staff"
            },
            {
                label: "Absensi Pegawai",
                icon: Briefcase,
                href: "/dashboard/staff/attendance",
                permission: "Menu Absensi Pegawai"
            },
            {
                label: "Persetujuan Cuti",
                icon: CalendarDays,
                href: "/dashboard/staff/leaves",
                permission: "Menu Persetujuan Cuti"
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
                permission: "Menu Kantin / Toko"
            },
            {
                label: "Persediaan Barang",
                icon: LayoutGrid,
                href: "/dashboard/inventory",
                permission: "Menu Persediaan Barang"
            },
            {
                label: "Laporan Penerimaan",
                icon: BarChart3,
                href: "/dashboard/sales/reports",
                permission: "Menu Kantin / Toko"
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
                permission: "Menu Bank Soal"
            },
            {
                label: "Sesi Ujian",
                icon: Timer,
                href: "/dashboard/academic/assessment?tab=sessions",
                permission: "Menu Sesi Ujian"
            },
            {
                label: "Monitoring Live",
                icon: MonitorDot,
                href: "/dashboard/academic/assessment?tab=monitoring",
                permission: "Menu Monitoring Live"
            },
            {
                label: "Hasil Ujian",
                icon: BookCheck,
                href: "/dashboard/academic/assessment?tab=results",
                permission: "Menu Hasil Ujian"
            }
        ]
    },
    {
        groupLabel: "Sistem",
        items: [
            {
                label: "WhatsApp Gateway",
                href: "/dashboard/settings/whatsapp",
                icon: MessageSquare,
                permission: "Menu WhatsApp Gateway"
            },
            {
                label: "Manajemen Akses",
                href: "/dashboard/settings/access-control",
                icon: UserCog,
                permission: "Menu Manajemen Akses"
            },
            {
                label: "Aktivitas User",
                href: "/dashboard/settings/user-activity",
                icon: MonitorDot,
                permission: "Menu Aktivitas User"
            },
            {
                label: "System Logs",
                href: "/dashboard/system/logs",
                icon: Activity,
                permission: "Menu System Logs"
            },
            {
                label: "Notifikasi HP (PWA)",
                href: "/dashboard/system/notifications",
                icon: Bell,
                permission: "Menu Notifikasi HP"
            },
            {
                label: "Pengaturan",
                href: "/dashboard/settings",
                icon: Settings,
                permission: "Menu Pengaturan"
            },
        ]
    }
]

export function getMenuGroups(pathname: string, searchParams?: URLSearchParams | null) {
    const currentTab = searchParams?.get("tab")
    
    return allGroups.map(group => ({
        ...group,
        items: group.items.map(item => {
            let active = false
            
            if (item.href === "/dashboard") {
                active = pathname === "/dashboard"
            } else if (item.href === "/dashboard/students") {
                active = pathname === "/dashboard/students" || pathname.startsWith("/dashboard/students/detail")
            } else if (item.href === "/dashboard/academic/attendance") {
                active = pathname === "/dashboard/academic/attendance"
            } else if (item.href === "/dashboard/transactions") {
                active = pathname === "/dashboard/transactions"
            } else if (item.href === "/dashboard/staff") {
                active = pathname === "/dashboard/staff"
            } else if (item.href === "/dashboard/master") {
                active = pathname === "/dashboard/master" || (pathname.startsWith("/dashboard/master/") && !pathname.includes("/cards"))
            } else if (item.href === "/dashboard/settings") {
                active = pathname === "/dashboard/settings"
            } else if (item.href === "/dashboard/cash") {
                active = pathname === "/dashboard/cash"
            } else if (item.href.includes("?tab=")) {
                const [path, query] = item.href.split("?")
                const tab = query.split("=")[1]
                active = pathname.startsWith(path) && currentTab === tab
            } else if (item.href === "/dashboard/inventory") {
                active = pathname.startsWith("/dashboard/inventory")
            } else {
                active = pathname.startsWith(item.href)
            }

            return { ...item, active }
        })
    }))
}
