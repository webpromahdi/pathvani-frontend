"use client";

import {
	ArrowLeftIcon,
	ArrowRightIcon,
	BookOpenIcon,
	CheckCircle2Icon,
	ClockIcon,
	ExternalLinkIcon,
	Loader2Icon,
	LockIcon,
	SaveIcon,
	ShieldCheckIcon,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import type {
	AssistanceActionType,
	MissionAttempt,
	MissionResponse,
	MissionStage,
} from "@/api/contracts/learner/career-quest";
import { getErrorMessage } from "@/api/errors";
import AppLink from "@/components/shared/AppLink";
import CodeBlock from "@/components/shared/CodeBlock";
import FormErrorAlert from "@/components/shared/FormErrorAlert";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { LEARNER_ROUTES } from "@/config/routes";
import ChallengeRunner from "@/features/learner/career-quest/components/ChallengeRunner";
import MissionFeedbackView from "@/features/learner/career-quest/components/MissionFeedbackView";
import MissionSummaryView from "@/features/learner/career-quest/components/MissionSummaryView";
import NeedHelpSheet from "@/features/learner/career-quest/components/NeedHelpSheet";
import {
	ExpiredPassBanner,
	FreeQuestGate,
} from "@/features/learner/career-quest/components/QuestAccessGate";
import {
	useMissionSession,
	useRecordMissionAssistance,
	useSaveMissionDraft,
	useStartOrResumeMissionAttempt,
	useSubmitMissionAttempt,
} from "@/features/learner/career-quest/hooks/use-career-quest";
import {
	difficultyLabels,
	missionStageLabels,
	missionTypeLabels,
} from "@/features/learner/career-quest/lib/quest-labels";
import { useLearnerJourney } from "@/features/learner/shared/hooks/use-learner-queries";
import { cn } from "@/lib/utils";

const ORDERED_STAGES: MissionStage[] = [
	"brief",
	"discover",
	"challenge",
	"feedback",
	"summary",
];

function getStageProgress(stage: MissionStage, hasDiscover: boolean): number {
	const stages = hasDiscover
		? ORDERED_STAGES
		: ORDERED_STAGES.filter((s) => s !== "discover");
	const idx = stages.indexOf(stage);
	if (idx === -1) return 20;
	return Math.round(((idx + 1) / stages.length) * 100);
}

/**
 * Unified distraction-free Quest Mission player (Doc §4.4–§4.8 & §4.11).
 * Serves Regular Quest Missions, Chapter Checkpoints, Daily Quests, and Targeted Review.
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
	const sessionQuery = useMissionSession(
		missionId,
		Boolean(journey.data?.enrollment),
	);
	const startAttempt = useStartOrResumeMissionAttempt();
	const saveDraft = useSaveMissionDraft();
	const recordAssistance = useRecordMissionAssistance();
	const submitAttempt = useSubmitMissionAttempt();

	const [stage, setStage] = useState<MissionStage>("brief");
	const [attempt, setAttempt] = useState<MissionAttempt | null>(null);
	const [responses, setResponses] = useState<Record<string, MissionResponse>>(
		{},
	);
	const [challengeIndex, setChallengeIndex] = useState(0);
	const [submitError, setSubmitError] = useState<string | null>(null);
	const initializedMissionRef = useRef<string | null>(null);
	const submitKeyRef = useRef<string | null>(null);

	const session = sessionQuery.data;

	// Sync initial attempt and stage when mission session loads
	useEffect(() => {
		if (!session) return;
		if (
			initializedMissionRef.current ===
			`${session.mission.id}:${session.activeAttempt?.id ?? "none"}`
		) {
			return;
		}
		initializedMissionRef.current = `${session.mission.id}:${session.activeAttempt?.id ?? "none"}`;

		const existing = session.activeAttempt;
		if (existing) {
			setAttempt(existing);
			setResponses(existing.responses);
			setChallengeIndex(existing.savedState.challengeIndex ?? 0);
			if (existing.status === "evaluated") {
				setStage(
					initialModeParam === "review" && session.mission.content.discoverStage
						? "discover"
						: "feedback",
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
	}, [session, initialModeParam]);

	const mission = session?.mission ?? null;
	const hasDiscover = Boolean(mission?.content.discoverStage);
	const challenges = mission?.content.challenges ?? [];
	const currentChallenge = challenges[challengeIndex] ?? challenges[0] ?? null;

	const answeredCount = useMemo(() => {
		return challenges.filter((ch) => {
			const resp = responses[ch.id];
			if (!resp) return false;
			return resp.responseType === "single_choice"
				? Boolean(resp.optionId)
				: Boolean(resp.text?.trim());
		}).length;
	}, [challenges, responses]);

	if (journey.isPending || sessionQuery.isPending) {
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
	if (!journey.data?.enrollment || !session || !mission) {
		return (
			<div className="mx-auto flex min-h-svh max-w-2xl flex-col items-start justify-center gap-4 px-6">
				<h1 className="text-xl font-semibold">Mission unavailable</h1>
				<p className="text-sm text-muted-foreground">
					This mission could not be found in your current Career Track.
				</p>
				<Button asChild size="lg">
					<AppLink href={LEARNER_ROUTES.careerQuest}>
						Back to Career Quest
					</AppLink>
				</Button>
			</div>
		);
	}

	// Free learner access control at route boundary
	if (session.accessState.accessTier === "free") {
		const pending = journey.data.subscription?.pendingPayment ?? null;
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

	const persistStage = (
		activeAttempt: MissionAttempt,
		nextStage: MissionStage,
		nextIdx = challengeIndex,
		nextResponses = responses,
	) => {
		if (!session.canStartOrEdit || activeAttempt.status === "evaluated") return;
		saveDraft.mutate(
			{
				attemptId: activeAttempt.id,
				missionId: mission.id,
				currentStage: nextStage,
				responses: nextResponses,
				challengeIndex: nextIdx,
			},
			{
				onSuccess: (saved) => setAttempt(saved),
			},
		);
	};

	const handleBeginMission = () => {
		if (!session.canStartOrEdit) {
			if (hasDiscover) setStage("discover");
			return;
		}
		const targetStage: MissionStage = hasDiscover ? "discover" : "challenge";
		if (attempt && attempt.status === "in_progress") {
			setStage(targetStage);
			persistStage(attempt, targetStage);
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
					persistStage(created, targetStage, 0, created.responses);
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
			saveDraft.mutate({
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
				setStage("discover");
				if (attempt && attempt.status === "in_progress") {
					persistStage(attempt, "discover");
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
							"Opened Guided Review. Your saved challenge responses are preserved.",
						);
					} else if (type === "hint") {
						toast.info(
							"Hint revealed. This attempt is now marked as assisted (excluded from Mastery).",
						);
					} else if (type === "worked_example") {
						toast.info(
							"Worked example revealed. Start an equivalent independent retry afterward for Mastery evidence.",
						);
					}
				},
				onError: (err) => toast.error(getErrorMessage(err)),
			},
		);
	};

	const handleEquivalentRetry = () => {
		if (!session.canStartOrEdit) return;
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
						"Started a fresh independent equivalent retry. Prior completed work stays preserved.",
					);
				},
				onError: (err) => toast.error(getErrorMessage(err)),
			},
		);
	};

	const handleSubmit = () => {
		if (!attempt || attempt.status === "evaluated") return;
		if (answeredCount === 0) {
			setSubmitError(
				"Please answer the challenge before submitting for evaluation.",
			);
			return;
		}
		setSubmitError(null);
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
					setStage("feedback");
					toast.success(
						evaluated.passed
							? "Response evaluated. Progress and ledger updated."
							: "Feedback ready. Review missed concepts and try an equivalent retry.",
					);
				},
				onError: (err) => setSubmitError(getErrorMessage(err)),
			},
		);
	};

	const handleSaveAndExit = () => {
		if (attempt && attempt.status === "in_progress" && session.canStartOrEdit) {
			saveDraft.mutate({
				attemptId: attempt.id,
				missionId: mission.id,
				currentStage: stage,
				responses,
				challengeIndex,
			});
			toast.success(
				"Mission progress saved. Resume anytime from Career Quest.",
			);
		}
		router.push(LEARNER_ROUTES.careerQuest);
	};

	const handleBack = () => {
		if (stage === "discover") {
			setStage("brief");
			return;
		}
		if (stage === "challenge") {
			if (challengeIndex > 0) {
				setChallengeIndex((i) => i - 1);
				return;
			}
			setStage(hasDiscover ? "discover" : "brief");
			return;
		}
		if (stage === "feedback") {
			if (hasDiscover) setStage("discover");
			return;
		}
		if (stage === "summary") {
			setStage("feedback");
		}
	};

	const revealedHints = new Set(
		attempt?.savedState.revealedHintChallengeIds ?? [],
	);
	const revealedExamples = new Set(
		attempt?.savedState.revealedWorkedExampleChallengeIds ?? [],
	);
	const isReadOnlyEvaluated = attempt?.status === "evaluated";

	return (
		<div className="flex min-h-svh flex-col bg-background">
			{/* Distraction-free sticky header */}
			<header className="sticky top-0 z-30 border-b bg-background">
				<div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
					<Button
						type="button"
						variant="outline"
						size="lg"
						className="h-9 shrink-0 px-3 text-[13px]"
						onClick={handleSaveAndExit}
					>
						<SaveIcon data-icon="inline-start" />
						<span className="hidden sm:inline">Save and Exit</span>
						<span className="sm:hidden">Exit</span>
					</Button>

					<div className="flex min-w-0 flex-col items-end text-right">
						<p className="max-w-full truncate text-[13px] font-semibold text-foreground">
							{mission.title}
						</p>
						<p className="max-w-full truncate font-mono text-[11px] text-muted-foreground">
							{session.careerTrackName} · {mission.chapterTitle} ·{" "}
							<span className="text-primary">{missionStageLabels[stage]}</span>
						</p>
					</div>
				</div>
				<Progress
					value={getStageProgress(stage, hasDiscover)}
					aria-label={`Mission stage: ${missionStageLabels[stage]}`}
					className="h-1"
				/>
			</header>

			{/* Main comfortably constrained content column */}
			<main
				id="main"
				className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6 sm:py-12"
			>
				{session.accessState.isPassExpired ? (
					<ExpiredPassBanner
						passExpiresAt={session.accessState.passExpiresAt}
						contextNote="Read-only mode: you can review this concept and past attempt feedback, while starting new paid attempts requires pass renewal."
					/>
				) : session.readOnlyReason ? (
					<div
						role="status"
						className="flex items-start gap-3 border bg-surface px-4 py-3 text-sm text-muted-foreground"
					>
						<LockIcon
							className="mt-0.5 size-4 shrink-0 text-primary"
							aria-hidden="true"
						/>
						<p>{session.readOnlyReason}</p>
					</div>
				) : null}

				{/* Stage indicators */}
				<nav
					aria-label="Mission stages"
					className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b pb-4 font-mono text-[11px]"
				>
					{ORDERED_STAGES.filter((s) => hasDiscover || s !== "discover").map(
						(item, idx) => {
							const active = stage === item;
							const clickable =
								item === "brief" ||
								(item === "discover" && hasDiscover) ||
								(item === "challenge" && Boolean(attempt)) ||
								((item === "feedback" || item === "summary") &&
									Boolean(attempt?.aiEvaluation));
							return (
								<button
									key={item}
									type="button"
									disabled={!clickable}
									onClick={() => clickable && setStage(item)}
									className={cn(
										"inline-flex items-center gap-1.5 transition-colors",
										active
											? "font-semibold text-primary"
											: clickable
												? "text-muted-foreground hover:text-foreground"
												: "cursor-not-allowed text-muted-foreground/50",
									)}
								>
									<span>{idx + 1}.</span>
									<span>{missionStageLabels[item]}</span>
								</button>
							);
						},
					)}
				</nav>

				{/* STAGE A: MISSION BRIEF */}
				{stage === "brief" ? (
					<section
						aria-labelledby="brief-heading"
						className="flex flex-col gap-6"
					>
						<div className="flex flex-wrap items-center gap-2 font-mono text-xs text-muted-foreground">
							<Badge variant="secondary" className="font-mono text-[11px]">
								{missionTypeLabels[mission.missionType]}
							</Badge>
							<Badge
								variant="outline"
								className="font-mono text-[11px] font-normal"
							>
								{difficultyLabels[mission.difficulty]}
							</Badge>
							<span className="inline-flex items-center gap-1">
								<ClockIcon className="size-3.5" aria-hidden="true" />
								{mission.estimatedMinutes} min
							</span>
							<span>· Pack v{mission.packVersion}</span>
						</div>

						<h1
							id="brief-heading"
							className="text-page font-semibold text-balance text-foreground"
						>
							{mission.title}
						</h1>

						<p className="text-base/relaxed text-foreground">
							{mission.content.missionBrief}
						</p>

						<div className="border-l-2 border-primary bg-surface px-5 py-4 text-sm/relaxed">
							<p className="mb-1 font-mono text-[11px] tracking-[0.12em] text-muted-foreground uppercase">
								Workplace Context
							</p>
							<p className="text-foreground">
								{mission.content.workplaceContext}
							</p>
						</div>

						<dl className="divide-y border-y text-sm/relaxed">
							<div className="grid gap-2 py-3.5 sm:grid-cols-[11rem_minmax(0,1fr)]">
								<dt className="text-muted-foreground">Learning outcome</dt>
								<dd className="text-foreground">
									{mission.content.expectedOutcome}
								</dd>
							</div>
							<div className="grid gap-2 py-3.5 sm:grid-cols-[11rem_minmax(0,1fr)]">
								<dt className="text-muted-foreground">Concept</dt>
								<dd className="font-medium text-foreground">
									{mission.conceptName}
								</dd>
							</div>
							<div className="grid gap-2 py-3.5 sm:grid-cols-[11rem_minmax(0,1fr)]">
								<dt className="text-muted-foreground">Passing standard</dt>
								<dd className="font-mono text-foreground">
									{mission.passThreshold}% · Independent attempt required for
									Mastery
								</dd>
							</div>
							{session.checkpointMeta ? (
								<div className="grid gap-2 py-3.5 sm:grid-cols-[11rem_minmax(0,1fr)]">
									<dt className="text-muted-foreground">Checkpoint policy</dt>
									<dd className="text-foreground">
										Independent assessment (hints disabled during attempt) ·{" "}
										<span className="font-mono">
											{session.checkpointMeta.attemptsUsedThisWeek}/
											{session.checkpointMeta.maxAttemptsPerWeek}
										</span>{" "}
										weekly attempts used
									</dd>
								</div>
							) : null}
						</dl>

						{session.attemptHistory.length > 0 ? (
							<div className="flex flex-col gap-2 text-xs text-muted-foreground">
								<p className="font-mono tracking-wider uppercase">
									Previous attempt history preserved (
									{session.attemptHistory.length})
								</p>
								<ul className="divide-y border-y">
									{session.attemptHistory.slice(0, 3).map((hist) => (
										<li
											key={hist.id}
											className="flex flex-wrap items-center justify-between gap-2 py-2.5"
										>
											<span className="font-mono text-foreground">
												Attempt #{hist.attemptNumber}
												{hist.isEquivalentRetry ? " · Equivalent retry" : ""}
											</span>
											<span className="font-mono">
												{hist.status === "evaluated"
													? `${hist.score}% · ${hist.isIndependent ? "Independent" : "Assisted"}`
													: "Saved draft"}
											</span>
										</li>
									))}
								</ul>
							</div>
						) : null}
					</section>
				) : null}

				{/* STAGE B: DISCOVER THE CONCEPT */}
				{stage === "discover" && mission.content.discoverStage ? (
					<section
						aria-labelledby="discover-heading"
						className="flex flex-col gap-7"
					>
						<div className="flex flex-col gap-2">
							<span className="font-mono text-xs tracking-[0.14em] text-primary uppercase">
								Discover · {mission.conceptName}
							</span>
							<h1
								id="discover-heading"
								className="text-2xl font-semibold text-foreground"
							>
								{mission.title}
							</h1>
						</div>

						<p className="text-base/relaxed text-foreground">
							{mission.content.discoverStage.definition}
						</p>

						<div className="flex flex-col gap-3">
							<h2 className="font-mono text-xs font-medium tracking-[0.12em] text-muted-foreground uppercase">
								Key principles
							</h2>
							<ul className="flex flex-col gap-2.5 text-[15px]/relaxed text-foreground">
								{mission.content.discoverStage.keyPrinciples.map(
									(principle) => (
										<li key={principle} className="flex items-start gap-2.5">
											<CheckCircle2Icon
												className="mt-1 size-4 shrink-0 text-primary"
												aria-hidden="true"
											/>
											<span>{principle}</span>
										</li>
									),
								)}
							</ul>
						</div>

						{mission.content.discoverStage.codeExample ? (
							<div className="flex flex-col gap-2">
								<h2 className="font-mono text-xs font-medium tracking-[0.12em] text-muted-foreground uppercase">
									Technical example
								</h2>
								<CodeBlock
									snippet={mission.content.discoverStage.codeExample}
								/>
							</div>
						) : null}

						{mission.content.discoverStage.diagram ? (
							<div className="flex flex-col gap-3 border bg-surface p-5">
								<p className="font-mono text-xs font-medium tracking-[0.12em] text-primary uppercase">
									{mission.content.discoverStage.diagram.title}
								</p>
								<ol className="grid gap-3 sm:grid-cols-3">
									{mission.content.discoverStage.diagram.steps.map(
										(step, i) => (
											<li
												key={step.label}
												className="flex flex-col gap-1 border bg-background p-3.5"
											>
												<span className="font-mono text-[11px] font-semibold text-primary">
													0{i + 1} · {step.label}
												</span>
												<span className="text-xs/relaxed text-muted-foreground">
													{step.detail}
												</span>
											</li>
										),
									)}
								</ol>
							</div>
						) : null}

						{mission.content.discoverStage.terminology.length > 0 ? (
							<div className="flex flex-col gap-2">
								<h2 className="font-mono text-xs font-medium tracking-[0.12em] text-muted-foreground uppercase">
									Important terminology
								</h2>
								<dl className="divide-y border-y text-sm/relaxed">
									{mission.content.discoverStage.terminology.map((item) => (
										<div
											key={item.term}
											className="grid gap-1.5 py-3 sm:grid-cols-[12rem_minmax(0,1fr)]"
										>
											<dt className="font-mono font-medium text-foreground">
												{item.term}
											</dt>
											<dd className="text-muted-foreground">{item.meaning}</dd>
										</div>
									))}
								</dl>
							</div>
						) : null}

						{mission.content.discoverStage.commonMisconceptions.length > 0 ? (
							<div className="border-l-2 border-highlight-strong bg-surface px-5 py-4">
								<h2 className="font-mono text-xs font-medium tracking-[0.12em] text-highlight-strong uppercase">
									Common misconceptions
								</h2>
								<ul className="mt-2 flex flex-col gap-1.5 text-sm/relaxed text-foreground">
									{mission.content.discoverStage.commonMisconceptions.map(
										(item) => (
											<li key={item}>· {item}</li>
										),
									)}
								</ul>
							</div>
						) : null}

						{mission.content.discoverStage.interviewAngle ? (
							<div className="flex flex-col gap-1.5 border-t pt-5">
								<h2 className="font-mono text-xs font-medium tracking-[0.12em] text-muted-foreground uppercase">
									Interview perspective
								</h2>
								<p className="text-sm/relaxed text-foreground">
									{mission.content.discoverStage.interviewAngle}
								</p>
							</div>
						) : null}

						{mission.content.discoverStage.recommendedResources.length > 0 ? (
							<div className="flex flex-col gap-2 border-t pt-5">
								<h2 className="font-mono text-xs font-medium tracking-[0.12em] text-muted-foreground uppercase">
									Reference documentation
								</h2>
								<ul className="flex flex-col gap-1.5 text-sm">
									{mission.content.discoverStage.recommendedResources.map(
										(res) => (
											<li key={res.url}>
												<a
													href={res.url}
													target="_blank"
													rel="noreferrer"
													className="inline-flex items-center gap-1.5 font-medium text-primary underline-offset-4 hover:underline"
												>
													<BookOpenIcon
														className="size-3.5"
														aria-hidden="true"
													/>
													<span>{res.title}</span>
													<ExternalLinkIcon
														className="size-3"
														aria-hidden="true"
													/>
												</a>
											</li>
										),
									)}
								</ul>
							</div>
						) : null}
					</section>
				) : null}

				{/* STAGE C: INTERACTIVE CHALLENGE */}
				{stage === "challenge" && currentChallenge ? (
					<div className="flex flex-col gap-6">
						{attempt && !attempt.isIndependent ? (
							<div
								role="status"
								className="flex items-center justify-between gap-3 border border-warning/40 bg-surface px-4 py-2.5 text-xs text-foreground"
							>
								<span>
									Assisted attempt active — feedback will be saved, excluded
									from Mastery until an independent retry.
								</span>
							</div>
						) : (
							<div className="flex items-center justify-between gap-3 border-b pb-3 text-xs text-muted-foreground">
								<span className="inline-flex items-center gap-1.5 font-medium text-foreground">
									<ShieldCheckIcon
										className="size-3.5 text-success"
										aria-hidden="true"
									/>
									Independent attempt (eligible for Mastery evidence)
								</span>
								<span className="font-mono">
									{answeredCount}/{challenges.length} answered
									{saveDraft.isPending ? " · Saving…" : ""}
								</span>
							</div>
						)}

						{challenges.length > 1 ? (
							<div
								role="tablist"
								aria-label="Mission challenges"
								className="flex flex-wrap gap-2"
							>
								{challenges.map((ch, idx) => {
									const hasAns = Boolean(
										responses[ch.id]?.optionId ||
											responses[ch.id]?.text?.trim(),
									);
									return (
										<button
											key={ch.id}
											type="button"
											role="tab"
											aria-selected={idx === challengeIndex}
											onClick={() => setChallengeIndex(idx)}
											className={cn(
												"border px-3 py-1.5 font-mono text-xs transition-colors",
												idx === challengeIndex
													? "border-primary bg-primary text-primary-foreground"
													: hasAns
														? "border-primary/40 bg-secondary text-primary"
														: "border-border text-muted-foreground hover:text-foreground",
											)}
										>
											Challenge {idx + 1}
											{hasAns ? " ✓" : ""}
										</button>
									);
								})}
							</div>
						) : null}

						<ChallengeRunner
							key={`${attempt?.id ?? "draft"}-${currentChallenge.id}`}
							challenge={currentChallenge}
							index={challengeIndex}
							total={challenges.length}
							skillName={mission.skillName}
							chapterTitle={mission.chapterTitle}
							response={responses[currentChallenge.id]}
							onChange={handleResponseChange}
							useRetryVariant={Boolean(attempt?.isEquivalentRetry)}
							hintRevealed={revealedHints.has(currentChallenge.id)}
							workedExampleRevealed={revealedExamples.has(currentChallenge.id)}
							disabled={isReadOnlyEvaluated || !session.canStartOrEdit}
						/>

						<FormErrorAlert title="Unable to submit" message={submitError} />
					</div>
				) : null}

				{/* STAGE D: IMMEDIATE FEEDBACK */}
				{stage === "feedback" && attempt?.aiEvaluation ? (
					<MissionFeedbackView
						attempt={attempt}
						feedback={attempt.aiEvaluation}
					/>
				) : null}

				{/* STAGE E: PROGRESS & CONTINUATION */}
				{stage === "summary" && attempt ? (
					<MissionSummaryView
						session={session}
						attempt={attempt}
						onReviewConcept={() => setStage("discover")}
						onRetryChallenge={handleEquivalentRetry}
						isRetrying={startAttempt.isPending}
					/>
				) : null}
			</main>

			{/* Shared sticky footer with Back, persistent Need Help?, and Primary action */}
			<footer className="sticky bottom-0 z-20 border-t bg-background">
				<div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
					<Button
						type="button"
						variant="ghost"
						size="xl"
						className="px-3 font-medium"
						disabled={stage === "brief"}
						onClick={handleBack}
					>
						<ArrowLeftIcon data-icon="inline-start" />
						<span className="hidden sm:inline">Back</span>
					</Button>

					<NeedHelpSheet
						mission={mission}
						attempt={attempt}
						currentChallenge={currentChallenge}
						canUseActions={session.canStartOrEdit}
						isRecording={recordAssistance.isPending || startAttempt.isPending}
						onAssistance={handleAssistance}
						onEquivalentRetry={handleEquivalentRetry}
						onSaveAndExit={handleSaveAndExit}
					/>

					<div>
						{stage === "brief" ? (
							<Button
								type="button"
								size="xl"
								disabled={startAttempt.isPending}
								onClick={handleBeginMission}
							>
								{startAttempt.isPending ? (
									<Loader2Icon className="animate-spin" aria-hidden="true" />
								) : null}
								{attempt?.status === "in_progress"
									? "Resume Mission"
									: mission.missionType === "chapter_checkpoint"
										? "Begin Checkpoint"
										: "Begin Mission"}
								<ArrowRightIcon data-icon="inline-end" />
							</Button>
						) : stage === "discover" ? (
							<Button
								type="button"
								size="xl"
								disabled={!session.canStartOrEdit && !attempt?.aiEvaluation}
								onClick={() => {
									if (attempt?.status === "evaluated") {
										setStage("feedback");
										return;
									}
									if (attempt) {
										setStage("challenge");
										persistStage(attempt, "challenge");
									} else {
										handleBeginMission();
									}
								}}
							>
								{attempt?.status === "evaluated"
									? "Back to Feedback"
									: "Continue to Challenge"}
								<ArrowRightIcon data-icon="inline-end" />
							</Button>
						) : stage === "challenge" ? (
							challengeIndex < challenges.length - 1 ? (
								<Button
									type="button"
									size="xl"
									onClick={() => setChallengeIndex((i) => i + 1)}
								>
									Next Challenge
									<ArrowRightIcon data-icon="inline-end" />
								</Button>
							) : (
								<Button
									type="button"
									size="xl"
									disabled={
										submitAttempt.isPending ||
										isReadOnlyEvaluated ||
										!session.canStartOrEdit
									}
									onClick={handleSubmit}
								>
									{submitAttempt.isPending ? (
										<Loader2Icon className="animate-spin" aria-hidden="true" />
									) : null}
									{submitAttempt.isPending ? "Evaluating…" : "Submit Response"}
								</Button>
							)
						) : stage === "feedback" ? (
							<Button
								type="button"
								size="xl"
								onClick={() => setStage("summary")}
							>
								Save Progress &amp; Continue
								<ArrowRightIcon data-icon="inline-end" />
							</Button>
						) : (
							<Button asChild size="xl">
								<AppLink href={LEARNER_ROUTES.careerQuest}>
									Career Quest
									<ArrowRightIcon data-icon="inline-end" />
								</AppLink>
							</Button>
						)}
					</div>
				</div>
			</footer>
		</div>
	);
}
