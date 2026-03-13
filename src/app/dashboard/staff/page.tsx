import { getStaff, getRoles, getJabatans, getAvailableUsers } from "./actions"
import { getSchoolProfile } from "../settings/actions"
import { StaffForm } from "./StaffForm"
import { Users } from "lucide-react"
import { StaffTable } from "./StaffTable"
import { Metadata } from "next"

export const metadata: Metadata = {
    title: "Kepegawaian",
}

export default async function StaffPage() {
    const [staffList, roles, jabatans, availableUsers, profile] = await Promise.all([
        getStaff(),
        getRoles(),
        getJabatans(),
        getAvailableUsers(),
        getSchoolProfile()
    ])

    const defaultDomain = profile?.website 
        ? (function() {
            try {
                const url = new URL(profile.website.startsWith('http') ? profile.website : `https://${profile.website}`);
                return "@" + url.hostname.replace(/^www\./, '');
            } catch {
                return "@sekolah.id";
            }
        })()
        : "@sekolah.id";

    return (
        <div className="space-y-6 max-w-[1600px] mx-auto animate-in fade-in duration-700 pb-10">
            {/* Minimal Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-black tracking-tight text-foreground flex items-center gap-2">
                        <Users className="text-primary h-7 w-7" />
                        Manajemen Kepegawaian
                    </h1>
                    <p className="text-xs text-muted-foreground mt-1 font-bold uppercase tracking-wider opacity-70">
                        Sistem Database Guru & Staff
                    </p>
                </div>
                <StaffForm roles={roles} jabatans={jabatans} availableUsers={availableUsers} defaultDomain={defaultDomain} />
            </div>

            {/* Main Table Section - Clean & Focused */}
            <StaffTable staffList={staffList} roles={roles} jabatans={jabatans} availableUsers={availableUsers} defaultDomain={defaultDomain} schoolName={profile?.name} />
        </div>
    )
}
