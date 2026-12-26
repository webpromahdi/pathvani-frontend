import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/QueryState";
import ChapterDetailView from "@/features/learner/career-quest/screens/ChapterDetailScreen";

export const metadata: Metadata = {
	title: "Chapter Pathway · Career Quest",
};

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
