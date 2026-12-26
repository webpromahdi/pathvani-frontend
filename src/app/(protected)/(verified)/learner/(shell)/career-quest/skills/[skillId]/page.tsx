import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/QueryState";
import SkillDetailView from "@/features/learner/career-quest/screens/SkillDetailScreen";

export const metadata: Metadata = {
	title: "Skill Pathway · Career Quest",
};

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
