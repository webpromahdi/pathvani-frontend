"use client";

import { ArrowRightIcon, CompassIcon, LockIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { SprintWeekResponse } from "@/api/contracts/learner/sprint";
import { getErrorMessage } from "@/api/errors";
import AppLink from "@/components/shared/AppLink";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { Button } from "@/components/ui/button";
import { LEARNER_ROUTES } from "@/config/routes";
import { useClearSprintViewHint } from "@/features/learner/shared/hooks/use-learner-mutations";
import { useLearnerJourney } from "@/features/learner/shared/hooks/use-learner-queries";
import SprintGeneratingView from "@/features/learner/sprint/components/SprintGeneratingView";
import SprintSetupView from "@/features/learner/sprint/components/SprintSetupView";
import WeeklySprintView from "@/features/learner/sprint/components/WeeklySprintView";
import {
	useCurrentSprint,
	useGenerateSprint,
} from "@/features/learner/sprint/hooks/use-sprint";
import {
	computeWeeklyCommitment,
	createScheduleDraftFromSprint,
	formatPauseDisplayDate,
	type SprintScheduleDraft,
	validateScheduleDraft,
} from "@/features/learner/sprint/lib/sprint-schedule";

const wait = (ms: number) =>
	new Promise<void>((resolve) => {
		setTimeout(resolve, ms);
	});

function prefersReducedMotion(): boolean {
	if (typeof window === "undefined" || !window.matchMedia) return false;
	return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Unified single-page Sprint workflow at `/learner/sprint`.
 * Conditionally renders Access Gates, Sprint Setup (01), Sprint Generation (02),
 * and My Weekly Sprint (03) with Edit Schedule (04) and Pause Preparation (05) dialogs.
 */
export default function SprintPlannerScreen() {
	const journey = useLearnerJourney();
	const enrollment = journey.data?.enrollment ?? null;
	const hasEnrollment = Boolean(enrollment);
	const sprintQuery = useCurrentSprint(hasEnrollment);
	const generateSprint = useGenerateSprint();
	const clearHint = useClearSprintViewHint();

	const [draft, setDraft] = useState<SprintScheduleDraft | null>(null);
	const [draftOwnerKey, setDraftOwnerKey] = useState<string | null>(null);

	const [generationPhase, setGenerationPhase] = useState<
		"idle" | "generating" | "failed"
	>("idle");
	const [activeStageIndex, setActiveStageIndex] = useState<number>(0);
	const [generationError, setGenerationError] = useState<string | null>(null);

	const activeRequestRef = useRef<{
		seq: number;
		ownerKey: string;
	} | null>(null);
	const requestSeqRef = useRef(0);
	const mountedRef = useRef(true);

	useEffect(() => {
		mountedRef.current = true;
		return () => {
			mountedRef.current = false;
			activeRequestRef.current = null;
		};
	}, []);

	const sprint: SprintWeekResponse | undefined = sprintQuery.data;
	const currentOwnerKey = sprint
		? `${sprint.userId}:${sprint.enrollmentId}`
		: null;

	// Sync initial draft once per learner+enrollment without clobbering unsaved edits
	useEffect(() => {
		if (!sprint || !currentOwnerKey) return;
		if (draftOwnerKey !== currentOwnerKey || draft === null) {
			setDraft(createScheduleDraftFromSprint(sprint, false));
			setDraftOwnerKey(currentOwnerKey);
			setGenerationPhase("idle");
			setGenerationError(null);
			setActiveStageIndex(0);
			activeRequestRef.current = null;
		}
	}, [sprint, currentOwnerKey, draftOwnerKey, draft]);

	// Restore persisted state before showing setup to avoid flashing setup on refresh
	if (journey.isPending || (hasEnrollment && sprintQuery.isPending)) {
		return <LoadingState label="Loading your Sprint" />;
	}
	if (journey.isError) {
		return <ErrorState onRetry={() => journey.refetch()} />;
	}

	// 1. No Career Track selected yet
	if (!enrollment) {
		return (
			<div className="mx-auto flex max-w-xl flex-col gap-5 border border-border bg-card p-6 sm:p-8">
				<div className="flex items-start gap-3">
					<CompassIcon
						className="mt-1 size-5 shrink-0 text-primary"
						aria-hidden="true"
					/>
					<div className="flex flex-col gap-1.5">
						<h1 className="text-xl font-bold tracking-tight text-foreground">
							Select a Career Track first
						</h1>
						<p className="text-sm/relaxed text-muted-foreground">
							Choose your target Career Track and complete your free Skill Test
							before setting up your personalized weekly Sprint.
						</p>
					</div>
				</div>
				<Button asChild size="xl" className="w-full sm:w-fit">
					<AppLink href={LEARNER_ROUTES.onboardingTrack}>
						Select Career Track
						<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
					</AppLink>
				</Button>
			</div>
		);
	}

	if (sprintQuery.isError || !sprint) {
		return <ErrorState onRetry={() => sprintQuery.refetch()} />;
	}

	// 2. Diagnostic prerequisite check
	if (!sprint.accessState.diagnosticCompleted) {
		const isDraft = journey.data.diagnostic.status === "draft";
		return (
			<div className="mx-auto flex max-w-xl flex-col gap-5 border border-border bg-card p-6 sm:p-8">
				<div className="flex items-start gap-3">
					<CompassIcon
						className="mt-1 size-5 shrink-0 text-primary"
						aria-hidden="true"
					/>
					<div className="flex flex-col gap-1.5">
						<p className="font-mono text-xs font-semibold tracking-[0.14em] text-primary uppercase">
							{sprint.careerTrackName}
						</p>
						<h1 className="text-xl font-bold tracking-tight text-foreground">
							Complete your Skill Test first
						</h1>
						<p className="text-sm/relaxed text-muted-foreground">
							Your weekly Sprint is built around your diagnosed strengths and
							skill gaps. Finish your free Skill Test to unlock personalized
							planning.
						</p>
					</div>
				</div>
				<Button asChild size="xl" className="w-full sm:w-fit">
					<AppLink
						href={isDraft ? LEARNER_ROUTES.assessment : LEARNER_ROUTES.diagnose}
					>
						{isDraft ? "Resume Skill Test" : "Start Free Skill Test"}
						<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
					</AppLink>
				</Button>
			</div>
		);
	}

	// 3. Free learner access gate (never simulates paid access)
	if (sprint.accessState.accessTier === "free") {
		const pendingPayment = journey.data.subscription?.pendingPayment ?? null;
		return (
			<div className="mx-auto flex max-w-xl flex-col gap-5 border border-border bg-card p-6 sm:p-8">
				<div className="flex items-start gap-3">
					<LockIcon
						className="mt-1 size-5 shrink-0 text-primary"
						aria-hidden="true"
					/>
					<div className="flex flex-col gap-1.5">
						<p className="font-mono text-xs font-semibold tracking-[0.14em] text-primary uppercase">
							{sprint.careerTrackName}
						</p>
						<h1 className="text-xl font-bold tracking-tight text-foreground">
							{pendingPayment
								? "Weekly Sprint unlocks once payment is verified"
								: "Unlock Weekly Sprint with the 3-Month Pass"}
						</h1>
						<p className="text-sm/relaxed text-muted-foreground">
							{pendingPayment
								? `Your transaction ${pendingPayment.providerRef} is awaiting verification. Check its status to activate your 3-Month Pass.`
								: "Your Skill Test results and Skill-Gap Report stay available on the Free Plan. Activate the 3-Month Pass to build a personalized weekly Sprint."}
						</p>
					</div>
				</div>
				<div className="flex flex-wrap gap-3">
					<Button asChild size="xl" className="w-full sm:w-auto">
						<AppLink href={LEARNER_ROUTES.subscription}>
							{pendingPayment ? "Check Payment Status" : "Go to Subscription"}
							<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
						</AppLink>
					</Button>
					<Button
						asChild
						variant="outline"
						size="xl"
						className="w-full sm:w-auto"
					>
						<AppLink href={LEARNER_ROUTES.report}>
							View Skill-Gap Report
						</AppLink>
					</Button>
				</div>
			</div>
		);
	}

	// 4. Expired subscription: show read-only Sprint history if available, else compact access message
	if (sprint.accessState.isPassExpired) {
		if (sprint.hasGeneratedPlan) {
			return <WeeklySprintView sprint={sprint} />;
		}
		const expiredDateLabel = sprint.pauseQuotas.passWindow.passExpiryDate
			? formatPauseDisplayDate(sprint.pauseQuotas.passWindow.passExpiryDate)
			: null;
		return (
			<div className="mx-auto flex max-w-xl flex-col gap-5 border border-border bg-card p-6 sm:p-8">
				<div className="flex items-start gap-3">
					<LockIcon
						className="mt-1 size-5 shrink-0 text-warning"
						aria-hidden="true"
					/>
					<div className="flex flex-col gap-1.5">
						<p className="font-mono text-xs font-semibold tracking-[0.14em] text-primary uppercase">
							{sprint.careerTrackName}
						</p>
						<h1 className="text-xl font-bold tracking-tight text-foreground">
							Your 3-Month Pass has expired
							{expiredDateLabel ? ` (${expiredDateLabel})` : ""}
						</h1>
						<p className="text-sm/relaxed text-muted-foreground">
							Your diagnostic report, score history, and earned achievements
							remain preserved. Purchase a new 3-Month Pass to resume weekly
							Sprints.
						</p>
					</div>
				</div>
				<Button asChild size="xl" className="w-full sm:w-fit">
					<AppLink href={LEARNER_ROUTES.subscription}>
						Go to Subscription
						<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
					</AppLink>
				</Button>
			</div>
		);
	}

	const activeDraft = draft ?? createScheduleDraftFromSprint(sprint, false);
	const draftValidation = validateScheduleDraft(activeDraft, sprint.todayDate);
	const draftCommitment = computeWeeklyCommitment(activeDraft, draftValidation);

	const runSprintGeneration = async () => {
		if (!draftValidation.valid) return;
		if (generationPhase === "generating" || generateSprint.isPending) return;

		requestSeqRef.current += 1;
		const reqSeq = requestSeqRef.current;
		const ownerKey = `${sprint.userId}:${sprint.enrollmentId}`;
		activeRequestRef.current = { seq: reqSeq, ownerKey };

		const isCurrentRequest = () =>
			mountedRef.current &&
			activeRequestRef.current?.seq === reqSeq &&
			activeRequestRef.current?.ownerKey === ownerKey;

		setGenerationPhase("generating");
		setGenerationError(null);
		setActiveStageIndex(0);

		const stepDelay = prefersReducedMotion() ? 60 : 340;
		const idempotencyKey = `sprint_gen_${sprint.enrollmentId}_${sprint.week.weekStartDate}_${reqSeq}`;

		const mutationPromise = generateSprint.mutateAsync({
			preferredStudyDays: activeDraft.preferredStudyDays,
			dailyMinutes: draftValidation.resolvedDailyMinutes,
			dailyMinuteOverrides: draftValidation.resolvedOverrides,
			preferredPace: activeDraft.preferredPace,
			preparationGoal: activeDraft.preparationGoal,
			upcomingInterviewDate:
				activeDraft.preparationGoal === "upcoming_interview" &&
				activeDraft.upcomingInterviewDate.trim()
					? activeDraft.upcomingInterviewDate.trim()
					: null,
			regenerate: false,
			idempotencyKey,
		});

		try {
			await wait(stepDelay);
			if (!isCurrentRequest()) return;
			setActiveStageIndex(1);

			await wait(stepDelay);
			if (!isCurrentRequest()) return;
			setActiveStageIndex(2);

			await mutationPromise;
			await wait(stepDelay);
			if (!isCurrentRequest()) return;

			setGenerationPhase("idle");
			setGenerationError(null);
			toast.success("Your personalized weekly Sprint is ready.");
		} catch (error) {
			if (!isCurrentRequest()) return;
			setGenerationPhase("failed");
			setGenerationError(getErrorMessage(error));
		}
	};

	const handleBackToSetup = () => {
		activeRequestRef.current = null;
		setGenerationPhase("idle");
		setGenerationError(null);
		if (sprint.devViewHint) {
			clearHint.mutate();
		}
	};

	// 5. Generation state (live submission OR dev scenario preview)
	if (
		generationPhase === "generating" ||
		(generationPhase === "idle" && sprint.devViewHint === "generating")
	) {
		return (
			<SprintGeneratingView
				careerTrackName={sprint.careerTrackName}
				plannedDaysCount={draftCommitment.activeDaysCount}
				formattedDuration={draftCommitment.formattedTotal}
				activeStageIndex={
					generationPhase === "generating" ? activeStageIndex : 2
				}
			/>
		);
	}

	// 6. Generation failure state (live error OR dev scenario preview)
	if (
		generationPhase === "failed" ||
		(generationPhase === "idle" && sprint.devViewHint === "generation_failed")
	) {
		return (
			<SprintGeneratingView
				careerTrackName={sprint.careerTrackName}
				plannedDaysCount={draftCommitment.activeDaysCount}
				formattedDuration={draftCommitment.formattedTotal}
				activeStageIndex={activeStageIndex}
				errorMessage={
					generationError ??
					"We couldn't build your weekly Sprint right now. Your preferences and any saved progress are preserved — please try again."
				}
				hasExistingPlan={sprint.hasGeneratedPlan}
				onRetry={() => {
					void runSprintGeneration();
				}}
				onBackToSetup={handleBackToSetup}
			/>
		);
	}

	// 7. First-time Sprint Setup (01-Sprint-Setup)
	if (!sprint.setupCompleted) {
		return (
			<SprintSetupView
				sprint={sprint}
				draft={activeDraft}
				onDraftChange={setDraft}
				onSubmit={() => {
					void runSprintGeneration();
				}}
				isSubmitting={generateSprint.isPending}
				submitError={generationError}
			/>
		);
	}

	// 8. My Weekly Sprint (03-My-Weekly-Sprint)
	return <WeeklySprintView sprint={sprint} />;
}
