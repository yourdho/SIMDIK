import { AttendanceManager } from "./AttendanceManager"
import { getTeacherAttendance } from "./actions"
import { format } from "date-fns"

export default async function Page() {
    const today = format(new Date(), "yyyy-MM-dd")
    const initialData = await getTeacherAttendance(today, { page: 1, pageSize: 10 })

    return (
        <div className="p-6 lg:p-10 max-w-7xl mx-auto min-h-screen">
            <AttendanceManager initialData={initialData} />
        </div>
    )
}
