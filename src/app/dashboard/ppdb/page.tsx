import { getRegistrations } from "./actions"
import { getRombels, getAcademicYears } from "../students/actions"
import { prisma } from "@/lib/prisma"
import PpdbClient from "./PpdbClient"

export default async function Page() {
    const [registrations, rombels, academicYears, schoolLevels, majors] = await Promise.all([
        getRegistrations(),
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
                rombels={rombels}
                academicYears={academicYears}
                schoolLevels={schoolLevels}
                majors={majors}
            />
        </div>
    )
}
