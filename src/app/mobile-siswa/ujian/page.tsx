import { redirect } from 'next/navigation'
import { getUjianStudent } from './actions'

export default async function UjianRootPage() {
    const student = await getUjianStudent()
    if (!student) redirect('/mobile-siswa/login')
    redirect('/mobile-siswa/ujian/dashboard')
}
