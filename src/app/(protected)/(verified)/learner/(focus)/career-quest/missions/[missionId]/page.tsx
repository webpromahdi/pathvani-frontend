import type { Metadata } from "next";
import { Suspense } from "react";
import { careerQuestClient } from "@/api/clients/learner/career-quest.client";
import { LoadingState } from "@/components/shared/QueryState";
import QuestMissionPlayer from "@/features/learner/career-quest/components/QuestMissionPlayer";

export function generateStaticParams() {
	return careerQuestClient
		.getStaticMissionIds()
		.map((missionId) => ({ missionId }));
}

export async function generateMetadata({
	params,
}: {
	params: Promise<{ missionId: string }>;
}): Promise<Metadata> {
	const { missionId } = await params;
	return {
		title: careerQuestClient.getMissionMetaTitle(missionId) ?? "Quest Mission",
	};
}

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
