import { auth } from "@/auth"
import { getUserActivities } from "./actions"
import UserActivityClient from "@/app/dashboard/settings/user-activity/UserActivityClient"
import { redirect } from "next/navigation"

export const metadata = {
    title: "Aktivitas User Global",
}

export default async function UserActivityPage() {
    const session = await auth()
    
    // Safety check for Admin/Super Admin
    const userRole = session?.user?.role
    if (userRole !== 'ADMIN' && userRole !== 'SUPER_ADMIN') {
        redirect("/dashboard")
    }

    const activities = await getUserActivities()

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-extrabold tracking-tight">
                        Aktivitas <span className="text-primary">User Global</span>
                    </h1>
                    <p className="text-muted-foreground mt-1">
                        Monitoring aktivitas terbaru dari seluruh pengguna sistem (Guru, Staff, & Siswa).
                    </p>
                </div>
            </div>

            <UserActivityClient initialData={activities} />
        </div>
    )
}
