import { redirect } from 'next/navigation'
import { getUjianStudent, getAvailableSessions } from '../actions'
import UjianDashboardClient from './UjianDashboardClient'

export default async function UjianDashboardPage() {
    const student = await getUjianStudent()
    if (!student) redirect('/ujian/login')

    const sessions = await getAvailableSessions()

    return <UjianDashboardClient student={student as any} sessions={sessions as any} />
}
