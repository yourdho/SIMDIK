import { SidebarProvider } from "@/components/layout/SidebarContext"
import { DashboardShell } from "@/components/layout/DashboardShell"
import { getSchoolProfile } from "./settings/actions"
import { getActivePeriod } from "./master/actions"
import { Metadata } from "next"
import { ActivityTracker } from "@/components/common/ActivityTracker"

export async function generateMetadata(): Promise<Metadata> {
    const profile = await getSchoolProfile()
    return {
        title: "Dashboard",
        // The template in RootLayout will make this "Dashboard : Sistem Informasi Sekolah"
        // if we want to be explicit or use the profile name:
        // title: `Dashboard : ${profile?.name || "Sistem Informasi Sekolah"}`,
    }
}

export default async function DashboardLayout({
    children,
}: {
    children: React.ReactNode
}) {
    const [profile, activePeriod] = await Promise.all([
        getSchoolProfile(),
        getActivePeriod()
    ])

    return (
        <SidebarProvider>
            <DashboardShell
                schoolName={profile?.name}
                schoolLogo={profile?.logo || undefined}
                activePeriod={activePeriod}
            >
                <ActivityTracker />
                {children}
            </DashboardShell>
        </SidebarProvider>
    )
}
