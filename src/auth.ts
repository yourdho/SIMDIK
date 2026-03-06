import NextAuth from "next-auth"
import Credentials from "next-auth/providers/credentials"
import { prisma } from "@/lib/prisma"
import { z } from "zod"
import bcrypt from "bcryptjs"

async function getUser(username: string) {
    try {
        const user = await prisma.user.findUnique({
            where: { username },
            include: {
                role: {
                    include: {
                        // @ts-ignore - Prisma types not updated yet
                        permission: true
                    }
                }
            }
        })
        return user
    } catch (error) {
        console.error("Failed to fetch user:", error)
        return null
    }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
    providers: [
        Credentials({
            async authorize(credentials) {
                const parsedCredentials = z
                    .object({ username: z.string(), password: z.string().min(1) })
                    .safeParse(credentials)

                if (parsedCredentials.success) {
                    const { username, password } = parsedCredentials.data
                    const user = await getUser(username) as any
                    if (!user || !user.role) return null

                    // --- Prevent Multiple Login Check ---
                    if (user.sessionToken && user.lastActive) {
                        const now = new Date().getTime()
                        const last = new Date(user.lastActive).getTime()
                        if (now - last < 120000) { // 2 minutes threshold
                            throw new Error("USER_ALREADY_LOGGED_IN")
                        }
                    }

                    const passwordsMatch = await bcrypt.compare(password, user.password)

                    if (passwordsMatch) {
                        // Update session token and lastActive to "claim" this device
                        const newToken = Math.random().toString(36).substring(7)
                        await (prisma as any).user.update({
                            where: { id: user.id },
                            data: { sessionToken: newToken, lastActive: new Date() }
                        })

                        return {
                            id: user.id,
                            name: user.name,
                            username: user.username,
                            role: user.role.name,
                            dashboardLayout: user.role.dashboardLayout,
                            sessionToken: newToken,
                            permissions: user.role.permission ? user.role.permission.map((p: any) => p.name) : []
                        } as any
                    }
                }

                console.log("Invalid credentials")
                return null
            },
        }),
    ],
    callbacks: {
        async jwt({ token, user }) {
            if (user) {
                token.role = (user as any).role
                token.id = user.id as string
                token.dashboardLayout = (user as any).dashboardLayout
                    ; (token as any).sessionToken = (user as any).sessionToken
                token.permissions = (user as any).permissions
            }
            return token
        },
        async session({ session, token }) {
            if (token && session.user) {
                session.user.role = token.role as string
                session.user.id = token.id as string
                session.user.dashboardLayout = token.dashboardLayout as string
                    ; (session.user as any).sessionToken = (token as any).sessionToken as string
                session.user.permissions = token.permissions as string[]
            }
            return session
        },
    },
    pages: {
        signIn: "/login",
    },
    events: {
        async signOut(message: any) {
            const token = message.token;
            if (token?.id) {
                await (prisma as any).user.update({
                    where: { id: token.id as string },
                    data: { sessionToken: null, lastActive: null }
                })
            }
        }
    }
})
