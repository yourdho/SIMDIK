import { auth, signOut } from "@/auth"
import { redirect } from "next/navigation"
import { User, LogOut, BookOpen, Clock } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

export default async function TeacherMobilePage() {
    const session = await auth()
    if (!session || session.user.role !== 'GURU') {
        redirect('/login')
    }

    return (
        <main className="min-h-screen bg-gray-50 pb-20 max-w-md mx-auto relative shadow-2xl min-h-screen">
            <div className="bg-blue-600 px-6 pt-10 pb-20 rounded-b-[2.5rem] shadow-lg relative overflow-hidden">
                <div className="flex items-center justify-between text-white relative z-10">
                    <div className="flex items-center gap-3">
                        <div className="h-14 w-14 rounded-full bg-white/20 border-2 border-white/30 flex items-center justify-center text-xl font-bold backdrop-blur-sm">
                            {session.user.name?.[0]}
                        </div>
                        <div>
                            <p className="text-xs text-white/80 font-medium tracking-wide uppercase">Guru</p>
                            <h2 className="font-bold text-lg leading-tight truncate max-w-[180px]">{session.user.name}</h2>
                        </div>
                    </div>
                    <form action={async () => {
                        "use server"
                        await signOut({ redirectTo: "/login" })
                    }}>
                        <Button variant="ghost" size="icon" className="text-white hover:bg-white/10 rounded-full">
                            <LogOut className="h-5 w-5" />
                        </Button>
                    </form>
                </div>
            </div>

            <div className="px-4 -mt-12 relative z-20">
                <Card className="rounded-3xl border-none shadow-xl bg-white overflow-hidden mb-4">
                    <CardContent className="p-6">
                        <div className="flex items-center gap-4 mb-4">
                            <div className="h-12 w-12 rounded-full bg-blue-50 flex items-center justify-center text-blue-600">
                                <Clock className="w-6 h-6" />
                            </div>
                            <div>
                                <h3 className="font-bold text-gray-800">Jadwal Mengajar</h3>
                                <p className="text-sm text-gray-500">Hari ini</p>
                            </div>
                        </div>
                        <div className="text-center py-4 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                            <p className="text-sm text-gray-500">Belum ada jadwal mengajar.</p>
                        </div>
                    </CardContent>
                </Card>

                <Card className="rounded-3xl border-none shadow-xl bg-white overflow-hidden">
                    <CardContent className="p-6">
                        <div className="flex items-center gap-4 mb-4">
                            <div className="h-12 w-12 rounded-full bg-green-50 flex items-center justify-center text-green-600">
                                <BookOpen className="w-6 h-6" />
                            </div>
                            <div>
                                <h3 className="font-bold text-gray-800">Wali Kelas</h3>
                                <p className="text-sm text-gray-500">Data Kelas Anda</p>
                            </div>
                        </div>
                        <div className="text-center py-4 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                            <p className="text-sm text-gray-500">Anda bukan wali kelas.</p>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </main>
    )
}
