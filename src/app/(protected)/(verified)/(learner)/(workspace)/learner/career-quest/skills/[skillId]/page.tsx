import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/QueryState";
import { findSkillById, getAllStaticSkillIds } from "@/data/mocks/career-quest";
import SkillDetailView from "./skill-detail-view";

export function generateStaticParams() {
	return getAllStaticSkillIds().map((skillId) => ({ skillId }));
}

export async function generateMetadata({
	params,
}: {
	params: Promise<{ skillId: string }>;
}): Promise<Metadata> {
	const { skillId } = await params;
	const found = findSkillById(skillId);
	return {
		title: found ? `${found.skill.name} · Career Quest` : "Skill Pathway",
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
