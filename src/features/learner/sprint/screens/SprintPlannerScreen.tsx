"use client";

import { useQueryClient } from "@tanstack/react-query";
import { ArrowRightIcon, CompassIcon, LockIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { SprintWeekResponse } from "@/api/contracts/learner/sprint";
import { getErrorCode, getErrorMessage, getFieldErrors } from "@/api/errors";
import AppLink from "@/components/shared/AppLink";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { Button } from "@/components/ui/button";
import { LEARNER_ROUTES } from "@/config/routes";
import {
	learnerKeys,
	useDiagnosticPriorities,
	useLearnerId,
	useLearnerJourney,
} from "@/features/learner/shared/hooks/use-learner-queries";
import SprintGeneratingView from "@/features/learner/sprint/components/SprintGeneratingView";
import SprintSetupView from "@/features/learner/sprint/components/SprintSetupView";
import WeeklySprintView from "@/features/learner/sprint/components/WeeklySprintView";
import {
	useGenerateSprint,
	useLatestSprintGeneration,
	useSprintGenerationById,
	useSprintPreferences,
	useSprintWeek,
	useUpsertSprintPreferences,
} from "@/features/learner/sprint/hooks/use-sprint";
import { mapSprintGenerationStageToIndex } from "@/features/learner/sprint/lib/sprint-labels";
import {
	computeWeeklyCommitment,
	createScheduleDraftFromPreferences,
	createScheduleDraftFromSprint,
	formatPauseDisplayDate,
	type SprintScheduleDraft,
	validateScheduleDraft,
} from "@/features/learner/sprint/lib/sprint-schedule";
import { useSubscriptionStatus } from "@/features/learner/subscription/hooks/use-subscription";

/**
 * Unified single-page Sprint workflow at `/learner/sprint`.
 * Conditionally renders Access Gates, Sprint Setup (01), Sprint Generation (02),
 * and My Weekly Sprint (03) with week rollover navigation, Edit Schedule (04),
 * and Pause Preparation (05) dialogs.
 */
export default function SprintPlannerScreen() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	const journey = useLearnerJourney();
	const enrollment = journey.data?.enrollment ?? null;
	const enrollmentId = enrollment?.id ?? journey.data?.enrollmentId ?? null;
	const hasEnrollment = Boolean(enrollmentId);

	const [selectedWeekNumber, setSelectedWeekNumber] = useState<number | null>(
		null,
	);
	const [draft, setDraft] = useState<SprintScheduleDraft | null>(null);
	const [draftOwnerKey, setDraftOwnerKey] = useState<string | null>(null);

	const [generationPhase, setGenerationPhase] = useState<
		"idle" | "generating" | "failed"
	>("idle");
	const [trackedGenerationId, setTrackedGenerationId] = useState<string | null>(
		null,
	);
	const [generationError, setGenerationError] = useState<string | null>(null);
	const [dismissedFailedGenId, setDismissedFailedGenId] = useState<
		string | null
	>(null);

	const requestSeqRef = useRef(0);
	const prevEnrollmentRef = useRef<string | null>(null);

	// Reset local week / draft / generation UI state whenever the active enrollment changes
	useEffect(() => {
		if (prevEnrollmentRef.current !== enrollmentId) {
			prevEnrollmentRef.current = enrollmentId;
			setSelectedWeekNumber(null);
			setDraft(null);
			setDraftOwnerKey(null);
			setGenerationPhase("idle");
			setTrackedGenerationId(null);
			setGenerationError(null);
			setDismissedFailedGenId(null);
		}
	}, [enrollmentId]);

	const sprintQuery = useSprintWeek(
		enrollmentId,
		selectedWeekNumber,
		hasEnrollment,
	);
	const sprint: SprintWeekResponse | undefined = sprintQuery.data;

	const isFreeTier = sprint?.accessState.accessTier === "free";
	const isActivePaid = sprint?.accessState.hasActivePaidPass === true;

	const subscriptionQuery = useSubscriptionStatus(
		enrollmentId,
		Boolean(enrollmentId && isFreeTier),
	);

	const preferencesQuery = useSprintPreferences(
		enrollmentId,
		Boolean(enrollmentId && isActivePaid && sprint && !sprint.setupCompleted),
	);

	const prioritiesQuery = useDiagnosticPriorities(
		enrollmentId,
		Boolean(
			enrollmentId &&
				isActivePaid &&
				sprint &&
				!sprint.setupCompleted &&
				sprint.accessState.diagnosticCompleted,
		),
	);

	const serverGenerationStatus = sprint?.latestGeneration?.status ?? null;
	const shouldPollLatest =
		isActivePaid &&
		(generationPhase === "generating" ||
			serverGenerationStatus === "queued" ||
			serverGenerationStatus === "processing");

	const latestGenerationQuery = useLatestSprintGeneration(enrollmentId, {
		enabled: Boolean(enrollmentId && isActivePaid),
		poll: shouldPollLatest && !trackedGenerationId,
		pollIntervalMs: 1500,
	});

	const trackedGenerationQuery = useSprintGenerationById(
		enrollmentId,
		trackedGenerationId,
		{
			enabled: Boolean(enrollmentId && isActivePaid && trackedGenerationId),
			poll: Boolean(trackedGenerationId),
			pollIntervalMs: 1500,
		},
	);

	const upsertPreferences = useUpsertSprintPreferences();
	const generateSprint = useGenerateSprint();

	const activeGeneration =
		trackedGenerationQuery.data ??
		latestGenerationQuery.data ??
		sprint?.latestGeneration ??
		null;

	// Reconcile polled backend generation completion/failure on refresh or 409 recovery
	const lastNotifiedGenIdRef = useRef<string | null>(null);
	useEffect(() => {
		if (!activeGeneration || !enrollmentId) return;
		const isWaitingForPoll =
			generationPhase === "generating" || Boolean(trackedGenerationId);

		if (activeGeneration.status === "completed" && isWaitingForPoll) {
			if (lastNotifiedGenIdRef.current !== activeGeneration.id) {
				lastNotifiedGenIdRef.current = activeGeneration.id;
				toast.success("Your personalized weekly Sprint is ready.");
			}
			setGenerationPhase("idle");
			setTrackedGenerationId(null);
			setGenerationError(null);
			setDismissedFailedGenId(null);
			void queryClient.invalidateQueries({
				queryKey: learnerKeys.all(learnerId),
			});
		} else if (activeGeneration.status === "failed" && isWaitingForPoll) {
			setGenerationPhase("failed");
			setTrackedGenerationId(null);
			setGenerationError(
				activeGeneration.errorMessage ??
					"We couldn't build your weekly Sprint right now. Your preferences are preserved — please try again.",
			);
		}
	}, [
		activeGeneration,
		enrollmentId,
		generationPhase,
		learnerId,
		queryClient,
		trackedGenerationId,
	]);

	// Sync initial setup draft once per learner+enrollment (preferring GET .../preferences when available)
	const currentOwnerKey = sprint
		? `${sprint.userId}:${sprint.enrollmentId}:${preferencesQuery.data ? "prefs" : "sprint"}`
		: null;
	useEffect(() => {
		if (!sprint || !currentOwnerKey) return;
		if (draft === null) {
			setDraft(
				preferencesQuery.data
					? createScheduleDraftFromPreferences(preferencesQuery.data)
					: createScheduleDraftFromSprint(sprint, false),
			);
			setDraftOwnerKey(currentOwnerKey);
		} else if (
			draftOwnerKey &&
			!draftOwnerKey.startsWith(`${sprint.userId}:${sprint.enrollmentId}:`)
		) {
			setDraft(
				preferencesQuery.data
					? createScheduleDraftFromPreferences(preferencesQuery.data)
					: createScheduleDraftFromSprint(sprint, false),
			);
			setDraftOwnerKey(currentOwnerKey);
		} else if (
			preferencesQuery.data &&
			draftOwnerKey === `${sprint.userId}:${sprint.enrollmentId}:sprint`
		) {
			setDraft(createScheduleDraftFromPreferences(preferencesQuery.data));
			setDraftOwnerKey(currentOwnerKey);
		}
	}, [sprint, preferencesQuery.data, currentOwnerKey, draftOwnerKey, draft]);

	if (journey.isPending || (hasEnrollment && sprintQuery.isPending)) {
		return <LoadingState label="Loading your Sprint" />;
	}
	if (journey.isError) {
		return <ErrorState onRetry={() => journey.refetch()} />;
	}

	// 1. No Career Track selected yet
	if (!enrollment || !enrollmentId) {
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

	// 2. Diagnostic prerequisite gate (handles not_started, in_progress, processing, failed)
	if (!sprint.accessState.diagnosticCompleted) {
		const diagStatus = journey.data.diagnostic.status;
		const analysisStatus = journey.data.diagnostic.analysisStatus;
		const isProcessing =
			journey.data.stage === "diagnostic_processing" ||
			analysisStatus === "processing";
		const isFailed =
			journey.data.stage === "diagnostic_failed" || analysisStatus === "failed";
		const isInProgress =
			journey.data.stage === "diagnostic_in_progress" ||
			diagStatus === "in_progress" ||
			diagStatus === "draft";

		const heading = isProcessing
			? "Analyzing your Skill Test results"
			: isFailed
				? "Skill Test analysis needs retry"
				: isInProgress
					? "Finish your Skill Test first"
					: "Complete your Skill Test first";

		const description = isProcessing
			? "Your diagnostic responses have been submitted and AI analysis is currently running. Your personalized weekly Sprint unlocks as soon as your Skill-Gap Report completes."
			: isFailed
				? "Your Skill Test answers are safely saved, but AI analysis did not complete. Retry analysis to unlock your personalized weekly Sprint."
				: "Your weekly Sprint is built around your diagnosed strengths and skill gaps. Finish your free Skill Test to unlock personalized planning.";

		const ctaLabel = isProcessing
			? "View Analysis Progress"
			: isFailed
				? "Retry Analysis"
				: isInProgress
					? "Resume Skill Test"
					: "Start Free Skill Test";

		const ctaHref =
			isProcessing || isFailed || isInProgress
				? LEARNER_ROUTES.assessment
				: LEARNER_ROUTES.diagnose;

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
							{heading}
						</h1>
						<p className="text-sm/relaxed text-muted-foreground">
							{description}
						</p>
					</div>
				</div>
				<Button asChild size="xl" className="w-full sm:w-fit">
					<AppLink href={ctaHref}>
						{ctaLabel}
						<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
					</AppLink>
				</Button>
			</div>
		);
	}

	// 3. Free learner access gate (never simulates paid access)
	if (sprint.accessState.accessTier === "free") {
		const pendingPayment =
			subscriptionQuery.data?.pendingPayment ??
			journey.data.subscription?.pendingPayment ??
			null;
		const isRiskHeld =
			pendingPayment?.riskReviewRequired === true ||
			journey.data.subscription?.pendingPayment?.riskReviewRequired === true;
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
							{isRiskHeld
								? "Weekly Sprint awaits manual payment review"
								: pendingPayment
									? "Weekly Sprint unlocks once payment is verified"
									: "Unlock Weekly Sprint with the 3-Month Pass"}
						</h1>
						<p className="text-sm/relaxed text-muted-foreground">
							{isRiskHeld && pendingPayment
								? `Your transaction ${pendingPayment.providerRef} is currently under manual risk review by Pathvani. Check its status in Subscription.`
								: pendingPayment
									? `Your transaction ${pendingPayment.providerRef} is awaiting verification. Check its status to activate your 3-Month Pass.`
									: "Your Skill Test results and Skill-Gap Report stay available on the Free Plan. Activate the 3-Month Pass to build a personalized weekly Sprint."}
						</p>
					</div>
				</div>
				<div className="flex flex-wrap gap-3">
					<Button asChild size="xl" className="w-full sm:w-auto">
						<AppLink href={LEARNER_ROUTES.subscription}>
							{isRiskHeld
								? "Check Review Status"
								: pendingPayment
									? "Check Payment Status"
									: "Go to Subscription"}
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
		if (sprint.hasGeneratedPlan || sprint.availableWeekNumbers.length > 0) {
			return (
				<WeeklySprintView
					sprint={sprint}
					selectedWeekNumber={selectedWeekNumber}
					onSelectWeek={setSelectedWeekNumber}
					isSwitchingWeek={sprintQuery.isFetching}
				/>
			);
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

	const activeDraft =
		draft ??
		(preferencesQuery.data
			? createScheduleDraftFromPreferences(preferencesQuery.data)
			: createScheduleDraftFromSprint(sprint, false));
	const draftValidation = validateScheduleDraft(activeDraft, sprint.todayDate);
	const draftCommitment = computeWeeklyCommitment(activeDraft, draftValidation);

	const runSprintGeneration = async () => {
		if (!draftValidation.valid) return;
		if (
			generationPhase === "generating" ||
			upsertPreferences.isPending ||
			generateSprint.isPending
		) {
			return;
		}

		requestSeqRef.current += 1;
		const reqSeq = requestSeqRef.current;

		setGenerationPhase("generating");
		setGenerationError(null);
		setDismissedFailedGenId(null);

		const upcomingInterviewDate =
			activeDraft.preparationGoal === "upcoming_interview" &&
			activeDraft.upcomingInterviewDate.trim()
				? activeDraft.upcomingInterviewDate.trim()
				: null;

		const preferencePayload = {
			preferredStudyDays: activeDraft.preferredStudyDays,
			dailyMinutes: draftValidation.resolvedDailyMinutes,
			dailyMinuteOverrides: draftValidation.resolvedOverrides,
			preferredPace: activeDraft.preferredPace,
			preparationGoal: activeDraft.preparationGoal,
			upcomingInterviewDate,
		};

		try {
			// Persist preferences first via PUT .../preferences so choices survive failures/reloads
			await upsertPreferences.mutateAsync({
				enrollmentId,
				input: preferencePayload,
			});

			const idempotencyKey = `sprint_gen_${enrollmentId}_${sprint.week.weekStartDate}_${reqSeq}`;
			await generateSprint.mutateAsync({
				enrollmentId,
				input: {
					...preferencePayload,
					regenerate: false,
					idempotencyKey,
				},
			});

			setGenerationPhase("idle");
			setTrackedGenerationId(null);
			setGenerationError(null);
			setSelectedWeekNumber(null);
			toast.success("Your personalized weekly Sprint is ready.");
		} catch (error) {
			const code = getErrorCode(error);
			if (code === "SPRINT_GENERATION_IN_PROGRESS") {
				const fieldErrors = getFieldErrors(error);
				if (fieldErrors.generationId) {
					setTrackedGenerationId(fieldErrors.generationId);
				}
				setGenerationPhase("generating");
				setGenerationError(null);
				return;
			}
			setGenerationPhase("failed");
			setGenerationError(getErrorMessage(error));
		}
	};

	const handleBackToSetup = () => {
		if (activeGeneration?.status === "failed") {
			setDismissedFailedGenId(activeGeneration.id);
		}
		setTrackedGenerationId(null);
		setGenerationPhase("idle");
		setGenerationError(null);
	};

	const isServerGenerationActive =
		activeGeneration?.status === "queued" ||
		activeGeneration?.status === "processing";

	const isServerGenerationFailed =
		!sprint.hasGeneratedPlan &&
		activeGeneration?.status === "failed" &&
		activeGeneration.id !== dismissedFailedGenId;

	// 5. Persisted or in-flight generation state (no artificial wait timers)
	if (generationPhase === "generating" || isServerGenerationActive) {
		return (
			<SprintGeneratingView
				careerTrackName={sprint.careerTrackName}
				plannedDaysCount={draftCommitment.activeDaysCount}
				formattedDuration={draftCommitment.formattedTotal}
				activeStageIndex={mapSprintGenerationStageToIndex(
					activeGeneration?.stage,
				)}
			/>
		);
	}

	// 6. Generation failure recovery state
	if (generationPhase === "failed" || isServerGenerationFailed) {
		return (
			<SprintGeneratingView
				careerTrackName={sprint.careerTrackName}
				plannedDaysCount={draftCommitment.activeDaysCount}
				formattedDuration={draftCommitment.formattedTotal}
				activeStageIndex={mapSprintGenerationStageToIndex(
					activeGeneration?.stage,
				)}
				errorMessage={
					generationError ??
					activeGeneration?.errorMessage ??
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
				isSubmitting={upsertPreferences.isPending || generateSprint.isPending}
				submitError={generationError}
				priorities={prioritiesQuery.data ?? null}
				isPrioritiesLoading={prioritiesQuery.isPending}
			/>
		);
	}

	// 8. My Weekly Sprint (03-My-Weekly-Sprint) with week switcher support
	return (
		<WeeklySprintView
			sprint={sprint}
			selectedWeekNumber={selectedWeekNumber}
			onSelectWeek={setSelectedWeekNumber}
			isSwitchingWeek={sprintQuery.isFetching}
		/>
	);
}
