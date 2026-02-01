import { PromotionManager } from "./PromotionManager"
import { getSemestersForDropdown } from "./actions"
import { getClasses } from "../../master/actions"
import { GraduationCap } from "lucide-react"

export const metadata = {
    title: "Kenaikan Kelas & Pergantian Semester",
    description: "Atur perpindahan siswa antar semester atau kenaikan kelas.",
}

export default async function PromotionPage() {
    const [semesters, classes] = await Promise.all([
        getSemestersForDropdown(),
        getClasses()
    ])

    return (
        <div className="space-y-8 max-w-[1600px] mx-auto animate-in fade-in duration-500 pb-10">
            {/* Header */}
            <div>
                <h1 className="text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
                    <GraduationCap className="text-primary h-8 w-8" />
                    Kenaikan Kelas
                </h1>
                <p className="text-sm text-muted-foreground mt-1 font-medium">
                    Modul manajemen perpindahan siswa, pergantian semester, dan distrubusi kelas (acak/tetap).
                </p>
            </div>

            <PromotionManager semesters={semesters} classes={classes} />
        </div>
    )
}
