import { Metadata } from "next"
import { ScannerClient } from "./ScannerClient"

export const metadata: Metadata = {
    title: "Scanner Kehadiran Pegawai | Sistem Informasi Sekolah",
    description: "Kiosk Mode untuk absensi cepat guru dan staff menggunakan QR/Barcode.",
}

export default function StaffAttendanceScanPage() {
    return (
        <ScannerClient />
    )
}
