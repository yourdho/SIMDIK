import { getRegistrations } from "./actions"
import { getRombels, getAcademicYears } from "../students/actions"
import { prisma } from "@/lib/prisma"
import PpdbClient from "./PpdbClient"

export default async function Page({
    searchParams
}: {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
    const params = await searchParams
    const search = typeof params.search === 'string' ? params.search : undefined
    const status = typeof params.status === 'string' ? params.status : undefined
    const school = typeof params.school === 'string' ? params.school : undefined
    const level = typeof params.level === 'string' ? params.level : undefined
    const major = typeof params.major === 'string' ? params.major : undefined
    const page = typeof params.page === 'string' ? parseInt(params.page) : 1

    const [{ data: registrations, pagination, stats }, rombels, academicYears, schoolLevels, majors] = await Promise.all([
        getRegistrations({ search, status, school, level, major, page }),
        getRombels(),
        getAcademicYears(),
        prisma.schoollevel.findMany({ orderBy: { name: "asc" } }),
        prisma.major.findMany({ orderBy: { name: "asc" } }),
    ])



    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-20">
            <div className="flex flex-col gap-1">
                <h1 className="text-4xl font-black tracking-tight text-slate-900">PPDB Online</h1>
                <p className="text-slate-500 font-medium">Sistem Penerimaan Peserta Didik Baru Terintegrasi</p>
            </div>

            <PpdbClient
                initialData={registrations}
                pagination={pagination}
                stats={stats || { total: 0, pending: 0, verified: 0, accepted: 0, rejected: 0 }}
                searchParams={params}
                rombels={rombels}
                academicYears={academicYears}
                schoolLevels={schoolLevels}
                majors={majors}
            />



        </div>
    )
}
