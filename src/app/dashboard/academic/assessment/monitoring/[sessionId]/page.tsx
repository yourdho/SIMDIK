import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { getMonitoringData } from "../../actions"
import MonitoringClient from "./MonitoringClient"

export default async function MonitoringPage({ params }: { params: Promise<{ sessionId: string }> }) {
    const { sessionId } = await params
    const session = await auth()
    if (!session) redirect("/login")

    const data = await getMonitoringData(sessionId)
    if (!data) redirect("/dashboard/academic/assessment")

    return (
        <div className="p-6">
            <MonitoringClient sessionData={data} />
        </div>
    )
}
