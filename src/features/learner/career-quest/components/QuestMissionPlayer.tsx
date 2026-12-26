"use client";

import { CheckIcon, Loader2Icon, LockIcon } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import type {
	AssistanceActionType,
	Challenge,
	ChallengeEvaluationDetail,
	MissionAttempt,
	MissionResponse,
	MissionStage,
} from "@/api/contracts/learner/career-quest";
import { getErrorMessage } from "@/api/errors";
import AppLink from "@/components/shared/AppLink";
import BrandLogo from "@/components/shared/BrandLogo";
import Eyebrow from "@/components/shared/Eyebrow";
import ModeToggle from "@/components/shared/ModeToggle";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { Button } from "@/components/ui/button";
import { LEARNER_ROUTES } from "@/config/routes";
import MissionBriefStage from "@/features/learner/career-quest/components/MissionBriefStage";
import MissionChallengeStage from "@/features/learner/career-quest/components/MissionChallengeStage";
import MissionDiscoverStage from "@/features/learner/career-quest/components/MissionDiscoverStage";
import MissionFeedbackStage from "@/features/learner/career-quest/components/MissionFeedbackStage";
import MissionStepper from "@/features/learner/career-quest/components/MissionStepper";
import MissionSummaryStage from "@/features/learner/career-quest/components/MissionSummaryStage";
import NeedHelpSheet from "@/features/learner/career-quest/components/NeedHelpSheet";
import {
	ExpiredPassBanner,
	FreeQuestGate,
} from "@/features/learner/career-quest/components/QuestAccessGate";
import {
	useEvaluateMissionChallenge,
	useMissionSession,
	useRecordMissionAssistance,
	useSaveMissionDraft,
	useStartOrResumeMissionAttempt,
	useSubmitMissionAttempt,
} from "@/features/learner/career-quest/hooks/use-career-quest";
import { missionTypeLabels } from "@/features/learner/career-quest/lib/quest-labels";
import { useLearnerJourney } from "@/features/learner/shared/hooks/use-learner-queries";
import { useDebouncedCallback } from "@/hooks/use-debounced-callback";

function isChallengeAnswered(
	_challenge: Challenge,
	response: MissionResponse | undefined,
): boolean {
	if (!response) return false;
	if (response.responseType === "single_choice") {
		return Boolean(response.optionId);
	}
	if (response.responseType === "multiple_choice") {
		return Boolean(response.optionIds && response.optionIds.length > 0);
	}
	return Boolean(response.text?.trim());
}

/**
 * Unified distraction-free Quest Mission Player (Doc §4.4–§4.11).
 * Serves Regular Quest Missions, Daily Quests, Targeted Reviews, and Chapter Checkpoints
 * through the 5-stage workflow: Brief → Discover → Challenge → Feedback → Summary,
 * with per-challenge immediate feedback for multi-challenge missions.
 */
export default function QuestMissionPlayer({
	missionId,
}: {
	missionId: string;
}) {
	const router = useRouter();
	const searchParams = useSearchParams();
	const sprintTaskId = searchParams.get("sprintTaskId");
	const reviewQueueItemId = searchParams.get("reviewId");
	const initialModeParam = searchParams.get("mode");

	const journey = useLearnerJourney();
	const enrollment = journey.data?.enrollment ?? null;
	const sessionQuery = useMissionSession(missionId, Boolean(enrollment), {
		enrollment,
		stage: journey.data?.stage ?? null,
		careerTrackTitle: journey.data?.careerTrack?.title ?? null,
	});
	const startAttempt = useStartOrResumeMissionAttempt();
	const saveDraft = useSaveMissionDraft();
	const recordAssistance = useRecordMissionAssistance();
	const evaluateChallenge = useEvaluateMissionChallenge();
	const submitAttempt = useSubmitMissionAttempt();

	const [stage, setStage] = useState<MissionStage>("brief");
	const [attempt, setAttempt] = useState<MissionAttempt | null>(null);
	const [responses, setResponses] = useState<Record<string, MissionResponse>>(
		{},
	);
	const [challengeIndex, setChallengeIndex] = useState(0);
	const [submitError, setSubmitError] = useState<string | null>(null);
	const [saveState, setSaveState] = useState<"saved" | "saving">("saved");
	const initializedMissionRef = useRef<string | null>(null);
	const submitKeyRef = useRef<string | null>(null);

	const session = sessionQuery.data;

	useEffect(() => {
		if (!session) return;
		const key = `${session.mission.id}:${session.activeAttempt?.id ?? "none"}`;
		if (initializedMissionRef.current === key) return;
		initializedMissionRef.current = key;

		const existing = session.activeAttempt;
		if (existing) {
			setAttempt(existing);
			setResponses(existing.responses);
			const total = session.mission.content.challenges.length;
			const safeIdx = Math.min(
				Math.max(0, existing.savedState.challengeIndex ?? 0),
				Math.max(0, total - 1),
			);
			setChallengeIndex(safeIdx);
			if (existing.status === "evaluated") {
				setStage(
					initialModeParam === "review" && session.mission.content.discoverStage
						? "discover"
						: "summary",
				);
			} else {
				setStage(existing.currentStage);
			}
		} else {
			setAttempt(null);
			setResponses({});
			setChallengeIndex(0);
			setStage("brief");
		}
		setSaveState("saved");
	}, [session, initialModeParam]);

	const mission = session?.mission ?? null;
	const hasDiscover = Boolean(mission?.content.discoverStage);
	const challenges = mission?.content.challenges ?? [];
	const currentChallenge = challenges[challengeIndex] ?? challenges[0] ?? null;

	const debouncedSaveDraft = useDebouncedCallback(
		(payload: {
			attemptId: string;
			missionId: string;
			currentStage: MissionStage;
			responses: Record<string, MissionResponse>;
			challengeIndex: number;
		}) => {
			saveDraft.mutate(payload, {
				onSuccess: (saved) => {
					setAttempt(saved);
					setSaveState("saved");
				},
				onError: () => {
					setSaveState("saved");
				},
			});
		},
		450,
	);

	const answeredCount = useMemo(
		() =>
			challenges.filter((ch) => isChallengeAnswered(ch, responses[ch.id]))
				.length,
		[challenges, responses],
	);

	// Resolve immediate feedback detail for the active challenge (either mid-attempt or finalized)
	const activeFeedbackDetail: ChallengeEvaluationDetail | null = useMemo(() => {
		if (!attempt || !currentChallenge) return null;
		const fromFinal = attempt.aiEvaluation?.perChallenge.find(
			(item) => item.challengeId === currentChallenge.id,
		);
		if (fromFinal) return fromFinal;
		const fromDraft =
			attempt.savedState.evaluatedChallenges?.[currentChallenge.id];
		if (fromDraft) return fromDraft;
		return attempt.aiEvaluation?.perChallenge[challengeIndex] ?? null;
	}, [attempt, currentChallenge, challengeIndex]);

	if (journey.isPending || (Boolean(enrollment) && sessionQuery.isPending)) {
		return <LoadingState label="Loading Quest Mission" className="min-h-svh" />;
	}
	if (journey.isError || sessionQuery.isError) {
		return (
			<ErrorState
				className="min-h-svh"
				onRetry={() =>
					journey.isError ? journey.refetch() : sessionQuery.refetch()
				}
			/>
		);
	}
	if (!enrollment || !session || !mission) {
		return (
			<div className="mx-auto flex min-h-svh max-w-2xl flex-col items-start justify-center gap-4 px-6">
				<h1 className="text-xl font-bold text-foreground">
					Mission unavailable
				</h1>
				<p className="text-sm text-muted-foreground">
					This mission could not be found in your active Career Track.
				</p>
				<Button asChild size="lg">
					<AppLink href={LEARNER_ROUTES.careerQuest}>
						Back to Career Quest
					</AppLink>
				</Button>
			</div>
		);
	}

	if (session.accessState.accessTier === "free") {
		const pending = journey.data?.subscription?.pendingPayment ?? null;
		return (
			<div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
				<FreeQuestGate
					trackName={session.careerTrackName}
					moduleTitle={mission.title}
					pendingPaymentId={pending?.id}
					pendingPaymentRef={pending?.providerRef}
				/>
			</div>
		);
	}

	const persistImmediate = (
		activeAttempt: MissionAttempt,
		nextStage: MissionStage,
		nextIdx = challengeIndex,
		nextResponses = responses,
	) => {
		if (!session.canStartOrEdit || activeAttempt.status === "evaluated") return;
		setSaveState("saving");
		saveDraft.mutate(
			{
				attemptId: activeAttempt.id,
				missionId: mission.id,
				currentStage: nextStage,
				responses: nextResponses,
				challengeIndex: nextIdx,
			},
			{
				onSuccess: (saved) => {
					setAttempt(saved);
					setSaveState("saved");
				},
				onError: () => setSaveState("saved"),
			},
		);
	};

	const ensureAttemptAndEnter = (targetStage: MissionStage) => {
		if (!session.canStartOrEdit) {
			setStage(targetStage);
			return;
		}
		if (attempt && attempt.status === "in_progress") {
			setStage(targetStage);
			persistImmediate(attempt, targetStage);
			return;
		}
		startAttempt.mutate(
			{
				missionId: mission.id,
				mode: attempt?.status === "evaluated" ? "new_attempt" : "default",
				sprintTaskId,
				reviewQueueItemId,
			},
			{
				onSuccess: (created) => {
					setAttempt(created);
					setResponses(created.responses);
					setChallengeIndex(created.savedState.challengeIndex ?? 0);
					setStage(targetStage);
					persistImmediate(
						created,
						targetStage,
						created.savedState.challengeIndex ?? 0,
						created.responses,
					);
				},
				onError: (err) => toast.error(getErrorMessage(err)),
			},
		);
	};

	const handleResponseChange = (next: MissionResponse) => {
		const merged = { ...responses, [next.challengeId]: next };
		setResponses(merged);
		setSubmitError(null);
		if (attempt && attempt.status === "in_progress" && session.canStartOrEdit) {
			setSaveState("saving");
			debouncedSaveDraft.debounced({
				attemptId: attempt.id,
				missionId: mission.id,
				currentStage: "challenge",
				responses: merged,
				challengeIndex,
			});
		}
	};

	const handleAssistance = (
		type: AssistanceActionType,
		challengeId?: string | null,
	) => {
		if (type === "back_to_discover") {
			if (hasDiscover) {
				debouncedSaveDraft.flush();
				setStage("discover");
				if (attempt && attempt.status === "in_progress") {
					persistImmediate(attempt, "discover");
				}
			}
			return;
		}

		if (!attempt || attempt.status === "evaluated" || !session.canStartOrEdit) {
			if (type === "review" && hasDiscover) setStage("discover");
			return;
		}

		recordAssistance.mutate(
			{
				attemptId: attempt.id,
				missionId: mission.id,
				type,
				challengeId: challengeId ?? currentChallenge?.id ?? null,
			},
			{
				onSuccess: (updated) => {
					setAttempt(updated);
					if (type === "review" && hasDiscover) {
						setStage("discover");
						toast.info(
							"Opened concept review. Your saved challenge responses are preserved.",
						);
					} else if (type === "hint") {
						toast.info(
							"Hint revealed. This attempt is now marked as assisted (excluded from Mastery).",
						);
					} else if (type === "worked_example") {
						toast.info(
							"Worked example revealed. Start an equivalent independent retry afterward for Mastery.",
						);
					}
				},
				onError: (err) => toast.error(getErrorMessage(err)),
			},
		);
	};

	const handleEquivalentRetry = () => {
		if (!session.canStartOrEdit) return;
		debouncedSaveDraft.cancel();
		submitKeyRef.current = null;
		setSubmitError(null);
		startAttempt.mutate(
			{
				missionId: mission.id,
				mode: "retry_equivalent",
				sprintTaskId,
				reviewQueueItemId,
			},
			{
				onSuccess: (created) => {
					setAttempt(created);
					setResponses({});
					setChallengeIndex(0);
					setStage("challenge");
					toast.success(
						"Started a fresh independent equivalent retry. Prior progress stays preserved.",
					);
				},
				onError: (err) => toast.error(getErrorMessage(err)),
			},
		);
	};

	const handleSubmitChallenge = () => {
		if (!attempt || attempt.status === "evaluated" || !currentChallenge) return;
		const currentResponse = responses[currentChallenge.id];
		if (!isChallengeAnswered(currentChallenge, currentResponse)) {
			setSubmitError("Please answer this challenge before submitting.");
			return;
		}
		setSubmitError(null);
		debouncedSaveDraft.cancel();

		const isLastChallenge = challengeIndex >= challenges.length - 1;

		if (!isLastChallenge && currentResponse) {
			evaluateChallenge.mutate(
				{
					attemptId: attempt.id,
					missionId: mission.id,
					challengeId: currentChallenge.id,
					response: currentResponse,
					challengeIndex,
				},
				{
					onSuccess: (updated) => {
						setAttempt(updated);
						setSaveState("saved");
						setStage("feedback");
					},
					onError: (err) => setSubmitError(getErrorMessage(err)),
				},
			);
			return;
		}

		// Final challenge: submit full attempt to record Mastery, Score Ledger, XP, Streak & Sprint sync
		if (!submitKeyRef.current) {
			submitKeyRef.current = `sub_${attempt.id}_${Date.now().toString(36)}`;
		}
		submitAttempt.mutate(
			{
				attemptId: attempt.id,
				responses,
				idempotencyKey: submitKeyRef.current,
			},
			{
				onSuccess: (evaluated) => {
					setAttempt(evaluated);
					setSaveState("saved");
					setStage("feedback");
					toast.success(
						evaluated.passed
							? "Mission evaluated. Progress, XP, and Skill Map updated."
							: "Feedback ready. Review missed concepts or try an equivalent retry.",
					);
				},
				onError: (err) => setSubmitError(getErrorMessage(err)),
			},
		);
	};

	const handleAdvanceFromFeedback = () => {
		const hasNext = challengeIndex < challenges.length - 1;
		if (hasNext) {
			const nextIdx = challengeIndex + 1;
			setChallengeIndex(nextIdx);
			setSubmitError(null);
			setStage("challenge");
			if (attempt && attempt.status === "in_progress") {
				persistImmediate(attempt, "challenge", nextIdx, responses);
			}
			return;
		}
		setStage("summary");
	};

	const handleSaveAndExit = () => {
		debouncedSaveDraft.flush();
		if (attempt && attempt.status === "in_progress" && session.canStartOrEdit) {
			persistImmediate(attempt, stage, challengeIndex, responses);
			toast.success("Progress saved. Resume anytime from Career Quest.");
		}
		router.push(LEARNER_ROUTES.careerQuestSkill(mission.skillId));
	};

	const handleStageJump = (nextStage: MissionStage) => {
		debouncedSaveDraft.flush();
		setStage(nextStage);
		if (
			attempt &&
			attempt.status === "in_progress" &&
			(nextStage === "brief" ||
				nextStage === "discover" ||
				nextStage === "challenge" ||
				nextStage === "feedback")
		) {
			persistImmediate(attempt, nextStage, challengeIndex, responses);
		}
	};

	const revealedHints = new Set(
		attempt?.savedState.revealedHintChallengeIds ?? [],
	);
	const revealedExamples = new Set(
		attempt?.savedState.revealedWorkedExampleChallengeIds ?? [],
	);
	const isReadOnlyEvaluated = attempt?.status === "evaluated";
	const isEvaluating = evaluateChallenge.isPending || submitAttempt.isPending;

	const missionEyebrow = reviewQueueItemId
		? "Targeted review"
		: missionTypeLabels[mission.missionType];

	const canRetry =
		session.canStartOrEdit &&
		(!session.checkpointMeta || session.checkpointMeta.canStartNewAttempt);

	const hasNextChallenge = challengeIndex < challenges.length - 1;

	return (
		<div className="flex min-h-svh flex-col bg-background">
			{/* Distraction-free sticky top bar matching Reference Images */}
			<header className="sticky top-0 z-30 border-b border-border bg-background">
				<div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
					<AppLink
						href={LEARNER_ROUTES.careerQuest}
						aria-label="Back to Career Quest"
						className="inline-flex shrink-0 items-center"
					>
						<BrandLogo decorative className="h-7" />
					</AppLink>

					<p className="hidden min-w-0 truncate text-sm font-medium text-foreground md:block">
						<span>{mission.skillName}</span>
						<span className="mx-2 text-muted-foreground" aria-hidden="true">
							/
						</span>
						<span className="font-semibold">{mission.chapterTitle}</span>
					</p>

					<div className="flex shrink-0 items-center gap-3">
						{session.canStartOrEdit ? (
							<span
								role="status"
								aria-live="polite"
								className="hidden items-center gap-1 text-xs font-medium text-primary sm:inline-flex"
							>
								{saveState === "saving" || saveDraft.isPending ? (
									<>
										<Loader2Icon
											className="size-3.5 animate-spin"
											aria-hidden="true"
										/>
										Saving…
									</>
								) : (
									<>
										<CheckIcon className="size-3.5" aria-hidden="true" />
										Saved
									</>
								)}
							</span>
						) : null}

						<ModeToggle className="size-9" />

						<Button
							type="button"
							variant="outline"
							size="lg"
							onClick={handleSaveAndExit}
							className="h-9 border-input bg-card px-3.5 text-xs font-medium text-foreground sm:text-sm"
						>
							Save &amp; exit
						</Button>
					</div>
				</div>
			</header>

			{/* Main Focused Content */}
			<main
				id="main"
				className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-7 px-4 py-7 sm:px-6 sm:py-10"
			>
				{/* 5-Stage Horizontal Stepper */}
				<MissionStepper
					currentStage={stage}
					hasDiscover={hasDiscover}
					hasAttempt={Boolean(attempt)}
					hasFeedback={Boolean(activeFeedbackDetail)}
					hasSummary={Boolean(
						attempt?.status === "evaluated" && attempt?.aiEvaluation,
					)}
					onSelectStage={handleStageJump}
				/>

				{session.accessState.isPassExpired ? (
					<ExpiredPassBanner
						passExpiresAt={session.accessState.passExpiresAt}
						contextNote="Read-only mode: you can review this concept and past feedback, while starting new paid attempts requires pass renewal."
					/>
				) : session.readOnlyReason ? (
					<div
						role="status"
						className="flex items-start gap-3 border border-border bg-surface px-4 py-3 text-sm text-muted-foreground"
					>
						<LockIcon
							className="mt-0.5 size-4 shrink-0 text-primary"
							aria-hidden="true"
						/>
						<p>{session.readOnlyReason}</p>
					</div>
				) : null}

				{/* Mission Title + Persistent Need help? trigger */}
				<div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
					<div className="min-w-0">
						<Eyebrow className="font-semibold text-primary">
							{missionEyebrow}
						</Eyebrow>
						<h1 className="mt-1 text-3xl font-bold tracking-tight text-foreground sm:text-[2.125rem]">
							{mission.title}
						</h1>
					</div>

					<NeedHelpSheet
						mission={mission}
						attempt={attempt}
						currentChallenge={currentChallenge}
						canUseActions={
							session.canStartOrEdit && Boolean(attempt) && !isReadOnlyEvaluated
						}
						isRecording={recordAssistance.isPending || startAttempt.isPending}
						onAssistance={handleAssistance}
						onEquivalentRetry={handleEquivalentRetry}
						onSaveAndExit={handleSaveAndExit}
					/>
				</div>

				{/* STAGE 1: BRIEF */}
				{stage === "brief" ? (
					<MissionBriefStage
						session={session}
						attempt={attempt}
						hasDiscover={hasDiscover}
						isReviewMode={Boolean(reviewQueueItemId)}
						isStarting={startAttempt.isPending}
						onContinue={() => {
							if (
								attempt?.status === "in_progress" &&
								(attempt.currentStage === "challenge" ||
									attempt.currentStage === "feedback")
							) {
								setStage(attempt.currentStage);
							} else {
								ensureAttemptAndEnter(hasDiscover ? "discover" : "challenge");
							}
						}}
					/>
				) : null}

				{/* STAGE 2: DISCOVER */}
				{stage === "discover" && hasDiscover ? (
					<MissionDiscoverStage
						mission={mission}
						hasSavedDraft={
							attempt?.status === "in_progress" && answeredCount > 0
						}
						isStarting={startAttempt.isPending}
						canStartChallenge={session.canStartOrEdit || Boolean(attempt)}
						onBackToBrief={() => handleStageJump("brief")}
						onContinueToChallenge={() => ensureAttemptAndEnter("challenge")}
					/>
				) : null}

				{/* STAGE 3: CHALLENGE */}
				{stage === "challenge" && currentChallenge ? (
					<MissionChallengeStage
						challenge={currentChallenge}
						challengeIndex={challengeIndex}
						totalChallenges={challenges.length}
						attempt={attempt}
						response={responses[currentChallenge.id]}
						useRetryVariant={Boolean(attempt?.isEquivalentRetry)}
						hintRevealed={revealedHints.has(currentChallenge.id)}
						workedExampleRevealed={revealedExamples.has(currentChallenge.id)}
						hasDiscover={hasDiscover}
						disabled={!session.canStartOrEdit || isReadOnlyEvaluated}
						isSubmitting={isEvaluating}
						submitError={submitError}
						onChangeResponse={handleResponseChange}
						onBack={() => {
							if (challengeIndex > 0) {
								setChallengeIndex((i) => i - 1);
								setSubmitError(null);
							} else {
								handleStageJump(hasDiscover ? "discover" : "brief");
							}
						}}
						onNextOrSubmit={handleSubmitChallenge}
					/>
				) : null}

				{/* STAGE 4: FEEDBACK */}
				{stage === "feedback" && attempt && activeFeedbackDetail ? (
					<MissionFeedbackStage
						attempt={attempt}
						detail={activeFeedbackDetail}
						challengeIndex={challengeIndex}
						totalChallenges={challenges.length}
						hasNextChallenge={hasNextChallenge}
						hasDiscover={hasDiscover}
						canRetry={canRetry}
						isRetrying={startAttempt.isPending}
						onReviewConcept={() => handleStageJump("discover")}
						onRetryChallenge={handleEquivalentRetry}
						onNextOrSummary={handleAdvanceFromFeedback}
					/>
				) : null}

				{/* STAGE 5: SUMMARY */}
				{stage === "summary" && attempt ? (
					<MissionSummaryStage
						session={session}
						attempt={attempt}
						onRetryChallenge={handleEquivalentRetry}
						isRetrying={startAttempt.isPending}
					/>
				) : null}
			</main>
		</div>
	);
}
