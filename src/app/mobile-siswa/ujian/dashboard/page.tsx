import { redirect } from 'next/navigation'
import { getUjianStudent, getAvailableSessions, getHistorySessions } from '../actions'
import UjianDashboardClient from './UjianDashboardClient'

export default async function UjianDashboardPage() {
    const student = await getUjianStudent()
    if (!student) redirect('/mobile-siswa/login')

    const sessions = await getAvailableSessions()
    const history = await getHistorySessions()

    return <UjianDashboardClient student={student as any} sessions={sessions as any} history={history as any} />
}
