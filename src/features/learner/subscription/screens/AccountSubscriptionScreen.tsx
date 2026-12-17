"use client";

import {
	ArrowRightIcon,
	CheckCircle2Icon,
	ClockIcon,
	InfoIcon,
	LockIcon,
	ShieldCheckIcon,
} from "lucide-react";
import { useState } from "react";
import AppLink from "@/components/shared/AppLink";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { LEARNER_ROUTES } from "@/config/routes";
import { useLearnerJourney } from "@/features/learner/shared/hooks/use-learner-queries";
import AccountSectionShell from "@/features/learner/subscription/components/AccountSectionShell";
import PaymentStatusBadge from "@/features/learner/subscription/components/PaymentStatusBadge";
import RefundRequestSection from "@/features/learner/subscription/components/RefundRequestSection";
import {
	getRefundStatusLabel,
	getSubscriptionStateLabel,
} from "@/features/learner/subscription/lib/payment-labels";
import { formatIsoTimestampInDhaka } from "@/lib/dhaka-date";
import { formatCurrency } from "@/lib/format";

export default function AccountSubscriptionView() {
	const journey = useLearnerJourney();
	const [refundOpen, setRefundOpen] = useState(false);

	if (journey.isPending) return <LoadingState label="Loading account status" />;
	if (journey.isError) return <ErrorState onRetry={() => journey.refetch()} />;

	const { enrollment, careerTrack, subscription } = journey.data;

	if (!enrollment || !subscription) {
		return (
			<AccountSectionShell>
				<div className="flex max-w-xl flex-col gap-4 border bg-surface p-6">
					<h2 className="text-lg font-semibold">
						No Career Track enrolled yet
					</h2>
					<p className="text-sm/relaxed text-muted-foreground">
						Subscriptions and Batches are linked to your Career Track
						enrollment. Complete your track selection to manage your plan here.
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

	const isFree = subscription.subscriptionState === "free";
	const isActive = subscription.subscriptionState === "active_paid_pass";
	const isExpired = subscription.subscriptionState === "expired_paid_pass";
	const latestPayment = subscription.latestPassPayment;
	const pendingPayment = subscription.pendingPayment;
	const refundEligibility = subscription.refundEligibility;
	const offerPriceBdt = Math.round(
		subscription.activePlanOffer.pricePoisha / 100,
	);

	const primaryAction = isFree ? (
		pendingPayment ? (
			<Button asChild size="xl">
				<AppLink
					href={`${LEARNER_ROUTES.checkoutPayment}?paymentId=${encodeURIComponent(pendingPayment.id)}`}
				>
					Complete Pending Payment
					<ArrowRightIcon data-icon="inline-end" />
				</AppLink>
			</Button>
		) : (
			<Button asChild size="xl">
				<AppLink href={LEARNER_ROUTES.checkout}>
					Explore 3-Month Pass
					<ArrowRightIcon data-icon="inline-end" />
				</AppLink>
			</Button>
		)
	) : isActive ? (
		<Button asChild variant="outline" size="xl">
			<AppLink href={LEARNER_ROUTES.sprint}>
				Manage Pass &amp; Sprint
				<ArrowRightIcon data-icon="inline-end" />
			</AppLink>
		</Button>
	) : (
		<Button asChild size="xl">
			<AppLink href={LEARNER_ROUTES.checkout}>
				Renew Preparation Access
				<ArrowRightIcon data-icon="inline-end" />
			</AppLink>
		</Button>
	);

	return (
		<AccountSectionShell actions={primaryAction}>
			{pendingPayment ? (
				<div
					role="status"
					className="flex flex-col gap-3 border border-warning/40 bg-surface p-5 sm:flex-row sm:items-center sm:justify-between"
				>
					<div className="flex items-start gap-3">
						<ClockIcon
							className="mt-0.5 size-4 shrink-0 text-warning"
							aria-hidden="true"
						/>
						<div className="text-sm/relaxed">
							<p className="font-medium text-foreground">
								Payment pending verification ({pendingPayment.providerRef})
							</p>
							<p className="text-muted-foreground">
								Your enrollment remains on the Free Skill Check tier until
								gateway verification succeeds.
							</p>
						</div>
					</div>
					<Button asChild variant="outline" size="lg" className="shrink-0">
						<AppLink
							href={`${LEARNER_ROUTES.checkoutStatus}?paymentId=${encodeURIComponent(pendingPayment.id)}`}
						>
							Check Status
						</AppLink>
					</Button>
				</div>
			) : null}

			<div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
				{/* Main subscription specification table */}
				<div className="flex flex-col gap-10 lg:col-span-7">
					<section
						aria-labelledby="sub-overview-title"
						className="flex flex-col gap-4"
					>
						<div className="flex flex-wrap items-center justify-between gap-2">
							<h2
								id="sub-overview-title"
								className="text-base font-semibold text-foreground"
							>
								Subscription overview
							</h2>
							<span
								className={
									isActive
										? "inline-flex items-center gap-1.5 border border-success/35 bg-success/5 px-2.5 py-0.5 font-mono text-xs font-medium text-success"
										: isExpired
											? "inline-flex items-center gap-1.5 border border-warning/40 bg-warning/5 px-2.5 py-0.5 font-mono text-xs font-medium text-warning"
											: "inline-flex items-center gap-1.5 border bg-muted px-2.5 py-0.5 font-mono text-xs font-medium text-muted-foreground"
								}
							>
								{isActive ? (
									<CheckCircle2Icon className="size-3.5" aria-hidden="true" />
								) : isExpired ? (
									<ClockIcon className="size-3.5" aria-hidden="true" />
								) : (
									<LockIcon className="size-3.5" aria-hidden="true" />
								)}
								{getSubscriptionStateLabel(subscription.subscriptionState)}
							</span>
						</div>

						<dl className="divide-y border-y text-sm">
							<div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between">
								<dt className="text-muted-foreground">Current plan</dt>
								<dd className="font-medium text-foreground">
									{isFree ? "Skill Check (Free)" : "3-Month Pass"}
								</dd>
							</div>
							<div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between">
								<dt className="text-muted-foreground">Access status</dt>
								<dd className="font-medium text-foreground">
									{isActive
										? "Active paid preparation"
										: isExpired
											? "Expired · Historical records preserved"
											: "Free Skill Test access only"}
								</dd>
							</div>
							<div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between">
								<dt className="text-muted-foreground">Career Track</dt>
								<dd className="font-medium text-foreground">
									{careerTrack?.title ?? subscription.careerTrack?.name}
								</dd>
							</div>
							<div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between">
								<dt className="text-muted-foreground">Activation date</dt>
								<dd className="font-mono text-foreground">
									{subscription.passStartedAt
										? formatIsoTimestampInDhaka(subscription.passStartedAt)
										: "Not activated"}
								</dd>
							</div>
							<div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between">
								<dt className="text-muted-foreground">Expiry date</dt>
								<dd className="font-mono text-foreground">
									{subscription.passExpiresAt
										? formatIsoTimestampInDhaka(subscription.passExpiresAt)
										: "—"}
								</dd>
							</div>
							<div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between">
								<dt className="text-muted-foreground">
									Remaining preparation period
								</dt>
								<dd className="font-mono text-foreground">
									{isActive
										? `${subscription.daysRemaining} day${subscription.daysRemaining === 1 ? "" : "s"} remaining`
										: isExpired
											? "0 days (expired)"
											: `${subscription.activePlanOffer.durationDays} days upon activation`}
								</dd>
							</div>
							<div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between">
								<dt className="text-muted-foreground">Renewal</dt>
								<dd className="text-foreground">
									One-time payment · No automatic renewal
								</dd>
							</div>
							<div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between">
								<dt className="text-muted-foreground">Latest payment status</dt>
								<dd>
									{latestPayment ? (
										<PaymentStatusBadge
											status={latestPayment.status}
											cancelledByUser={latestPayment.cancelledByUser}
										/>
									) : (
										<span className="text-muted-foreground">
											No transactions yet
										</span>
									)}
								</dd>
							</div>
							<div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between">
								<dt className="text-muted-foreground">Refund status</dt>
								<dd className="text-foreground">
									{latestPayment?.refundRequest ? (
										<span className="font-mono text-xs font-medium text-warning">
											{getRefundStatusLabel(latestPayment.refundRequest.status)}
										</span>
									) : refundEligibility.eligible ? (
										<span>
											Eligible ({refundEligibility.completedProInterviewsInPass}
											/{refundEligibility.refundCutoffCompletedProInterviews}{" "}
											pro interviews)
										</span>
									) : (
										<span className="text-muted-foreground">
											{isFree
												? "Not applicable"
												: "Standard cutoff or unavailable"}
										</span>
									)}
								</dd>
							</div>
						</dl>

						{isActive ? (
							<p className="text-xs text-muted-foreground">
								Your 3-Month Pass is active for this enrollment. Purchasing a
								duplicate pass is disabled until this pass expires.
							</p>
						) : null}
					</section>

					<section
						aria-labelledby="terms-section-title"
						className="flex flex-col gap-4"
					>
						<h2
							id="terms-section-title"
							className="text-base font-semibold text-foreground"
						>
							Service and refund terms
						</h2>
						<ul className="divide-y border-y text-sm/relaxed text-muted-foreground">
							{subscription.serviceConditions.map((condition) => (
								<li key={condition} className="py-3">
									{condition}
								</li>
							))}
						</ul>
						<div className="flex gap-2.5 border-l-2 border-primary bg-surface px-4 py-3 text-xs/relaxed text-foreground">
							<InfoIcon
								className="mt-0.5 size-4 shrink-0 text-primary"
								aria-hidden="true"
							/>
							<p>{subscription.refundPolicyDisclosure}</p>
						</div>
					</section>
				</div>

				{/* Right rail: Separate Professional Eligibility + Refund action + Pass Offer */}
				<div className="flex flex-col gap-8 lg:col-span-5">
					<section
						aria-labelledby="eligibility-sep-title"
						className="flex flex-col gap-4 border bg-surface p-6"
					>
						<div className="flex items-start gap-2.5">
							<ShieldCheckIcon
								className="mt-0.5 size-4 shrink-0 text-primary"
								aria-hidden="true"
							/>
							<div className="flex flex-col gap-1">
								<h2
									id="eligibility-sep-title"
									className="text-sm font-semibold text-foreground"
								>
									Separate professional assessment eligibility
								</h2>
								<p className="text-xs/relaxed text-muted-foreground">
									Purchasing a 3-Month Pass never unlocks professional
									assessments or Verified Jobs automatically.
								</p>
							</div>
						</div>
						<dl className="divide-y border-t text-xs">
							<div className="flex items-center justify-between gap-4 py-2.5">
								<dt className="text-muted-foreground">
									Professional Mock Interviews
								</dt>
								<dd className="font-mono font-medium text-foreground">
									{subscription.scorePreservation.mockInterviewUnlocked
										? "Unlocked"
										: "Locked (eligibility gate)"}
								</dd>
							</div>
							<div className="flex items-center justify-between gap-4 py-2.5">
								<dt className="text-muted-foreground">
									Pass interview allowance
								</dt>
								<dd className="font-mono text-foreground">
									{
										subscription.professionalInterviewUsage
											.completedInCurrentPass
									}
									/{subscription.professionalInterviewUsage.maxAllowedInPass}{" "}
									used (max 1/wk)
								</dd>
							</div>
							<div className="flex items-center justify-between gap-4 py-2.5">
								<dt className="text-muted-foreground">Verified Jobs access</dt>
								<dd className="font-mono text-foreground">
									{subscription.scorePreservation.verifiedJobsUnlocked
										? "Unlocked"
										: "Earned separately"}
								</dd>
							</div>
							<div className="flex items-center justify-between gap-4 py-2.5">
								<dt className="text-muted-foreground">
									Active pass needed for Verified Jobs
								</dt>
								<dd className="font-mono text-foreground">No</dd>
							</div>
							{isExpired ? (
								<div className="flex items-center justify-between gap-4 py-2.5">
									<dt className="text-muted-foreground">
										Skill freshness decay
									</dt>
									<dd className="font-mono text-success">Suspended</dd>
								</div>
							) : null}
						</dl>
					</section>

					{!isActive ? (
						<section
							aria-labelledby="plan-offer-title"
							className="flex flex-col gap-4 border border-primary/25 bg-background p-6"
						>
							<div className="flex items-start justify-between gap-2">
								<div>
									<p className="font-mono text-[11px] tracking-[0.12em] text-muted-foreground uppercase">
										{isExpired ? "Renewal option" : "Upgrade option"}
									</p>
									<h2
										id="plan-offer-title"
										className="mt-1 text-base font-semibold"
									>
										3-Month Pass
									</h2>
								</div>
								{subscription.activePlanOffer.isIllustrative ? (
									<Badge
										variant="outline"
										className="border-highlight-strong/40 text-[11px] text-highlight-strong"
									>
										Illustrative price
									</Badge>
								) : null}
							</div>
							<p className="font-mono text-2xl font-semibold text-foreground">
								{formatCurrency(
									offerPriceBdt,
									subscription.activePlanOffer.currency,
								)}{" "}
								<span className="text-xs font-normal text-muted-foreground">
									BDT · {subscription.activePlanOffer.durationDays} days ·
									One-time
								</span>
							</p>
							<p className="text-xs/relaxed text-muted-foreground">
								Includes personalized weekly Sprints, automatic Batch placement,
								and pause management. No automatic renewal.
							</p>
							<Button asChild size="xl" className="w-full">
								<AppLink href={LEARNER_ROUTES.checkout}>
									{isExpired
										? "Renew Preparation Access"
										: "Explore 3-Month Pass"}
									<ArrowRightIcon data-icon="inline-end" />
								</AppLink>
							</Button>
						</section>
					) : null}

					{latestPayment && latestPayment.status === "completed" ? (
						<section
							aria-labelledby="refund-card-title"
							className="flex flex-col gap-3 border bg-background p-6"
						>
							<h2
								id="refund-card-title"
								className="text-sm font-semibold text-foreground"
							>
								Refund request
							</h2>
							<p className="text-xs/relaxed text-muted-foreground">
								{latestPayment.refundRequest
									? `Your refund request for ${latestPayment.providerRef} is currently ${getRefundStatusLabel(latestPayment.refundRequest.status).toLowerCase()}.`
									: refundEligibility.reason}
							</p>
							<div className="flex flex-wrap gap-3 pt-1">
								<Button
									type="button"
									variant="outline"
									size="lg"
									onClick={() => setRefundOpen(true)}
								>
									{latestPayment.refundRequest
										? "View Refund Status"
										: "Request Refund"}
								</Button>
								<Button asChild variant="ghost" size="lg">
									<AppLink href={LEARNER_ROUTES.accountPayments}>
										Payment History
									</AppLink>
								</Button>
							</div>

							<Dialog open={refundOpen} onOpenChange={setRefundOpen}>
								<DialogContent className="sm:max-w-lg">
									<DialogHeader>
										<DialogTitle>3-Month Pass refund request</DialogTitle>
										<DialogDescription>
											Transaction {latestPayment.providerRef} · Reviewed by
											Platform Admin in Phase 05.
										</DialogDescription>
									</DialogHeader>
									<RefundRequestSection
										payment={latestPayment}
										eligibility={refundEligibility}
										onSubmitted={() => setRefundOpen(false)}
									/>
								</DialogContent>
							</Dialog>
						</section>
					) : null}
				</div>
			</div>
		</AccountSectionShell>
	);
}
