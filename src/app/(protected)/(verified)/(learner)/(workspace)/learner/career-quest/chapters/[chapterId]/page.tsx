import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/QueryState";
import {
	findChapterById,
	getAllStaticChapterIds,
} from "@/data/mocks/career-quest";
import ChapterDetailView from "./chapter-detail-view";

export function generateStaticParams() {
	return getAllStaticChapterIds().map((chapterId) => ({ chapterId }));
}

export async function generateMetadata({
	params,
}: {
	params: Promise<{ chapterId: string }>;
}): Promise<Metadata> {
	const { chapterId } = await params;
	const found = findChapterById(chapterId);
	return {
		title: found ? `${found.chapter.title} · Career Quest` : "Chapter Pathway",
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
