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


    // 1. Unauthenticated -> Redirect to Login
    if ((isOnDashboard || isOnMobileStudent || isOnMobileGuru || isOnRoot) && !isLoggedIn && !isOnMobileStudentLogin) {
        if (isOnMobileStudent) return NextResponse.redirect(new URL("/mobile-siswa/login", req.nextUrl))
        return NextResponse.redirect(new URL("/login", req.nextUrl))
    }

    // 2. Authenticated Access Control
    if (isLoggedIn) {
        const role = req.auth?.user?.role
        const dashboardLayout = req.auth?.user?.dashboardLayout

        // Handle Root/Login redirects - Force correct dashboard based on role/layout
        if (isOnLogin || isOnRoot) {
            const userAgent = req.headers.get("user-agent") || ""
            const isMobile = /mobile|android|iphone|ipad|phone/i.test(userAgent)

            if (role === 'SISWA' || dashboardLayout === 'MOBILE_STUDENT') {
                return NextResponse.redirect(new URL("/mobile-siswa", req.nextUrl))
            } else if (role === 'GURU') {
                // Teachers: Mobile device goes to mobile-guru, Desktop goes to dashboard
                if (isMobile) {
                    return NextResponse.redirect(new URL("/mobile-guru", req.nextUrl))
                } else {
                    return NextResponse.redirect(new URL("/dashboard", req.nextUrl))
                }
            } else if (dashboardLayout === 'MOBILE_GURU') {
                // Other roles explicitly set to mobile layout
                return NextResponse.redirect(new URL("/mobile-guru", req.nextUrl))
            } else {
                return NextResponse.redirect(new URL("/dashboard", req.nextUrl))
            }
        }

        // Redirect based on role/dashboardLayout to prevent unauthorized access
        if (role === 'SISWA' || dashboardLayout === 'MOBILE_STUDENT') {
            // Students ONLY allowed on /mobile-siswa
            if (isOnDashboard || isOnMobileGuru || (pathname.startsWith("/mobile") && !isOnMobileStudent)) {
                return NextResponse.redirect(new URL("/mobile-siswa", req.nextUrl))
            }
        } else if (role === 'GURU' || dashboardLayout === 'MOBILE_GURU') {
            // Teachers can access both /dashboard and /mobile-guru (or as allowed by their layout)
            if (isOnMobileStudent) {
                return NextResponse.redirect(new URL("/mobile-guru", req.nextUrl))
            }
        } else if (role === 'ADMIN' || dashboardLayout === 'ADMIN') {
            // Admin/Staff cannot access student mobile dashboards
            if (isOnMobileStudent) {
                return NextResponse.redirect(new URL("/dashboard", req.nextUrl))
            }
        }
    }

    return NextResponse.next()
})

export const config = {
    matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
}
