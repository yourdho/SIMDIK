import { getStaff, getRoles, getJabatans, getAvailableUsers } from "./actions"
import { getSchoolProfile } from "../settings/actions"
import { StaffForm } from "./StaffForm"
import { Users, Building2, UserCircle } from "lucide-react"
import { StaffTable } from "./StaffTable"
import { JabatanTable } from "./JabatanTable"
import { Metadata } from "next"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export const metadata: Metadata = {
    title: "Kepegawaian",
}

export default async function StaffPage(props: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
    const searchParams = await props.searchParams;
    const tab = typeof searchParams.tab === 'string' ? searchParams.tab : "staff";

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
        <div className="space-y-8 max-w-[1600px] mx-auto animate-in fade-in duration-700 pb-10">
            {/* Minimal Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
                        <Users className="text-primary h-8 w-8" />
                        Manajemen Kepegawaian
                    </h1>
                    <p className="text-sm text-muted-foreground mt-1 font-medium">
                        Sistem Database Guru, Staff, dan Master Jabatan Struktural
                    </p>
                </div>
            </div>

            <Tabs defaultValue={tab} className="w-full">
                <TabsList className="flex items-center w-fit mb-6 bg-white p-2 rounded-2xl shadow-sm border border-primary/5 gap-2 h-auto">
                    <TabsTrigger
                        value="staff"
                        className="rounded-xl px-4 md:px-6 py-2.5 data-[state=active]:bg-primary data-[state=active]:text-white font-bold transition-all flex items-center gap-2"
                    >
                        <UserCircle size={18} /> Data Pegawai
                    </TabsTrigger>
                    <TabsTrigger
                        value="positions"
                        className="rounded-xl px-4 md:px-6 py-2.5 data-[state=active]:bg-primary data-[state=active]:text-white font-bold transition-all flex items-center gap-2"
                    >
                        <Building2 size={18} /> Master Jabatan
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="staff" className="mt-0 focus-visible:ring-0 space-y-6">
                    <div className="flex justify-end">
                        <StaffForm roles={roles} jabatans={jabatans} availableUsers={availableUsers} defaultDomain={defaultDomain} />
                    </div>
                    {/* Main Table Section - Clean & Focused */}
                    <StaffTable staffList={staffList} roles={roles} jabatans={jabatans} availableUsers={availableUsers} defaultDomain={defaultDomain} schoolName={profile?.name} />
                </TabsContent>

                <TabsContent value="positions" className="mt-0 focus-visible:ring-0">
                    <JabatanTable jabatans={jabatans} />
                </TabsContent>
            </Tabs>
        </div>
    )
}
