import { redirect } from 'next/navigation'
import { getUjianStudent, getAvailableSessions, getHistorySessions } from '../actions'
import UjianDashboardClient from './UjianDashboardClient'
import { Suspense } from 'react'

export default async function UjianDashboardPage() {
    const student = await getUjianStudent()
    if (!student) redirect('/mobile-siswa/login')

    const sessions = await getAvailableSessions()
    const history = await getHistorySessions()

    return (
        <Suspense fallback={<div className="min-h-screen bg-indigo-950 flex items-center justify-center text-white font-bold">Memuat...</div>}>
            <UjianDashboardClient student={student as any} sessions={sessions as any} history={history as any} />
        </Suspense>
    )
}
