import { auth } from "@/auth"
import { NextResponse } from "next/server"

export default auth((req) => {
    const isLoggedIn = !!req.auth
    const dashboardLayout = req.auth?.user?.dashboardLayout
    const { pathname } = req.nextUrl

    const isOnDashboard = pathname.startsWith("/dashboard")
    const isOnMobileGuru = pathname.startsWith("/mobile/guru")
    const isOnMobileStudentLogin = pathname === "/mobile-siswa/login"
    const isOnMobileStudent = pathname.startsWith("/mobile-siswa")
    const isOnLogin = pathname.startsWith("/login") || isOnMobileStudentLogin
    const isOnRoot = pathname === "/"
    const isOnUjian = pathname.startsWith("/ujian")

    // 1. Unauthenticated -> Redirect to Login
    if ((isOnDashboard || isOnMobileStudent || isOnMobileGuru || isOnUjian || isOnRoot) && !isLoggedIn && !isOnMobileStudentLogin) {
        if (isOnRoot) return NextResponse.redirect(new URL("/mobile-siswa", req.nextUrl))
        if (isOnMobileStudent || isOnUjian) return NextResponse.redirect(new URL("/mobile-siswa/login", req.nextUrl))
        return NextResponse.redirect(new URL("/login", req.nextUrl))
    }

    // 2. Authenticated Access Control
    if (isLoggedIn && dashboardLayout) {
        // Handle Root/Login redirects
        if (isOnLogin || isOnRoot) {
            if (dashboardLayout === 'MOBILE_STUDENT') {
                return NextResponse.redirect(new URL("/mobile-siswa", req.nextUrl))
            } else if (dashboardLayout === 'MOBILE_GURU') {
                return NextResponse.redirect(new URL("/mobile/guru", req.nextUrl))
            } else {
                return NextResponse.redirect(new URL("/dashboard", req.nextUrl))
            }
        }

        // Redirect based on dashboardLayout
        if (dashboardLayout === 'MOBILE_STUDENT') {
            if (isOnDashboard || isOnMobileGuru || pathname.startsWith("/mobile") && !isOnMobileStudent) {
                return NextResponse.redirect(new URL("/mobile-siswa", req.nextUrl))
            }
        } else if (dashboardLayout === 'MOBILE_GURU') {
            // Teachers can access both /dashboard and /mobile/guru
            if (isOnMobileStudent) {
                return NextResponse.redirect(new URL("/mobile/guru", req.nextUrl))
            }
        } else if (dashboardLayout === 'ADMIN') {
            // Admin/Staff cannot access mobile dashboards
            if (isOnMobileStudent || isOnMobileGuru) {
                return NextResponse.redirect(new URL("/dashboard", req.nextUrl))
            }
        }
    }

    return NextResponse.next()
})

export const config = {
    matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
}
