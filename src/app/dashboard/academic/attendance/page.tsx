import { AttendanceDashboard } from "./AttendanceDashboard"
import { getAttendanceData, getRombels, getTeachers } from "./actions"
import { getSchoolProfile } from "@/app/dashboard/settings/actions"
import { ClipboardList } from "lucide-react"
import { auth } from "@/auth"

export default async function AttendancePage() {
    const session = await auth()
    const isGuru = session?.user?.role === 'GURU'
    const currentDay = new Date().getDay() === 0 ? 7 : new Date().getDay()
    
    // Only fetch daily data + rombels + teachers for initial load
    // Recap and lesson data are lazy-loaded by client on tab switch
    const [initialData, rombels, teachers, schoolProfile] = await Promise.all([
        getAttendanceData(
            undefined, 
            undefined, 
            isGuru ? session?.user?.id : undefined, 
            isGuru ? (session?.user?.name || undefined) : undefined, 
            isGuru ? currentDay.toString() : "all"
        ),
        getRombels(
            isGuru ? session?.user?.id : undefined, 
            isGuru ? (session?.user?.name || undefined) : undefined, 
            isGuru ? currentDay.toString() : "all"
        ),
        !isGuru ? getTeachers() : Promise.resolve([]),
        getSchoolProfile()
    ])

    return (
        <div className="space-y-8 max-w-[1600px] mx-auto pb-10">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-2xl font-black tracking-tight text-foreground flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
                            <ClipboardList className="h-5 w-5 text-primary" />
                        </div>
                        Monitoring Absensi
                    </h1>
                    <p className="text-sm text-muted-foreground mt-2 flex items-center gap-2">
                        <span className="flex h-2 w-2 rounded-full bg-emerald-500" />
                        Pantau kehadiran siswa secara real-time (Harian & per Jam Pelajaran).
                    </p>
                </div>
            </div>

            <AttendanceDashboard
                initialData={initialData}
                initialRecap={[]}
                rombels={rombels}
                teachers={teachers}
                isGuru={isGuru}
                schoolProfile={schoolProfile}
            />
        </div>
    )
}
