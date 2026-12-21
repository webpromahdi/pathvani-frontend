"use client";

import {
	ArrowLeftIcon,
	ArrowRightIcon,
	AwardIcon,
	BanIcon,
	CalendarDaysIcon,
	CheckCircle2Icon,
	ClockIcon,
	ExternalLinkIcon,
	FileTextIcon,
	Gamepad2Icon,
	InfoIcon,
	Loader2Icon,
	LockIcon,
	type LucideIcon,
	RefreshCwIcon,
	ShieldAlertIcon,
	ShieldCheckIcon,
	SparklesIcon,
	UsersIcon,
	VideoIcon,
	XCircleIcon,
} from "lucide-react";
import { useState } from "react";
import type {
	PassPlanDisclosure,
	PaymentFlowState,
	SanitizedPaymentRecord,
} from "@/api/contracts/learner/subscription";
import AppLink from "@/components/shared/AppLink";
import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { ROUTES } from "@/config/routes";
import CopyTransactionIdButton from "@/features/learner/subscription/components/CopyTransactionIdButton";
import TestModeBadge from "@/features/learner/subscription/components/TestModeBadge";
import {
	type CheckoutEligibilityResult,
	type PassIncludedBenefit,
	resolvePassBenefits,
} from "@/features/learner/subscription/lib/subscription-selectors";
import { formatCurrency } from "@/lib/format";

const BENEFIT_ICONS: Record<string, LucideIcon> = {
	sprint: CalendarDaysIcon,
	career_quest: Gamepad2Icon,
	ai_coach: SparklesIcon,
	peer_interviews: UsersIcon,
	cv_studio: FileTextIcon,
	pro_interviews: VideoIcon,
	readiness_passport: AwardIcon,
};

interface SslCommerzCheckoutViewProps {
	careerTrackName: string;
	careerTrackCategory: string;
	plan: PassPlanDisclosure;
	includedBenefits?: PassIncludedBenefit[];
	paymentState: PaymentFlowState;
	activePayment: SanitizedPaymentRecord | null;
	eligibility: CheckoutEligibilityResult;
	statusError: string | null;
	statusNote: string | null;
	isCheckingStatus: boolean;
	showBackToExpiredSummary?: boolean;
	onBackToExpiredSummary?: () => void;
	onContinueToSslCommerz: () => void;
	onCheckPendingStatus: (paymentId: string) => void;
	onRetry: (terminalPaymentId?: string | null) => void;
}

function getInFlightLabel(state: PaymentFlowState): string | null {
	switch (state) {
		case "initiating":
			return "Initializing payment...";
		case "processing":
			return "Redirecting to SSLCommerz...";
		case "verifying":
			return "Verifying payment...";
		default:
			return null;
	}
}

export default function SslCommerzCheckoutView({
	careerTrackName,
	careerTrackCategory,
	plan,
	includedBenefits,
	paymentState,
	activePayment,
	eligibility,
	statusError,
	statusNote,
	isCheckingStatus,
	showBackToExpiredSummary = false,
	onBackToExpiredSummary,
	onContinueToSslCommerz,
	onCheckPendingStatus,
	onRetry,
}: SslCommerzCheckoutViewProps) {
	// Terms checkbox MUST initially be unchecked; opening Terms never auto-accepts.
	const [acceptedTerms, setAcceptedTerms] = useState(false);
	const [termsDialogOpen, setTermsDialogOpen] = useState(false);

	const benefits =
		includedBenefits && includedBenefits.length > 0
			? includedBenefits
			: resolvePassBenefits(plan);

	const priceBdt = Math.round(plan.pricePoisha / 100);
	const formattedPrice = formatCurrency(priceBdt, plan.currency);
	const inFlightLabel = getInFlightLabel(paymentState);
	const isInFlight =
		paymentState === "initiating" ||
		paymentState === "processing" ||
		paymentState === "verifying";
	const isPendingState = paymentState === "pending" && activePayment !== null;
	const isUnderReviewState =
		paymentState === "under_review" && activePayment !== null;
	const isFailedOrCancelled =
		paymentState === "failed" || paymentState === "cancelled";

	const canSubmit =
		acceptedTerms &&
		eligibility.eligible &&
		!isInFlight &&
		!isPendingState &&
		!isUnderReviewState;

	const resumableGatewayUrl =
		activePayment?.gatewayUrl &&
		(activePayment.gatewayUrl.startsWith("https://") ||
			activePayment.gatewayUrl.startsWith("http://"))
			? activePayment.gatewayUrl
			: null;

	return (
		<div className="mx-auto flex w-full max-w-5xl flex-col gap-6 py-2 sm:py-4">
			{showBackToExpiredSummary && onBackToExpiredSummary ? (
				<div>
					<Button
						type="button"
						variant="ghost"
						size="sm"
						onClick={onBackToExpiredSummary}
						className="-ml-2 text-muted-foreground hover:text-foreground"
					>
						<ArrowLeftIcon data-icon="inline-start" aria-hidden="true" />
						Back to subscription summary
					</Button>
				</div>
			) : null}

			<div className="grid gap-8 lg:grid-cols-12 lg:items-start xl:gap-12">
				{/* LEFT COLUMN: Read-only Career Track, Pass overview, What's included, Eligibility notice */}
				<div className="flex min-w-0 flex-col lg:col-span-6">
					<p className="inline-flex items-center gap-2 font-mono text-xs font-semibold tracking-[0.14em] text-primary uppercase">
						<span aria-hidden="true" className="size-2 shrink-0 bg-highlight" />
						<span className="break-words">{careerTrackName}</span>
					</p>

					<h1 className="mt-2.5 text-3xl font-bold tracking-tight text-foreground sm:text-[2.25rem] sm:leading-[1.12]">
						{plan.planName}
					</h1>

					<p className="mt-2 text-sm/relaxed text-muted-foreground sm:text-[15px]">
						Three months of preparation for {careerTrackCategory}.
					</p>

					{/* Mobile-only early total visibility */}
					<div className="mt-5 flex items-baseline justify-between gap-3 border border-border bg-card px-4 py-3 lg:hidden">
						<div className="min-w-0">
							<p className="text-xs font-medium text-foreground">
								Total payable
							</p>
							<p className="text-[11px] text-muted-foreground">
								One-time payment · No auto-renewal
							</p>
						</div>
						<p className="shrink-0 text-xl font-bold tracking-tight text-foreground tabular-nums">
							{formattedPrice}
						</p>
					</div>

					<hr className="my-6 border-border" />

					{benefits.length > 0 ? (
						<section aria-labelledby="whats-included-heading">
							<h2
								id="whats-included-heading"
								className="text-xl font-bold tracking-tight text-foreground"
							>
								What&apos;s included
							</h2>

							<ul className="mt-5 flex flex-col gap-4">
								{benefits.map((benefit) => {
									const Icon = BENEFIT_ICONS[benefit.id] ?? CheckCircle2Icon;
									return (
										<li
											key={benefit.id}
											className="flex items-center gap-3.5 text-sm text-foreground sm:text-[15px]"
										>
											<Icon
												className="size-5 shrink-0 stroke-[1.6] text-primary"
												aria-hidden="true"
											/>
											<span>{benefit.label}</span>
										</li>
									);
								})}
							</ul>
						</section>
					) : null}

					<div className="mt-7 flex items-start gap-3 bg-surface p-4 text-xs/relaxed text-muted-foreground sm:text-[13px] dark:bg-surface-strong/60">
						<InfoIcon
							className="mt-0.5 size-4 shrink-0 text-primary"
							aria-hidden="true"
						/>
						<p>
							Professional mock interviews and the Readiness Passport have
							separate eligibility requirements.
						</p>
					</div>
				</div>

				{/* RIGHT COLUMN: Single bordered Payment Summary panel */}
				<aside
					aria-labelledby="payment-summary-heading"
					className="flex min-w-0 flex-col border border-border bg-card p-6 sm:p-7 lg:col-span-6"
				>
					<div className="flex flex-wrap items-center justify-between gap-3">
						<h2
							id="payment-summary-heading"
							className="text-xl font-bold tracking-tight text-foreground"
						>
							Payment summary
						</h2>
						<TestModeBadge visible={plan.isTestMode} />
					</div>

					<div className="mt-5 flex items-baseline justify-between gap-4 text-sm sm:text-[15px]">
						<span className="font-semibold text-foreground">
							{plan.planName}
						</span>
						<span className="text-muted-foreground">One-time payment</span>
					</div>

					<hr className="my-4 border-border" />

					<div className="flex items-start justify-between gap-4">
						<div>
							<p className="text-base font-semibold text-foreground">
								Total payable
							</p>
							<p className="mt-0.5 text-xs text-muted-foreground">
								No auto-renewal
							</p>
						</div>
						<p className="text-2xl font-bold tracking-tight text-foreground tabular-nums sm:text-[1.75rem]">
							{formattedPrice}
						</p>
					</div>

					{/* Non-interactive SSLCommerz information section */}
					<div className="mt-5 flex items-start gap-3.5 bg-surface p-4 dark:bg-surface-strong/60">
						<ShieldCheckIcon
							className="mt-0.5 size-6 shrink-0 stroke-[1.7] text-primary"
							aria-hidden="true"
						/>
						<div className="min-w-0">
							<p className="text-sm font-bold text-foreground">
								SSLCommerz checkout
							</p>
							<p className="mt-0.5 text-xs/relaxed text-muted-foreground sm:text-[13px]">
								Choose your payment method on SSLCommerz, then return to
								Pathvani.
							</p>
						</div>
					</div>

					{/* Inline Payment Processing / Verifying indicator */}
					{isInFlight && inFlightLabel ? (
						<div
							role="status"
							aria-live="polite"
							className="mt-5 flex flex-col gap-3 border border-primary/30 bg-surface p-4"
						>
							<div className="flex items-center gap-3">
								<Loader2Icon
									className="size-4 shrink-0 animate-spin text-primary"
									aria-hidden="true"
								/>
								<p className="text-sm font-semibold text-foreground">
									{inFlightLabel}
								</p>
							</div>
							{activePayment ? (
								<div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
									<span>Transaction reference</span>
									<span className="font-mono font-semibold break-all text-foreground">
										{activePayment.providerRef}
									</span>
								</div>
							) : null}
							{paymentState === "processing" && activePayment ? (
								<Button
									type="button"
									variant="outline"
									size="lg"
									className="w-full"
									disabled={isCheckingStatus}
									onClick={() => onCheckPendingStatus(activePayment.id)}
								>
									<RefreshCwIcon
										data-icon="inline-start"
										className={isCheckingStatus ? "animate-spin" : undefined}
										aria-hidden="true"
									/>
									{isCheckingStatus
										? "Checking status..."
										: "Check Payment Status"}
								</Button>
							) : null}
						</div>
					) : null}

					{/* Inline Payment Pending verification panel (persists across refresh, blocks new attempts) */}
					{isPendingState ? (
						<div
							role="status"
							aria-live="polite"
							className="mt-5 flex flex-col gap-4 border border-warning/40 bg-surface p-4 sm:p-5"
						>
							<div className="flex items-start gap-3">
								{isCheckingStatus ? (
									<Loader2Icon
										className="mt-0.5 size-5 shrink-0 animate-spin text-primary"
										aria-hidden="true"
									/>
								) : (
									<ClockIcon
										className="mt-0.5 size-5 shrink-0 text-warning"
										aria-hidden="true"
									/>
								)}
								<div className="min-w-0 flex-1">
									<p className="text-sm font-semibold text-foreground">
										We&apos;re verifying your payment
									</p>
									<p className="mt-1 text-xs/relaxed text-muted-foreground">
										Your 3-Month Pass activates only after SSLCommerz confirms
										this transaction. Starting a new payment is paused while
										this transaction remains unresolved.
									</p>
								</div>
							</div>

							<div className="flex flex-wrap items-center justify-between gap-2 border-y border-border py-2.5 text-xs">
								<span className="text-muted-foreground">
									Transaction reference
								</span>
								<div className="flex min-w-0 items-center gap-1.5">
									<span className="font-mono font-semibold break-all text-foreground">
										{activePayment.providerRef}
									</span>
									<CopyTransactionIdButton
										transactionId={activePayment.providerRef}
									/>
								</div>
							</div>

							{statusError ? (
								<p role="alert" className="text-xs/relaxed text-destructive">
									{statusError}
								</p>
							) : statusNote ? (
								<p className="text-xs/relaxed text-muted-foreground">
									{statusNote}
								</p>
							) : null}

							<div className="flex flex-col gap-2.5">
								<Button
									type="button"
									size="xl"
									className="w-full"
									disabled={isCheckingStatus}
									onClick={() => onCheckPendingStatus(activePayment.id)}
								>
									<RefreshCwIcon
										data-icon="inline-start"
										className={isCheckingStatus ? "animate-spin" : undefined}
										aria-hidden="true"
									/>
									{isCheckingStatus
										? "Checking payment status..."
										: "Check Payment Status"}
								</Button>
								{resumableGatewayUrl ? (
									<Button
										type="button"
										variant="outline"
										size="lg"
										className="w-full"
										disabled={isCheckingStatus}
										onClick={() => window.location.assign(resumableGatewayUrl)}
									>
										Resume SSLCommerz Checkout
										<ExternalLinkIcon
											data-icon="inline-end"
											aria-hidden="true"
										/>
									</Button>
								) : null}
								<p className="text-center text-xs text-muted-foreground">
									Need assistance?{" "}
									<AppLink
										href={ROUTES.contact}
										className="font-medium text-primary underline underline-offset-4 hover:text-primary/80"
									>
										Contact support
									</AppLink>
								</p>
							</div>
						</div>
					) : null}

					{/* Inline Payment Under Risk Review panel (persists across refresh, blocks new attempts) */}
					{isUnderReviewState ? (
						<div
							role="status"
							aria-live="polite"
							className="mt-5 flex flex-col gap-4 border border-warning/50 bg-surface p-4 sm:p-5"
						>
							<div className="flex items-start gap-3">
								{isCheckingStatus ? (
									<Loader2Icon
										className="mt-0.5 size-5 shrink-0 animate-spin text-primary"
										aria-hidden="true"
									/>
								) : (
									<ShieldAlertIcon
										className="mt-0.5 size-5 shrink-0 text-warning"
										aria-hidden="true"
									/>
								)}
								<div className="min-w-0 flex-1">
									<p className="text-sm font-semibold text-foreground">
										Payment under manual risk review
									</p>
									<p className="mt-1 text-xs/relaxed text-muted-foreground">
										SSLCommerz flagged this transaction for manual verification.
										Pathvani Platform Admin will review it before activating
										your 3-Month Pass. Starting a new payment is paused while
										this review is in progress.
									</p>
									{activePayment.riskTitle ? (
										<p className="mt-1.5 text-xs font-medium text-warning">
											Review reason: {activePayment.riskTitle}
										</p>
									) : null}
								</div>
							</div>

							<div className="flex flex-wrap items-center justify-between gap-2 border-y border-border py-2.5 text-xs">
								<span className="text-muted-foreground">
									Transaction reference
								</span>
								<div className="flex min-w-0 items-center gap-1.5">
									<span className="font-mono font-semibold break-all text-foreground">
										{activePayment.providerRef}
									</span>
									<CopyTransactionIdButton
										transactionId={activePayment.providerRef}
									/>
								</div>
							</div>

							{statusError ? (
								<p role="alert" className="text-xs/relaxed text-destructive">
									{statusError}
								</p>
							) : statusNote ? (
								<p className="text-xs/relaxed text-muted-foreground">
									{statusNote}
								</p>
							) : null}

							<div className="flex flex-col gap-2.5">
								<Button
									type="button"
									size="xl"
									className="w-full"
									disabled={isCheckingStatus}
									onClick={() => onCheckPendingStatus(activePayment.id)}
								>
									<RefreshCwIcon
										data-icon="inline-start"
										className={isCheckingStatus ? "animate-spin" : undefined}
										aria-hidden="true"
									/>
									{isCheckingStatus
										? "Checking review status..."
										: "Check Review Status"}
								</Button>
								<p className="text-center text-xs text-muted-foreground">
									Questions about this review?{" "}
									<AppLink
										href={ROUTES.contact}
										className="font-medium text-primary underline underline-offset-4 hover:text-primary/80"
									>
										Contact support
									</AppLink>
								</p>
							</div>
						</div>
					) : null}

					{/* Inline Payment Failed / Cancelled message (preserves checkout details, allows deliberate retry) */}
					{isFailedOrCancelled ? (
						<div
							role="alert"
							className={
								paymentState === "failed"
									? "mt-5 flex flex-col gap-3 border border-destructive/35 bg-destructive/5 p-4"
									: "mt-5 flex flex-col gap-3 border border-border bg-surface p-4"
							}
						>
							<div className="flex items-start gap-3">
								{paymentState === "failed" ? (
									<XCircleIcon
										className="mt-0.5 size-5 shrink-0 text-destructive"
										aria-hidden="true"
									/>
								) : (
									<BanIcon
										className="mt-0.5 size-5 shrink-0 text-muted-foreground"
										aria-hidden="true"
									/>
								)}
								<div className="min-w-0 flex-1">
									<p className="text-sm font-semibold text-foreground">
										{paymentState === "cancelled"
											? "Payment cancelled"
											: "Payment failed"}
									</p>
									<p className="mt-1 text-xs/relaxed text-muted-foreground">
										{statusError ??
											activePayment?.failureReason ??
											(paymentState === "cancelled"
												? "Your SSLCommerz payment was cancelled before completion. No money was charged."
												: "We could not confirm your payment with SSLCommerz. No pass was activated.")}
									</p>
									{activePayment ? (
										<p className="mt-1.5 font-mono text-[11px] break-all text-muted-foreground">
											Reference: {activePayment.providerRef}
										</p>
									) : null}
								</div>
							</div>
							<Button
								type="button"
								variant="outline"
								size="lg"
								className="w-full sm:w-fit"
								onClick={() => onRetry(activePayment?.id)}
							>
								Try Again
							</Button>
						</div>
					) : null}

					<hr className="my-5 border-border" />

					{/* Refund & Service Policy accordion */}
					<Accordion type="single" collapsible className="w-full">
						<AccordionItem value="refund-service-policy" className="border-b-0">
							<AccordionTrigger className="py-1 text-sm font-semibold text-foreground hover:no-underline">
								Refund &amp; Service Policy
							</AccordionTrigger>
							<AccordionContent className="pt-3 pb-1 text-xs/relaxed text-muted-foreground">
								<p>{plan.refundPolicyDisclosure}</p>
								<ul className="mt-3 list-disc space-y-1.5 pl-4">
									{plan.serviceConditions.map((condition) => (
										<li key={condition}>{condition}</li>
									))}
								</ul>
							</AccordionContent>
						</AccordionItem>
					</Accordion>

					<hr className="my-5 border-border" />

					{/* Terms & Conditions acceptance checkbox — always unchecked initially */}
					{!isPendingState && !isUnderReviewState ? (
						<>
							<div className="flex items-start gap-3">
								<Checkbox
									id="subscription-accept-terms"
									checked={acceptedTerms}
									disabled={isInFlight}
									onCheckedChange={(checked) =>
										setAcceptedTerms(checked === true)
									}
									className="mt-0.5"
								/>
								<div className="flex flex-wrap items-baseline gap-x-1 text-sm/relaxed text-foreground">
									<Label
										htmlFor="subscription-accept-terms"
										className="cursor-pointer text-sm font-normal text-foreground"
									>
										I agree to the
									</Label>
									<button
										type="button"
										onClick={(event) => {
											event.preventDefault();
											event.stopPropagation();
											setTermsDialogOpen(true);
										}}
										className="font-medium text-primary underline underline-offset-4 transition-colors hover:text-primary/80"
									>
										Terms &amp; Conditions
									</button>
								</div>
							</div>

							<Button
								type="button"
								size="xl"
								disabled={!canSubmit}
								onClick={onContinueToSslCommerz}
								className="mt-5 h-12 w-full text-[15px] font-semibold"
							>
								{isInFlight ? (
									<>
										<Loader2Icon
											data-icon="inline-start"
											className="animate-spin"
											aria-hidden="true"
										/>
										{inFlightLabel ?? "Processing..."}
									</>
								) : (
									<>
										Continue to SSLCommerz
										<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
									</>
								)}
							</Button>

							{plan.isTestMode ? (
								<p className="mt-3.5 flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
									<LockIcon className="size-3.5 shrink-0" aria-hidden="true" />
									<span>Test payment · No money will be charged</span>
								</p>
							) : null}
						</>
					) : null}
				</aside>
			</div>

			{/* Terms & Conditions Modal — opening or closing NEVER toggles acceptance */}
			<Dialog open={termsDialogOpen} onOpenChange={setTermsDialogOpen}>
				<DialogContent className="sm:max-w-lg">
					<DialogHeader>
						<DialogTitle>Terms &amp; Conditions</DialogTitle>
						<DialogDescription>
							Review Pathvani&apos;s 3-Month Pass service conditions and refund
							policy before accepting.
						</DialogDescription>
					</DialogHeader>
					<div className="flex max-h-[55vh] flex-col gap-4 overflow-y-auto py-1 text-sm/relaxed text-muted-foreground">
						<div className="bg-surface p-4 text-xs/relaxed text-foreground">
							<p className="font-semibold">Refund policy</p>
							<p className="mt-1 text-muted-foreground">
								{plan.refundPolicyDisclosure}
							</p>
						</div>
						<div>
							<p className="text-xs font-semibold tracking-wide text-foreground uppercase">
								Service conditions
							</p>
							<ul className="mt-2 list-disc space-y-2 pl-4 text-xs/relaxed">
								{plan.serviceConditions.map((condition) => (
									<li key={condition}>{condition}</li>
								))}
							</ul>
						</div>
						<p className="text-xs">
							Full legal documentation will also be published on our{" "}
							<AppLink
								href={ROUTES.terms}
								target="_blank"
								rel="noreferrer"
								className="font-medium text-primary underline underline-offset-4"
							>
								Terms page
							</AppLink>
							.
						</p>
					</div>
					<DialogFooter>
						<Button
							type="button"
							variant="outline"
							onClick={() => setTermsDialogOpen(false)}
						>
							Close
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</div>
	);
}
