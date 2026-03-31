import { Metadata } from "next"
import { LeaveManager } from "./LeaveManager"

export const metadata: Metadata = {
    title: "Persetujuan Cuti Staff | Sistem Informasi Sekolah",
    description: "Halaman pengelolaan dan persetujuan pengajuan cuti serta izin pegawai.",
}

export default function LeaveApprovalPage() {
    return (
        <div className="p-6 md:p-10 bg-slate-50/30 min-h-screen animate-in fade-in duration-500">
            <LeaveManager />
        </div>
    )
}
