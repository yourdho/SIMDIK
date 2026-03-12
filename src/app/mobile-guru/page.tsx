import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import MobileGuruDashboard from "./MobileGuruDashboard"

export default async function MobileGuruPage() {
    const session = await auth()
    if (!session?.user) redirect("/login")
    if (session.user.role !== 'GURU' && session.user.role !== 'ADMIN') {
        redirect("/")
    }

    const db = prisma as any;
    const Teacher = db.teacher || db.Teacher;
    if (!Teacher) {
        console.error("Prisma model 'teacher' not found");
        return <div className="p-10 text-center font-bold">System Syncing... Please refresh page.</div>
    }

    // CRITICAL SAFETY CHECK: Verify user still exists (prevents ghost session errors)
    const User = db.user || db.User;
    const dbUser = await User?.findUnique({ where: { id: session.user.id } });
    if (!dbUser) {
        redirect("/api/auth/signout?callbackUrl=/login")
    }

    let teacher = await Teacher.findUnique({
        where: { userId: session.user.id }
    })

    // If teacher profile doesn't exist for this userId, try to find an unlinked profile with same name
    if (!teacher && (session.user.role === 'GURU' || session.user.role === 'ADMIN')) {
        const sessionName = session.user.name || ""
        const normalizedSessionName = sessionName.replace(/[^a-zA-Z0-9]/g, '').toLowerCase()

        if (normalizedSessionName) {
            const unlinkedTeachers = await Teacher.findMany({
                where: { userId: null }
            })

            const matchedTeacher = unlinkedTeachers.find((t: any) => 
                t.name.replace(/[^a-zA-Z0-9]/g, '').toLowerCase() === normalizedSessionName
            )

            if (matchedTeacher) {
                // Link the existing teacher record to this user
                teacher = await Teacher.update({
                    where: { id: matchedTeacher.id },
                    data: { userId: session.user.id }
                })
            }
        }

        // If still no teacher, create a new one
        if (!teacher) {
            teacher = await Teacher.create({
                data: {
                    name: session.user.name || session.user.username || "Staff",
                    userId: session.user.id,
                }
            })
        }
    }

    const schoolProfile = await (prisma as any).schoolprofile.findFirst()

    return <MobileGuruDashboard teacher={teacher} user={session.user} initialSchoolProfile={schoolProfile} />
}
