import type { Metadata } from "next";
import { Suspense } from "react";
import { careerQuestClient } from "@/api/clients/learner/career-quest.client";
import { LoadingState } from "@/components/shared/QueryState";
import ChapterDetailView from "@/features/learner/career-quest/screens/ChapterDetailScreen";

export function generateStaticParams() {
	return careerQuestClient
		.getStaticChapterIds()
		.map((chapterId) => ({ chapterId }));
}

export async function generateMetadata({
	params,
}: {
	params: Promise<{ chapterId: string }>;
}): Promise<Metadata> {
	const { chapterId } = await params;
	return {
		title:
			careerQuestClient.getChapterMetaTitle(chapterId) ?? "Chapter Pathway",
	};
}

async function ChapterResolver({
	params,
}: {
	params: Promise<{ chapterId: string }>;
}) {
	const { chapterId } = await params;
	return <ChapterDetailView chapterId={chapterId} />;
}

export default function ChapterDetailPage({
	params,
}: {
	params: Promise<{ chapterId: string }>;
}) {
	return (
		<Suspense fallback={<LoadingState label="Loading Chapter" />}>
			<ChapterResolver params={params} />
		</Suspense>
	);
}
