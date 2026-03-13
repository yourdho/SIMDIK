import { getSocialFeed, getStoriesFeed } from "./actions"
import SocialClient from "./SocialClient"
import { getOnlineStudents } from "../students/actions"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"

export const metadata = {
    title: "Sosial Feed | Sistem informasi Sekolah",
    description: "Aktivitas terbaru siswa dan guru di sekolah",
}

export default async function SocialPage() {
    const session = await auth()

    // Fetch data in parallel
    const [activities, onlineStudents, stories] = await Promise.all([
        getSocialFeed(),
        getOnlineStudents(),
        getStoriesFeed()
    ])

    // Get current user details for the UI
    const user = await prisma.user.findUnique({
        where: { id: session?.user?.id },
        include: {
            student: true,
            teacher: true
        }
    })

    const currentUser = {
        id: session?.user?.id ?? '',
        name: user?.name,
        photo: user?.student?.photo || (user?.teacher as any)?.photo,
        role: session?.user?.role
    }

    return (
        <div className="h-full">
            <SocialClient
                initialActivities={activities}
                initialStories={stories}
                onlineStudents={onlineStudents}
                currentUser={currentUser}
            />
        </div>
    )
}
