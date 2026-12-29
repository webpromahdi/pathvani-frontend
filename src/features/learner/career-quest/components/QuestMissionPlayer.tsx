"use client";

import { CheckIcon, Loader2Icon, LockIcon } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { careerQuestClient } from "@/api/clients/learner/career-quest.client";
import type {
	AssistanceActionType,
	ChallengeEvaluationDetail,
	DraftSaveableStage,
	LearnerSafeChallenge,
	LearnerSafeMission,
	MissionAttempt,
	MissionCompletionSummaryResponse,
	MissionResponse,
	MissionStage,
} from "@/api/contracts/learner/career-quest";
import { getErrorCode, getErrorMessage } from "@/api/errors";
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
	challenge: LearnerSafeChallenge,
	response: MissionResponse | undefined,
): boolean {
	if (challenge.isEvaluated) return true;
	if (!response) return false;
	if (response.responseType === "single_choice") {
		return Boolean(response.optionId?.trim());
	}
	if (response.responseType === "multiple_choice") {
		return Boolean(response.optionIds && response.optionIds.length > 0);
	}
	return Boolean(response.text?.trim());
}

function toDraftSaveableStage(
	stage: MissionStage,
): DraftSaveableStage | undefined {
	if (
		stage === "brief" ||
		stage === "discover" ||
		stage === "challenge" ||
		stage === "feedback"
	) {
		return stage;
	}
	return undefined;
}

/**
 * Unified distraction-free Quest Mission Player (Doc §4.4–§4.11).
 * Serves Regular Quest Missions, Daily Quests, Targeted Reviews, and Chapter Checkpoints
 * through the live 5-stage workflow: Brief → Discover → Challenge → Feedback → Summary.
 */
export default function QuestMissionPlayer({
	missionId,
}: {
	missionId: string;
}) {
	const router = useRouter();
	const searchParams = useSearchParams();
	const reviewQueueItemId = searchParams.get("reviewId");
	const initialModeParam = searchParams.get("mode");
	const isFromSkillProgress = searchParams.get("from") === "skill-progress";

	const journey = useLearnerJourney();
	const enrollment = journey.data?.enrollment ?? null;
	const enrollmentId = enrollment?.id ?? journey.data?.enrollmentId ?? null;
	const isFreeTier = enrollment?.accessTier === "free";

	const sessionQuery = useMissionSession(
		enrollmentId,
		missionId,
		Boolean(enrollmentId) && !isFreeTier,
	);
	const startAttempt = useStartOrResumeMissionAttempt();
	const saveDraft = useSaveMissionDraft();
	const recordAssistance = useRecordMissionAssistance();
	const evaluateChallenge = useEvaluateMissionChallenge();
	const submitAttempt = useSubmitMissionAttempt();

	const [stage, setStage] = useState<MissionStage>("brief");
	const [missionState, setMissionState] = useState<LearnerSafeMission | null>(
		null,
	);
	const [attempt, setAttempt] = useState<MissionAttempt | null>(null);
	const [responses, setResponses] = useState<Record<string, MissionResponse>>(
		{},
	);
	const [challengeIndex, setChallengeIndex] = useState(0);
	const [completionSummary, setCompletionSummary] =
		useState<MissionCompletionSummaryResponse | null>(null);
	const [activeFeedbackMeta, setActiveFeedbackMeta] = useState<{
		challengeId: string;
		eligibilityReason: string;
		recommendedNextAction: string;
	} | null>(null);
	const [submitError, setSubmitError] = useState<string | null>(null);
	const [saveState, setSaveState] = useState<"saved" | "saving">("saved");

	const initializedSessionKeyRef = useRef<string | null>(null);
	const attemptVersionRef = useRef<number>(1);
	const submitKeyRef = useRef<string | null>(null);
	const sessionStartedMsRef = useRef<number>(Date.now());

	const session = sessionQuery.data ?? null;

	useEffect(() => {
		if (!session) return;
		const key = `${session.mission.id}:${session.activeAttempt?.id ?? session.latestCompletedAttempt?.id ?? "none"}`;
		if (initializedSessionKeyRef.current === key) return;
		initializedSessionKeyRef.current = key;

		setMissionState(session.mission);
		setCompletionSummary(null);
		setActiveFeedbackMeta(null);
		setSubmitError(null);
		submitKeyRef.current = null;
		sessionStartedMsRef.current = Date.now();

		const total = session.mission.challenges.length;

		if (session.activeAttempt) {
			const active = session.activeAttempt;
			setAttempt(active);
			attemptVersionRef.current = active.version;
			setResponses(active.responses);
			const safeIdx = Math.min(
				Math.max(0, active.currentQuestionIndex),
				Math.max(0, total - 1),
			);
			setChallengeIndex(safeIdx);
			setStage(active.currentStage);
		} else if (session.latestCompletedAttempt) {
			const completed = session.latestCompletedAttempt;
			setAttempt(completed);
			attemptVersionRef.current = completed.version;
			setResponses(completed.responses);
			setChallengeIndex(0);
			if (initialModeParam === "review" && session.mission.discoverStage) {
				setStage("discover");
			} else {
				setStage("summary");
			}
		} else {
			setAttempt(null);
			attemptVersionRef.current = 1;
			setResponses({});
			setChallengeIndex(0);
			setStage("brief");
		}
		setSaveState("saved");
	}, [session, initialModeParam]);

	const mission = missionState ?? session?.mission ?? null;
	const hasDiscover = Boolean(mission?.discoverStage);
	const challenges = mission?.challenges ?? [];
	const currentChallenge = challenges[challengeIndex] ?? challenges[0] ?? null;

	const reconcileAttemptFromServer = useCallback(
		async (targetAttemptId: string, showToast = true) => {
			if (!enrollmentId) return;
			try {
				const latest = await careerQuestClient.getAttemptDetail(
					enrollmentId,
					targetAttemptId,
				);
				setMissionState(latest.mission);
				setAttempt(latest.attempt);
				attemptVersionRef.current = latest.attempt.version;
				setResponses(latest.attempt.responses);
				setSaveState("saved");
				if (showToast) {
					toast.info("Synced latest saved progress from server.");
				}
			} catch {
				void sessionQuery.refetch();
			}
		},
		[enrollmentId, sessionQuery],
	);

	const debouncedSaveDraft = useDebouncedCallback(
		(payload: {
			enrollmentId: string;
			attemptId: string;
			missionId: string;
			currentStage?: DraftSaveableStage;
			responses: Record<string, MissionResponse>;
			evaluatedChallengeIds: string[];
			challengeIndex: number;
			activeChallengeId?: string;
		}) => {
			const elapsedSeconds = Math.max(
				0,
				Math.round((Date.now() - sessionStartedMsRef.current) / 1000),
			);
			saveDraft.mutate(
				{
					enrollmentId: payload.enrollmentId,
					attemptId: payload.attemptId,
					missionId: payload.missionId,
					input: {
						expectedVersion: attemptVersionRef.current,
						currentStage: payload.currentStage,
						currentQuestionIndex: payload.challengeIndex,
						responses: payload.responses,
						evaluatedChallengeIds: payload.evaluatedChallengeIds,
						savedState: {
							elapsedSeconds,
							activeChallengeId: payload.activeChallengeId,
						},
					},
				},
				{
					onSuccess: (saved) => {
						attemptVersionRef.current = saved.version;
						setAttempt((prev) =>
							prev
								? {
										...prev,
										...saved,
										responses: { ...prev.responses, ...saved.responses },
									}
								: saved,
						);
						setSaveState("saved");
					},
					onError: (err) => {
						setSaveState("saved");
						const code = getErrorCode(err);
						if (
							code === "ATTEMPT_VERSION_CONFLICT" ||
							code === "CHALLENGE_ALREADY_EVALUATED"
						) {
							void reconcileAttemptFromServer(payload.attemptId, true);
						} else if (code === "ATTEMPT_ALREADY_FINALIZED") {
							void reconcileAttemptFromServer(payload.attemptId, false);
						}
					},
				},
			);
		},
		450,
	);

	const answeredCount = useMemo(
		() =>
			challenges.filter((ch) => isChallengeAnswered(ch, responses[ch.id]))
				.length,
		[challenges, responses],
	);

	// Resolve evaluation detail for the active challenge
	const activeFeedbackDetail: ChallengeEvaluationDetail | null = useMemo(() => {
		if (!currentChallenge) return null;
		if (currentChallenge.evaluation) return currentChallenge.evaluation;
		const fromFinal = attempt?.evaluation?.perChallenge?.find(
			(item) => item.challengeId === currentChallenge.id,
		);
		if (fromFinal) return fromFinal;
		return attempt?.evaluation?.perChallenge?.[challengeIndex] ?? null;
	}, [attempt, currentChallenge, challengeIndex]);

	if (
		journey.isPending ||
		(Boolean(enrollmentId) && !isFreeTier && sessionQuery.isPending)
	) {
		return <LoadingState label="Loading Quest Mission" className="min-h-svh" />;
	}
	if (journey.isError) {
		return (
			<ErrorState className="min-h-svh" onRetry={() => journey.refetch()} />
		);
	}

	const trackName = journey.data?.careerTrack?.title ?? "Career Quest";
	const isPaidPassRequired =
		sessionQuery.isError &&
		getErrorCode(sessionQuery.error) === "PAID_PASS_REQUIRED";

	if (isFreeTier || isPaidPassRequired) {
		const pending = journey.data?.subscription?.pendingPayment ?? null;
		return (
			<div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
				<FreeQuestGate
					trackName={trackName}
					moduleTitle="Quest Mission"
					pendingPaymentId={pending?.id}
					pendingPaymentRef={pending?.providerRef}
				/>
			</div>
		);
	}

	if (sessionQuery.isError) {
		return (
			<ErrorState
				className="min-h-svh"
				description={getErrorMessage(sessionQuery.error)}
				onRetry={() => sessionQuery.refetch()}
			/>
		);
	}

	if (!enrollmentId || !session || !mission) {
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
					trackName={trackName}
					moduleTitle={mission.title}
					pendingPaymentId={pending?.id}
					pendingPaymentRef={pending?.providerRef}
				/>
			</div>
		);
	}

	const isReadOnlyEvaluated =
		attempt?.status === "evaluated" || attempt?.status === "submitted";

	const persistImmediate = (
		activeAttempt: MissionAttempt,
		nextStage: MissionStage,
		nextIdx = challengeIndex,
		nextResponses = responses,
	) => {
		if (!session.canStartOrEdit || activeAttempt.status !== "in_progress") {
			return;
		}
		const saveableStage = toDraftSaveableStage(nextStage);
		if (!saveableStage) return;

		setSaveState("saving");
		const elapsedSeconds = Math.max(
			0,
			Math.round((Date.now() - sessionStartedMsRef.current) / 1000),
		);
		saveDraft.mutate(
			{
				enrollmentId,
				attemptId: activeAttempt.id,
				missionId: mission.id,
				input: {
					expectedVersion: attemptVersionRef.current,
					currentStage: saveableStage,
					currentQuestionIndex: nextIdx,
					responses: nextResponses,
					evaluatedChallengeIds: activeAttempt.evaluatedChallengeIds,
					savedState: {
						elapsedSeconds,
						activeChallengeId: challenges[nextIdx]?.id,
					},
				},
			},
			{
				onSuccess: (saved) => {
					attemptVersionRef.current = saved.version;
					setAttempt((prev) =>
						prev
							? {
									...prev,
									...saved,
									responses: { ...prev.responses, ...saved.responses },
								}
							: saved,
					);
					setSaveState("saved");
				},
				onError: (err) => {
					setSaveState("saved");
					const code = getErrorCode(err);
					if (
						code === "ATTEMPT_VERSION_CONFLICT" ||
						code === "CHALLENGE_ALREADY_EVALUATED"
					) {
						void reconcileAttemptFromServer(activeAttempt.id, true);
					}
				},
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
				enrollmentId,
				missionId: mission.id,
				input: { mode: "start_or_resume" },
			},
			{
				onSuccess: (res) => {
					setMissionState(res.mission);
					setAttempt(res.attempt);
					attemptVersionRef.current = res.attempt.version;
					setResponses(res.attempt.responses);
					setCompletionSummary(null);
					setActiveFeedbackMeta(null);
					submitKeyRef.current = null;
					sessionStartedMsRef.current = Date.now();
					const nextIdx = Math.min(
						Math.max(0, res.attempt.currentQuestionIndex),
						Math.max(0, res.mission.challenges.length - 1),
					);
					setChallengeIndex(nextIdx);
					setStage(targetStage);
					persistImmediate(
						res.attempt,
						targetStage,
						nextIdx,
						res.attempt.responses,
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
				enrollmentId,
				attemptId: attempt.id,
				missionId: mission.id,
				currentStage: "challenge",
				responses: merged,
				evaluatedChallengeIds: attempt.evaluatedChallengeIds,
				challengeIndex,
				activeChallengeId: next.challengeId,
			});
		}
	};

	const handleAssistance = (
		type: AssistanceActionType,
		targetChallengeId?: string | null,
	) => {
		const resolvedChallengeId =
			targetChallengeId ?? currentChallenge?.id ?? undefined;

		if (attempt?.status !== "in_progress" || !session.canStartOrEdit) {
			if ((type === "back_to_discover" || type === "review") && hasDiscover) {
				setStage("discover");
			}
			return;
		}

		debouncedSaveDraft.cancel();
		recordAssistance.mutate(
			{
				enrollmentId,
				attemptId: attempt.id,
				missionId: mission.id,
				input: {
					type,
					challengeId: resolvedChallengeId,
				},
			},
			{
				onSuccess: (res) => {
					attemptVersionRef.current = res.attempt.version;
					setAttempt((prev) =>
						prev
							? {
									...prev,
									...res.attempt,
									responses: { ...prev.responses, ...res.attempt.responses },
								}
							: res.attempt,
					);

					// Merge server-revealed hint / worked example / simpler practice into active challenge state
					if (resolvedChallengeId) {
						setMissionState((prev) => {
							if (!prev) return prev;
							return {
								...prev,
								challenges: prev.challenges.map((ch) => {
									if (ch.id !== resolvedChallengeId) return ch;
									return {
										...ch,
										revealedHint:
											res.revealedContent.hint !== undefined
												? res.revealedContent.hint
												: ch.revealedHint,
										revealedWorkedExample:
											res.revealedContent.workedExample !== undefined
												? res.revealedContent.workedExample
												: ch.revealedWorkedExample,
										revealedSimplerPractice:
											res.revealedContent.simplerPractice !== undefined
												? res.revealedContent.simplerPractice
												: ch.revealedSimplerPractice,
									};
								}),
							};
						});
					}

					if (
						(type === "back_to_discover" || type === "review") &&
						hasDiscover
					) {
						setStage("discover");
						toast.info(
							res.event.affectsIndependence
								? "Opened concept review (marked as assisted). Your saved challenge responses are preserved."
								: "Returned to Discover. Your saved responses are preserved.",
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
		setCompletionSummary(null);
		setActiveFeedbackMeta(null);

		startAttempt.mutate(
			{
				enrollmentId,
				missionId: mission.id,
				input: {
					mode: "equivalent_retry",
					...(attempt?.id ? { parentAttemptId: attempt.id } : {}),
				},
			},
			{
				onSuccess: (res) => {
					setMissionState(res.mission);
					setAttempt(res.attempt);
					attemptVersionRef.current = res.attempt.version;
					setResponses({});
					setChallengeIndex(0);
					sessionStartedMsRef.current = Date.now();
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
		if (attempt?.status !== "in_progress" || !currentChallenge) {
			return;
		}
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
					enrollmentId,
					attemptId: attempt.id,
					missionId: mission.id,
					challengeId: currentChallenge.id,
					input: { response: currentResponse },
				},
				{
					onSuccess: (res) => {
						attemptVersionRef.current = res.version;
						setAttempt((prev) =>
							prev
								? {
										...prev,
										version: res.version,
										currentStage: res.currentStage,
										evaluatedChallengeIds: Array.from(
											new Set([...prev.evaluatedChallengeIds, res.challengeId]),
										),
									}
								: prev,
						);
						setMissionState((prev) => {
							if (!prev) return prev;
							return {
								...prev,
								challenges: prev.challenges.map((ch) =>
									ch.id === res.challengeId
										? { ...ch, isEvaluated: true, evaluation: res.evaluation }
										: ch,
								),
							};
						});
						setActiveFeedbackMeta({
							challengeId: res.challengeId,
							eligibilityReason: res.assessmentEligibility.reason,
							recommendedNextAction: res.recommendedNextAction,
						});
						setSaveState("saved");
						setStage("feedback");
					},
					onError: (err) => {
						const code = getErrorCode(err);
						if (code === "ATTEMPT_ALREADY_FINALIZED") {
							void reconcileAttemptFromServer(attempt.id, false);
						}
						setSubmitError(getErrorMessage(err));
					},
				},
			);
			return;
		}

		// Before finalizing, verify every challenge is either evaluated or answered
		const unansweredIdx = challenges.findIndex(
			(ch) => !isChallengeAnswered(ch, responses[ch.id]),
		);
		if (unansweredIdx !== -1) {
			const missing = challenges[unansweredIdx];
			setChallengeIndex(unansweredIdx);
			setSubmitError(
				`Please answer Challenge ${unansweredIdx + 1}${missing?.shortTitle ? ` (${missing.shortTitle})` : ""} before final submission.`,
			);
			return;
		}

		// Final challenge: submit attempt via transactional idempotent server endpoint
		if (!submitKeyRef.current) {
			submitKeyRef.current = `submit_${attempt.id}_${attempt.attemptNumber}`;
		}
		const elapsedSeconds = Math.max(
			1,
			Math.round((Date.now() - sessionStartedMsRef.current) / 1000),
		);

		submitAttempt.mutate(
			{
				enrollmentId,
				attemptId: attempt.id,
				input: {
					responses,
					evaluatedChallengeIds: attempt.evaluatedChallengeIds,
					elapsedSeconds,
					idempotencyKey: submitKeyRef.current,
				},
			},
			{
				onSuccess: (summary) => {
					setCompletionSummary(summary);
					attemptVersionRef.current = summary.attempt.version;
					setAttempt(summary.attempt);
					const evalByChallenge = new Map(
						(summary.attempt.evaluation?.perChallenge ?? []).map((item) => [
							item.challengeId,
							item,
						]),
					);
					setMissionState((prev) => {
						if (!prev) return prev;
						return {
							...prev,
							challenges: prev.challenges.map((ch) => {
								const detail = evalByChallenge.get(ch.id);
								return detail
									? { ...ch, isEvaluated: true, evaluation: detail }
									: ch;
							}),
						};
					});
					setActiveFeedbackMeta(null);
					setSaveState("saved");
					setStage("feedback");
					toast.success(
						summary.attempt.passed
							? "Mission evaluated. Progress, XP, Sprint, and My Skill Progress updated."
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
			toast.success(
				isFromSkillProgress
					? "Progress saved. Resume anytime from My Skill Progress."
					: "Progress saved. Resume anytime from Career Quest.",
			);
		}
		const exitHref = isFromSkillProgress
			? LEARNER_ROUTES.skillMap
			: mission.skillNodeId
				? LEARNER_ROUTES.careerQuestSkill(mission.skillNodeId)
				: LEARNER_ROUTES.careerQuest;
		router.push(exitHref);
	};

	const handleStageJump = (nextStage: MissionStage) => {
		debouncedSaveDraft.flush();
		if (
			nextStage === "discover" &&
			(stage === "challenge" || stage === "feedback") &&
			attempt?.status === "in_progress" &&
			session.canStartOrEdit &&
			!mission.restrictsAssistanceDuringAttempt
		) {
			handleAssistance("back_to_discover", currentChallenge?.id ?? null);
			return;
		}
		setStage(nextStage);
		if (
			attempt &&
			attempt.status === "in_progress" &&
			nextStage !== "summary"
		) {
			persistImmediate(attempt, nextStage, challengeIndex, responses);
		}
	};

	const isEvaluating = evaluateChallenge.isPending || submitAttempt.isPending;

	const missionEyebrow = reviewQueueItemId
		? "Targeted review"
		: missionTypeLabels[mission.missionType];

	const canRetry =
		session.canStartOrEdit &&
		(!session.checkpointQuota || session.checkpointQuota.canAttemptNow);

	const hasNextChallenge = challengeIndex < challenges.length - 1;
	const currentChallengeLocked = Boolean(
		currentChallenge &&
			(currentChallenge.isEvaluated ||
				attempt?.evaluatedChallengeIds.includes(currentChallenge.id)),
	);

	const backHref = isFromSkillProgress ? LEARNER_ROUTES.skillMap : undefined;
	const backLabel = isFromSkillProgress
		? "Back to My Skill Progress"
		: undefined;

	return (
		<div className="flex min-h-svh flex-col bg-background">
			{/* Distraction-free sticky top bar */}
			<header className="sticky top-0 z-30 border-b border-border bg-background">
				<div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
					<AppLink
						href={
							isFromSkillProgress
								? LEARNER_ROUTES.skillMap
								: LEARNER_ROUTES.careerQuest
						}
						aria-label={
							isFromSkillProgress
								? "Back to My Skill Progress"
								: "Back to Career Quest"
						}
						className="inline-flex shrink-0 items-center"
					>
						<BrandLogo decorative className="h-7" />
					</AppLink>

					<p className="hidden min-w-0 truncate text-sm font-medium text-foreground md:block">
						<span>{mission.skillName ?? trackName}</span>
						{mission.chapterName ? (
							<>
								<span className="mx-2 text-muted-foreground" aria-hidden="true">
									/
								</span>
								<span className="font-semibold">{mission.chapterName}</span>
							</>
						) : null}
					</p>

					<div className="flex shrink-0 items-center gap-3">
						{session.canStartOrEdit && attempt?.status === "in_progress" ? (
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
					hasSummary={Boolean(isReadOnlyEvaluated && attempt?.evaluation)}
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
						enrollmentId={enrollmentId}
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
						mission={mission}
						attempt={attempt}
						hasDiscover={hasDiscover}
						isReviewMode={
							Boolean(reviewQueueItemId) || initialModeParam === "review"
						}
						isStarting={startAttempt.isPending}
						backHref={backHref}
						backLabel={backLabel}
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
						hasDiscover={hasDiscover}
						disabled={!session.canStartOrEdit || isReadOnlyEvaluated}
						isEvaluatedLocked={currentChallengeLocked}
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
						onViewFeedback={
							activeFeedbackDetail ? () => setStage("feedback") : undefined
						}
						onNextOrSubmit={handleSubmitChallenge}
					/>
				) : null}

				{/* STAGE 4: FEEDBACK */}
				{stage === "feedback" && attempt && activeFeedbackDetail ? (
					<MissionFeedbackStage
						attempt={attempt}
						detail={activeFeedbackDetail}
						eligibilityReason={
							activeFeedbackMeta?.challengeId === currentChallenge?.id
								? activeFeedbackMeta.eligibilityReason
								: attempt.evaluation?.evidenceStatusLabel
						}
						recommendedNextAction={
							activeFeedbackMeta?.challengeId === currentChallenge?.id
								? activeFeedbackMeta.recommendedNextAction
								: attempt.evaluation?.recommendedAction
						}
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
						enrollmentId={enrollmentId}
						session={session}
						mission={mission}
						attempt={attempt}
						completionSummary={completionSummary}
						onRetryChallenge={handleEquivalentRetry}
						isRetrying={startAttempt.isPending}
						backHref={backHref}
						backLabel={backLabel}
						fallbackCtaHref={
							isFromSkillProgress
								? LEARNER_ROUTES.skillMap
								: LEARNER_ROUTES.careerQuest
						}
						fallbackCtaLabel={
							isFromSkillProgress
								? "Back to My Skill Progress"
								: "Back to Career Quest"
						}
					/>
				) : null}
			</main>
		</div>
	);
}
