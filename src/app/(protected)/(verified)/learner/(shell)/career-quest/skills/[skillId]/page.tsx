import type { Metadata } from "next";
import { Suspense } from "react";
import { careerQuestClient } from "@/api/clients/learner/career-quest.client";
import { LoadingState } from "@/components/shared/QueryState";
import SkillDetailView from "@/features/learner/career-quest/screens/SkillDetailScreen";

export function generateStaticParams() {
	return careerQuestClient.getStaticSkillIds().map((skillId) => ({ skillId }));
}

export async function generateMetadata({
	params,
}: {
	params: Promise<{ skillId: string }>;
}): Promise<Metadata> {
	const { skillId } = await params;
	return {
		title: careerQuestClient.getSkillMetaTitle(skillId) ?? "Skill Pathway",
	};
}

async function SkillResolver({
	params,
}: {
	params: Promise<{ skillId: string }>;
}) {
	const { skillId } = await params;
	return <SkillDetailView skillId={skillId} />;
}

export default function SkillDetailPage({
	params,
}: {
	params: Promise<{ skillId: string }>;
}) {
	return (
		<Suspense fallback={<LoadingState label="Loading Skill Pathway" />}>
			<SkillResolver params={params} />
		</Suspense>
	);
}
