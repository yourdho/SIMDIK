import { auth } from "@/auth"
import { NextResponse } from "next/server"

export default auth((req) => {
    const isLoggedIn = !!req.auth
    const role = req.auth?.user?.role
    const isOnDashboard = req.nextUrl.pathname.startsWith("/dashboard")
    const { pathname } = req.nextUrl
    const isOnMobileGuru = pathname.startsWith("/mobile/guru")
    const isOnMobileStudent = pathname.startsWith("/mobile") && !isOnMobileGuru
    const isOnLogin = pathname.startsWith("/login")

    // 1. Unauthenticated -> Redirect to Login
    if ((isOnDashboard || isOnMobileStudent || isOnMobileGuru) && !isLoggedIn) {
        return NextResponse.redirect(new URL("/login", req.nextUrl))
    }

    // 2. Authenticated Access Control
    if (isLoggedIn) {
        // SISWA Rules
        if (role === 'SISWA') {
            if (isOnDashboard || isOnMobileGuru) {
                return NextResponse.redirect(new URL("/mobile", req.nextUrl))
            }
        }

        // GURU Rules
        else if (role === 'GURU') {
            // "yg masuk dashboard mobile guru hanya guru" -> Allow /mobile/guru
            // "yg masuk dashboard admin ... dan guru" -> Allow /dashboard

            // If trying to access Student Mobile -> Redirect to Teacher Mobile
            if (isOnMobileStudent) {
                return NextResponse.redirect(new URL("/mobile/guru", req.nextUrl))
            }
        }

        // ADMIN/STAFF/ETC Rules
        else {
            // Cannot access any mobile dashboard
            if (isOnMobileStudent || isOnMobileGuru) {
                return NextResponse.redirect(new URL("/dashboard", req.nextUrl))
            }
        }
    }

    // 3. Login Page Redirects (Already Logged In)
    if (isOnLogin && isLoggedIn) {
        if (role === 'SISWA') {
            return NextResponse.redirect(new URL("/mobile", req.nextUrl))
        }
        if (role === 'GURU') {
            // Default to admin dashboard on desktop, but if they came from mobile... 
            // We'll default to Dashboard as they have access to it.
            return NextResponse.redirect(new URL("/dashboard", req.nextUrl))
        }
        return NextResponse.redirect(new URL("/dashboard", req.nextUrl))
    }

    return NextResponse.next()
})

export const config = {
    matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
}
