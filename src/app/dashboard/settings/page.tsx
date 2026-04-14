import { getSchoolProfile, getMajors, getHolidays } from "./actions"
import { getSchoolLevels, getClasses, getAcademicYears, getSemesters, getRombels, getTeachers } from "../master/actions"
import { SettingsForm } from "./SettingsForm"
import { Metadata } from "next"

export const metadata: Metadata = {
    title: "Pengaturan",
}
import { MajorManager } from "./MajorManager"
import { SettingsTableActions } from "./SettingsTableActions"
import { RombelForm } from "../master/RombelForm"
import { ClassForm } from "../master/ClassForm"
import { AcademicYearForm } from "../master/AcademicYearForm"
import { HolidayManager } from "./HolidayManager"
import { DatabaseReset } from "./DatabaseReset"
import { AdminFeeForm } from "./AdminFeeForm"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
    Settings2,
    BookOpen,
    Layers,
    Calendar,
    School,
    Users2,
    Plus,
    MoreHorizontal,
    Building2,
    GraduationCap,
    Palmtree,
    Database,
    CreditCard
} from "lucide-react"

import { AttendanceTimeForm } from "./AttendanceTimeForm"
import { Clock } from "lucide-react"

export default async function SettingsPage() {
    const [
        profile,
        schoolLevels,
        classes,
        academicYears,
        semesters,
        rombels,
        teachers,
        majors,
        holidays
    ] = await Promise.all([
        getSchoolProfile(),
        getSchoolLevels(),
        getClasses(),
        getAcademicYears(),
        getSemesters(),
        getRombels(),
        getTeachers(),
        getMajors(),
        getHolidays()
    ])

    return (
        <div className="space-y-8 max-w-[1600px] mx-auto animate-in fade-in duration-500 pb-10">
            {/* Header */}
            <div>
                <h1 className="text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
                    <Settings2 className="text-primary h-8 w-8" />
                    Pengaturan
                </h1>
                <p className="text-sm text-muted-foreground mt-1 font-medium">
                    Pusat konfigurasi aplikasi, profil sekolah, dan master data akademik.
                </p>
            </div>

            <Tabs defaultValue="profile" className="w-full">
                <div className="bg-white p-2 rounded-2xl shadow-sm border border-primary/5 flex items-center mb-8 overflow-x-auto">
                    <TabsList className="bg-transparent gap-2 h-auto p-0 flex-nowrap md:flex-wrap">
                        <TabItem value="profile" icon={Building2} label="Profil Sekolah" />
                        <TabItem value="jam-absensi" icon={Clock} label="Jam Absensi" />
                        <TabItem value="libur" icon={Palmtree} label="Hari Libur" />
                        <TabItem value="admin-fee" icon={CreditCard} label="Biaya Admin" />
                        <TabItem value="system" icon={Database} label="Sistem" />
                    </TabsList>
                </div>

                {/* --- Profile Content --- */}
                <TabsContent value="profile" className="mt-0 focus-visible:ring-0">
                    <SettingsForm initialData={profile} />
                </TabsContent>

                {/* --- Jam Absensi Content --- */}
                <TabsContent value="jam-absensi" className="mt-0 focus-visible:ring-0">
                    <AttendanceTimeForm initialData={profile} />
                </TabsContent>

                {/* --- Holiday Content --- */}
                <TabsContent value="libur" className="mt-0 focus-visible:ring-0">
                    <HolidayManager holidays={holidays} profile={profile} />
                </TabsContent>

                {/* --- Admin Fee Content --- */}
                <TabsContent value="admin-fee" className="mt-0 focus-visible:ring-0">
                    <AdminFeeForm initialData={profile} />
                </TabsContent>

                {/* --- System Content --- */}
                <TabsContent value="system" className="mt-0 focus-visible:ring-0">
                    <div className="max-w-3xl mx-auto">
                        <DatabaseReset />
                    </div>
                </TabsContent>

            </Tabs>
        </div>
    )
}

function TabItem({ value, icon: Icon, label }: { value: string, icon: any, label: string }) {
    return (
        <TabsTrigger
            value={value}
            className="rounded-xl px-4 py-2.5 data-[state=active]:bg-primary data-[state=active]:text-white font-bold transition-all flex items-center gap-2 group whitespace-nowrap"
        >
            <Icon size={16} className="group-data-[state=active]:text-white text-muted-foreground" />
            {label}
        </TabsTrigger>
    )
}
