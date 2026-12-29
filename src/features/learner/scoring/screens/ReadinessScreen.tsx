"use client";

import {
	ArrowRightIcon,
	CheckCircle2Icon,
	CircleIcon,
	FileSpreadsheetIcon,
	InfoIcon,
	ShieldCheckIcon,
} from "lucide-react";
import dynamic from "next/dynamic";
import AppLink from "@/components/shared/AppLink";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import WorkspacePageHeader from "@/components/shells/components/WorkspacePageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { LEARNER_ROUTES } from "@/config/routes";
import { ExpiredPassBanner } from "@/features/learner/career-quest/components/QuestAccessGate";
import ReadinessGauge from "@/features/learner/scoring/components/ReadinessGauge";
import { useReadinessSummary } from "@/features/learner/scoring/hooks/use-scoring";
import { useLearnerJourney } from "@/features/learner/shared/hooks/use-learner-queries";

const ReadinessHistoryChart = dynamic(
	() => import("@/features/learner/scoring/components/ReadinessHistoryChart"),
	{
		ssr: false,
		loading: () => <Skeleton className="h-64 w-full" />,
	},
);

const mentorLevelLabels = {
	developing: "Developing",
	proficient: "Proficient",
	job_ready: "Job-ready",
} as const;

export default function ReadinessView() {
	const journey = useLearnerJourney();
	const enrollmentId =
		journey.data?.enrollment?.id ?? journey.data?.enrollmentId ?? null;
	const hasEnrollment = Boolean(enrollmentId);
	const readinessQuery = useReadinessSummary(enrollmentId, 30, hasEnrollment);

	if (journey.isPending || (hasEnrollment && readinessQuery.isPending)) {
		return <LoadingState label="Loading Readiness Score" />;
	}
	if (journey.isError || readinessQuery.isError) {
		return (
			<ErrorState
				onRetry={() =>
					journey.isError ? journey.refetch() : readinessQuery.refetch()
				}
			/>
		);
	}

	if (!journey.data?.enrollment) {
		return (
			<div className="flex max-w-xl flex-col gap-5 py-4">
				<WorkspacePageHeader
					eyebrow="My Progress"
					title="Readiness Score"
					description="Select a Career Track and complete your Skill Test to begin building verified Readiness Score evidence."
				/>
				<Button asChild size="xl" className="w-fit">
					<AppLink href={LEARNER_ROUTES.onboardingTrack}>
						Select Career Track
						<ArrowRightIcon data-icon="inline-end" />
					</AppLink>
				</Button>
			</div>
		);
	}

	const data = readinessQuery.data;
	if (!data) return null;

	const {
		config,
		scores,
		mastery,
		consistency,
		peer,
		mentor,
		gates,
		passState,
	} = data;
	const masteryInternalPct = Math.round(config.practiceInternal.mastery * 100);
	const consistencyInternalPct = Math.round(
		config.practiceInternal.consistency * 100,
	);
	const mockGate = gates.mockInterviewGate;

	const trackName = journey.data?.careerTrack?.title ?? "Career Track";

	return (
		<div className="flex flex-col gap-10">
			<WorkspacePageHeader
				eyebrow={`Readiness Analytics · ${trackName} · Config v${config.version}`}
				title={
					scores.isCompleteReadinessScore
						? "Readiness Score"
						: "Pre-Mentor Readiness Score"
				}
				description={`Active scoring configuration: ${config.label}. Raw component scores (0–100) are weighted separately from Readiness points.`}
				actions={
					<div className="flex flex-wrap gap-2.5">
						<Button asChild variant="outline" size="lg">
							<AppLink href={LEARNER_ROUTES.readinessLedger}>
								<FileSpreadsheetIcon data-icon="inline-start" />
								Score Ledger
							</AppLink>
						</Button>
						<Button asChild variant="outline" size="lg">
							<AppLink href={LEARNER_ROUTES.skillMap}>
								My Skill Progress
							</AppLink>
						</Button>
					</div>
				}
			/>

			{passState.isPassExpired ? (
				<ExpiredPassBanner
					passExpiresAt={passState.passExpiresAt}
					contextNote="Your historical Readiness Score and My Skill Progress are preserved, and preparation-related freshness/consistency decay is suspended while your pass is expired."
				/>
			) : null}

			{/* Dominant Score Panel + Component Breakdown */}
			<div className="grid gap-10 border-y py-8 lg:grid-cols-12 lg:items-center">
				<div className="flex flex-col items-center gap-4 lg:col-span-5 lg:border-r lg:pr-8">
					{scores.isCompleteReadinessScore && scores.readinessScore !== null ? (
						<ReadinessGauge
							value={scores.readinessScore}
							max={scores.readinessMaxPoints}
							label="Finalized Readiness Score"
							threshold={gates.verifiedJobsGate.applicableThreshold}
							subtitle={`Pre-Mentor ${scores.preMentorScore.toFixed(2)}/${scores.preMentorMaxPoints} + Mentor ${(scores.mentorPoints ?? 0).toFixed(2)}/${scores.mentorMaxPoints}`}
						/>
					) : (
						<ReadinessGauge
							value={scores.preMentorScore}
							max={scores.preMentorMaxPoints}
							label="Pre-Mentor Score"
							threshold={mockGate.requiredPreMentorScore}
							subtitle={`Mentor component (${scores.mentorMaxPoints} pts) is pending until ${mentor.requiredInterviewsCount} qualifying Professional Mock Interviews are completed.`}
						/>
					)}

					<div className="flex flex-wrap justify-center gap-2 font-mono text-[11px]">
						<Badge variant="outline" className="font-normal">
							Practice {config.practiceWeight}
						</Badge>
						<Badge variant="outline" className="font-normal">
							Peer {config.peerWeight}
						</Badge>
						<Badge variant="outline" className="font-normal">
							Mentor {config.mentorWeight}
						</Badge>
					</div>
				</div>

				{/* Readable Component Breakdown */}
				<div className="flex flex-col gap-5 lg:col-span-7">
					<div className="flex items-baseline justify-between gap-2">
						<h2 className="text-base font-semibold text-foreground">
							Score Breakdown
						</h2>
						<span className="font-mono text-xs text-muted-foreground">
							Raw score (0–100) vs Weighted points
						</span>
					</div>

					<dl className="divide-y border-y text-sm">
						{/* Practice Points */}
						<div className="flex flex-col gap-3 py-4">
							<div className="flex items-baseline justify-between gap-4">
								<dt className="font-semibold text-foreground">
									Career Quest — Practice Points
								</dt>
								<dd className="font-mono font-semibold text-foreground">
									{scores.practicePoints.toFixed(2)} /{" "}
									{scores.practiceMaxPoints} pts
								</dd>
							</div>
							<Progress
								value={
									scores.practiceMaxPoints > 0
										? (scores.practicePoints / scores.practiceMaxPoints) * 100
										: 0
								}
								aria-label="Practice points progress"
								className="h-1.5"
							/>
							<div className="grid gap-3 pt-1 text-xs sm:grid-cols-2">
								<div className="border-l-2 border-primary bg-surface px-3 py-2">
									<p className="text-muted-foreground">
										Mastery ({masteryInternalPct}% internal weight)
									</p>
									<p className="mt-0.5 font-mono text-sm font-semibold text-foreground">
										{mastery.assessedSkillsCount > 0
											? `${mastery.overallMastery.toFixed(1)} / 100`
											: "Not yet assessed"}
									</p>
									<p className="mt-0.5 text-[11px] text-muted-foreground">
										Best {config.masteryBestOfLast.best} of last{" "}
										{config.masteryBestOfLast.last} eligible independent
										assessments
									</p>
								</div>
								<div className="border-l-2 border-border bg-surface px-3 py-2">
									<p className="text-muted-foreground">
										Consistency ({consistencyInternalPct}% internal weight)
									</p>
									<p className="mt-0.5 font-mono text-sm font-semibold text-foreground">
										{consistency.consistencyScore.toFixed(1)} / 100
									</p>
									<p className="mt-0.5 text-[11px] text-muted-foreground">
										Rolling {consistency.windowDays}-day weighted schedule (
										{consistency.excludedDaysCount} rest/pause day
										{consistency.excludedDaysCount === 1 ? "" : "s"} excluded)
									</p>
								</div>
							</div>
						</div>

						{/* Peer Component */}
						<div className="flex flex-wrap items-center justify-between gap-3 py-4">
							<div>
								<dt className="font-medium text-foreground">
									Peer-to-Peer Mock Interviews
								</dt>
								<p className="text-xs text-muted-foreground">
									{config.peerWeight === 0
										? "Weighted at 0 points under the active Pre-Peer configuration (60 / 0 / 40)."
										: peer.totalCompletedPeerInterviewsCount > 0
											? `${peer.totalCompletedPeerInterviewsCount} verified peer scorecard(s) · Composite ${peer.compositeScore.toFixed(1)}/100`
											: "No verified peer scorecards yet. Join a Peer Mock Interview to build peer evidence."}
								</p>
							</div>
							<dd className="font-mono font-medium text-foreground">
								{config.peerWeight === 0
									? "0 / 0 pts"
									: `${scores.peerPoints.toFixed(2)} / ${scores.peerMaxPoints} pts`}
							</dd>
						</div>

						{/* Mentor Component */}
						<div className="flex flex-wrap items-center justify-between gap-3 py-4">
							<div>
								<dt className="font-medium text-foreground">
									Professional Mentor Assessment
								</dt>
								<p className="text-xs text-muted-foreground">
									{mentor.status === "final" && mentor.mentorScore !== null
										? `Finalized across ${mentor.qualifyingInterviewsCount} qualifying interviews · Raw Mentor Score ${mentor.mentorScore.toFixed(1)}/100${mentor.assessmentLevel ? ` (${mentorLevelLabels[mentor.assessmentLevel]})` : ""}`
										: `Pending (${mentor.qualifyingInterviewsCount}/${mentor.requiredInterviewsCount} qualifying Professional Mock Interviews completed).`}
								</p>
							</div>
							<dd className="font-mono font-medium text-foreground">
								{mentor.status === "final" && scores.mentorPoints !== null
									? `${scores.mentorPoints.toFixed(2)} / ${scores.mentorMaxPoints} pts`
									: `Pending / ${scores.mentorMaxPoints} pts`}
							</dd>
						</div>
					</dl>

					<p className="flex items-start gap-2 text-xs/relaxed text-muted-foreground">
						<InfoIcon
							className="mt-0.5 size-3.5 shrink-0 text-primary"
							aria-hidden="true"
						/>
						XP ({data.xpAndEngagement.xpTotal} XP), Streak (
						{data.xpAndEngagement.currentStreak}d), and Sprint completion
						percentage are engagement metrics and are never counted as
						professional Readiness points.
					</p>
				</div>
			</div>

			{/* Historical Trend (Recharts) */}
			<section aria-label="Score history chart" className="flex flex-col gap-4">
				<ReadinessHistoryChart
					history={data.dailyHistory}
					isCompleteReadiness={scores.isCompleteReadinessScore}
					mockThreshold={mockGate.requiredPreMentorScore}
				/>
			</section>

			{/* Professional Mock Interview Eligibility Summary */}
			<section
				aria-labelledby="eligibility-heading"
				className="flex flex-col gap-5 border-l-2 border-primary bg-surface p-6"
			>
				<div className="flex flex-wrap items-start justify-between gap-3">
					<div>
						<span className="font-mono text-xs tracking-[0.12em] text-primary uppercase">
							Eligibility Gate · Config v{config.unlockThresholds.configVersion}
						</span>
						<h2
							id="eligibility-heading"
							className="mt-1 text-lg font-semibold text-foreground"
						>
							Professional Mock Interview Eligibility
						</h2>
						<p className="mt-1 max-w-2xl text-sm/relaxed text-muted-foreground">
							Evaluated from underlying unrounded scores (
							<span className="font-mono">
								{mockGate.preMentorScoreUnrounded.toFixed(4)}
							</span>
							) against the active threshold.
						</p>
					</div>

					<span className="inline-flex items-center gap-1.5 border bg-background px-3 py-1.5 font-mono text-xs font-medium text-foreground">
						<ShieldCheckIcon
							className={
								mockGate.unlocked
									? "size-4 text-success"
									: "size-4 text-muted-foreground"
							}
							aria-hidden="true"
						/>
						{mockGate.unlocked
							? "Eligibility satisfied"
							: "Requirements in progress"}
					</span>
				</div>

				<ul className="divide-y border-y bg-background">
					<li className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
						<span className="inline-flex items-center gap-2.5">
							{mockGate.scoreThresholdMet ? (
								<CheckCircle2Icon
									className="size-4 shrink-0 text-success"
									aria-label="Met"
								/>
							) : (
								<CircleIcon
									className="size-4 shrink-0 text-muted-foreground"
									aria-label="Not yet met"
								/>
							)}
							<span>
								Pre-Mentor Score at least{" "}
								<strong className="font-mono">
									{mockGate.requiredPreMentorScore}/{scores.preMentorMaxPoints}
								</strong>
							</span>
						</span>
						<span className="font-mono text-xs text-muted-foreground">
							{scores.preMentorScore.toFixed(2)} / {scores.preMentorMaxPoints}
						</span>
					</li>

					<li className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
						<span className="inline-flex items-center gap-2.5">
							{mockGate.checkpointsMet ? (
								<CheckCircle2Icon
									className="size-4 shrink-0 text-success"
									aria-label="Met"
								/>
							) : (
								<CircleIcon
									className="size-4 shrink-0 text-muted-foreground"
									aria-label="Not yet met"
								/>
							)}
							<span>All required Chapter Checkpoints passed independently</span>
						</span>
						<span className="font-mono text-xs text-muted-foreground">
							{mockGate.requiredCheckpointsPassed} /{" "}
							{mockGate.requiredCheckpointsTotal} passed
						</span>
					</li>

					<li className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
						<span className="inline-flex items-center gap-2.5">
							{mockGate.hasActivePaidPass ? (
								<CheckCircle2Icon
									className="size-4 shrink-0 text-success"
									aria-label="Met"
								/>
							) : (
								<CircleIcon
									className="size-4 shrink-0 text-muted-foreground"
									aria-label="Not yet met"
								/>
							)}
							<span>Active 3-Month Pass preparation access</span>
						</span>
						<span className="font-mono text-xs text-muted-foreground">
							{mockGate.hasActivePaidPass ? "Active" : "Inactive"}
						</span>
					</li>
				</ul>

				{/* Eligibility status + direct navigation to Professional Mock Interviews or Checkpoints */}
				<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
					<p className="text-xs/relaxed text-muted-foreground">
						<strong className="font-medium text-foreground">
							Interview availability:
						</strong>{" "}
						{mockGate.moduleAvailabilityNote}
					</p>
					{mockGate.unlocked ? (
						<Button asChild size="sm" className="w-fit shrink-0">
							<AppLink href={LEARNER_ROUTES.proInterviews}>
								Book Professional Mock Interview
								<ArrowRightIcon data-icon="inline-end" />
							</AppLink>
						</Button>
					) : !mockGate.checkpointsMet ? (
						<Button
							asChild
							variant="outline"
							size="sm"
							className="w-fit shrink-0"
						>
							<AppLink href={LEARNER_ROUTES.careerQuest}>
								Continue Checkpoints
								<ArrowRightIcon data-icon="inline-end" />
							</AppLink>
						</Button>
					) : null}
				</div>
			</section>
		</div>
	);
}
