import {
	CheckIcon,
	ChevronRightIcon,
	FlameIcon,
	GaugeIcon,
	InfoIcon,
	LayersIcon,
} from "lucide-react";
import type { LearnerJourney } from "@/api/contracts/learner/learner";
import AppLink from "@/components/shared/AppLink";
import { LEARNER_ROUTES } from "@/config/routes";
import TrackIcon from "@/features/career-tracks/components/TrackIcon";
import { cn } from "@/lib/utils";

const WEEK_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

function getReadinessGaugeState(
	journey: LearnerJourney,
	skillTestAverage?: number | null,
) {
	const progress = journey.progress;
	if (
		progress?.readinessScore !== null &&
		progress?.readinessScore !== undefined
	) {
		const pct = Math.min(100, Math.max(0, Math.round(progress.readinessScore)));
		return {
			percent: pct,
			display: `${pct}%`,
			statusLabel: pct >= 80 ? "Job Ready" : "On Track",
			statusTone: "success" as const,
			caption:
				"Finalized with qualifying Professional Mock Interview evidence.",
		};
	}

	if (progress?.preMentorScore) {
		const rawValue = progress.preMentorScore.value;
		const pct = Math.min(
			100,
			Math.max(0, Math.round((rawValue / progress.preMentorScore.max) * 100)),
		);
		return {
			percent: pct,
			display: `${rawValue.toFixed(0)}/${progress.preMentorScore.max}`,
			statusLabel: pct >= 70 ? "On Track" : "Building",
			statusTone: pct >= 70 ? ("success" as const) : ("primary" as const),
			caption:
				"Pre-Mentor Score from independent practice. Keep practicing to reach 80%+.",
		};
	}

	if (skillTestAverage !== null && skillTestAverage !== undefined) {
		const pct = Math.min(100, Math.max(0, Math.round(skillTestAverage)));
		return {
			percent: pct,
			display: `${pct}%`,
			statusLabel: "Baseline Estimate",
			statusTone: "primary" as const,
			caption:
				"Initial Skill Test estimate only. Activate your 3-Month Pass to build verified evidence.",
		};
	}

	return {
		percent: 0,
		display: "—",
		statusLabel: "Not Assessed",
		statusTone: "neutral" as const,
		caption:
			"Complete your free Skill Test to establish your baseline and start tracking readiness.",
	};
}

/** Right-side dashboard insights rail: Job Readiness Score gauge, Career Track, and Study Streak. */
export default function DashboardRightRail({
	journey,
	skillTestAverage,
}: {
	journey: LearnerJourney;
	skillTestAverage?: number | null;
}) {
	const gauge = getReadinessGaugeState(journey, skillTestAverage);
	const track = journey.careerTrack;
	const progress = journey.progress;
	const streakDays = progress?.currentStreakDays ?? 0;
	const activeCount = Math.min(
		7,
		Math.max(0, progress?.activeDaysCount ?? streakDays),
	);

	// Semi-circle SVG arc math (radius 74, center 90, 90)
	const radius = 74;
	const circumference = Math.PI * radius;
	const dashOffset = circumference * (1 - gauge.percent / 100);

	const trackHref = track
		? LEARNER_ROUTES.careerTrack
		: LEARNER_ROUTES.onboardingTrack;
	const planBadge = journey.subscription?.hasActivePaidPass
		? "Active"
		: journey.subscription?.isPassExpired
			? "Expired"
			: track
				? "Free"
				: "Setup";

	return (
		<aside aria-label="Progress summary" className="flex flex-col gap-5">
			{/* 1. Job Readiness Score Gauge Card */}
			<section
				aria-labelledby="rail-readiness-title"
				className="flex flex-col gap-4 border border-border bg-background p-5"
			>
				<div className="flex items-center justify-between gap-2">
					<h2
						id="rail-readiness-title"
						className="flex items-center gap-2 text-sm font-semibold text-foreground"
					>
						<GaugeIcon className="size-4 text-primary" aria-hidden="true" />
						Job Readiness Score
					</h2>
					<AppLink
						href={LEARNER_ROUTES.readiness}
						aria-label="View Readiness Score breakdown"
						className="text-muted-foreground transition-colors hover:text-primary"
					>
						<InfoIcon className="size-4" aria-hidden="true" />
					</AppLink>
				</div>

				<div className="relative mx-auto flex w-full max-w-[200px] flex-col items-center pt-1">
					<svg
						viewBox="0 0 180 104"
						className="w-full overflow-visible"
						role="img"
						aria-label={`Job Readiness Score: ${gauge.display} (${gauge.statusLabel})`}
					>
						<defs>
							<linearGradient
								id="lyra-readiness-arc"
								x1="0%"
								y1="100%"
								x2="100%"
								y2="0%"
							>
								<stop offset="0%" stopColor="var(--primary)" />
								<stop offset="100%" stopColor="var(--highlight)" />
							</linearGradient>
						</defs>
						{/* Background track */}
						<path
							d="M 16 90 A 74 74 0 0 1 164 90"
							fill="none"
							stroke="var(--muted)"
							strokeWidth="12"
							strokeLinecap="butt"
						/>
						{/* Progress arc */}
						{gauge.percent > 0 ? (
							<path
								d="M 16 90 A 74 74 0 0 1 164 90"
								fill="none"
								stroke="url(#lyra-readiness-arc)"
								strokeWidth="12"
								strokeLinecap="butt"
								strokeDasharray={circumference}
								strokeDashoffset={dashOffset}
							/>
						) : null}
					</svg>
					<div className="-mt-11 flex flex-col items-center gap-1.5 text-center">
						<span className="font-mono text-2xl font-bold tracking-tight text-foreground">
							{gauge.display}
						</span>
						<span
							className={cn(
								"border px-2 py-0.5 font-mono text-[11px] font-medium uppercase tracking-[0.06em]",
								gauge.statusTone === "success"
									? "border-success/30 bg-success/10 text-success"
									: gauge.statusTone === "primary"
										? "border-primary/25 bg-secondary text-primary"
										: "border-border bg-surface text-muted-foreground",
							)}
						>
							{gauge.statusLabel}
						</span>
					</div>
				</div>

				<p className="text-center text-xs/relaxed text-muted-foreground">
					{gauge.caption}
				</p>
			</section>

			{/* 2. Your Career Track Card */}
			<section
				aria-labelledby="rail-track-title"
				className="flex flex-col gap-3.5 border border-border bg-background p-5"
			>
				<h2
					id="rail-track-title"
					className="flex items-center gap-2 text-sm font-semibold text-foreground"
				>
					<LayersIcon className="size-4 text-primary" aria-hidden="true" />
					Your Career Track
				</h2>
				<AppLink
					href={trackHref}
					className="group flex items-center gap-3 border border-border bg-surface p-3.5 transition-colors hover:border-primary/40 hover:bg-secondary/50"
				>
					{track ? (
						<TrackIcon icon={track.icon} size="md" />
					) : (
						<span className="flex size-9 shrink-0 items-center justify-center border border-primary/20 bg-background text-primary">
							<LayersIcon className="size-4" aria-hidden="true" />
						</span>
					)}
					<div className="min-w-0 flex-1">
						<div className="flex items-center gap-2">
							<span className="truncate text-sm font-semibold text-foreground">
								{track ? track.title : "Choose a Career Track"}
							</span>
							<span
								className={cn(
									"shrink-0 border px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase",
									planBadge === "Active"
										? "border-success/30 bg-success/10 text-success"
										: "border-border bg-background text-muted-foreground",
								)}
							>
								{planBadge}
							</span>
						</div>
						<p className="mt-0.5 truncate text-xs text-muted-foreground">
							{track
								? Array.isArray(track.skills) && track.skills.length > 0
									? track.skills.slice(0, 3).join(" · ")
									: track.category
								: "Pick your target technology role"}
						</p>
					</div>
					<ChevronRightIcon
						className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
						aria-hidden="true"
					/>
				</AppLink>
			</section>

			{/* 3. Study Streak Card */}
			<section
				aria-labelledby="rail-streak-title"
				className="flex flex-col gap-4 border border-border bg-background p-5"
			>
				<div className="flex items-start justify-between gap-3">
					<div className="flex flex-col gap-1">
						<h2
							id="rail-streak-title"
							className="flex items-center gap-2 text-sm font-semibold text-foreground"
						>
							<FlameIcon
								className="size-4 text-highlight-strong"
								aria-hidden="true"
							/>
							Study Streak
						</h2>
						<p className="mt-1 font-mono text-2xl font-bold tracking-tight text-foreground">
							{streakDays} {streakDays === 1 ? "day" : "days"}
						</p>
						<p className="text-xs/relaxed text-muted-foreground">
							{streakDays > 0
								? "Keep going! Consistency builds real progress."
								: "Complete daily Sprint tasks to start your streak."}
						</p>
					</div>
					<span
						aria-hidden="true"
						className="flex size-11 shrink-0 items-center justify-center border border-highlight/25 bg-highlight/10 text-highlight-strong"
					>
						<FlameIcon className="size-5" />
					</span>
				</div>

				<ul
					className="grid grid-cols-7 gap-1.5 border-t pt-4"
					aria-label="Weekly study days"
				>
					{WEEK_DAYS.map((day, index) => {
						const active = index < activeCount;
						return (
							<li
								key={day}
								className="flex flex-col items-center gap-1.5 text-center"
							>
								<span
									className={cn(
										"flex size-7 items-center justify-center border",
										active
											? "border-primary bg-primary text-primary-foreground"
											: "border-border bg-surface text-muted-foreground",
									)}
								>
									{active ? (
										<CheckIcon className="size-3.5" aria-hidden="true" />
									) : null}
								</span>
								<span className="font-mono text-[10px] text-muted-foreground">
									{day}
								</span>
							</li>
						);
					})}
				</ul>
			</section>
		</aside>
	);
}
