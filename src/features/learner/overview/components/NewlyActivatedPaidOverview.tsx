import {
	ArrowRightIcon,
	AwardIcon,
	CheckCircle2Icon,
	SparklesIcon,
	TargetIcon,
	UsersIcon,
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

/** State D1: newly activated 3-Month Pass learner before their first Sprint is generated. */
export default function NewlyActivatedPaidOverview({
	journey,
}: {
	journey: LearnerJourney;
}) {
	const subscription = journey.subscription;
	const batch = journey.batch;
	const trackTitle = journey.careerTrack?.title ?? "your Career Track";

	const metrics: DashboardMetricItem[] = [
		{
			label: "Pass Remaining",
			value: subscription ? `${subscription.daysRemaining}d` : "90d",
			icon: TargetIcon,
			href: LEARNER_ROUTES.subscription,
			accent: "primary",
		},
		{
			label: "Weekly Sprint",
			value: "Setup",
			icon: ZapIcon,
			href: LEARNER_ROUTES.sprint,
			accent: "highlight",
		},
		{
			label: "Assigned Batch",
			value: batch ? batch.code : "Pending",
			icon: SparklesIcon,
			href: LEARNER_ROUTES.accountBatch,
			accent: "primary",
		},
		{
			label: "Skill Check",
			value: "Done",
			icon: AwardIcon,
			href: LEARNER_ROUTES.report,
			accent: "success",
		},
	];

	return (
		<div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem] xl:gap-8">
			<div className="flex min-w-0 flex-col gap-6">
				<OverviewGreeting
					name={journey.learner.fullName}
					description={`Your 3-Month Pass for ${trackTitle} is active. Confirm your weekly preparation preferences to generate your first personalized Sprint.`}
					meta={
						<span className="inline-flex items-center gap-1.5 font-mono text-xs text-success">
							<CheckCircle2Icon className="size-4" aria-hidden="true" />
							3-Month Pass active
							{subscription
								? ` · ${subscription.daysRemaining} days remaining`
								: ""}
						</span>
					}
				/>

				<DashboardMetricStrip items={metrics} />

				<PrimaryActionPanel
					eyebrow="Next Step"
					title="Set up your first weekly Sprint"
					description={`We will build your Monday–Sunday preparation plan from your ${trackTitle} Skill-Gap Report and preferred study schedule. No progress or missions are recorded until you start preparing.`}
					actions={
						<>
							<Button asChild size="xl" className={onPrimaryButton}>
								<AppLink href={LEARNER_ROUTES.sprint}>
									Set Up Your Sprint
									<ArrowRightIcon data-icon="inline-end" />
								</AppLink>
							</Button>
							<Button
								asChild
								variant="outline"
								size="xl"
								className={onPrimaryOutlineButton}
							>
								<AppLink href={LEARNER_ROUTES.report}>
									Review Skill-Gap Report
								</AppLink>
							</Button>
						</>
					}
				/>

				<PreparationJourneyStepper journey={journey} />

				<div className="grid gap-6 lg:grid-cols-2">
					<section
						aria-labelledby="pass-summary-title"
						className="flex flex-col border border-border bg-background"
					>
						<div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3.5">
							<h2
								id="pass-summary-title"
								className="text-sm font-semibold text-foreground"
							>
								Subscription Access
							</h2>
							<AppLink
								href={LEARNER_ROUTES.subscription}
								className="text-xs font-medium text-primary underline-offset-4 hover:underline"
							>
								Manage Pass
							</AppLink>
						</div>
						<dl className="divide-y divide-border px-5 text-sm">
							<div className="flex items-center justify-between gap-4 py-3">
								<dt className="text-muted-foreground">Career Track</dt>
								<dd className="font-medium text-foreground">{trackTitle}</dd>
							</div>
							<div className="flex items-center justify-between gap-4 py-3">
								<dt className="text-muted-foreground">Plan</dt>
								<dd className="font-medium text-foreground">
									3-Month Pass · One-time
								</dd>
							</div>
							{subscription?.passExpiresAt ? (
								<div className="flex items-center justify-between gap-4 py-3">
									<dt className="text-muted-foreground">Valid until</dt>
									<dd className="font-mono text-xs text-foreground">
										{formatIsoTimestampInDhaka(subscription.passExpiresAt)}
									</dd>
								</div>
							) : null}
							<div className="flex items-center justify-between gap-4 py-3">
								<dt className="text-muted-foreground">Renewal</dt>
								<dd className="text-foreground">No automatic renewal</dd>
							</div>
						</dl>
					</section>

					<section
						aria-labelledby="batch-summary-title"
						className="flex flex-col border border-border bg-background"
					>
						<div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3.5">
							<h2
								id="batch-summary-title"
								className="text-sm font-semibold text-foreground"
							>
								Assigned Batch
							</h2>
							<AppLink
								href={LEARNER_ROUTES.accountBatch}
								className="text-xs font-medium text-primary underline-offset-4 hover:underline"
							>
								View My Batch
							</AppLink>
						</div>
						{batch ? (
							<dl className="divide-y divide-border px-5 text-sm">
								<div className="flex items-center justify-between gap-4 py-3">
									<dt className="text-muted-foreground">Batch</dt>
									<dd className="font-medium text-foreground">{batch.name}</dd>
								</div>
								<div className="flex items-center justify-between gap-4 py-3">
									<dt className="text-muted-foreground">Batch code</dt>
									<dd className="font-mono text-foreground">{batch.code}</dd>
								</div>
								<div className="flex items-center justify-between gap-4 py-3">
									<dt className="text-muted-foreground">Capacity</dt>
									<dd className="inline-flex items-center gap-1.5 font-mono text-foreground">
										<UsersIcon
											className="size-3.5 text-muted-foreground"
											aria-hidden="true"
										/>
										{batch.enrolledCount} / {batch.capacity}
									</dd>
								</div>
								<div className="flex items-center justify-between gap-4 py-3">
									<dt className="text-muted-foreground">Status</dt>
									<dd className="capitalize text-foreground">{batch.status}</dd>
								</div>
							</dl>
						) : (
							<p className="p-5 text-sm text-muted-foreground">
								Your Batch placement will appear here shortly.
							</p>
						)}
					</section>
				</div>
			</div>

			<DashboardRightRail journey={journey} />
		</div>
	);
}
