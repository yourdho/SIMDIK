import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { MobileDashboard } from "./MobileDashboard"
import { getStudentData, getTodayAttendance, getSchoolProfile } from "./actions"
import { getAvailableSessions } from "./ujian/actions"

export default async function MobilePage() {
    const session = await auth()
    if (!session || session.user.role !== 'SISWA') {
        redirect('/force-logout?type=siswa')
    }

    const student = await getStudentData()
    if (!student) {
        return <div className="p-4 text-center">Student profile not found. Contact administrator.</div>
    }

    // LOCK: Redirect directly to session if one is RUNNING
    const sessions = await getAvailableSessions()
    const activeRunning = sessions.find(s => s.status === 'RUNNING' && !s.isSubmitted)
    if (activeRunning) {
        redirect(`/mobile-siswa/ujian/dashboard`)
    }

    const [attendance, schoolProfile] = await Promise.all([
        getTodayAttendance(student.id),
        getSchoolProfile()
    ])

    return (
        <main className="min-h-screen pb-20">
            <MobileDashboard
                student={student}
                initialAttendance={attendance}
                user={session.user}
                initialSchoolProfile={schoolProfile}
            />
        </main>
    )
}
