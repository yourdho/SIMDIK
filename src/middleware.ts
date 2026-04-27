import { auth } from "@/auth"
import { NextResponse } from "next/server"

export default auth((req) => {
    const isLoggedIn = !!req.auth
    const { pathname } = req.nextUrl

    const isOnDashboard = pathname.startsWith("/dashboard")
    const isOnMobileGuru = pathname.startsWith("/mobile-guru")
    const isOnMobileStudentLogin = pathname === "/mobile-siswa/login"
    const isOnMobileStudent = pathname.startsWith("/mobile-siswa")
    const isOnLogin = pathname.startsWith("/login") || isOnMobileStudentLogin
    const isOnRoot = pathname === "/"

    const isOnPpdbDashboard = pathname.startsWith("/ppdb/dashboard")

    // 1. Unauthenticated -> Redirect to Login
    if ((isOnDashboard || isOnMobileStudent || isOnMobileGuru || isOnPpdbDashboard) && !isLoggedIn && !isOnMobileStudentLogin) {
        if (isOnMobileStudent) return NextResponse.redirect(new URL("/mobile-siswa/login", req.nextUrl))
        return NextResponse.redirect(new URL("/login", req.nextUrl))
    }

    // 2. Authenticated Access Control
    if (isLoggedIn) {
        const role = req.auth?.user?.role
        const dashboardLayout = req.auth?.user?.dashboardLayout
        const userAgent = req.headers.get("user-agent") || ""
        const isMobile = /mobile|android|iphone|ipad|phone/i.test(userAgent)

        // Handle Root/Login redirects - Force correct dashboard based on role/layout
        if (isOnLogin || isOnRoot) {
            if (role === 'SISWA' || dashboardLayout === 'MOBILE_STUDENT') {
                return NextResponse.redirect(new URL("/mobile-siswa", req.nextUrl))
            } else if (dashboardLayout === 'PPDB_CANDIDATE') {
                return NextResponse.redirect(new URL("/ppdb/dashboard", req.nextUrl))
            } else {
                // Employees (Admin, Staff, Guru): Mobile device goes to mobile-guru, Desktop goes to dashboard
                if (isMobile || dashboardLayout === 'MOBILE_GURU') {
                    return NextResponse.redirect(new URL("/mobile-guru", req.nextUrl))
                } else {
                    return NextResponse.redirect(new URL("/dashboard", req.nextUrl))
                }
            }
        }

        // Redirect based on role/dashboardLayout to prevent unauthorized access
        if (role === 'SISWA' || dashboardLayout === 'MOBILE_STUDENT') {
            // Students ONLY allowed on /mobile-siswa
            if (isOnDashboard || isOnMobileGuru || (pathname.startsWith("/mobile") && !isOnMobileStudent)) {
                return NextResponse.redirect(new URL("/mobile-siswa", req.nextUrl))
            }
        } else if (dashboardLayout === 'PPDB_CANDIDATE') {
            // PPDB Candidates ONLY allowed on /ppdb/dashboard
            if (!pathname.startsWith("/ppdb/dashboard")) {
                return NextResponse.redirect(new URL("/ppdb/dashboard", req.nextUrl))
            }
        } else {
            // Admin/Staff/Guru cannot access student mobile dashboards
            if (isOnMobileStudent) {
                if (isMobile || dashboardLayout === 'MOBILE_GURU') {
                    return NextResponse.redirect(new URL("/mobile-guru", req.nextUrl))
                } else {
                    return NextResponse.redirect(new URL("/dashboard", req.nextUrl))
                }
            }

            // Strict bidirectional routing based on device
            if (isOnMobileGuru && !isMobile && dashboardLayout !== 'MOBILE_GURU') {
                // Accessing mobile-guru on a laptop/desktop
                return NextResponse.redirect(new URL("/dashboard", req.nextUrl))
            } else if (isOnDashboard && isMobile) {
                // Accessing dashboard on a mobile device
                return NextResponse.redirect(new URL("/mobile-guru", req.nextUrl))
            }
        }
    }

    return NextResponse.next()
})

export const config = {
    matcher: ["/((?!api|_next/static|_next/image|uploads|favicon.ico).*)"],
}

