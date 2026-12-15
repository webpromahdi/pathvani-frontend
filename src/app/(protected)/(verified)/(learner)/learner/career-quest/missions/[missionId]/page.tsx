import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/QueryState";
import {
	findMissionById,
	getAllStaticMissionIds,
} from "@/data/mocks/career-quest";
import QuestMissionPlayer from "@/features/career-quest/components/QuestMissionPlayer";

export function generateStaticParams() {
	return getAllStaticMissionIds().map((missionId) => ({ missionId }));
}

export async function generateMetadata({
	params,
}: {
	params: Promise<{ missionId: string }>;
}): Promise<Metadata> {
	const { missionId } = await params;
	const mission = findMissionById(missionId);
	return { title: mission?.title ?? "Quest Mission" };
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
