"use client";

import { ArrowRightIcon, Loader2Icon, LockIcon } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { getErrorMessage } from "@/api/errors";
import AppLink from "@/components/shared/AppLink";
import Eyebrow from "@/components/shared/Eyebrow";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { Button } from "@/components/ui/button";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { LEARNER_ROUTES } from "@/config/routes";
import { ExpiredPassBanner } from "@/features/learner/career-quest/components/QuestAccessGate";
import {
	useLaunchSkillProgressTopic,
	useMissionGenerationStatus,
} from "@/features/learner/career-quest/hooks/use-career-quest";
import { useSkillMap } from "@/features/learner/scoring/hooks/use-scoring";
import { useLearnerJourney } from "@/features/learner/shared/hooks/use-learner-queries";
import RecommendedNextCard from "@/features/learner/skill-progress/components/RecommendedNextCard";
import SkillMasteryAccordion from "@/features/learner/skill-progress/components/SkillMasteryAccordion";
import {
	buildSkillProgressSummarySegments,
	getSkillProgressMissionHref,
	mapSkillMapToSkillProgressData,
	SKILL_FILTER_OPTIONS,
} from "@/features/learner/skill-progress/lib/skill-progress-meta";
import type {
	RecommendedNextItem,
	SkillProgressFilterValue,
	SkillProgressTopic,
	SkillTopicActionType,
} from "@/features/learner/skill-progress/types";

interface PendingLaunchGeneration {
	generationId: string;
	topicId: string;
	topicName: string;
	actionType: SkillTopicActionType;
	reviewItemId: string | null;
}

export default function SkillProgressScreen() {
	const router = useRouter();
	const searchParams = useSearchParams();
	const requestedSkillId = searchParams.get("skill");

	const journey = useLearnerJourney();
	const enrollment = journey.data?.enrollment ?? null;
	const enrollmentId = enrollment?.id ?? journey.data?.enrollmentId ?? null;
	const hasEnrollment = Boolean(enrollmentId);

	const skillMapQuery = useSkillMap(enrollmentId, {}, hasEnrollment);
	const launchTopicMutation = useLaunchSkillProgressTopic();

	const [statusFilter, setStatusFilter] =
		useState<SkillProgressFilterValue>("all");
	const [expandedIds, setExpandedIds] = useState<string[]>([]);
	const initializedExpandRef = useRef<string | null>(null);

	const [launchingTopicId, setLaunchingTopicId] = useState<string | null>(null);
	const [pendingGeneration, setPendingGeneration] =
		useState<PendingLaunchGeneration | null>(null);

	const generationStatusQuery = useMissionGenerationStatus(
		enrollmentId,
		pendingGeneration?.generationId,
		{
			enabled: Boolean(enrollmentId && pendingGeneration?.generationId),
			poll: true,
			pollIntervalMs: 2000,
		},
	);

	// Navigate automatically when async mission generation completes
	useEffect(() => {
		if (!pendingGeneration || !generationStatusQuery.data) return;
		const { generation, mission } = generationStatusQuery.data;
		if (generation.status === "completed") {
			const missionId = mission?.id ?? generation.targetMissionId;
			const targetAction = pendingGeneration.actionType;
			const targetReviewId = pendingGeneration.reviewItemId;
			setPendingGeneration(null);
			setLaunchingTopicId(null);
			if (missionId) {
				router.push(
					getSkillProgressMissionHref(missionId, targetAction, targetReviewId),
				);
			} else {
				toast.error(
					"Activity generated without a mission ID. Please try again.",
				);
			}
			return;
		}
		if (generation.status === "failed") {
			setPendingGeneration(null);
			setLaunchingTopicId(null);
			toast.error(
				generation.errorMessage ??
					"Could not prepare this activity right now. Please try again.",
			);
		}
	}, [generationStatusQuery.data, pendingGeneration, router]);

	useEffect(() => {
		if (!pendingGeneration || !generationStatusQuery.isError) return;
		setPendingGeneration(null);
		setLaunchingTopicId(null);
		toast.error(getErrorMessage(generationStatusQuery.error));
	}, [
		generationStatusQuery.error,
		generationStatusQuery.isError,
		pendingGeneration,
	]);

	const data = useMemo(
		() =>
			skillMapQuery.data
				? mapSkillMapToSkillProgressData(skillMapQuery.data)
				: null,
		[skillMapQuery.data],
	);

	// Initialize default expanded skill accordion row once live skills load
	useEffect(() => {
		if (!data || data.skills.length === 0) return;
		const key = `${enrollmentId}:${requestedSkillId ?? ""}:${data.skills[0]?.id ?? ""}`;
		if (initializedExpandRef.current === key) return;
		initializedExpandRef.current = key;

		if (
			requestedSkillId &&
			data.skills.some((skill) => skill.id === requestedSkillId)
		) {
			setExpandedIds([requestedSkillId]);
			return;
		}
		const firstSkill = data.skills[0];
		if (firstSkill) {
			setExpandedIds([firstSkill.id]);
		}
	}, [data, enrollmentId, requestedSkillId]);

	const summary = useMemo(
		() => (data ? buildSkillProgressSummarySegments(data.summary) : null),
		[data],
	);

	const filteredSkills = useMemo(() => {
		if (!data) return [];
		if (statusFilter === "all") return data.skills;
		return data.skills.filter((skill) => skill.status === statusFilter);
	}, [data, statusFilter]);

	if (journey.isPending || (hasEnrollment && skillMapQuery.isPending)) {
		return <LoadingState label="Loading My Skill Progress" />;
	}

	if (journey.isError) {
		return <ErrorState onRetry={() => journey.refetch()} />;
	}

	if (!enrollment || !enrollmentId) {
		return (
			<div className="mx-auto flex w-full max-w-5xl flex-col items-start gap-5 py-4">
				<Eyebrow className="font-semibold text-primary">Preparation</Eyebrow>
				<h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-[2.25rem]">
					My Skill Progress
				</h1>
				<p className="max-w-xl text-sm/relaxed text-muted-foreground">
					Select a Career Track and complete your free Skill Test to see your
					skill mastery breakdown and recommended next actions.
				</p>
				<Button asChild size="xl">
					<AppLink href={LEARNER_ROUTES.onboardingTrack}>
						Select Career Track
						<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
					</AppLink>
				</Button>
			</div>
		);
	}

	if (skillMapQuery.isError) {
		return (
			<ErrorState
				description={getErrorMessage(skillMapQuery.error)}
				onRetry={() => skillMapQuery.refetch()}
			/>
		);
	}

	if (!data || !summary || !skillMapQuery.data) {
		return null;
	}

	const accessState = skillMapQuery.data.accessState;
	const canLaunch = accessState.canStartOrEdit;

	const activeFilterLabel =
		SKILL_FILTER_OPTIONS.find((opt) => opt.value === statusFilter)?.label ??
		statusFilter;

	const handleFilterChange = (nextValue: string) => {
		const nextFilter = nextValue as SkillProgressFilterValue;
		setStatusFilter(nextFilter);

		const matching =
			nextFilter === "all"
				? data.skills
				: data.skills.filter((skill) => skill.status === nextFilter);

		if (matching.length === 0) return;

		setExpandedIds((current) => {
			const hasVisibleExpanded = matching.some((skill) =>
				current.includes(skill.id),
			);
			return hasVisibleExpanded ? current : [matching[0].id];
		});
	};

	const launchTopicActivity = (params: {
		topicId: string;
		topicName: string;
		actionType: SkillTopicActionType;
		reviewItemId: string | null;
	}) => {
		if (!canLaunch || launchingTopicId) return;
		setLaunchingTopicId(params.topicId);
		const idempotencyKey = `sp_${params.topicId}_${params.actionType}_${Date.now()}`;

		launchTopicMutation.mutate(
			{
				enrollmentId,
				topicNodeId: params.topicId,
				input: {
					actionType: params.actionType,
					...(params.reviewItemId ? { reviewItemId: params.reviewItemId } : {}),
					async: false,
					idempotencyKey,
				},
			},
			{
				onSuccess: (res) => {
					if (res.missionId) {
						setLaunchingTopicId(null);
						const destination =
							res.destinationPath ??
							getSkillProgressMissionHref(
								res.missionId,
								res.actionType,
								res.reviewItemId,
							);
						router.push(destination);
						return;
					}
					if (res.generation?.id) {
						setPendingGeneration({
							generationId: res.generation.id,
							topicId: params.topicId,
							topicName: params.topicName,
							actionType: res.actionType,
							reviewItemId: res.reviewItemId,
						});
						return;
					}
					setLaunchingTopicId(null);
					toast.error("No mission could be resolved for this topic.");
				},
				onError: (err) => {
					setLaunchingTopicId(null);
					toast.error(getErrorMessage(err));
				},
			},
		);
	};

	const handleLaunchRecommended = (recommendation: RecommendedNextItem) => {
		launchTopicActivity({
			topicId: recommendation.topicId,
			topicName: recommendation.topicName,
			actionType: recommendation.actionType,
			reviewItemId: recommendation.reviewItemId,
		});
	};

	const handleLaunchTopic = (topic: SkillProgressTopic) => {
		launchTopicActivity({
			topicId: topic.id,
			topicName: topic.name,
			actionType: topic.actionType,
			reviewItemId: topic.reviewItemId,
		});
	};

	return (
		<div className="mx-auto flex w-full max-w-5xl flex-col gap-7 py-1 sm:py-2">
			<header className="flex flex-col gap-1.5">
				<Eyebrow className="font-semibold text-primary">
					{data.careerTrackName}
				</Eyebrow>
				<h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-[2.25rem]">
					My Skill Progress
				</h1>
				<p className="flex flex-wrap items-center gap-y-1 text-sm text-muted-foreground">
					{summary.segments.map((segment, index) => (
						<Fragment key={segment}>
							{index > 0 ? (
								<span
									aria-hidden="true"
									className="mx-2 text-muted-foreground/60"
								>
									&bull;
								</span>
							) : null}
							<span>{segment}</span>
						</Fragment>
					))}
				</p>
			</header>

			{accessState.isPassExpired ? (
				<ExpiredPassBanner
					passExpiresAt={accessState.passExpiresAt}
					contextNote="Your historical skill mastery is preserved in read-only mode and freshness decay is paused until you renew."
				/>
			) : !canLaunch ? (
				<div
					role="status"
					className="flex flex-col gap-3 border border-border bg-surface px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
				>
					<div className="flex items-start gap-2.5 text-sm text-muted-foreground">
						<LockIcon
							className="mt-0.5 size-4 shrink-0 text-primary"
							aria-hidden="true"
						/>
						<p>
							{accessState.readOnlyReason ??
								"You are viewing your read-only Skill Progress preview. Activate a 3-Month Pass to launch topic practice and targeted reviews."}
						</p>
					</div>
					<Button asChild size="sm" className="w-fit shrink-0">
						<AppLink href={LEARNER_ROUTES.subscription}>
							Activate 3-Month Pass
							<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
						</AppLink>
					</Button>
				</div>
			) : null}

			{pendingGeneration ? (
				<div
					role="status"
					aria-live="polite"
					className="flex items-center gap-3 border border-primary/30 bg-secondary/60 px-5 py-3.5 text-sm text-foreground"
				>
					<Loader2Icon
						className="size-4 shrink-0 animate-spin text-primary"
						aria-hidden="true"
					/>
					<p>
						Preparing your{" "}
						<strong className="font-semibold">
							{pendingGeneration.topicName}
						</strong>{" "}
						activity from the active Role Knowledge Pack…
					</p>
				</div>
			) : null}

			{data.recommendedNext ? (
				<RecommendedNextCard
					recommendation={data.recommendedNext}
					canLaunch={canLaunch}
					isPassExpired={accessState.isPassExpired}
					isLaunching={launchingTopicId === data.recommendedNext.topicId}
					isBusy={Boolean(launchingTopicId)}
					onLaunch={handleLaunchRecommended}
				/>
			) : null}

			<section
				aria-labelledby="skill-mastery-heading"
				className="flex flex-col gap-4"
			>
				<div className="flex flex-wrap items-center justify-between gap-3">
					<h2
						id="skill-mastery-heading"
						className="text-xl font-bold tracking-tight text-foreground"
					>
						Skill mastery
					</h2>

					<Select value={statusFilter} onValueChange={handleFilterChange}>
						<SelectTrigger
							aria-label="Filter skills by mastery status"
							className="h-9 w-44 bg-card text-sm font-medium"
						>
							<SelectValue placeholder="All statuses" />
						</SelectTrigger>
						<SelectContent align="end">
							{SKILL_FILTER_OPTIONS.map((option) => (
								<SelectItem key={option.value} value={option.value}>
									{option.label}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>

				{data.skills.length === 0 ? (
					<div
						role="status"
						className="flex flex-col items-center gap-3 border border-border bg-card px-6 py-12 text-center"
					>
						<p className="text-sm font-semibold text-foreground">
							No curriculum skills available yet
						</p>
						<p className="text-xs text-muted-foreground">
							Your active Career Track does not have published skill nodes yet.
						</p>
					</div>
				) : filteredSkills.length === 0 ? (
					<div
						role="status"
						className="flex flex-col items-center gap-3 border border-border bg-card px-6 py-12 text-center"
					>
						<p className="text-sm font-semibold text-foreground">
							No skills match &ldquo;{activeFilterLabel}&rdquo;
						</p>
						<p className="text-xs text-muted-foreground">
							Clear the status filter to view all {data.skills.length} skills in{" "}
							{data.careerTrackName}.
						</p>
						<Button
							type="button"
							variant="outline"
							size="sm"
							onClick={() => handleFilterChange("all")}
						>
							Show all statuses
						</Button>
					</div>
				) : (
					<SkillMasteryAccordion
						skills={filteredSkills}
						expandedIds={expandedIds}
						onExpandedChange={setExpandedIds}
						canLaunch={canLaunch}
						launchingTopicId={launchingTopicId}
						onLaunchTopic={handleLaunchTopic}
					/>
				)}
			</section>
		</div>
	);
}
