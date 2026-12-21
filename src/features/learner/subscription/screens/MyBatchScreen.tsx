"use client";

import {
	ArrowRightIcon,
	CalendarRangeIcon,
	CheckCircle2Icon,
	InfoIcon,
	LockIcon,
	UsersIcon,
} from "lucide-react";
import AppLink from "@/components/shared/AppLink";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { LEARNER_ROUTES } from "@/config/routes";
import { useLearnerJourney } from "@/features/learner/shared/hooks/use-learner-queries";
import AccountSectionShell from "@/features/learner/subscription/components/AccountSectionShell";
import {
	useMyBatch,
	useSubscriptionStatus,
} from "@/features/learner/subscription/hooks/use-subscription";
import { getBatchStatusLabel } from "@/features/learner/subscription/lib/payment-labels";
import {
	formatCalendarDate,
	formatIsoTimestampInDhaka,
} from "@/lib/dhaka-date";

export default function MyBatchView() {
	const journey = useLearnerJourney();
	const enrollment = journey.data?.enrollment ?? null;
	const enrollmentId = enrollment?.id ?? journey.data?.enrollmentId ?? null;

	const batchQuery = useMyBatch(enrollmentId, Boolean(enrollmentId));
	const subscriptionQuery = useSubscriptionStatus(
		enrollmentId,
		Boolean(enrollmentId),
	);

	if (
		journey.isPending ||
		(Boolean(enrollmentId) &&
			(batchQuery.isPending || subscriptionQuery.isPending))
	) {
		return <LoadingState label="Loading Batch details" />;
	}
	if (journey.isError) return <ErrorState onRetry={() => journey.refetch()} />;
	if (enrollmentId && batchQuery.isError) {
		return <ErrorState onRetry={() => batchQuery.refetch()} />;
	}
	if (enrollmentId && subscriptionQuery.isError) {
		return <ErrorState onRetry={() => subscriptionQuery.refetch()} />;
	}

	const subscription = subscriptionQuery.data ?? null;
	const batch = batchQuery.data ?? subscription?.batch ?? null;
	const trackName =
		journey.data?.careerTrack?.title ??
		subscription?.careerTrack?.name ??
		"your Career Track";

	if (!enrollment) {
		return (
			<AccountSectionShell
				title="My Batch"
				description="Platform-managed cohort placement for your Career Track."
			>
				<div className="flex max-w-xl flex-col gap-4 border bg-surface p-6">
					<h2 className="text-base font-semibold">
						Select a Career Track first
					</h2>
					<p className="text-sm/relaxed text-muted-foreground">
						Batches are organized by Career Track and assigned automatically
						after 3-Month Pass payment verification.
					</p>
					<Button asChild size="xl" className="w-fit">
						<AppLink href={LEARNER_ROUTES.onboardingTrack}>
							Select Career Track
							<ArrowRightIcon data-icon="inline-end" />
						</AppLink>
					</Button>
				</div>
			</AccountSectionShell>
		);
	}

	if (!batch) {
		const pendingPayment = subscription?.pendingPayment ?? null;
		const isRiskHeld = pendingPayment?.riskReviewRequired === true;
		return (
			<AccountSectionShell
				title="My Batch"
				description="Platform-managed cohort placement for your Career Track."
			>
				<div className="flex max-w-2xl flex-col gap-5 border bg-surface p-6 sm:p-8">
					<div className="flex items-start gap-3">
						<LockIcon
							className="mt-1 size-5 shrink-0 text-muted-foreground"
							aria-hidden="true"
						/>
						<div className="flex flex-col gap-1.5">
							<h2 className="text-lg font-semibold text-foreground">
								{isRiskHeld
									? "Batch placement awaits manual risk review"
									: pendingPayment
										? "Batch placement awaits payment verification"
										: "No Batch assigned yet"}
							</h2>
							<p className="text-sm/relaxed text-muted-foreground">
								{isRiskHeld && pendingPayment
									? `Transaction ${pendingPayment.providerRef} is currently under manual risk review by Pathvani. Once approved, you will be automatically placed into an eligible open Batch for ${trackName}.`
									: pendingPayment
										? `Transaction ${pendingPayment.providerRef} is still pending verification. Once verified, Pathvani will automatically place you into an eligible open Batch for ${trackName}.`
										: `Pathvani automatically assigns you to an eligible open Batch for ${trackName} once your 3-Month Pass payment is verified. Learners do not manually create or select Batches during checkout.`}
							</p>
						</div>
					</div>
					<div className="flex flex-wrap gap-3">
						{pendingPayment ? (
							<Button asChild size="xl">
								<AppLink href={LEARNER_ROUTES.subscription}>
									{isRiskHeld ? "Check Review Status" : "Check Payment Status"}
									<ArrowRightIcon data-icon="inline-end" />
								</AppLink>
							</Button>
						) : (
							<Button asChild size="xl">
								<AppLink href={LEARNER_ROUTES.subscription}>
									Unlock 3-Month Pass
									<ArrowRightIcon data-icon="inline-end" />
								</AppLink>
							</Button>
						)}
						<Button asChild variant="outline" size="xl">
							<AppLink href={LEARNER_ROUTES.subscription}>
								My Subscription
							</AppLink>
						</Button>
					</div>
				</div>
			</AccountSectionShell>
		);
	}

	const fillPercent = Math.min(
		100,
		Math.round((batch.enrolledCount / Math.max(1, batch.capacity)) * 100),
	);
	const isExpired = subscription?.isPassExpired ?? false;

	return (
		<AccountSectionShell
			title="My Batch"
			description="Your automatically assigned preparation cohort for your Career Track."
		>
			<div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
				<section
					aria-labelledby="batch-details-title"
					className="flex flex-col gap-5 lg:col-span-7"
				>
					<div className="flex flex-wrap items-start justify-between gap-3">
						<div>
							<p className="font-mono text-xs text-highlight-strong">
								{batch.code}
							</p>
							<h2
								id="batch-details-title"
								className="mt-1 text-xl font-semibold text-foreground"
							>
								{batch.name}
							</h2>
						</div>
						<span className="inline-flex items-center gap-1.5 border border-primary/30 bg-secondary px-2.5 py-0.5 font-mono text-xs font-medium text-primary">
							<CheckCircle2Icon className="size-3.5" aria-hidden="true" />
							{getBatchStatusLabel(batch.status)}
						</span>
					</div>

					<dl className="divide-y border-y text-sm">
						<div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between">
							<dt className="text-muted-foreground">Batch identifier</dt>
							<dd className="font-mono font-medium text-foreground">
								{batch.code}
							</dd>
						</div>
						<div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between">
							<dt className="text-muted-foreground">Career Track</dt>
							<dd className="font-medium text-foreground">
								{batch.careerTrackName || trackName}
							</dd>
						</div>
						<div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between">
							<dt className="text-muted-foreground">Membership date</dt>
							<dd className="font-mono text-foreground">
								{batch.joinedAt
									? formatIsoTimestampInDhaka(batch.joinedAt)
									: formatCalendarDate(batch.startDate)}
							</dd>
						</div>
						<div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between">
							<dt className="text-muted-foreground">Batch status</dt>
							<dd className="font-medium text-foreground">
								{getBatchStatusLabel(batch.status)}
								{isExpired ? " · Your pass has expired" : ""}
							</dd>
						</div>
						<div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between">
							<dt className="text-muted-foreground">Preparation cycle</dt>
							<dd className="inline-flex items-center gap-1.5 font-mono text-foreground">
								<CalendarRangeIcon
									className="size-3.5 text-muted-foreground"
									aria-hidden="true"
								/>
								{formatCalendarDate(batch.startDate)}
								{batch.endDate ? ` – ${formatCalendarDate(batch.endDate)}` : ""}
								<span className="text-xs text-muted-foreground">
									({batch.cycleDurationDays}d)
								</span>
							</dd>
						</div>
					</dl>
				</section>

				<div className="flex flex-col gap-6 lg:col-span-5">
					<section
						aria-labelledby="batch-capacity-title"
						className="flex flex-col gap-4 border bg-surface p-6"
					>
						<div className="flex items-center justify-between gap-2">
							<h2
								id="batch-capacity-title"
								className="text-sm font-semibold text-foreground"
							>
								Cohort capacity
							</h2>
							<span className="inline-flex items-center gap-1.5 font-mono text-sm font-semibold text-foreground">
								<UsersIcon className="size-4 text-primary" aria-hidden="true" />
								{batch.enrolledCount} / {batch.capacity}
							</span>
						</div>
						<Progress
							value={fillPercent}
							aria-label="Batch capacity utilization"
							className="h-1.5"
						/>
						<p className="text-xs text-muted-foreground">
							{batch.remainingCapacity > 0
								? `${batch.remainingCapacity} seat${batch.remainingCapacity === 1 ? "" : "s"} remaining in this cohort.`
								: "This cohort has reached capacity. Subsequent learners are placed into a new open Batch automatically."}
						</p>
					</section>

					<div className="flex gap-2.5 border-l-2 border-primary bg-surface px-4 py-3.5 text-xs/relaxed text-muted-foreground">
						<InfoIcon
							className="mt-0.5 size-4 shrink-0 text-primary"
							aria-hidden="true"
						/>
						<div className="flex flex-col gap-1.5">
							<p className="font-medium text-foreground">
								Privacy &amp; upcoming collaboration features
							</p>
							<p>
								Pathvani never displays other learners&apos; private profile
								information or public individual rankings. Squad Rooms and Peer
								Mock Interviews within your Batch open in a subsequent phase.
							</p>
						</div>
					</div>
				</div>
			</div>
		</AccountSectionShell>
	);
}
