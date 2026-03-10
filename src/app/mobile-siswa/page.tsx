import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { MobileDashboard } from "./MobileDashboard"
import { getStudentData, getTodayAttendance } from "./actions"

export default async function MobilePage() {
    const session = await auth()
    if (!session || session.user.role !== 'SISWA') {
        redirect('/login')
    }

    const student = await getStudentData()
    if (!student) {
        return <div className="p-4 text-center">Student profile not found. Contact administrator.</div>
    }

    const attendance = await getTodayAttendance(student.id)

    return (
        <main className="min-h-screen bg-gray-50 pb-20">
            <MobileDashboard
                student={student}
                initialAttendance={attendance}
                user={session.user}
            />
        </main>
    )
}
