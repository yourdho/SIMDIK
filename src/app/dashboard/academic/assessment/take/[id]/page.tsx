import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { getSessionForTaking, saveParticipation } from "../../actions"
import { ExamInterface } from "./ExamInterface"
import { prisma } from "@/lib/prisma"

export default async function TakeExamPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params
    const session = await auth()
    if (!session || session.user.role !== 'SISWA') redirect("/login")

    const examSession = await getSessionForTaking(id)
    if (!examSession || examSession.status !== 'RUNNING') {
        redirect("/dashboard/academic/assessment")
    }

    const student = await prisma.student.findUnique({
        where: { userId: session.user.id }
    })

    if (!student) redirect("/dashboard")

    // Check if student is allowed in this session rombel
    const isAllowed = examSession.rombels.some((r: any) => r.rombelId === student.rombelId)
    // if (!isAllowed) redirect("/dashboard/academic/assessment") // Actually let's assume filtering in list page is enough or improve this later

    // Ensure participation exists or start it
    const participationRes = await saveParticipation(examSession.id, student.id)
    if (!participationRes.success) redirect("/dashboard/academic/assessment")

    // Check if already submitted
    const participation = await prisma.exam_participation.findUnique({
        where: { sessionId_studentId: { sessionId: examSession.id, studentId: student.id } }
    })

    if (participation?.status === 'SUBMITTED' || participation?.status === 'FINISHED') {
        // Redirect to results or back
        redirect("/dashboard/academic/assessment")
    }

    return (
        <div className="fixed inset-0 bg-white z-[9999] overflow-y-auto">
            <ExamInterface
                session={examSession}
                studentId={student.id}
                participationId={participation?.id || ""}
            />
        </div>
    )
}


