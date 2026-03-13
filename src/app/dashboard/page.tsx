import { auth } from "@/auth"
import { 
    getTeacherDashboardData, 
    getAcademicInsights, 
    getCanteenDashboardData, 
    getDashboardData, 
    getStudentDesktopDashboardData, 
    getExecutiveDashboardData 
} from "./actions"
import { AcademicInsights } from "./AcademicInsights"
import { CanteenDashboard } from "./CanteenDashboard"
import { TeacherDashboard } from "./TeacherDashboard"
import { StudentDesktopDashboard } from "./StudentDesktopDashboard"
import { FinanceDashboard } from "./FinanceDashboard"
import { ExecutiveDashboard } from "./ExecutiveDashboard"
import { Metadata } from "next"

export const metadata: Metadata = {
    title: "Dashboard",
}

export default async function DashboardPage() {
    const session = await auth()
    const userRole = session?.user?.role
    const userId = session?.user?.id
    
    // Explicit Role Checks
    const isGuru = userRole === 'GURU'
    const isKeuangan = userRole === 'KEUANGAN'
    const isKantin = userRole === 'KANTIN'
    const isSiswa = userRole === 'SISWA'
    const isKepalaSekolah = userRole === 'KEPALA_SEKOLAH'
    const isAdmin = userRole === 'ADMIN' || userRole === 'SUPER_ADMIN'

    // Variables to hold display content
    let content = null
    let title = ""
    let description = ""

    // Role-based data fetching and component selection
    if (isSiswa && userId) {
        const studentData = await getStudentDesktopDashboardData(userId)
        title = "Dashboard Siswa"
        description = `Halo, ${session?.user?.name || "Siswa"}. Selamat datang di portal akademik Anda.`
        content = <StudentDesktopDashboard data={studentData} />
    } 
    else if (isGuru && userId) {
        const teacherData = await getTeacherDashboardData(userId)
        title = "Dashboard Guru"
        description = `Selamat datang, ${teacherData?.teacherName || session?.user?.name}. Berikut agenda mengajar Anda hari ini.`
        content = <TeacherDashboard data={teacherData} />
    } 
    else if (isKantin) {
        const canteenData = await getCanteenDashboardData()
        title = "Dashboard Kantin"
        description = `Selamat Datang, ${session?.user?.name || "User"}. Berikut ringkasan performa penjualan kantin.`
        content = <CanteenDashboard data={canteenData} />
    } 
    else if (isKeuangan) {
        const financeData = await getDashboardData()
        title = "Dashboard Keuangan"
        description = "Ringkasan arus kas, tunggakan tagihan, dan transaksi tervalidasi sekolah."
        content = <FinanceDashboard data={financeData} />
    }
    else if (isKepalaSekolah || userRole === 'SUPER_ADMIN') {
        const executiveData = await getExecutiveDashboardData()
        title = "Dashboard Eksekutif"
        description = "Pandangan menyeluruh terhadap performa finansial dan akademik sekolah."
        content = <ExecutiveDashboard data={executiveData} />
    }
    else {
        // Default: Academic Insights (for generic ADMIN or other roles)
        const academicInsightsData = await getAcademicInsights()
        title = "Insights Akademik"
        description = "Ringkasan performa akademik, kehadiran, dan pencapaian siswa secara global."
        content = academicInsightsData ? <AcademicInsights data={academicInsightsData} /> : <div className="p-8 text-center text-muted-foreground font-bold">Data akademik belum tersedia.</div>
    }

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            {/* Dynamic Welcome Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
                        {title.split(' ')[0]} <span className="text-primary">{title.split(' ').slice(1).join(' ')}</span>
                    </h1>
                    <p className="text-muted-foreground mt-2 font-medium">
                        {description}
                    </p>
                </div>
            </div>

            {/* Role-specific Dashboard Content */}
            {content}
        </div>
    )
}
