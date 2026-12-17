"use client";

import {
	ArrowRightIcon,
	AwardIcon,
	CheckCircle2Icon,
	FlameIcon,
	InfoIcon,
	LockIcon,
	MoonIcon,
	PauseCircleIcon,
	ShieldCheckIcon,
	SparklesIcon,
} from "lucide-react";
import type { Achievement } from "@/api/contracts/learner/scoring";
import AppLink from "@/components/shared/AppLink";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import WorkspacePageHeader from "@/components/shells/components/WorkspacePageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { LEARNER_ROUTES } from "@/config/routes";
import { ExpiredPassBanner } from "@/features/learner/career-quest/components/QuestAccessGate";
import { useAchievementsAndRoad } from "@/features/learner/scoring/hooks/use-scoring";
import { useLearnerJourney } from "@/features/learner/shared/hooks/use-learner-queries";
import { formatIsoTimestampInDhaka } from "@/lib/dhaka-date";
import { cn } from "@/lib/utils";

const categoryLabels: Record<Achievement["category"], string> = {
	readiness: "Readiness",
	preparation: "Preparation",
	peer: "Peer Practice",
};

export default function AchievementsView() {
	const journey = useLearnerJourney();
	const hasEnrollment = Boolean(journey.data?.enrollment);
	const achQuery = useAchievementsAndRoad(hasEnrollment);

	if (journey.isPending || (hasEnrollment && achQuery.isPending)) {
		return <LoadingState label="Loading Achievements & Career Road" />;
	}
	if (journey.isError || achQuery.isError) {
		return (
			<ErrorState
				onRetry={() =>
					journey.isError ? journey.refetch() : achQuery.refetch()
				}
			/>
		);
	}

	if (!journey.data?.enrollment) {
		return (
			<div className="flex max-w-xl flex-col gap-5 py-4">
				<WorkspacePageHeader
					eyebrow="My Progress"
					title="Achievements & Career Road"
					description="Select a Career Track and start preparing to unlock Career Road progression milestones and permanent achievements."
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

	const data = achQuery.data;
	if (!data) return null;

	return (
		<div className="flex flex-col gap-10">
			<WorkspacePageHeader
				eyebrow={`Progression · ${data.careerTrackName}`}
				title="Achievements & Career Road"
				description="Track XP progression, sustained preparation streaks, and permanent milestones. XP and achievements stay strictly separate from Readiness Score and professional seniority."
				actions={
					<div className="flex flex-wrap gap-2.5">
						<Button asChild variant="outline" size="lg">
							<AppLink href={LEARNER_ROUTES.readiness}>Readiness Score</AppLink>
						</Button>
						<Button asChild size="lg">
							<AppLink href={LEARNER_ROUTES.careerQuest}>
								Continue Career Quest
								<ArrowRightIcon data-icon="inline-end" />
							</AppLink>
						</Button>
					</div>
				}
			/>

			{data.currentEligibility.isPassExpired ? (
				<ExpiredPassBanner contextNote="Every achievement you legitimately earned stays permanently preserved on your profile, separate from active pass status." />
			) : null}

			{/* XP, Career Road Milestone Track & Streak Strip */}
			<div className="grid gap-10 border-y py-8 lg:grid-cols-12">
				<section
					aria-labelledby="career-road-heading"
					className="flex flex-col gap-6 lg:col-span-8"
				>
					<div className="flex flex-wrap items-end justify-between gap-4">
						<div>
							<p className="font-mono text-xs tracking-[0.12em] text-primary uppercase">
								Career Road · Level {data.currentLevel}
							</p>
							<h2
								id="career-road-heading"
								className="mt-1 text-2xl font-semibold text-foreground"
							>
								{data.currentTitle}
							</h2>
						</div>
						<div className="text-right font-mono">
							<p className="inline-flex items-center gap-1.5 text-2xl font-semibold text-foreground">
								<SparklesIcon
									className="size-4 text-primary"
									aria-hidden="true"
								/>
								{data.xpTotal} XP
							</p>
							<p className="text-xs text-muted-foreground">
								Today: {data.todayXpEarned} / {data.dailyXpCap} daily XP cap
							</p>
						</div>
					</div>

					<div className="flex flex-col gap-2">
						<div className="flex items-baseline justify-between text-xs text-muted-foreground">
							<span>
								{data.nextMilestone
									? `Next milestone: Level ${data.nextMilestone.level} · ${data.nextMilestone.title}`
									: "All Career Road milestones reached"}
							</span>
							<span className="font-mono">
								{data.nextMilestone
									? `${Math.max(0, data.nextMilestone.xpRequired - data.xpTotal)} XP remaining`
									: "100%"}
							</span>
						</div>
						<Progress
							value={data.progressToNextPercent}
							aria-label="Progress toward next Career Road milestone"
							className="h-1.5"
						/>
					</div>

					{/* Restrained horizontal/vertical milestone track */}
					<ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
						{data.milestones.map((m) => (
							<li
								key={m.id}
								className={cn(
									"flex flex-col gap-1.5 border p-3.5",
									m.isCurrent
										? "border-primary bg-secondary/40"
										: m.reached
											? "border-border bg-surface"
											: "border-dashed border-border bg-background",
								)}
							>
								<div className="flex items-center justify-between gap-2 font-mono text-[11px]">
									<span
										className={
											m.reached
												? "font-semibold text-primary"
												: "text-muted-foreground"
										}
									>
										LVL 0{m.level}
									</span>
									<span className="text-muted-foreground">
										{m.xpRequired} XP
									</span>
								</div>
								<p className="text-sm font-semibold text-foreground">
									{m.title}
								</p>
								<p className="text-xs text-muted-foreground">
									{m.rewardLabel} · {m.rewardDetail}
								</p>
							</li>
						))}
					</ol>

					<p className="flex items-start gap-2 text-xs/relaxed text-muted-foreground">
						<InfoIcon
							className="mt-0.5 size-3.5 shrink-0 text-primary"
							aria-hidden="true"
						/>
						XP-based Career Road titles reflect preparation engagement only—not
						verified professional seniority. Repeatable missions are capped at{" "}
						10 XP per repeat and {data.dailyXpCap} XP per day.
					</p>
				</section>

				{/* Compact Streak & Weekly Activity Panel */}
				<section
					aria-labelledby="streak-heading"
					className="flex flex-col justify-between gap-6 border-t pt-6 lg:col-span-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8"
				>
					<div className="flex flex-col gap-4">
						<div className="flex items-center justify-between">
							<h2
								id="streak-heading"
								className="text-base font-semibold text-foreground"
							>
								Preparation Streak
							</h2>
							<FlameIcon
								className="size-4 text-highlight-strong"
								aria-hidden="true"
							/>
						</div>

						<dl className="grid grid-cols-2 gap-4 border-y py-4">
							<div>
								<dt className="text-xs text-muted-foreground">Current</dt>
								<dd className="mt-0.5 font-mono text-2xl font-semibold text-foreground">
									{data.streak.currentStreak}d
								</dd>
							</div>
							<div>
								<dt className="text-xs text-muted-foreground">Longest</dt>
								<dd className="mt-0.5 font-mono text-2xl font-semibold text-foreground">
									{data.streak.longestStreak}d
								</dd>
							</div>
						</dl>

						{/* Compact 7-day activity visualization */}
						<div className="flex flex-col gap-2">
							<p className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
								Last 7 days (Asia/Dhaka)
							</p>
							<ul className="grid grid-cols-7 gap-1.5">
								{data.streak.weeklyActivity.map((day) => (
									<li
										key={day.calendarDate}
										className="flex flex-col items-center gap-1"
									>
										<span
											title={`${day.calendarDate}: ${day.status}`}
											className={cn(
												"flex size-8 items-center justify-center border font-mono text-[10px]",
												day.status === "active"
													? "border-primary bg-primary text-primary-foreground"
													: day.status === "paused"
														? "border-primary/40 bg-secondary text-primary"
														: day.status === "rest"
															? "border-border bg-surface text-muted-foreground"
															: "border-dashed border-border bg-background text-muted-foreground",
											)}
										>
											{day.status === "active" ? (
												<CheckCircle2Icon
													className="size-3.5"
													aria-label="Active"
												/>
											) : day.status === "paused" ? (
												<PauseCircleIcon
													className="size-3.5"
													aria-label="Paused"
												/>
											) : day.status === "rest" ? (
												<MoonIcon className="size-3" aria-label="Rest" />
											) : (
												"—"
											)}
										</span>
										<span className="font-mono text-[10px] text-muted-foreground">
											{day.dayLabel}
										</span>
									</li>
								))}
							</ul>
						</div>
					</div>

					<p className="border-t pt-4 text-xs/relaxed text-muted-foreground">
						Rest days and approved pauses protect your streak without requiring
						study activity. Your separate rolling{" "}
						<strong className="font-medium text-foreground">
							Consistency score ({Math.round(data.streak.consistencyScore)}%)
						</strong>{" "}
						is tracked in Readiness Score.
					</p>
				</section>
			</div>

			{/* Permanent Achievements vs Current Eligibility Separation */}
			<section
				aria-labelledby="achievements-heading"
				className="flex flex-col gap-6"
			>
				<div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
					<div>
						<h2
							id="achievements-heading"
							className="text-lg font-semibold text-foreground"
						>
							Permanent Achievements ({data.earnedAchievements.length} earned)
						</h2>
						<p className="text-sm text-muted-foreground">
							Once legitimately earned, achievements remain on your record
							permanently. Live feature eligibility is evaluated separately.
						</p>
					</div>
					<div className="flex flex-wrap gap-2 font-mono text-[11px]">
						<span className="inline-flex items-center gap-1 border bg-surface px-2.5 py-1 text-foreground">
							<ShieldCheckIcon
								className={
									data.currentEligibility.mockInterviewUnlocked
										? "size-3.5 text-success"
										: "size-3.5 text-muted-foreground"
								}
								aria-hidden="true"
							/>
							Mock Interview Gate:{" "}
							{data.currentEligibility.mockInterviewUnlocked
								? "Eligible"
								: "Locked"}
						</span>
					</div>
				</div>

				{/* Earned */}
				<div className="flex flex-col gap-3">
					<h3 className="font-mono text-xs font-medium tracking-[0.12em] text-primary uppercase">
						Earned Milestones
					</h3>
					{data.earnedAchievements.length > 0 ? (
						<ul className="divide-y border-y">
							{data.earnedAchievements.map((ach) => (
								<li
									key={ach.code}
									className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between"
								>
									<div className="flex items-start gap-3">
										<span className="flex size-9 shrink-0 items-center justify-center border border-primary bg-secondary text-primary">
											<AwardIcon className="size-4" aria-hidden="true" />
										</span>
										<div>
											<div className="flex flex-wrap items-center gap-2">
												<span className="text-sm font-semibold text-foreground">
													{ach.title}
												</span>
												<Badge
													variant="outline"
													className="h-5 px-1.5 font-mono text-[10px] font-normal"
												>
													{categoryLabels[ach.category]}
												</Badge>
												{ach.passportEligible ? (
													<Badge
														variant="secondary"
														className="h-5 px-1.5 font-mono text-[10px]"
													>
														Passport-eligible
													</Badge>
												) : null}
											</div>
											<p className="mt-0.5 text-xs text-muted-foreground">
												{ach.description}
											</p>
										</div>
									</div>
									<span className="pl-12 font-mono text-xs text-muted-foreground sm:pl-0">
										Earned{" "}
										{ach.earnedAt
											? formatIsoTimestampInDhaka(ach.earnedAt)
											: ""}
									</span>
								</li>
							))}
						</ul>
					) : (
						<p className="border-y py-6 text-sm text-muted-foreground">
							No achievements earned yet. Pass your first Chapter Checkpoint or
							accumulate 7 active preparation days to earn your first milestone.
						</p>
					)}
				</div>

				{/* Upcoming */}
				<div className="flex flex-col gap-3">
					<h3 className="font-mono text-xs font-medium tracking-[0.12em] text-muted-foreground uppercase">
						Upcoming Milestones ({data.upcomingAchievements.length})
					</h3>
					<ul className="divide-y border-y">
						{data.upcomingAchievements.map((ach) => (
							<li
								key={ach.code}
								className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between"
							>
								<div className="flex items-start gap-3">
									<span className="flex size-9 shrink-0 items-center justify-center border border-dashed text-muted-foreground">
										<LockIcon className="size-3.5" aria-hidden="true" />
									</span>
									<div>
										<div className="flex flex-wrap items-center gap-2">
											<span className="text-sm font-medium text-foreground">
												{ach.title}
											</span>
											<Badge
												variant="outline"
												className="h-5 px-1.5 font-mono text-[10px] font-normal text-muted-foreground"
											>
												{categoryLabels[ach.category]}
											</Badge>
										</div>
										<p className="mt-0.5 text-xs text-muted-foreground">
											{ach.description}
										</p>
									</div>
								</div>
								<span className="pl-12 font-mono text-xs text-muted-foreground sm:pl-0">
									{ach.progressTarget !== undefined &&
									ach.progressCurrent !== undefined
										? `${Math.min(ach.progressCurrent, ach.progressTarget)} / ${ach.progressTarget}`
										: ach.requirementText}
								</span>
							</li>
						))}
					</ul>
				</div>
			</section>

			{/* Recent XP Activity */}
			{data.recentXpEvents.length > 0 ? (
				<section
					aria-labelledby="xp-log-heading"
					className="flex flex-col gap-3"
				>
					<h2
						id="xp-log-heading"
						className="text-base font-semibold text-foreground"
					>
						Recent XP Activity
					</h2>
					<ul className="divide-y border-y text-xs">
						{data.recentXpEvents.map((ev) => (
							<li
								key={ev.id}
								className="flex flex-wrap items-center justify-between gap-2 py-3"
							>
								<div>
									<p className="font-medium text-foreground">{ev.title}</p>
									<p className="text-muted-foreground">
										{ev.calendarDate}
										{ev.capReason ? ` · ${ev.capReason}` : ""}
									</p>
								</div>
								<span className="font-mono font-semibold text-primary">
									+{ev.awardedXp} XP
								</span>
							</li>
						))}
					</ul>
				</section>
			) : null}
		</div>
	);
}
