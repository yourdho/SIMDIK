import { getGradingData } from "../../actions";
import { redirect } from "next/navigation";
import { GradingClient } from "./grading-client";

export default async function GradingPage({ params }: { params: { id: string } }) {
    const data = await getGradingData(params.id);
    if (!data) return redirect("/dashboard/academic/assessment");

    return (
        <GradingClient 
            initialParticipation={data.current} 
            siblings={data.siblings} 
        />
    );
}
