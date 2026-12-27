"use client";

import {
	ArrowRightIcon,
	CheckCircle2Icon,
	CompassIcon,
	ShieldCheckIcon,
	SparklesIcon,
	UsersIcon,
} from "lucide-react";
import type { LearnerJourney } from "@/api/contracts/learner/learner";
import AppLink from "@/components/shared/AppLink";
import { LEARNER_ROUTES } from "@/config/routes";
import { formatDhakaDateDayMonthYear } from "@/lib/dhaka-date";

/**
 * Shown in the right column during pre-diagnostic onboarding / Skill Test stages
 * instead of an empty 0/60 Readiness donut or empty Weekly Activity bar chart.
 */
export function PreDiagnosticContextCards({
	journey,
}: {
	journey: LearnerJourney;
}) {
	const track = journey.careerTrack;
	return (
		<>
			<section
				aria-labelledby="readiness-preview-heading"
				className="flex flex-col border border-border bg-card"
			>
				<div className="px-5 pt-5 pb-3 sm:px-6">
					<h2
						id="readiness-preview-heading"
						className="text-base font-bold tracking-[-0.015em] text-foreground sm:text-lg"
					>
						Readiness overview
					</h2>
					<p className="mt-1 text-xs/relaxed text-muted-foreground">
						Your Readiness Score begins after you complete your free baseline
						Skill Test.
					</p>
				</div>

				<ul className="divide-y divide-border/80 border-t border-border/80 px-5 text-sm sm:px-6">
					<li className="flex items-center justify-between gap-3 py-3">
						<span className="inline-flex items-center gap-2.5 font-medium text-foreground">
							<span
								aria-hidden="true"
								className="size-2.5 rounded-full bg-chart-1"
							/>
							Practice &amp; Mastery
						</span>
						<span className="text-xs text-muted-foreground">
							Career Quest + Sprint
						</span>
					</li>
					<li className="flex items-center justify-between gap-3 py-3">
						<span className="inline-flex items-center gap-2.5 font-medium text-foreground">
							<span
								aria-hidden="true"
								className="size-2.5 rounded-full bg-chart-3"
							/>
							Peer Mock Interviews
						</span>
						<span className="text-xs text-muted-foreground">3-Month Pass</span>
					</li>
					<li className="flex items-center justify-between gap-3 py-3">
						<span className="inline-flex items-center gap-2.5 font-medium text-foreground">
							<span
								aria-hidden="true"
								className="size-2.5 rounded-full bg-border"
							/>
							Mentor Verification
						</span>
						<span className="text-xs text-muted-foreground">
							Unlocked by score
						</span>
					</li>
				</ul>

				<div className="border-t border-border/80 px-5 py-3.5 sm:px-6">
					<AppLink
						href={LEARNER_ROUTES.careerTrack}
						className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary underline-offset-4 hover:underline sm:text-[13px]"
					>
						<span>Inspect Career Track</span>
						<ArrowRightIcon className="size-3.5" aria-hidden="true" />
					</AppLink>
				</div>
			</section>

			<section
				aria-labelledby="free-plan-summary-heading"
				className="flex flex-col border border-border bg-card"
			>
				<div className="px-5 pt-5 pb-3 sm:px-6">
					<h2
						id="free-plan-summary-heading"
						className="text-base font-bold tracking-[-0.015em] text-foreground sm:text-lg"
					>
						Included in your Free Plan
					</h2>
					<p className="mt-1 text-xs/relaxed text-muted-foreground">
						{track
							? `Personalized around ${track.title}.`
							: "Pick a Career Track to personalize your baseline assessment."}
					</p>
				</div>

				<ul className="flex flex-col gap-2.5 border-t border-border/80 px-5 py-4 text-xs/relaxed text-muted-foreground sm:px-6">
					<li className="flex items-start gap-2.5">
						<CompassIcon
							className="mt-0.5 size-4 shrink-0 text-primary"
							aria-hidden="true"
						/>
						<span>
							One untimed Skill Test with autosaved answers and pre-submission
							review.
						</span>
					</li>
					<li className="flex items-start gap-2.5">
						<SparklesIcon
							className="mt-0.5 size-4 shrink-0 text-primary"
							aria-hidden="true"
						/>
						<span>
							AI-generated Skill-Gap Report, Initial Skill Map, and ranked
							preparation priorities.
						</span>
					</li>
				</ul>
			</section>
		</>
	);
}

/**
 * Shown below Readiness Overview for `diagnosed` Free-tier learners (no Sprint yet)
 * so we never render an empty 0-bar Weekly Activity chart.
 */
export function DiagnosedSummaryCard({ journey }: { journey: LearnerJourney }) {
	const summary = journey.diagnosticSummary;
	return (
		<section
			aria-labelledby="diagnostic-summary-heading"
			className="flex flex-col border border-border bg-card"
		>
			<div className="px-5 pt-5 pb-3 sm:px-6">
				<h2
					id="diagnostic-summary-heading"
					className="text-base font-bold tracking-[-0.015em] text-foreground sm:text-lg"
				>
					Diagnostic highlights
				</h2>
				<p className="mt-1 text-xs/relaxed text-muted-foreground">
					{summary
						? `${summary.skillMapCoverage.assessedAreasCount} of ${summary.skillMapCoverage.totalAreasCount} ${summary.skillMapCoverage.roleSubject} skill areas assessed.`
						: "Your Skill-Gap Report and Initial Skill Map are ready."}
				</p>
			</div>

			<dl className="divide-y divide-border/80 border-t border-border/80 px-5 text-sm sm:px-6">
				{summary?.strongestSkill ? (
					<div className="flex items-center justify-between gap-3 py-3">
						<dt className="text-muted-foreground">Strongest area</dt>
						<dd className="truncate font-semibold text-foreground">
							{summary.strongestSkill.title}
						</dd>
					</div>
				) : null}
				<div className="flex items-center justify-between gap-3 py-3">
					<dt className="text-muted-foreground">Questions answered</dt>
					<dd className="font-semibold text-foreground tabular-nums">
						{journey.diagnostic.answeredCount} /{" "}
						{journey.diagnostic.totalQuestions}
					</dd>
				</div>
				<div className="flex items-center justify-between gap-3 py-3">
					<dt className="text-muted-foreground">Weekly Sprint</dt>
					<dd className="text-xs font-medium text-muted-foreground">
						Included in 3-Month Pass
					</dd>
				</div>
			</dl>

			<div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/80 px-5 py-3.5 sm:px-6">
				<AppLink
					href={LEARNER_ROUTES.skillMap}
					className="inline-flex items-center gap-1 text-xs font-semibold text-primary underline-offset-4 hover:underline sm:text-[13px]"
				>
					<span>View My Skill Progress</span>
					<ArrowRightIcon className="size-3.5" aria-hidden="true" />
				</AppLink>
				<AppLink
					href={LEARNER_ROUTES.subscription}
					className="inline-flex items-center gap-1 text-xs font-semibold text-primary underline-offset-4 hover:underline sm:text-[13px]"
				>
					<span>3-Month Pass</span>
					<ArrowRightIcon className="size-3.5" aria-hidden="true" />
				</AppLink>
			</div>
		</section>
	);
}

/**
 * Shown below Readiness Overview for `paid_new` (before first Sprint is generated)
 * or `paid_expired` (when no recent Sprint week exists).
 */
export function PassStatusContextCard({
	journey,
}: {
	journey: LearnerJourney;
}) {
	const subscription = journey.subscription;
	const batch = journey.batch;
	const isExpired = journey.stage === "paid_expired";

	return (
		<section
			aria-labelledby="pass-status-context-heading"
			className="flex flex-col border border-border bg-card"
		>
			<div className="flex items-start justify-between gap-3 px-5 pt-5 pb-3 sm:px-6">
				<div>
					<h2
						id="pass-status-context-heading"
						className="text-base font-bold tracking-[-0.015em] text-foreground sm:text-lg"
					>
						{isExpired ? "Pass & preservation status" : "3-Month Pass & Batch"}
					</h2>
					<p className="mt-1 text-xs/relaxed text-muted-foreground">
						{isExpired
							? "New paid preparation is paused; scores, achievements, and Verified Jobs eligibility rules stay preserved."
							: "Weekly activity tracking begins as soon as you generate your first Sprint."}
					</p>
				</div>
				{isExpired ? (
					<ShieldCheckIcon
						className="size-5 shrink-0 text-primary"
						aria-hidden="true"
					/>
				) : (
					<CheckCircle2Icon
						className="size-5 shrink-0 text-success"
						aria-hidden="true"
					/>
				)}
			</div>

			<dl className="divide-y divide-border/80 border-t border-border/80 px-5 text-sm sm:px-6">
				<div className="flex items-center justify-between gap-3 py-3">
					<dt className="text-muted-foreground">Access status</dt>
					<dd className="font-semibold text-foreground">
						{isExpired
							? "Expired"
							: subscription
								? `Active · ${subscription.daysRemaining}d left`
								: "Active"}
					</dd>
				</div>
				{subscription?.passExpiresAt ? (
					<div className="flex items-center justify-between gap-3 py-3">
						<dt className="text-muted-foreground">
							{isExpired ? "Expired on" : "Valid until"}
						</dt>
						<dd className="font-mono text-xs font-medium text-foreground">
							{formatDhakaDateDayMonthYear(subscription.passExpiresAt)}
						</dd>
					</div>
				) : null}
				{batch ? (
					<div className="flex items-center justify-between gap-3 py-3">
						<dt className="text-muted-foreground">Assigned Batch</dt>
						<dd className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-foreground">
							<UsersIcon
								className="size-3.5 text-muted-foreground"
								aria-hidden="true"
							/>
							<span>
								{batch.code} ({batch.enrolledCount}/{batch.capacity})
							</span>
						</dd>
					</div>
				) : null}
			</dl>

			<div className="border-t border-border/80 px-5 py-3.5 sm:px-6">
				<AppLink
					href={isExpired ? LEARNER_ROUTES.subscription : LEARNER_ROUTES.sprint}
					className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary underline-offset-4 hover:underline sm:text-[13px]"
				>
					<span>
						{isExpired ? "Renew 3-Month Pass" : "Set up your first Sprint"}
					</span>
					<ArrowRightIcon className="size-3.5" aria-hidden="true" />
				</AppLink>
			</div>
		</section>
	);
}
