import { DefaultSession } from "next-auth"

declare module "next-auth" {
    interface Session {
        user: {
            id: string
            role: string
            username: string
            dashboardLayout: string
            permissions: string[]
        } & DefaultSession["user"]
    }

    interface User {
        role?: string
        username?: string
        dashboardLayout?: string
        permissions?: string[]
    }
}

declare module "next-auth/jwt" {
    interface JWT {
        id: string
        role: string
        dashboardLayout: string
        permissions: string[]
    }
}
