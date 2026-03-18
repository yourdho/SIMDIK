import { Metadata } from "next"
import { getTemplates, getSchoolWAStatus, getMessageLogs } from "./actions"
import { WhatsAppClient } from "./WhatsAppClient"

export const metadata: Metadata = {
    title: "WhatsApp Gateway",
}

export default async function WhatsAppPage() {
    const [templates, status, logs] = await Promise.all([
        getTemplates(),
        getSchoolWAStatus(),
        getMessageLogs()
    ]);

    return (
        <div className="space-y-8 max-w-[1600px] mx-auto animate-in fade-in duration-500 pb-10">
            <WhatsAppClient 
                initialTemplates={templates} 
                initialStatus={status} 
                initialLogs={logs}
            />
        </div>
    );
}
