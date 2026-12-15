import { ArrowRightIcon, CheckCircle2Icon, UsersIcon } from "lucide-react";
import AppLink from "@/components/shared/AppLink";
import { Button } from "@/components/ui/button";
import { formatIsoTimestampInDhaka } from "@/lib/dhaka-date";
import { LEARNER_ROUTES } from "@/lib/routes";
import type { LearnerJourney } from "@/types/learner";
import OverviewGreeting from "./OverviewGreeting";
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

	return (
		<div className="flex flex-col gap-10">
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

			<PrimaryActionPanel
				eyebrow="Next step"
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

			<div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
				<section
					aria-labelledby="pass-summary-title"
					className="flex flex-col gap-4 lg:col-span-6"
				>
					<div className="flex items-baseline justify-between gap-3">
						<h2 id="pass-summary-title" className="text-base font-semibold">
							Subscription access
						</h2>
						<AppLink
							href={LEARNER_ROUTES.account}
							className="text-[13px] font-medium text-primary underline-offset-4 hover:underline"
						>
							Manage Pass
						</AppLink>
					</div>
					<dl className="divide-y border-y text-sm">
						<div className="flex items-center justify-between gap-4 py-3">
							<dt className="text-muted-foreground">Career Track</dt>
							<dd className="font-medium text-foreground">{trackTitle}</dd>
						</div>
						<div className="flex items-center justify-between gap-4 py-3">
							<dt className="text-muted-foreground">Plan</dt>
							<dd className="font-medium text-foreground">
								3-Month Pass · One-time payment
							</dd>
						</div>
						{subscription?.passExpiresAt ? (
							<div className="flex items-center justify-between gap-4 py-3">
								<dt className="text-muted-foreground">Access valid until</dt>
								<dd className="font-mono text-foreground">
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
					className="flex flex-col gap-4 lg:col-span-6"
				>
					<div className="flex items-baseline justify-between gap-3">
						<h2 id="batch-summary-title" className="text-base font-semibold">
							Assigned Batch
						</h2>
						<AppLink
							href={LEARNER_ROUTES.accountBatch}
							className="text-[13px] font-medium text-primary underline-offset-4 hover:underline"
						>
							View My Batch
						</AppLink>
					</div>
					{batch ? (
						<dl className="divide-y border-y text-sm">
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
									{batch.enrolledCount} / {batch.capacity} learners
								</dd>
							</div>
							<div className="flex items-center justify-between gap-4 py-3">
								<dt className="text-muted-foreground">Status</dt>
								<dd className="capitalize text-foreground">{batch.status}</dd>
							</div>
						</dl>
					) : (
						<p className="border-y py-4 text-sm text-muted-foreground">
							Your Batch placement will appear here shortly.
						</p>
					)}
				</section>
			</div>

			<div className="flex flex-wrap gap-x-6 gap-y-2 border-t pt-6 text-[13px]">
				<AppLink
					href={LEARNER_ROUTES.careerQuest}
					className="font-medium text-primary underline-offset-4 hover:underline"
				>
					Explore Career Quest
				</AppLink>
				<AppLink
					href={LEARNER_ROUTES.skillMap}
					className="font-medium text-primary underline-offset-4 hover:underline"
				>
					Skill Map
				</AppLink>
				<AppLink
					href={LEARNER_ROUTES.readiness}
					className="font-medium text-primary underline-offset-4 hover:underline"
				>
					Readiness Score
				</AppLink>
			</div>
		</div>
	);
}
