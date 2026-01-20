
import { getStudents, getRombels, getSemesters, getAcademicYears, getTeachers } from "@/app/dashboard/students/actions"
import { StudentFilters } from "@/app/dashboard/students/StudentFilters"
import { StudentCard } from "./StudentCard"
import { PrintButton } from "@/app/dashboard/bills/print/PrintButton"

export default async function StudentCardsPage({
    searchParams
}: {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
    const params = await searchParams

    // Extract filter values
    const search = typeof params.search === 'string' ? params.search : undefined
    const rombelId = typeof params.rombelId === 'string' ? params.rombelId : undefined
    const semesterId = typeof params.semesterId === 'string' ? params.semesterId : undefined
    const academicYearId = typeof params.academicYearId === 'string' ? params.academicYearId : undefined
    const teacherId = typeof params.teacherId === 'string' ? params.teacherId : undefined

    // Fetch data with higher limit for printing
    const { students } = await getStudents({
        search,
        rombelId,
        semesterId,
        academicYearId,
        teacherId,
        page: 1,
        pageSize: 100
    })

    const [rombels, semesters, academicYears, teachers] = await Promise.all([
        getRombels(),
        getSemesters(),
        getAcademicYears(),
        getTeachers()
    ])

    return (
        <div className="space-y-6 p-6">
            <div className="flex justify-between items-center no-print">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Cetak Kartu Siswa</h1>
                    <p className="text-muted-foreground text-sm">Filter data siswa lalu cetak kartu pelajar dengan QR Code.</p>
                </div>
                <PrintButton />
            </div>

            <div className="no-print bg-white p-6 rounded-3xl shadow-sm border border-primary/5">
                <StudentFilters
                    rombels={rombels}
                    semesters={semesters}
                    academicYears={academicYears}
                    teachers={teachers}
                />
            </div>

            {/* Print Layout */}
            <div>
                <style dangerouslySetInnerHTML={{
                    __html: `
                    @media print {
                         @page { size: A4 portrait; margin: 10mm; }
                         body { -webkit-print-color-adjust: exact; background: white; }
                         .no-print { display: none !important; }
                         
                         .print-grid {
                             display: grid;
                             grid-template-columns: repeat(2, 85.60mm); /* Exact card width columns */
                             column-gap: 10mm;
                             row-gap: 8mm;
                             justify-content: center; /* Center the grid on the page */
                         }
                    }
                 `}} />

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 print-grid">
                    {students.map((student: any) => (
                        <div key={student.id} className="break-inside-avoid print:break-inside-avoid">
                            <StudentCard student={student} />
                        </div>
                    ))}
                </div>

                {students.length === 0 && (
                    <div className="col-span-full py-10 text-center text-muted-foreground no-print bg-muted/20 rounded-xl border border-dashed">
                        Tidak ada siswa ditemukan (Maksimal 100 data). Silahkan gunakan filter.
                    </div>
                )}
            </div>
        </div>
    )
}
