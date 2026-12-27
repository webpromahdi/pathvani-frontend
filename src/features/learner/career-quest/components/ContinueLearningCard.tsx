"use client";

import {
	ArrowRightIcon,
	CheckCircle2Icon,
	FlagIcon,
	PlayIcon,
	SparklesIcon,
} from "lucide-react";
import type {
	CareerQuestOverviewResponse,
	MissionCatalogItem,
} from "@/api/contracts/learner/career-quest";
import AppLink from "@/components/shared/AppLink";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { LEARNER_ROUTES } from "@/config/routes";
import { difficultyLabels } from "@/features/learner/career-quest/lib/quest-labels";

interface ContinueLearningCardProps {
	learnerState: CareerQuestOverviewResponse["learnerState"];
	careerTrackName: string;
	continueMission: MissionCatalogItem | null;
	recommendedMission: MissionCatalogItem | null;
	overallProgress: CareerQuestOverviewResponse["overallProgress"];
	isPassExpired: boolean;
	isGenerating?: boolean;
	onGenerateStarterMission?: () => void;
}

export default function ContinueLearningCard({
	learnerState,
	careerTrackName,
	continueMission,
	recommendedMission,
	overallProgress,
	isPassExpired,
	isGenerating = false,
	onGenerateStarterMission,
}: ContinueLearningCardProps) {
	if (learnerState === "all_completed") {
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
						You completed {overallProgress.completedMissions} of{" "}
						{overallProgress.totalMissions} missions and passed{" "}
						{overallProgress.requiredCheckpointsPassed} of{" "}
						{overallProgress.requiredCheckpointsTotal} required checkpoints in{" "}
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
							View My Skill Progress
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

	const featuredMission = continueMission ?? recommendedMission;

	if (!featuredMission) {
		return (
			<section
				aria-labelledby="continue-learning-heading"
				className="flex flex-col gap-4 border border-border bg-surface p-6 sm:p-7"
			>
				<div className="flex items-center gap-2.5">
					<SparklesIcon
						className="size-4 shrink-0 text-primary"
						aria-hidden="true"
					/>
					<span className="font-mono text-xs font-semibold tracking-[0.12em] text-primary uppercase">
						Start learning
					</span>
				</div>

				<div className="flex flex-col gap-1">
					<h2
						id="continue-learning-heading"
						className="text-2xl font-bold tracking-tight text-foreground"
					>
						Generate your first {careerTrackName} mission
					</h2>
					<p className="text-sm/relaxed text-muted-foreground">
						No active mission is ready for this track yet. Generate a
						Role-Knowledge-Pack-grounded mission or open a skill below to get
						started.
					</p>
				</div>

				{!isPassExpired && onGenerateStarterMission ? (
					<div className="pt-1">
						<Button
							type="button"
							size="xl"
							disabled={isGenerating}
							onClick={onGenerateStarterMission}
							className="w-full sm:w-auto"
						>
							<SparklesIcon data-icon="inline-start" aria-hidden="true" />
							{isGenerating ? "Starting generation…" : "Generate first mission"}
						</Button>
					</div>
				) : null}
			</section>
		);
	}

	const isCheckpoint = featuredMission.missionType === "chapter_checkpoint";
	const isResuming =
		Boolean(continueMission && continueMission.id === featuredMission.id) ||
		featuredMission.status === "in_progress";
	const isNewLearner = learnerState === "new_learner";

	const eyebrowText = isResuming
		? "Continue learning"
		: isNewLearner
			? "Start learning"
			: isCheckpoint
				? "Chapter milestone"
				: "Up next";

	const statusLine = isResuming
		? `In progress · ${featuredMission.estimatedMinutes} min · ${featuredMission.challengeCount} challenge${featuredMission.challengeCount === 1 ? "" : "s"}`
		: `${difficultyLabels[featuredMission.difficulty]} · ${featuredMission.estimatedMinutes} min · Up to ${featuredMission.maxXp} XP`;

	const progressPercent =
		overallProgress.totalMissions > 0
			? Math.round(
					(overallProgress.completedMissions / overallProgress.totalMissions) *
						100,
				)
			: 0;

	const ctaLabel = isPassExpired
		? "Inspect mission"
		: isResuming
			? "Resume mission"
			: isNewLearner
				? "Start first mission"
				: isCheckpoint
					? "Start checkpoint"
					: "Start mission";

	const subtitleParts = [
		featuredMission.skillName,
		featuredMission.chapterName,
	].filter(Boolean);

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
					{featuredMission.title}
				</h2>
				{subtitleParts.length > 0 ? (
					<p className="text-sm text-muted-foreground">
						{subtitleParts.join(" / ")}
					</p>
				) : null}
			</div>

			<div className="flex flex-col gap-2.5 pt-1">
				<div className="flex flex-wrap items-center justify-between gap-2 text-sm text-foreground">
					<span>{statusLine}</span>
					{overallProgress.totalMissions > 0 ? (
						<span className="font-mono text-xs text-muted-foreground tabular-nums">
							{overallProgress.completedMissions}/
							{overallProgress.totalMissions} missions
						</span>
					) : null}
				</div>
				<Progress
					value={progressPercent}
					aria-label={`Pathway progress ${progressPercent}%`}
					className="h-2 bg-primary/15"
				/>
			</div>

			<div className="pt-1">
				<Button asChild size="xl" className="w-full sm:w-auto">
					<AppLink href={LEARNER_ROUTES.careerQuestMission(featuredMission.id)}>
						{ctaLabel}
						<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
					</AppLink>
				</Button>
			</div>
		</section>
	);
}
