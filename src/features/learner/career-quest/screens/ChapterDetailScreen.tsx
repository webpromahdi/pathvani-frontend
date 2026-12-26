"use client";

import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { useChapterDetail } from "@/features/learner/career-quest/hooks/use-career-quest";
import SkillDetailScreen from "@/features/learner/career-quest/screens/SkillDetailScreen";
import { useLearnerJourney } from "@/features/learner/shared/hooks/use-learner-queries";

/**
 * Resolves a deep-linked `/learner/career-quest/chapters/[chapterId]` route
 * directly into the unified Skill Pathway with the target chapter expanded.
 */
export default function ChapterDetailScreen({
	chapterId,
}: {
	chapterId: string;
}) {
	const journey = useLearnerJourney();
	const enrollment = journey.data?.enrollment ?? null;
	const chapterQuery = useChapterDetail(chapterId, Boolean(enrollment), {
		enrollment,
		stage: journey.data?.stage ?? null,
		careerTrackTitle: journey.data?.careerTrack?.title ?? null,
	});

	if (journey.isPending || (Boolean(enrollment) && chapterQuery.isPending)) {
		return <LoadingState label="Loading Chapter Pathway" />;
	}
	if (journey.isError || chapterQuery.isError) {
		return (
			<ErrorState
				onRetry={() =>
					journey.isError ? journey.refetch() : chapterQuery.refetch()
				}
			/>
		);
	}
	const data = chapterQuery.data;
	if (!data) return null;

	return (
		<SkillDetailScreen
			skillId={data.skill.id}
			initialChapterId={data.chapter.id}
		/>
	);
}
