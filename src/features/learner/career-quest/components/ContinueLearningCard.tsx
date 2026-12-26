"use client";

import {
	ArrowRightIcon,
	CheckCircle2Icon,
	FlagIcon,
	PlayIcon,
} from "lucide-react";
import type {
	CareerQuestOverviewResponse,
	MissionStage,
} from "@/api/contracts/learner/career-quest";
import AppLink from "@/components/shared/AppLink";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { LEARNER_ROUTES } from "@/config/routes";
import {
	difficultyLabels,
	missionStageLabels,
} from "@/features/learner/career-quest/lib/quest-labels";

function stageProgressPercent(stage: MissionStage | null): number {
	switch (stage) {
		case "brief":
			return 20;
		case "discover":
			return 40;
		case "challenge":
			return 60;
		case "feedback":
			return 85;
		case "summary":
			return 100;
		default:
			return 0;
	}
}

interface ContinueLearningCardProps {
	learnerState: CareerQuestOverviewResponse["learnerState"];
	careerTrackName: string;
	recommendedMission: CareerQuestOverviewResponse["recommendedMission"];
	summary: CareerQuestOverviewResponse["summary"];
	isPassExpired: boolean;
}

export default function ContinueLearningCard({
	learnerState,
	careerTrackName,
	recommendedMission,
	summary,
	isPassExpired,
}: ContinueLearningCardProps) {
	if (learnerState === "all_completed" || !recommendedMission) {
		return (
			<section
				aria-labelledby="continue-learning-heading"
				className="flex flex-col gap-5 border border-border bg-surface p-6 sm:p-7"
			>
				<div className="flex items-center gap-2.5">
					<span
						aria-hidden="true"
						className="flex size-5 items-center justify-center rounded-full bg-success text-success-foreground"
					>
						<CheckCircle2Icon className="size-3.5" />
					</span>
					<span className="font-mono text-xs font-semibold tracking-[0.12em] text-success uppercase">
						Pathway complete
					</span>
				</div>

				<div>
					<h2
						id="continue-learning-heading"
						className="text-2xl font-bold tracking-tight text-foreground"
					>
						All available missions completed
					</h2>
					<p className="mt-1 text-sm/relaxed text-muted-foreground">
						You completed {summary.completedMissions} of {summary.totalMissions}{" "}
						missions and passed {summary.passedCheckpoints} of{" "}
						{summary.requiredCheckpoints} required checkpoints in{" "}
						{careerTrackName}.
					</p>
				</div>

				<Progress
					value={100}
					aria-label="100% of available missions completed"
					className="h-2 bg-primary/15"
				/>

				<div className="flex flex-wrap gap-3">
					<Button asChild size="xl">
						<AppLink href={LEARNER_ROUTES.skillMap}>
							Explore Skill Map
							<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
						</AppLink>
					</Button>
					<Button asChild variant="outline" size="xl">
						<AppLink href={LEARNER_ROUTES.careerQuestReview}>
							Open Review Queue
						</AppLink>
					</Button>
				</div>
			</section>
		);
	}

	const { mission, progress, activeStage, remainingMinutes, chapterProgress } =
		recommendedMission;
	const isCheckpoint = mission.missionType === "chapter_checkpoint";
	const isResuming = progress.hasDraft;
	const isNewLearner = learnerState === "new_learner";

	const eyebrowText = isResuming
		? "Continue learning"
		: isNewLearner
			? "Start learning"
			: isCheckpoint
				? "Chapter milestone"
				: "Up next";

	const statusLine = isResuming
		? `${activeStage ? missionStageLabels[activeStage] : "In progress"} · ${remainingMinutes} min left`
		: `${difficultyLabels[mission.difficulty]} · ${mission.estimatedMinutes} min`;

	const progressPercent = isResuming
		? stageProgressPercent(activeStage)
		: chapterProgress.percent;

	const ctaLabel = isPassExpired
		? "Inspect mission"
		: isResuming
			? "Resume mission"
			: isNewLearner
				? "Start first mission"
				: isCheckpoint
					? "Start checkpoint"
					: "Start mission";

	return (
		<section
			aria-labelledby="continue-learning-heading"
			className="flex flex-col gap-4 border border-border bg-surface p-6 sm:p-7"
		>
			<div className="flex items-center gap-2.5">
				<span
					aria-hidden="true"
					className="flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground"
				>
					{isCheckpoint ? (
						<FlagIcon className="size-3" />
					) : (
						<PlayIcon className="size-3 fill-current" />
					)}
				</span>
				<span className="font-mono text-xs font-semibold tracking-[0.12em] text-primary uppercase">
					{eyebrowText}
				</span>
			</div>

			<div className="flex flex-col gap-1">
				<h2
					id="continue-learning-heading"
					className="text-2xl font-bold tracking-tight text-foreground sm:text-[1.75rem]"
				>
					{mission.title}
				</h2>
				<p className="text-sm text-muted-foreground">
					{mission.skillName}
					<span className="mx-1.5 text-border" aria-hidden="true">
						/
					</span>
					{mission.chapterTitle}
				</p>
			</div>

			<div className="flex flex-col gap-2.5 pt-1">
				<p className="text-sm text-foreground">{statusLine}</p>
				<Progress
					value={progressPercent}
					aria-label={`Mission progress ${progressPercent}%`}
					className="h-2 bg-primary/15"
				/>
			</div>

			<div className="pt-1">
				<Button asChild size="xl" className="w-full sm:w-auto">
					<AppLink href={LEARNER_ROUTES.careerQuestMission(mission.id)}>
						{ctaLabel}
						<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
					</AppLink>
				</Button>
			</div>
		</section>
	);
}
