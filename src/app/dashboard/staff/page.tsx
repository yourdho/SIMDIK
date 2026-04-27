import { getStaff, getRoles, getJabatans, getAvailableUsers } from "./actions"
import { getSchoolProfile } from "../settings/actions"
import { StaffForm } from "./StaffForm"
import { Users, Building2, UserCircle } from "lucide-react"
import { StaffTable } from "./StaffTable"
import { JabatanTable } from "./JabatanTable"
import { Metadata } from "next"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import Link from "next/link"
import { StaffFilters } from "./StaffFilters"


export const metadata: Metadata = {
    title: "Kepegawaian",
}

export default async function StaffPage({
    searchParams
}: {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
    const params = await searchParams
    const tab = typeof params.tab === 'string' ? params.tab : "staff"
    const search = typeof params.search === 'string' ? params.search : undefined
    const jabatanId = typeof params.jabatanId === 'string' ? params.jabatanId : undefined
    const page = typeof params.page === 'string' ? parseInt(params.page) : 1
    const pageSize = typeof params.pageSize === 'string' ? (params.pageSize === 'all' ? 1000 : parseInt(params.pageSize)) : 10

    const [staffData, roles, jabatans, availableUsers, profile] = await Promise.all([
        getStaff({ search, jabatanId, page, pageSize }),
        getRoles(),
        getJabatans(),
        getAvailableUsers(),
        getSchoolProfile()
    ])

    const { staff, pagination } = staffData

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
        <div className="space-y-8 max-w-[1600px] mx-auto animate-in fade-in duration-700 pb-10 px-4 md:px-0">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-2xl font-black tracking-tight text-foreground flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
                            <Users className="h-5 w-5 text-primary" />
                        </div>
                        Manajemen Kepegawaian
                    </h1>
                    <p className="text-sm text-muted-foreground mt-2 flex items-center gap-2 font-medium">
                        <span className="flex h-2 w-2 rounded-full bg-emerald-500" />
                        Total <span className="font-bold text-foreground">{pagination.total}</span> pegawai terdaftar
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <StaffForm roles={roles} jabatans={jabatans} availableUsers={availableUsers} defaultDomain={defaultDomain} />
                </div>
            </div>

            <Tabs defaultValue={tab} className="w-full space-y-8">
                <TabsList className="bg-white/50 border border-border/40 p-1 rounded-2xl h-14 shadow-sm w-fit">
                    <TabsTrigger value="staff" asChild>
                        <Link 
                            href={`?${new URLSearchParams({ ...Object.fromEntries(Object.entries(params).filter(([k, v]) => v !== undefined && k !== 'page')), tab: 'staff' }).toString()}`}
                            className="rounded-xl px-6 h-11 font-bold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-lg data-[state=active]:shadow-primary/20 transition-all duration-300 gap-2 flex items-center"
                        >
                            <UserCircle className="h-4 w-4" />
                            Database Pegawai
                        </Link>
                    </TabsTrigger>
                    <TabsTrigger value="positions" asChild>
                        <Link 
                            href={`?${new URLSearchParams({ ...Object.fromEntries(Object.entries(params).filter(([k, v]) => v !== undefined && k !== 'page')), tab: 'positions' }).toString()}`}
                            className="rounded-xl px-6 h-11 font-bold data-[state=active]:bg-indigo-500 data-[state=active]:text-white data-[state=active]:shadow-lg data-[state=active]:shadow-indigo-500/20 transition-all duration-300 gap-2 flex items-center"
                        >
                            <Building2 className="h-4 w-4" />
                            Master Jabatan
                        </Link>
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="staff" className="space-y-8 focus-visible:outline-none">
                    <div className="bg-white p-5 rounded-2xl shadow-md border border-border/40">
                        <StaffFilters jabatans={jabatans} />
                    </div>
                    
                    <StaffTable 
                        staff={staff} 
                        pagination={pagination}
                        roles={roles} 
                        jabatans={jabatans} 
                        availableUsers={availableUsers} 
                        defaultDomain={defaultDomain} 
                        schoolName={profile?.name} 
                        params={params}
                    />
                </TabsContent>

                <TabsContent value="positions" className="focus-visible:outline-none">
                    <JabatanTable jabatans={jabatans} />
                </TabsContent>
            </Tabs>
        </div>
    )
}

