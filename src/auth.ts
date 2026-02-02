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

                    const passwordsMatch = await bcrypt.compare(password, user.password)

                    if (passwordsMatch) {
                        return {
                            id: user.id,
                            name: user.name,
                            username: user.username,
                            role: user.role.name,
                            dashboardLayout: user.role.dashboardLayout,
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
                token.permissions = (user as any).permissions
            }
            return token
        },
        async session({ session, token }) {
            if (token && session.user) {
                session.user.role = token.role as string
                session.user.id = token.id as string
                session.user.dashboardLayout = token.dashboardLayout as string
                session.user.permissions = token.permissions as string[]
            }
            return session
        },
    },
    pages: {
        signIn: "/login",
    },
})
