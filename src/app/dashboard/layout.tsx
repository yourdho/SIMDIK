import { SidebarProvider } from "@/components/layout/SidebarContext"
import { DashboardShell } from "@/components/layout/DashboardShell"
import { getSchoolProfile } from "./settings/actions"

export default async function DashboardLayout({
    children,
}: {
    children: React.ReactNode
}) {
    const profile = await getSchoolProfile()

    return (
        <SidebarProvider>
            <DashboardShell schoolName={profile?.name} schoolLogo={profile?.logo || undefined}>
                {children}
            </DashboardShell>
        </SidebarProvider>
    )
}
