"use client"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet"
import { Menu, Bell, Search, Calendar } from "lucide-react"
import { Sidebar } from "./Sidebar"
import { signOut, useSession } from "next-auth/react"
import { useSidebar } from "./SidebarContext"
import { useState, useEffect, Suspense } from "react"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { format } from "date-fns"
import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import { NotificationBell } from "./NotificationBell"
import { getMenuGroups } from "@/config/menu"

export function Navbar({
    logo,
    schoolName,
    activePeriod
}: {
    logo?: string,
    schoolName?: string,
    activePeriod?: { semester: string, academicYear: string } | null
}) {
    const { data: session } = useSession()
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
    const { toggle } = useSidebar()
    const [isMounted, setIsMounted] = useState(false)
    const pathname = usePathname()
    const searchParams = useSearchParams()
    const isSocialPage = pathname?.includes('/social')

    useEffect(() => {
        setIsMounted(true)
    }, [])

    const menuGroups = getMenuGroups(pathname || "", searchParams)
    const activeItem = menuGroups.flatMap(g => g.items).find(item => item.active)
    const activeLabel = isSocialPage ? "SapaTeman" : (activeItem?.label || "Dashboard")

    return (
        <header className="sticky top-0 z-40 flex h-16 w-full items-center border-b bg-background/80 backdrop-blur-md px-4 md:px-6">
            {/* Mobile Sidebar */}
            {isMounted && (
                <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
                    <SheetTrigger asChild>
                        <Button variant="ghost" size="icon" className="md:hidden mr-2">
                            <Menu className="h-5 w-5" />
                            <span className="sr-only">Toggle menu</span>
                        </Button>
                    </SheetTrigger>
                    <SheetContent side="left" className="p-0 border-none w-72">
                        <SheetTitle className="sr-only">Menu Navigasi</SheetTitle>
                        <Suspense fallback={<div className="w-72 h-full bg-sidebar animate-pulse" />}>
                            <Sidebar onClose={() => setIsMobileMenuOpen(false)} schoolName={schoolName} schoolLogo={logo} />
                        </Suspense>
                    </SheetContent>
                </Sheet>
            )}

            {/* Desktop Sidebar Toggle Placeholder during SSR to avoid layout shift */}
            {!isMounted && (
                <Button variant="ghost" size="icon" className="md:hidden mr-2 invisible">
                    <Menu className="h-5 w-5" />
                </Button>
            )}

            {/* Desktop Sidebar Toggle */}
            <Button variant="ghost" size="icon" className="hidden md:flex mr-2" onClick={toggle}>
                <Menu className="h-5 w-5" />
                <span className="sr-only">Toggle Sidebar</span>
            </Button>

            {/* Active Menu Breadcrumb */}
            <div className="flex items-center gap-3 ml-2 md:ml-4">
                <div className="flex items-center gap-2 text-sm md:text-base font-medium">
                    {activeItem && (
                        <>
                            <span className="text-muted-foreground/60 hidden sm:inline">
                                {menuGroups.find(g => g.items.some(i => i.href === activeItem.href))?.groupLabel}
                            </span>
                            <span className="text-muted-foreground/40 hidden sm:inline">/</span>
                            <h1 className="font-extrabold text-foreground tracking-tight flex items-center gap-2">
                                {activeItem.icon && <activeItem.icon className="h-4 w-4 text-primary hidden md:block" />}
                                {activeLabel}
                            </h1>
                        </>
                    )}
                    {!activeItem && !isSocialPage && (
                        <h1 className="font-extrabold text-foreground tracking-tight">Dashboard</h1>
                    )}
                    {isSocialPage && (
                        <h1 className="font-extrabold text-foreground tracking-tight">SapaTeman</h1>
                    )}
                </div>
            </div>

            <div className="ml-auto flex items-center gap-2 md:gap-4">
                {/* Academic Period Indicator */}
                {activePeriod && (
                    <div className="hidden sm:flex items-center gap-2.5 group px-4 py-1.5 rounded-2xl bg-primary/5 hover:bg-primary/10 transition-all border border-primary/10 cursor-default">
                        <div className="flex flex-col items-end">
                            <span className="text-[9px] uppercase font-black text-primary/60 leading-none tracking-widest">SMST {activePeriod.semester}</span>
                            <span className="text-[11px] font-black text-slate-700 mt-1 uppercase">{activePeriod.academicYear}</span>
                        </div>
                        <div className="h-8 w-8 rounded-xl bg-white shadow-sm border border-primary/10 flex items-center justify-center text-primary">
                            <Calendar className="h-4 w-4" />
                        </div>
                    </div>
                )}

                {/* Notifications */}
                <NotificationBell />

                <div className="h-8 w-[1px] bg-border mx-1"></div>

                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="relative flex items-center gap-2 px-1 py-1 rounded-full hover:bg-muted/50 transition-all">
                            <Avatar className="h-8 w-8 border-2 border-primary/20">
                                <AvatarImage src="/avatars/01.png" alt="@user" />
                                <AvatarFallback className="bg-primary/10 text-primary">{session?.user?.name?.[0] || "U"}</AvatarFallback>
                            </Avatar>
                            <div className="hidden lg:flex flex-col items-start pr-2">
                                <span className="text-sm font-semibold leading-none">{session?.user?.name || "User"}</span>
                                <span className="text-[10px] uppercase tracking-wider text-muted-foreground mt-0.5">{session?.user?.role || "Operator"}</span>
                            </div>
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-56 mt-2" align="end" forceMount>
                        <DropdownMenuLabel className="font-normal">
                            <div className="flex flex-col space-y-1">
                                <p className="text-sm font-medium leading-none">{session?.user?.name || "User"}</p>
                                <p className="text-xs leading-none text-muted-foreground">
                                    {session?.user?.username || "ID: 2025001"}
                                </p>
                            </div>
                        </DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem asChild className="cursor-pointer">
                            <Link href="/dashboard/profile">Profil Saya</Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem className="cursor-pointer">Bantuan</DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => signOut()} className="cursor-pointer text-red-500 focus:text-red-500">
                            Keluar dari Aplikasi
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
        </header>
    )
}
