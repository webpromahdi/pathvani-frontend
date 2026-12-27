"use client";

import { CheckIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import type {
	AssistanceActionType,
	ChallengeEvaluationDetail,
	LearnerSafeChallenge,
	LearnerSafeMission,
	MissionAttempt,
	MissionCatalogItem,
	MissionResponse,
	MissionSessionResponse,
	MissionStage,
} from "@/api/contracts/learner/career-quest";
import AppLink from "@/components/shared/AppLink";
import BrandLogo from "@/components/shared/BrandLogo";
import Eyebrow from "@/components/shared/Eyebrow";
import ModeToggle from "@/components/shared/ModeToggle";
import { Button } from "@/components/ui/button";
import { LEARNER_ROUTES } from "@/config/routes";
import MissionBriefStage from "@/features/learner/career-quest/components/MissionBriefStage";
import MissionChallengeStage from "@/features/learner/career-quest/components/MissionChallengeStage";
import MissionDiscoverStage from "@/features/learner/career-quest/components/MissionDiscoverStage";
import MissionFeedbackStage from "@/features/learner/career-quest/components/MissionFeedbackStage";
import MissionStepper from "@/features/learner/career-quest/components/MissionStepper";
import MissionSummaryStage from "@/features/learner/career-quest/components/MissionSummaryStage";
import NeedHelpSheet from "@/features/learner/career-quest/components/NeedHelpSheet";
import type { LocalSkillProgressMissionDefinition } from "@/features/learner/skill-progress/types";

function createFreshAttempt(
	mission: LearnerSafeMission,
	attemptNumber: number,
	isEquivalentRetry: boolean,
): MissionAttempt {
	const now = new Date().toISOString();
	return {
		id: `local-attempt-${mission.id}-${attemptNumber}`,
		missionId: mission.id,
		attemptNumber,
		status: "in_progress",
		currentStage: "brief",
		currentQuestionIndex: 0,
		version: 1,
		isIndependent: true,
		isScoringEligible: true,
		isEquivalentRetry,
		parentAttemptId: null,
		usedHint: false,
		usedWorkedExample: false,
		usedReview: false,
		usedSimplerPractice: false,
		assistanceEvents: [],
		responses: {},
		evaluatedChallengeIds: [],
		score: null,
		passed: false,
		xpAwarded: 0,
		xpCapNote: null,
		packId: mission.packId,
		packVersion: mission.packVersion,
		contentVersion: mission.contentVersion,
		startedAt: now,
		submittedAt: null,
		lastSavedAt: now,
		evaluation: null,
	};
}

function buildNextMissionCatalogItem(
	definition: LocalSkillProgressMissionDefinition,
): MissionCatalogItem | null {
	if (!definition.nextMission) return null;
	return {
		id: definition.nextMission.id,
		title: definition.nextMission.title,
		briefHeadline: definition.nextMission.title,
		missionType: "standard",
		difficulty: "intermediate",
		skillNodeId: definition.mission.skillNodeId,
		skillName: definition.mission.skillName,
		skillSlug: definition.mission.skillSlug,
		chapterNodeId: definition.mission.chapterNodeId,
		chapterName: definition.nextMission.title,
		conceptNodeId: definition.nextMission.id,
		conceptName: definition.nextMission.title,
		estimatedMinutes: definition.nextMission.estimatedMinutes,
		challengeCount: 1,
		maxXp: 40,
		passThreshold: 70,
		restrictsAssistanceDuringAttempt: false,
		status: "available",
		lockedReason: null,
		bestScore: null,
		latestScore: null,
		attemptsCount: 0,
		activeAttemptId: null,
		lastAttemptedAt: null,
		packVersion: "1.0.0",
		sortOrder: 2,
	};
}

/**
 * Reuses the existing Career Quest Mission Player UI stages for My Skill Progress
 * dummy practice, review, and exploration actions without invoking backend APIs.
 */
export default function LocalSkillProgressMissionPlayer({
	definition,
}: {
	definition: LocalSkillProgressMissionDefinition;
}) {
	const router = useRouter();
	const [mission, setMission] = useState<LearnerSafeMission>(
		() => definition.mission,
	);
	const [stage, setStage] = useState<MissionStage>("brief");
	const [attempt, setAttempt] = useState<MissionAttempt | null>(null);
	const [responses, setResponses] = useState<Record<string, MissionResponse>>(
		{},
	);
	const [challengeIndex, setChallengeIndex] = useState(0);
	const [submitError, setSubmitError] = useState<string | null>(null);

	const hasDiscover = Boolean(mission.discoverStage);
	const challenges = mission.challenges;
	const currentChallenge: LearnerSafeChallenge | null =
		challenges[challengeIndex] ?? challenges[0] ?? null;

	const session: MissionSessionResponse = useMemo(
		() => ({
			accessState: {
				accessTier: "paid_pass",
				enrollmentStatus: "active",
				hasActivePaidPass: true,
				isPassExpired: false,
				canStartOrEdit: true,
				readOnlyReason: null,
				passExpiresAt: null,
			},
			mission,
			lockState: {
				isLocked: false,
				reason: null,
				prerequisiteChapterId: null,
				prerequisiteChapterName: null,
			},
			checkpointQuota: null,
			activeAttempt: attempt?.status === "in_progress" ? attempt : null,
			latestCompletedAttempt: attempt?.status === "evaluated" ? attempt : null,
			attemptHistory: [],
			nextRecommendedMission: buildNextMissionCatalogItem(definition),
			canStartOrEdit: true,
			readOnlyReason: null,
		}),
		[attempt, definition, mission],
	);

	const activeFeedbackDetail: ChallengeEvaluationDetail | null = useMemo(() => {
		if (!currentChallenge) return null;
		if (currentChallenge.evaluation) return currentChallenge.evaluation;
		return (
			attempt?.evaluation?.perChallenge?.find(
				(item) => item.challengeId === currentChallenge.id,
			) ?? null
		);
	}, [attempt, currentChallenge]);

	const isReadOnlyEvaluated =
		attempt?.status === "evaluated" || attempt?.status === "submitted";

	const answeredCount = useMemo(
		() =>
			challenges.filter((ch) => {
				if (ch.isEvaluated) return true;
				const resp = responses[ch.id];
				return Boolean(resp?.optionId?.trim());
			}).length,
		[challenges, responses],
	);

	const ensureAttemptAndEnter = (nextStage: MissionStage) => {
		if (!attempt) {
			const fresh = createFreshAttempt(mission, 1, false);
			setAttempt({ ...fresh, currentStage: nextStage });
		} else if (attempt.status === "in_progress") {
			setAttempt({ ...attempt, currentStage: nextStage });
		}
		setStage(nextStage);
	};

	const handleAssistance = (
		type: AssistanceActionType,
		challengeId?: string | null,
	) => {
		const targetChallengeId = challengeId ?? currentChallenge?.id ?? null;
		const meta = targetChallengeId
			? definition.challengeMeta[targetChallengeId]
			: undefined;

		setAttempt((prev) => {
			const base = prev ?? createFreshAttempt(mission, 1, false);
			return {
				...base,
				isIndependent: false,
				isScoringEligible: false,
				usedHint: base.usedHint || type === "hint",
				usedWorkedExample: base.usedWorkedExample || type === "worked_example",
				usedReview:
					base.usedReview || type === "review" || type === "back_to_discover",
				assistanceEvents: [
					...base.assistanceEvents,
					{
						id: `evt-${Date.now()}`,
						attemptId: base.id,
						missionId: mission.id,
						challengeId: targetChallengeId,
						type,
						recordedAt: new Date().toISOString(),
						affectsIndependence: true,
					},
				],
			};
		});

		if (targetChallengeId && meta) {
			if (type === "hint") {
				setMission((prev) => ({
					...prev,
					challenges: prev.challenges.map((ch) =>
						ch.id === targetChallengeId
							? { ...ch, revealedHint: meta.hintText }
							: ch,
					),
				}));
				toast.info("Hint revealed for this challenge.");
			} else if (type === "worked_example") {
				setMission((prev) => ({
					...prev,
					challenges: prev.challenges.map((ch) =>
						ch.id === targetChallengeId
							? { ...ch, revealedWorkedExample: meta.workedExampleText }
							: ch,
					),
				}));
				toast.info("Worked example revealed for this challenge.");
			}
		}

		if (type === "back_to_discover" || type === "review") {
			if (hasDiscover) {
				setStage("discover");
			}
			toast.info(
				"Concept review opened. Try an independent retry afterwards to count toward Mastery.",
			);
		}
	};

	const handleEquivalentRetry = () => {
		const nextAttemptNumber = (attempt?.attemptNumber ?? 0) + 1;
		const fresh = createFreshAttempt(mission, nextAttemptNumber, true);
		setMission(definition.mission);
		setAttempt({ ...fresh, currentStage: "challenge" });
		setResponses({});
		setChallengeIndex(0);
		setSubmitError(null);
		setStage("challenge");
		toast.success("Fresh independent retry ready.");
	};

	const handleSubmitChallenge = () => {
		if (!currentChallenge) return;
		const activeResponse = responses[currentChallenge.id];
		if (!activeResponse?.optionId) {
			setSubmitError("Select an answer before submitting.");
			return;
		}
		setSubmitError(null);

		const meta = definition.challengeMeta[currentChallenge.id];
		const isCorrect = activeResponse.optionId === meta?.correctOptionId;
		const selectedLabel =
			currentChallenge.options.find((opt) => opt.id === activeResponse.optionId)
				?.label ?? activeResponse.optionId;

		const detail: ChallengeEvaluationDetail = {
			challengeId: currentChallenge.id,
			shortTitle: currentChallenge.shortTitle,
			prompt: currentChallenge.prompt,
			scenario: currentChallenge.scenario ?? undefined,
			challengeType: currentChallenge.challengeType,
			score: isCorrect ? currentChallenge.maxPoints : 0,
			maxPoints: currentChallenge.maxPoints,
			passed: isCorrect,
			resultStatus: isCorrect ? "correct" : "incorrect",
			userAnswerDisplay: selectedLabel,
			takeawayTip: meta?.takeawayTip,
			correctlyExplained: isCorrect
				? ["Identified the right approach for this scenario."]
				: [],
			missingOrIncorrect: isCorrect
				? []
				: ["Revisit the core distinction highlighted in the explanation."],
			referenceExplanation: isCorrect
				? (meta?.correctExplanation ?? "Correct answer.")
				: (meta?.incorrectExplanation ?? "Review the concept and try again."),
			evaluatedAt: new Date().toISOString(),
		};

		const updatedChallenges = mission.challenges.map((ch) =>
			ch.id === currentChallenge.id
				? { ...ch, isEvaluated: true, evaluation: detail }
				: ch,
		);
		setMission((prev) => ({ ...prev, challenges: updatedChallenges }));

		const allEvaluated = updatedChallenges.every((ch) => ch.isEvaluated);
		const perChallenge = updatedChallenges
			.map((ch) => ch.evaluation)
			.filter((item): item is ChallengeEvaluationDetail => Boolean(item));

		const totalEarned = perChallenge.reduce((sum, item) => sum + item.score, 0);
		const totalPossible = updatedChallenges.reduce(
			(sum, ch) => sum + ch.maxPoints,
			0,
		);
		const pctScore =
			totalPossible > 0 ? Math.round((totalEarned / totalPossible) * 100) : 0;
		const passed = pctScore >= mission.passThreshold;

		setAttempt((prev) => {
			const base = prev ?? createFreshAttempt(mission, 1, false);
			const nextEvaluatedIds = Array.from(
				new Set([...base.evaluatedChallengeIds, currentChallenge.id]),
			);
			return {
				...base,
				status: allEvaluated ? "evaluated" : "in_progress",
				currentStage: "feedback",
				responses,
				evaluatedChallengeIds: nextEvaluatedIds,
				score: allEvaluated ? pctScore : base.score,
				passed: allEvaluated ? passed : base.passed,
				xpAwarded: allEvaluated && passed ? mission.maxXp : 0,
				submittedAt: allEvaluated ? new Date().toISOString() : null,
				evaluation: {
					score: pctScore,
					passed,
					correctlyExplained: perChallenge.flatMap((c) => c.correctlyExplained),
					missingOrIncorrect: perChallenge.flatMap((c) => c.missingOrIncorrect),
					strength: passed
						? "Strong command of the core concept."
						: "Good effort — review the feedback and retry independently.",
					improvementPoint: passed
						? "Continue to the next topic to deepen fluency."
						: "Focus on the core distinction noted in feedback.",
					referenceExplanation: detail.referenceExplanation,
					isIndependentEvidence: base.isIndependent,
					isScoringEligible: base.isScoringEligible,
					perChallenge,
				},
			};
		});

		setStage("feedback");
	};

	const handleAdvanceFromFeedback = () => {
		if (challengeIndex < challenges.length - 1) {
			setChallengeIndex((idx) => idx + 1);
			setSubmitError(null);
			setStage("challenge");
			return;
		}
		setStage("summary");
	};

	const handleSaveAndExit = () => {
		toast.success("Returned to My Skill Progress.");
		router.push(LEARNER_ROUTES.skillMap);
	};

	const handleStageJump = (nextStage: MissionStage) => {
		if (
			nextStage === "discover" &&
			(stage === "challenge" || stage === "feedback") &&
			attempt?.status === "in_progress"
		) {
			handleAssistance("back_to_discover", currentChallenge?.id ?? null);
			return;
		}
		setStage(nextStage);
	};

	const missionEyebrow =
		definition.actionType === "review"
			? "Targeted review"
			: definition.actionType === "explore"
				? "Explore concept"
				: "Skill practice";

	const hasNextChallenge = challengeIndex < challenges.length - 1;
	const currentChallengeLocked = Boolean(currentChallenge?.isEvaluated);

	return (
		<div className="flex min-h-svh flex-col bg-background">
			<header className="sticky top-0 z-30 border-b border-border bg-background">
				<div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
					<AppLink
						href={LEARNER_ROUTES.skillMap}
						aria-label="Back to My Skill Progress"
						className="inline-flex shrink-0 items-center"
					>
						<BrandLogo decorative className="h-7" />
					</AppLink>

					<p className="hidden min-w-0 truncate text-sm font-medium text-foreground md:block">
						<span>{mission.skillName}</span>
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
						{attempt?.status === "in_progress" ? (
							<span
								role="status"
								aria-live="polite"
								className="hidden items-center gap-1 text-xs font-medium text-primary sm:inline-flex"
							>
								<CheckIcon className="size-3.5" aria-hidden="true" />
								Saved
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

			<main
				id="main"
				className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-7 px-4 py-7 sm:px-6 sm:py-10"
			>
				<MissionStepper
					currentStage={stage}
					hasDiscover={hasDiscover}
					hasAttempt={Boolean(attempt)}
					hasFeedback={Boolean(activeFeedbackDetail)}
					hasSummary={Boolean(isReadOnlyEvaluated && attempt?.evaluation)}
					onSelectStage={handleStageJump}
				/>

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
						enrollmentId="local-skill-progress"
						mission={mission}
						attempt={attempt}
						currentChallenge={currentChallenge}
						canUseActions={Boolean(attempt) && !isReadOnlyEvaluated}
						isRecording={false}
						onAssistance={handleAssistance}
						onEquivalentRetry={handleEquivalentRetry}
						onSaveAndExit={handleSaveAndExit}
					/>
				</div>

				{stage === "brief" ? (
					<MissionBriefStage
						session={session}
						mission={mission}
						attempt={attempt}
						hasDiscover={hasDiscover}
						isReviewMode={definition.actionType === "review"}
						isStarting={false}
						backHref={LEARNER_ROUTES.skillMap}
						backLabel="Back to My Skill Progress"
						onContinue={() =>
							ensureAttemptAndEnter(hasDiscover ? "discover" : "challenge")
						}
					/>
				) : null}

				{stage === "discover" && hasDiscover ? (
					<MissionDiscoverStage
						mission={mission}
						hasSavedDraft={
							attempt?.status === "in_progress" && answeredCount > 0
						}
						isStarting={false}
						canStartChallenge
						onBackToBrief={() => handleStageJump("brief")}
						onContinueToChallenge={() => ensureAttemptAndEnter("challenge")}
					/>
				) : null}

				{stage === "challenge" && currentChallenge ? (
					<MissionChallengeStage
						challenge={currentChallenge}
						challengeIndex={challengeIndex}
						totalChallenges={challenges.length}
						attempt={attempt}
						response={responses[currentChallenge.id]}
						hasDiscover={hasDiscover}
						disabled={isReadOnlyEvaluated}
						isEvaluatedLocked={currentChallengeLocked}
						isSubmitting={false}
						submitError={submitError}
						onChangeResponse={(nextResponse) => {
							setSubmitError(null);
							setResponses((prev) => ({
								...prev,
								[currentChallenge.id]: nextResponse,
							}));
						}}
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

				{stage === "feedback" && attempt && activeFeedbackDetail ? (
					<MissionFeedbackStage
						attempt={attempt}
						detail={activeFeedbackDetail}
						eligibilityReason={
							attempt.isIndependent
								? "Independent practice attempt."
								: "Completed with assistance. Try an independent retry to count toward Mastery."
						}
						recommendedNextAction={activeFeedbackDetail.takeawayTip}
						challengeIndex={challengeIndex}
						totalChallenges={challenges.length}
						hasNextChallenge={hasNextChallenge}
						hasDiscover={hasDiscover}
						canRetry
						isRetrying={false}
						onReviewConcept={() => handleStageJump("discover")}
						onRetryChallenge={handleEquivalentRetry}
						onNextOrSummary={handleAdvanceFromFeedback}
					/>
				) : null}

				{stage === "summary" && attempt ? (
					<MissionSummaryStage
						enrollmentId="local-skill-progress"
						session={session}
						mission={mission}
						attempt={attempt}
						completionSummary={null}
						onRetryChallenge={handleEquivalentRetry}
						isRetrying={false}
						backHref={LEARNER_ROUTES.skillMap}
						backLabel="Back to My Skill Progress"
						fallbackCtaHref={LEARNER_ROUTES.skillMap}
						fallbackCtaLabel="Back to My Skill Progress"
					/>
				) : null}
			</main>
		</div>
	);
}
