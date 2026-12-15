import { ArrowRightIcon, ShieldCheckIcon } from "lucide-react";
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

	return (
		<div className="flex flex-col gap-10">
			<OverviewGreeting
				name={journey.learner.fullName}
				description={`Your 3-Month Pass for ${journey.careerTrack?.title ?? "your Career Track"} expired on ${expiredDateLabel}. New paid preparation activities are paused, while your history remains preserved.`}
			/>

			<PrimaryActionPanel
				eyebrow="3-Month Pass expired"
				title="Renew preparation access when you are ready"
				description="Your Skill-Gap Report, completed Sprint history, score history, and achievements stay preserved, and skill freshness decay is suspended while your pass is expired. Passes do not auto-renew."
				actions={
					<>
						<Button asChild size="xl" className={onPrimaryButton}>
							<AppLink href={LEARNER_ROUTES.checkout}>
								Renew Preparation Access
								<ArrowRightIcon data-icon="inline-end" />
							</AppLink>
						</Button>
						<Button
							asChild
							variant="outline"
							size="xl"
							className={onPrimaryOutlineButton}
						>
							<AppLink href={LEARNER_ROUTES.account}>Account and Pass</AppLink>
						</Button>
					</>
				}
			/>

			<div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
				<section
					aria-labelledby="preserved-records-title"
					className="flex flex-col gap-4 lg:col-span-7"
				>
					<h2 id="preserved-records-title" className="text-base font-semibold">
						Preserved preparation records
					</h2>
					<dl className="divide-y border-y text-sm">
						<div className="flex items-center justify-between gap-4 py-3.5">
							<dt className="text-muted-foreground">Diagnostic report</dt>
							<dd>
								<AppLink
									href={LEARNER_ROUTES.report}
									className="font-medium text-primary underline-offset-4 hover:underline"
								>
									View Skill-Gap Report
								</AppLink>
							</dd>
						</div>
						<div className="flex items-center justify-between gap-4 py-3.5">
							<dt className="text-muted-foreground">Historical Sprint plans</dt>
							<dd>
								<AppLink
									href={LEARNER_ROUTES.sprint}
									className="font-medium text-primary underline-offset-4 hover:underline"
								>
									View read-only history
								</AppLink>
							</dd>
						</div>
						<div className="flex items-center justify-between gap-4 py-3.5">
							<dt className="text-muted-foreground">Skill Map</dt>
							<dd>
								<AppLink
									href={LEARNER_ROUTES.skillMap}
									className="font-medium text-primary underline-offset-4 hover:underline"
								>
									View preserved proficiency
								</AppLink>
							</dd>
						</div>
						<div className="flex items-center justify-between gap-4 py-3.5">
							<dt className="text-muted-foreground">
								Readiness Score &amp; Ledger
							</dt>
							<dd>
								<AppLink
									href={LEARNER_ROUTES.readiness}
									className="font-medium text-primary underline-offset-4 hover:underline"
								>
									View score history
								</AppLink>
							</dd>
						</div>
						<div className="flex items-center justify-between gap-4 py-3.5">
							<dt className="text-muted-foreground">Achievements &amp; XP</dt>
							<dd>
								<AppLink
									href={LEARNER_ROUTES.achievements}
									className="font-medium text-primary underline-offset-4 hover:underline"
								>
									View earned milestones
								</AppLink>
							</dd>
						</div>
						{progress?.preMentorScore ? (
							<div className="flex items-center justify-between gap-4 py-3.5">
								<dt className="text-muted-foreground">
									Preserved Pre-Mentor Score
								</dt>
								<dd className="font-mono font-medium text-foreground">
									{progress.preMentorScore.value.toFixed(1)} /{" "}
									{progress.preMentorScore.max}
								</dd>
							</div>
						) : null}
						{progress && progress.longestStreakDays > 0 ? (
							<div className="flex items-center justify-between gap-4 py-3.5">
								<dt className="text-muted-foreground">Longest streak</dt>
								<dd className="font-mono font-medium text-foreground">
									{progress.longestStreakDays} days
								</dd>
							</div>
						) : null}
						<div className="flex items-center justify-between gap-4 py-3.5">
							<dt className="text-muted-foreground">Skill freshness decay</dt>
							<dd className="font-medium text-foreground">
								Suspended while pass is expired
							</dd>
						</div>
					</dl>
				</section>

				<section
					aria-labelledby="verification-separation-title"
					className="flex flex-col gap-4 lg:col-span-5"
				>
					<h2
						id="verification-separation-title"
						className="text-base font-semibold"
					>
						Verification and Verified Jobs eligibility
					</h2>
					<div className="flex gap-3 border-l-2 border-primary bg-surface p-5 text-sm/relaxed text-muted-foreground">
						<ShieldCheckIcon
							className="mt-0.5 size-4 shrink-0 text-primary"
							aria-hidden="true"
						/>
						<p>
							Subscription expiry is separate from professional verification
							validity. Active Readiness Passports and eligible Verified Jobs
							access never require an active 3-Month Pass.
						</p>
					</div>
					<div className="flex flex-wrap gap-x-6 gap-y-2 text-[13px]">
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
				</section>
			</div>
		</div>
	);
}
