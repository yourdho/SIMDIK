import { ScannerClient } from "./ScannerClient"
import { Metadata } from "next"

export const metadata: Metadata = {
    title: "Scanner Absensi | School Cash",
    description: "Scan kartu pelajar untuk absensi kehadiran",
}

export default function AttendanceScanPage() {
    return <ScannerClient />
}
