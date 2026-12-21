"use client";

import {
	ArrowRightIcon,
	CalendarCheckIcon,
	CalendarDaysIcon,
	ChevronDownIcon,
	ChevronUpIcon,
	ClockIcon,
	InfoIcon,
	ReceiptTextIcon,
} from "lucide-react";
import { useState } from "react";
import type {
	EnrollmentSubscriptionStatus,
	SanitizedPaymentRecord,
} from "@/api/contracts/learner/subscription";
import AppLink from "@/components/shared/AppLink";
import { Button } from "@/components/ui/button";
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { LEARNER_ROUTES } from "@/config/routes";
import CopyTransactionIdButton from "@/features/learner/subscription/components/CopyTransactionIdButton";
import TestModeBadge from "@/features/learner/subscription/components/TestModeBadge";
import { formatPaymentMethodDisplay } from "@/features/learner/subscription/lib/payment-labels";
import { formatDhakaDateDayMonthYear } from "@/lib/dhaka-date";
import { formatCurrency } from "@/lib/format";

interface SubscriptionSummaryViewProps {
	careerTrackName: string;
	subscription: EnrollmentSubscriptionStatus;
	hasGeneratedSprint: boolean;
	receiptPayment: SanitizedPaymentRecord | null;
	onPurchaseAgain?: () => void;
}

export default function SubscriptionSummaryView({
	careerTrackName,
	subscription,
	hasGeneratedSprint,
	receiptPayment,
	onPurchaseAgain,
}: SubscriptionSummaryViewProps) {
	const [detailsOpen, setDetailsOpen] = useState(true);

	const isExpired = subscription.isPassExpired;
	const canRepurchase = subscription.canRepurchasePass !== false;
	const preservedOnExpiry = subscription.preservedOnExpiry;
	const isTestMode = subscription.activePlanOffer.isTestMode;
	const planName = subscription.activePlanOffer.planName;

	const activatedLabel = subscription.passStartedAt
		? formatDhakaDateDayMonthYear(subscription.passStartedAt)
		: "—";
	const expiresLabel = subscription.passExpiresAt
		? formatDhakaDateDayMonthYear(subscription.passExpiresAt)
		: "—";
	const remainingDays = isExpired ? 0 : subscription.daysRemaining;
	const remainingLabel = `${remainingDays} ${remainingDays === 1 ? "day" : "days"}`;

	const receiptAmountBdt = receiptPayment
		? Math.round(receiptPayment.amountPoisha / 100)
		: null;

	return (
		<div className="mx-auto flex w-full max-w-4xl flex-col gap-6 py-2 sm:py-4">
			<h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-[1.875rem]">
				My subscription
			</h1>

			{/* Top summary banner */}
			<section
				aria-label="Subscription plan summary"
				className="flex flex-col gap-5 bg-surface p-6 sm:flex-row sm:items-center sm:justify-between sm:px-7 sm:py-6 dark:bg-surface-strong/60"
			>
				<div className="min-w-0">
					<p className="inline-flex items-center gap-2 font-mono text-xs font-semibold tracking-[0.14em] text-primary uppercase">
						<span aria-hidden="true" className="size-2 shrink-0 bg-highlight" />
						<span className="break-words">{careerTrackName}</span>
					</p>

					<div className="mt-2 flex flex-wrap items-center gap-3">
						<h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-[1.75rem]">
							{planName}
						</h2>
						{isExpired ? (
							<span className="inline-flex items-center gap-1.5 bg-warning/15 px-2.5 py-0.5 text-xs font-semibold text-warning">
								<span
									aria-hidden="true"
									className="size-2 rounded-full bg-warning"
								/>
								Expired
							</span>
						) : (
							<span className="inline-flex items-center gap-1.5 bg-success/15 px-2.5 py-0.5 text-xs font-semibold text-success">
								<span
									aria-hidden="true"
									className="size-2 rounded-full bg-success"
								/>
								Active
							</span>
						)}
					</div>

					<p className="mt-1.5 text-sm text-muted-foreground">
						One-time payment · No auto-renewal
					</p>
				</div>

				<div className="w-full shrink-0 sm:w-auto">
					{isExpired ? (
						<Button
							type="button"
							size="xl"
							disabled={!canRepurchase}
							onClick={onPurchaseAgain}
							className="h-11 w-full sm:w-auto sm:px-7"
						>
							Purchase Again
							<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
						</Button>
					) : (
						<Button asChild size="xl" className="h-11 w-full sm:w-auto sm:px-7">
							<AppLink href={LEARNER_ROUTES.sprint}>
								{hasGeneratedSprint
									? "Continue Preparation"
									: "Set Up Your Sprint"}
								<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
							</AppLink>
						</Button>
					)}
				</div>
			</section>

			{/* Horizontal 3-column date & remaining time strip */}
			<section
				aria-label="Subscription dates and remaining period"
				className="grid grid-cols-1 divide-y divide-border border border-border bg-card sm:grid-cols-3 sm:divide-x sm:divide-y-0"
			>
				<div className="flex items-center gap-3.5 px-5 py-5 sm:px-6">
					<CalendarCheckIcon
						className="size-6 shrink-0 stroke-[1.6] text-primary"
						aria-hidden="true"
					/>
					<div className="min-w-0">
						<p className="text-xs text-muted-foreground sm:text-[13px]">
							Activated on
						</p>
						<p className="mt-0.5 text-base font-bold text-foreground sm:text-lg">
							{activatedLabel}
						</p>
					</div>
				</div>

				<div className="flex items-center gap-3.5 px-5 py-5 sm:px-6">
					<CalendarDaysIcon
						className="size-6 shrink-0 stroke-[1.6] text-primary"
						aria-hidden="true"
					/>
					<div className="min-w-0">
						<p className="text-xs text-muted-foreground sm:text-[13px]">
							Expires on
						</p>
						<p className="mt-0.5 text-base font-bold text-foreground sm:text-lg">
							{expiresLabel}
						</p>
					</div>
				</div>

				<div className="flex items-center gap-3.5 px-5 py-5 sm:px-6">
					<ClockIcon
						className="size-6 shrink-0 stroke-[1.6] text-primary"
						aria-hidden="true"
					/>
					<div className="min-w-0">
						<p className="text-xs text-muted-foreground sm:text-[13px]">
							Time remaining
						</p>
						<p className="mt-0.5 text-base font-bold text-foreground sm:text-lg">
							{remainingLabel}
						</p>
					</div>
				</div>
			</section>

			{/* Expired-only preserved records notice */}
			{isExpired ? (
				<div className="flex flex-col gap-3 bg-surface p-4 text-xs/relaxed text-muted-foreground sm:text-[13px] dark:bg-surface-strong/60">
					<div className="flex items-start gap-3">
						<InfoIcon
							className="mt-0.5 size-4 shrink-0 text-primary"
							aria-hidden="true"
						/>
						<p>
							Your diagnostic results, score history, achievements, valid
							Readiness Passports, and separately eligible Verified Jobs access
							remain preserved.{" "}
							{canRepurchase
								? "Purchase another 3-Month Pass to resume paid preparation features."
								: "Repurchasing is paused while an existing renewal transaction is pending."}
						</p>
					</div>
					{preservedOnExpiry ? (
						<dl className="grid gap-2 border-t border-border pt-3 text-xs sm:grid-cols-2">
							<div className="flex items-center justify-between gap-2">
								<dt>Diagnostic results</dt>
								<dd className="font-semibold text-foreground">
									{preservedOnExpiry.diagnosticResultsAvailable
										? "Available"
										: "Not yet taken"}
								</dd>
							</div>
							<div className="flex items-center justify-between gap-2">
								<dt>Score history</dt>
								<dd className="font-semibold text-foreground">Preserved</dd>
							</div>
							<div className="flex items-center justify-between gap-2">
								<dt>Valid Readiness Passports</dt>
								<dd className="font-semibold text-foreground">
									{preservedOnExpiry.validPassportsPreserved
										? "Retained"
										: "None active"}
								</dd>
							</div>
							<div className="flex items-center justify-between gap-2">
								<dt>Verified Jobs access</dt>
								<dd className="font-semibold text-foreground">
									{preservedOnExpiry.verifiedJobsEligible
										? "Eligible"
										: "Separate eligibility"}
								</dd>
							</div>
						</dl>
					) : null}
				</div>
			) : null}

			{/* Expandable Payment details card */}
			{receiptPayment ? (
				<Collapsible
					open={detailsOpen}
					onOpenChange={setDetailsOpen}
					className="border border-border bg-card"
				>
					<CollapsibleTrigger className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-surface/60 sm:px-6">
						<span className="flex items-center gap-2.5">
							<ReceiptTextIcon
								className="size-5 shrink-0 text-primary"
								aria-hidden="true"
							/>
							<span className="text-base font-bold tracking-tight text-foreground sm:text-lg">
								Payment details
							</span>
						</span>
						<span className="flex items-center gap-3">
							<TestModeBadge visible={isTestMode} />
							{detailsOpen ? (
								<ChevronUpIcon
									className="size-4 text-muted-foreground"
									aria-hidden="true"
								/>
							) : (
								<ChevronDownIcon
									className="size-4 text-muted-foreground"
									aria-hidden="true"
								/>
							)}
						</span>
					</CollapsibleTrigger>

					<CollapsibleContent className="border-t border-border px-5 py-5 sm:px-6">
						<dl className="flex flex-col gap-3.5 text-sm sm:text-[15px]">
							<div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
								<dt className="text-muted-foreground">Amount paid</dt>
								<dd className="font-semibold text-foreground tabular-nums sm:text-right">
									{receiptAmountBdt !== null
										? formatCurrency(receiptAmountBdt, receiptPayment.currency)
										: "—"}
								</dd>
							</div>

							<div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
								<dt className="text-muted-foreground">Payment method</dt>
								<dd className="font-semibold text-foreground sm:text-right">
									{formatPaymentMethodDisplay(receiptPayment)}
								</dd>
							</div>

							<div className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
								<dt className="text-muted-foreground">Transaction ID</dt>
								<dd className="flex min-w-0 items-center gap-1.5 sm:justify-end">
									<span className="font-semibold break-all text-foreground">
										{receiptPayment.providerRef}
									</span>
									<CopyTransactionIdButton
										transactionId={receiptPayment.providerRef}
									/>
								</dd>
							</div>
						</dl>
					</CollapsibleContent>
				</Collapsible>
			) : null}
		</div>
	);
}
