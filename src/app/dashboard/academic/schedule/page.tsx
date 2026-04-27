import { ScheduleManager } from "./ScheduleManager"
import { 
    getSchedules, 
    getRombelsMinimal, 
    getSubjectsMinimal, 
    getTeachersMinimal,
    getAllSubstituteRequests
} from "./actions"
import { getSchoolProfile } from "../../settings/actions"
import { prisma } from "@/lib/prisma"
import { CalendarDays } from "lucide-react"
import { Metadata } from "next"

export const metadata: Metadata = {
    title: "Jadwal Pelajaran",
}

import { auth } from "@/auth"

export default async function SchedulePage({
    searchParams
}: {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
    const params = await searchParams
    const session = await auth()

    const rombelId = typeof params.rombelId === 'string' ? params.rombelId : undefined
    const teacherId = typeof params.teacherId === 'string' ? params.teacherId : undefined
    // Default to today if no day or "all" is specified
    const currentDay = new Date().getDay() === 0 ? 7 : new Date().getDay()
    const dayOfWeek = params.day === 'all' ? undefined : (typeof params.day === 'string' ? parseInt(params.day) : currentDay)

    const [schedules, rombels, subjects, teachers, schoolProfile, substituteRequests] = await Promise.all([
        getSchedules({ rombelId, dayOfWeek, teacherId }),
        getRombelsMinimal(),
        getSubjectsMinimal(),
        getTeachersMinimal(),
        getSchoolProfile(),
        getAllSubstituteRequests()
    ])


    // Ambil data guru langsung dari DB berdasarkan userId yang login
    const teacherProfile = session?.user?.id ? await prisma.teacher.findUnique({
        where: { userId: session.user.id }
    }) : null

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
                        <CalendarDays className="text-primary h-8 w-8" />
                        Jadwal Pelajaran
                    </h1>
                    <p className="text-sm text-muted-foreground mt-1 font-medium">
                        Kelola data jadwal KBM (Kegiatan Belajar Mengajar) per Rombongan Belajar.
                    </p>
                </div>
            </div>

            <ScheduleManager
                initialSchedules={schedules}
                rombels={rombels}
                subjects={subjects}
                teachers={teachers}
                defaultTeacherId={teacherProfile?.id}
                schoolProfile={schoolProfile}
                searchParams={params}
                substituteRequests={substituteRequests}
            />

        </div>
    )
}
