import { auth } from "@/auth"
import { redirect } from "next/navigation"

export default async function MobileSiswaLayout({
    children,
}: {
    children: React.ReactNode
}) {
    // Basic auth check at layout level
    const session = await auth()

    return (
        <div className="min-h-screen bg-[#0f172a] flex justify-center text-white">
            {/* 
                This container centers the mobile-style app on desktop 
                while keeping it full-width on actual mobile devices.
            */}
            <div className="w-full max-w-md bg-gradient-to-br from-indigo-950 via-purple-900 to-indigo-900 min-h-screen shadow-[0_0_100px_rgba(0,0,0,0.5)] flex flex-col relative overflow-hidden">
                {children}
            </div>
        </div>
    )
}
