import { getMyProfile, getAllJabatan } from "./actions"
import ProfileClient from "./ProfileClient"
import { auth } from "@/auth"

export const metadata = {
    title: "Profil Saya | Sistem informasi Sekolah",
    description: "Kelola data profil dan foto pegawai",
}

export default async function ProfilePage() {
    const session = await auth()
    const [userWithTeacher, jabatanList] = await Promise.all([
        getMyProfile(),
        getAllJabatan()
    ])

    const teacher = userWithTeacher?.teacher ?? null

    return (
        <div className="p-6">
            <div className="mb-6">
                <h1 className="text-2xl font-black text-foreground">Profil Saya</h1>
                <p className="text-muted-foreground text-sm mt-1">
                    Kelola informasi pribadi dan foto profil Anda
                </p>
            </div>
            <ProfileClient teacher={teacher} jabatanList={jabatanList} />
        </div>
    )
}
