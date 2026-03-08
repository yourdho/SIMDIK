import { getGradingData } from "../../actions";
import { redirect } from "next/navigation";
import { GradingClient } from "./grading-client";

export default async function GradingPage(props: { params: Promise<{ id: string }> }) {
    const params = await props.params;
    const data = await getGradingData(params.id);
    if (!data) return redirect("/dashboard/academic/assessment");

    return (
        <GradingClient
            key={params.id}
            initialParticipation={data.current}
            siblings={data.siblings}
        />
    );
}
