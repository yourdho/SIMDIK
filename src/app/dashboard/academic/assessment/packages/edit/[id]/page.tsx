import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { getPackageWithQuestions } from "../../../actions"
import { QuestionEditor } from "./QuestionEditor"

export default async function EditPackagePage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params
    const session = await auth()
    if (!session) redirect("/login")

    const pkg = await getPackageWithQuestions(id)
    if (!pkg) redirect("/dashboard/academic/assessment")

    return (
        <div className="p-6">
            <QuestionEditor package={pkg} />
        </div>
    )
}

