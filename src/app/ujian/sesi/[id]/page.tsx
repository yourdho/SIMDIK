import { redirect } from 'next/navigation'
import { getUjianStudent, getSessionQuestions } from '../../actions'
import ExamClient from './ExamClient'

export default async function ExamSessionPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params
    const student = await getUjianStudent()
    if (!student) redirect('/ujian/login')

    const data = await getSessionQuestions(id, student.id)
    if (!data) redirect('/ujian/dashboard')

    if (data.participation.isBlocked) {
        redirect(`/ujian/blocked?session=${id}`)
    }

    if (data.session.status === 'COMPLETED' || data.participation.status === 'SUBMITTED') {
        redirect(`/ujian/hasil/${id}`)
    }

    return <ExamClient sessionId={id} data={data as any} studentName={student.name} />
}
