import { getSocialFeed, getStoriesFeed } from "./actions"
import SocialClient from "./SocialClient"
import { getOnlineStudents } from "../students/actions"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"

export const metadata = {
    title: "Sosial Feed | Sistem Informasi Sekolah",
    description: "Aktivitas terbaru siswa dan guru di sekolah",
}

import { Lock } from "lucide-react"

export default async function SocialPage() {
    return (
        <div className="h-full flex flex-col items-center justify-center text-center p-8">
            <div className="w-24 h-24 bg-amber-50 rounded-full flex items-center justify-center mb-6">
                <Lock className="w-12 h-12 text-amber-500" />
            </div>
            <h2 className="text-3xl font-black text-slate-800 mb-2">Fitur Terkunci (PRO)</h2>
            <p className="text-slate-500 font-medium max-w-md">Fitur Sosial Feed saat ini dikunci untuk semua role (Siswa, Guru, Admin) pada sistem ini.</p>
        </div>
    )
}
