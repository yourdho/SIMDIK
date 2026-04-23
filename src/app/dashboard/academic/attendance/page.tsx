import { AttendanceDashboard } from "./AttendanceDashboard"
import { getAttendanceData, getRombels, getTeachers, getStudentAttendanceRecap } from "./actions"
import { getSchoolProfile } from "@/app/dashboard/settings/actions"
import { ClipboardList } from "lucide-react"
import { auth } from "@/auth"

export default async function AttendancePage() {
    const session = await auth()
    const isGuru = session?.user?.role === 'GURU'
    const currentDay = new Date().getDay() === 0 ? 7 : new Date().getDay()
    
    const [initialData, rombels, teachers, initialRecap, schoolProfile] = await Promise.all([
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
        getStudentAttendanceRecap(
            undefined, 
            isGuru ? session?.user?.id : undefined, 
            isGuru ? (session?.user?.name || undefined) : undefined,
            undefined,
            isGuru ? currentDay.toString() : "all"
        ),
        getSchoolProfile()
    ])

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
                        <ClipboardList className="text-primary h-8 w-8" />
                        Monitoring Absensi
                    </h1>
                    <p className="text-sm text-muted-foreground mt-1 font-medium">
                        Pantau kehadiran siswa secara real-time (Harian & per Jam Pelajaran).
                    </p>
                </div>
            </div>

            <AttendanceDashboard
                initialData={initialData}
                initialRecap={initialRecap}
                rombels={rombels}
                teachers={teachers}
                isGuru={isGuru}
                schoolProfile={schoolProfile}
            />
        </div>
    )
}
