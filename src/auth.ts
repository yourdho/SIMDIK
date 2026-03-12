import NextAuth from "next-auth"
import Credentials from "next-auth/providers/credentials"
import { prisma } from "@/lib/prisma"
import { z } from "zod"
import bcrypt from "bcryptjs"
import fs from "fs"
import path from "path"

function logAuth(message: string) {
    try {
        const logPath = path.join(process.cwd(), "tmp", "auth_debug.log")
        const timestamp = new Date().toISOString()
        fs.appendFileSync(logPath, `[${timestamp}] ${message}\n`)
    } catch (e) {}
    console.log(`[AUTH_DEBUG] ${message}`)
}

async function getUser(username: string) {
    try {
        const user = await prisma.user.findUnique({
            where: { username },
            include: {
                role: {
                    include: {
                        // @ts-ignore
                        permission: true
                    }
                }
            }
        })
        return user
    } catch (error) {
        logAuth(`Failed to fetch user ${username}: ${error}`)
        return null
    }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
    providers: [
        Credentials({
            name: "Credentials",
            async authorize(credentials) {
                try {
                    const parsedCredentials = z
                        .object({ 
                            username: z.string(), 
                            password: z.string().min(1), 
                            deviceId: z.string().optional() 
                        })
                        .safeParse(credentials)

                    if (!parsedCredentials.success) {
                        logAuth(`Validation failed for ${credentials?.username}`)
                        return null
                    }

                    const { username, password, deviceId } = parsedCredentials.data
                    const activeDeviceId = deviceId?.trim()
                    
                    logAuth(`Attempt: ${username} | Device: ${activeDeviceId ? 'YES' : 'NONE'}`)
                    logAuth(`Env check - AUTH_SECRET: ${process.env.AUTH_SECRET ? 'SET' : 'MISSING'}`)

                    const user = await getUser(username) as any
                    if (!user || !user.role) {
                        logAuth(`User/Role not found: ${username}`)
                        return null
                    }

                    const passwordsMatch = await bcrypt.compare(password, user.password)
                    if (!passwordsMatch) {
                        logAuth(`Wrong password for ${username}`)
                        return null
                    }

                    // --- Device Lock for SISWA (Only if password is correct) ---
                    if (user.role.name === 'SISWA') {
                        if (!activeDeviceId) {
                            logAuth(`Rejecting ${username}: Missing deviceId`)
                            throw new Error("DEVICE_ID_NOT_FOUND")
                        }

                        const deviceOwner = await prisma.user.findFirst({
                            where: { 
                                deviceId: activeDeviceId,
                                role: { name: 'SISWA' },
                                NOT: { id: user.id }
                            }
                        })

                        if (deviceOwner) {
                            logAuth(`Rejecting ${username}: Device owned by others`)
                            throw new Error("DEVICE_OWNED_BY_OTHER")
                        }

                        if (user.deviceId && user.deviceId !== activeDeviceId) {
                            logAuth(`Rejecting ${username}: Device mismatch`)
                            throw new Error("DEVICE_LOCKED")
                        }
                    }

                    logAuth(`Authentication success for: ${username}`)

                    if (passwordsMatch) {
                        logAuth(`Password matched: ${username}`)
                        
                        const newToken = Math.random().toString(36).substring(2, 12)
                        const updateData: any = { 
                            sessionToken: newToken, 
                            lastActive: new Date() 
                        }

                        if (user.role.name === 'SISWA' && !user.deviceId) {
                            updateData.deviceId = activeDeviceId
                            logAuth(`Binding device ${activeDeviceId} to student ${username}`)
                        }

                        await prisma.user.update({
                            where: { id: user.id },
                            data: updateData
                        })

                        const userToReturn = {
                            id: user.id,
                            name: user.name,
                            username: user.username,
                            role: user.role.name,
                            dashboardLayout: user.role.dashboardLayout,
                            sessionToken: newToken,
                            permissions: user.role.permission ? user.role.permission.map((p: any) => p.name) : []
                        }
                        logAuth(`Returning user: ${JSON.stringify(userToReturn)}`)
                        return userToReturn as any
                    } else {
                        logAuth(`Wrong password for ${username}`)
                        return null
                    }
                } catch (error: any) {
                    logAuth(`AUTHORIZE ERROR: ${error.message}`)
                    // Rethrow these specifically so they reach the client
                    if (["DEVICE_ID_NOT_FOUND", "DEVICE_OWNED_BY_OTHER", "DEVICE_LOCKED"].includes(error.message)) {
                        throw error
                    }
                    return null
                }
            },
        }),
    ],
    session: { strategy: "jwt" },
    callbacks: {
        async jwt({ token, user }) {
            if (user) {
                token.id = user.id
                token.role = (user as any).role
                token.dashboardLayout = (user as any).dashboardLayout
                token.sessionToken = (user as any).sessionToken
                token.permissions = (user as any).permissions
            }
            return token
        },
        async session({ session, token }) {
            if (token && session.user) {
                session.user.id = token.id as string
                session.user.role = token.role as string
                session.user.dashboardLayout = token.dashboardLayout as string
                ;(session.user as any).sessionToken = token.sessionToken as string
                session.user.permissions = token.permissions as string[]
            }
            return session
        },
    },
    pages: {
        signIn: "/login",
    },
    trustHost: true,
    secret: process.env.AUTH_SECRET,
})
