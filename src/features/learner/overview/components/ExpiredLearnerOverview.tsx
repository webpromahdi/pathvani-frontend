import {
	ArrowRightIcon,
	AwardIcon,
	ShieldCheckIcon,
	SparklesIcon,
	TargetIcon,
	ZapIcon,
} from "lucide-react";
import type { LearnerJourney } from "@/api/contracts/learner/learner";
import AppLink from "@/components/shared/AppLink";
import { Button } from "@/components/ui/button";
import { LEARNER_ROUTES } from "@/config/routes";
import { formatIsoTimestampInDhaka } from "@/lib/dhaka-date";
import DashboardMetricStrip, {
	type DashboardMetricItem,
} from "./DashboardMetricStrip";
import DashboardRightRail from "./DashboardRightRail";
import OverviewGreeting from "./OverviewGreeting";
import PreparationJourneyStepper from "./PreparationJourneyStepper";
import PrimaryActionPanel, {
	onPrimaryButton,
	onPrimaryOutlineButton,
} from "./PrimaryActionPanel";

/** State E: expired 3-Month Pass learner with preserved historical reports, Sprints, and scores. */
export default function ExpiredLearnerOverview({
	journey,
}: {
	journey: LearnerJourney;
}) {
	const subscription = journey.subscription;
	const progress = journey.progress;
	const expiredDateLabel = subscription?.passExpiresAt
		? formatIsoTimestampInDhaka(subscription.passExpiresAt)
		: "recently";

	const metrics: DashboardMetricItem[] = [
		{
			label: "Pass Status",
			value: "Expired",
			icon: TargetIcon,
			href: LEARNER_ROUTES.subscription,
			accent: "highlight",
		},
		{
			label: "Best Streak",
			value: `${progress?.longestStreakDays ?? 0}d`,
			icon: ZapIcon,
			href: LEARNER_ROUTES.sprint,
			accent: "primary",
		},
		{
			label: "Preserved XP",
			value: `${progress?.xp ?? 0}`,
			icon: SparklesIcon,
			href: LEARNER_ROUTES.achievements,
			accent: "primary",
		},
		{
			label: "Decay Status",
			value: "Paused",
			icon: AwardIcon,
			href: LEARNER_ROUTES.skillMap,
			accent: "success",
		},
	];

	return (
		<div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem] xl:gap-8">
			<div className="flex min-w-0 flex-col gap-6">
				<OverviewGreeting
					name={journey.learner.fullName}
					description={`Your 3-Month Pass for ${journey.careerTrack?.title ?? "your Career Track"} expired on ${expiredDateLabel}. New paid preparation activities are paused, while your history remains preserved.`}
				/>

				<DashboardMetricStrip items={metrics} />

				<PrimaryActionPanel
					eyebrow="3-Month Pass Expired"
					title="Renew preparation access when you are ready"
					description="Your Skill-Gap Report, completed Sprint history, score history, and achievements stay preserved, and skill freshness decay is suspended while your pass is expired. Passes do not auto-renew."
					actions={
						<>
							<Button asChild size="xl" className={onPrimaryButton}>
								<AppLink href={LEARNER_ROUTES.subscription}>
									Purchase Again
									<ArrowRightIcon data-icon="inline-end" />
								</AppLink>
							</Button>
							<Button
								asChild
								variant="outline"
								size="xl"
								className={onPrimaryOutlineButton}
							>
								<AppLink href={LEARNER_ROUTES.subscription}>
									My Subscription
								</AppLink>
							</Button>
						</>
					}
				/>

				<PreparationJourneyStepper journey={journey} />

				<div className="grid gap-6 lg:grid-cols-2">
					<section
						aria-labelledby="preserved-records-title"
						className="flex flex-col border border-border bg-background"
					>
						<div className="border-b border-border px-5 py-3.5">
							<h2
								id="preserved-records-title"
								className="text-sm font-semibold text-foreground"
							>
								Preserved Preparation Records
							</h2>
						</div>
						<dl className="divide-y divide-border px-5 text-sm">
							<div className="flex items-center justify-between gap-4 py-3">
								<dt className="text-muted-foreground">Skill-Gap Report</dt>
								<dd>
									<AppLink
										href={LEARNER_ROUTES.report}
										className="font-medium text-primary underline-offset-4 hover:underline"
									>
										View Report
									</AppLink>
								</dd>
							</div>
							<div className="flex items-center justify-between gap-4 py-3">
								<dt className="text-muted-foreground">Sprint history</dt>
								<dd>
									<AppLink
										href={LEARNER_ROUTES.sprint}
										className="font-medium text-primary underline-offset-4 hover:underline"
									>
										View read-only
									</AppLink>
								</dd>
							</div>
							<div className="flex items-center justify-between gap-4 py-3">
								<dt className="text-muted-foreground">Skill Map</dt>
								<dd>
									<AppLink
										href={LEARNER_ROUTES.skillMap}
										className="font-medium text-primary underline-offset-4 hover:underline"
									>
										View proficiency
									</AppLink>
								</dd>
							</div>
							<div className="flex items-center justify-between gap-4 py-3">
								<dt className="text-muted-foreground">Score Ledger</dt>
								<dd>
									<AppLink
										href={LEARNER_ROUTES.readiness}
										className="font-medium text-primary underline-offset-4 hover:underline"
									>
										View history
									</AppLink>
								</dd>
							</div>
							<div className="flex items-center justify-between gap-4 py-3">
								<dt className="text-muted-foreground">Achievements &amp; XP</dt>
								<dd>
									<AppLink
										href={LEARNER_ROUTES.achievements}
										className="font-medium text-primary underline-offset-4 hover:underline"
									>
										View milestones
									</AppLink>
								</dd>
							</div>
						</dl>
					</section>

					<section
						aria-labelledby="verification-separation-title"
						className="flex flex-col border border-border bg-background"
					>
						<div className="border-b border-border px-5 py-3.5">
							<h2
								id="verification-separation-title"
								className="text-sm font-semibold text-foreground"
							>
								Verification &amp; Verified Jobs
							</h2>
						</div>
						<div className="flex flex-1 flex-col justify-between gap-4 p-5">
							<div className="flex gap-3 border-l-2 border-primary bg-surface p-4 text-sm/relaxed text-muted-foreground">
								<ShieldCheckIcon
									className="mt-0.5 size-4 shrink-0 text-primary"
									aria-hidden="true"
								/>
								<p>
									Subscription expiry is separate from professional verification
									validity. Active Readiness Passports and eligible Verified
									Jobs access never require an active 3-Month Pass.
								</p>
							</div>
							<div className="flex flex-wrap gap-x-5 gap-y-2 border-t border-border pt-3 text-xs">
								<AppLink
									href={LEARNER_ROUTES.accountPayments}
									className="font-medium text-primary underline-offset-4 hover:underline"
								>
									Payment History
								</AppLink>
								<AppLink
									href={LEARNER_ROUTES.accountBatch}
									className="font-medium text-primary underline-offset-4 hover:underline"
								>
									Batch record
								</AppLink>
							</div>
						</div>
					</section>
				</div>
			</div>

			<DashboardRightRail journey={journey} />
		</div>
	);
}
