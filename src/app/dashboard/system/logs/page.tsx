import { Metadata } from "next"
import { LogViewer } from "./LogViewer"

export const metadata: Metadata = {
    title: "System Activity Logs | School Intelligence System",
    description: "Monitoring real-time operational activities, staff attendance, and classroom entries.",
}

export default function SystemLogsPage() {
    return (
        <div className="p-4 md:p-8 min-h-screen bg-slate-50/30">
            <LogViewer />
        </div>
    )
}
