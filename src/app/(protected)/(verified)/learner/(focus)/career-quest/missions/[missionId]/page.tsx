import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/QueryState";
import QuestMissionPlayer from "@/features/learner/career-quest/components/QuestMissionPlayer";

export const metadata: Metadata = {
	title: "Quest Mission · Career Quest",
};

async function MissionResolver({
	params,
}: {
	params: Promise<{ missionId: string }>;
}) {
	const { missionId } = await params;
	return <QuestMissionPlayer missionId={missionId} />;
}

export default function QuestMissionPage({
	params,
}: {
	params: Promise<{ missionId: string }>;
}) {
	return (
		<Suspense
			fallback={
				<LoadingState label="Loading Quest Mission" className="min-h-svh" />
			}
		>
			<MissionResolver params={params} />
		</Suspense>
	);
}
