import { redirect } from 'next/navigation'
import { getUjianStudent, getSessionQuestions } from '../../actions'
import ExamClient from './ExamClient'

export default async function ExamSessionPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params
    const student = await getUjianStudent()
    if (!student) redirect('/mobile-siswa/login')

    const data = await getSessionQuestions(id, student.id)
    if (!data) redirect('/mobile-siswa/ujian/dashboard')

    if (data.participation.isBlocked) {
        redirect(`/mobile-siswa/ujian/blocked?session=${id}`)
    }

    if (data.session.status === 'COMPLETED' || data.participation.status === 'SUBMITTED') {
        redirect(`/mobile-siswa/ujian/hasil/${id}`)
    }

    return <ExamClient sessionId={id} data={data as any} studentName={student.name} />
}
