"use client";

import { ArrowRightIcon, CheckIcon, ReceiptTextIcon } from "lucide-react";
import type { SanitizedPaymentRecord } from "@/api/contracts/learner/subscription";
import AppLink from "@/components/shared/AppLink";
import { Button } from "@/components/ui/button";
import { LEARNER_ROUTES } from "@/config/routes";
import CopyTransactionIdButton from "@/features/learner/subscription/components/CopyTransactionIdButton";
import TestModeBadge from "@/features/learner/subscription/components/TestModeBadge";
import { formatPaymentMethodDisplay } from "@/features/learner/subscription/lib/payment-labels";
import { formatDhakaDateDayMonthYear } from "@/lib/dhaka-date";
import { formatCurrency } from "@/lib/format";

interface PaymentSuccessViewProps {
	careerTrackName: string;
	payment: SanitizedPaymentRecord;
	activatedAt: string | null;
	expiresAt: string | null;
	isTestMode: boolean;
	onContinueToSprint?: () => void;
}

export default function PaymentSuccessView({
	careerTrackName,
	payment,
	activatedAt,
	expiresAt,
	isTestMode,
	onContinueToSprint,
}: PaymentSuccessViewProps) {
	const amountBdt = Math.round(payment.amountPoisha / 100);
	const formattedAmount = formatCurrency(amountBdt, payment.currency);
	const paymentMethodLabel = formatPaymentMethodDisplay(payment);
	const activatedLabel = activatedAt
		? formatDhakaDateDayMonthYear(activatedAt)
		: "—";
	const expiresLabel = expiresAt ? formatDhakaDateDayMonthYear(expiresAt) : "—";

	return (
		<div className="mx-auto flex w-full max-w-xl flex-col items-center py-4 sm:py-8">
			<div
				aria-hidden="true"
				className="flex size-14 items-center justify-center rounded-full bg-success/15 text-success"
			>
				<CheckIcon className="size-7 stroke-[2.5]" />
			</div>

			<h1 className="mt-5 text-center text-3xl font-bold tracking-tight text-foreground sm:text-[2.25rem]">
				Payment successful
			</h1>

			<p className="mt-2 text-center text-base text-muted-foreground">
				Your 3-Month Pass is active.
			</p>

			<section
				aria-labelledby="success-payment-details-heading"
				className="mt-8 w-full border border-border bg-card"
			>
				<div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4 sm:px-6">
					<div className="flex items-center gap-2.5">
						<ReceiptTextIcon
							className="size-5 shrink-0 text-primary"
							aria-hidden="true"
						/>
						<h2
							id="success-payment-details-heading"
							className="text-base font-bold tracking-tight text-foreground sm:text-lg"
						>
							Payment details
						</h2>
					</div>
					<TestModeBadge visible={isTestMode} />
				</div>

				<dl className="flex flex-col gap-3.5 px-5 py-5 text-sm sm:px-6 sm:text-[15px]">
					<div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
						<dt className="text-muted-foreground">Career track</dt>
						<dd className="font-semibold text-foreground sm:text-right">
							{careerTrackName}
						</dd>
					</div>

					<div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
						<dt className="text-muted-foreground">Payment method</dt>
						<dd className="font-semibold text-foreground sm:text-right">
							{paymentMethodLabel}
						</dd>
					</div>

					<div className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
						<dt className="text-muted-foreground">Transaction ID</dt>
						<dd className="flex min-w-0 items-center gap-1.5 sm:justify-end">
							<span className="font-semibold break-all text-foreground">
								{payment.providerRef}
							</span>
							<CopyTransactionIdButton transactionId={payment.providerRef} />
						</dd>
					</div>

					<div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
						<dt className="text-muted-foreground">Activated on</dt>
						<dd className="font-semibold text-foreground sm:text-right">
							{activatedLabel}
						</dd>
					</div>

					<div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
						<dt className="text-muted-foreground">Expires on</dt>
						<dd className="font-semibold text-foreground sm:text-right">
							{expiresLabel}
						</dd>
					</div>
				</dl>

				<div className="flex items-baseline justify-between gap-4 border-t border-border px-5 py-4 sm:px-6">
					<span className="text-base font-semibold text-foreground">
						Amount paid
					</span>
					<span className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
						{formattedAmount}
					</span>
				</div>
			</section>

			<Button
				asChild
				size="xl"
				className="mt-6 h-12 w-full text-[15px] font-semibold"
			>
				<AppLink href={LEARNER_ROUTES.sprint} onClick={onContinueToSprint}>
					Set Up Your Sprint
					<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
				</AppLink>
			</Button>

			{isTestMode ? (
				<p className="mt-3.5 text-center text-xs text-muted-foreground sm:text-[13px]">
					Test payment · No money was charged
				</p>
			) : null}
		</div>
	);
}
