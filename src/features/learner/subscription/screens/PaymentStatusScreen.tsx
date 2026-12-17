"use client";

import { ArrowRightIcon, RefreshCwIcon } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type {
	PaymentSettlementResult,
	PaymentVerificationOutcome,
} from "@/api/contracts/learner/subscription";
import { getErrorMessage } from "@/api/errors";
import AppLink from "@/components/shared/AppLink";
import { LoadingState } from "@/components/shared/QueryState";
import { Button } from "@/components/ui/button";
import { LEARNER_ROUTES } from "@/config/routes";
import PaymentResultView from "@/features/learner/subscription/components/PaymentResultView";
import PaymentStatusBadge from "@/features/learner/subscription/components/PaymentStatusBadge";
import {
	usePaymentDetail,
	useVerifyPayment,
} from "@/features/learner/subscription/hooks/use-subscription";
import { getPaymentProviderLabel } from "@/features/learner/subscription/lib/payment-labels";
import { formatIsoTimestampInDhaka } from "@/lib/dhaka-date";
import { formatCurrency } from "@/lib/format";

const VALID_OUTCOMES: readonly PaymentVerificationOutcome[] = [
	"completed",
	"pending",
	"failed",
	"cancelled",
];

function parseOutcome(raw: string | null): PaymentVerificationOutcome | null {
	if (!raw) return null;
	return VALID_OUTCOMES.includes(raw as PaymentVerificationOutcome)
		? (raw as PaymentVerificationOutcome)
		: null;
}

export default function PaymentStatusView() {
	const searchParams = useSearchParams();
	const paymentId = searchParams.get("paymentId");
	const redirectOutcome = parseOutcome(searchParams.get("outcome"));
	const token = searchParams.get("token") ?? undefined;

	const paymentQuery = usePaymentDetail(paymentId);
	const verify = useVerifyPayment();
	const [settlement, setSettlement] = useState<PaymentSettlementResult | null>(
		null,
	);
	const [verifyError, setVerifyError] = useState<string | null>(null);
	const attemptedKeyRef = useRef<string | null>(null);

	const runVerification = (outcome: PaymentVerificationOutcome) => {
		if (!paymentId || verify.isPending) return;
		setVerifyError(null);
		verify.mutate(
			{
				paymentId,
				input: {
					outcome,
					sandboxToken: token,
				},
			},
			{
				onSuccess: (result) => {
					setSettlement(result);
				},
				onError: (error) => {
					const message = getErrorMessage(error);
					setVerifyError(message);
					toast.error(message);
				},
			},
		);
	};

	useEffect(() => {
		if (!paymentId || !redirectOutcome) return;
		if (!paymentQuery.data) return;
		const key = `${paymentId}:${redirectOutcome}`;
		if (attemptedKeyRef.current === key) return;

		const currentStatus = paymentQuery.data.payment.status;
		// Trigger server-style verification only while pending (or idempotently on completed redirect)
		if (currentStatus === "pending") {
			attemptedKeyRef.current = key;
			verify.mutate(
				{
					paymentId,
					input: {
						outcome: redirectOutcome,
						sandboxToken: token,
					},
				},
				{
					onSuccess: (result) => {
						setSettlement(result);
					},
					onError: (error) => {
						setVerifyError(getErrorMessage(error));
					},
				},
			);
		} else {
			attemptedKeyRef.current = key;
		}
	}, [paymentId, redirectOutcome, paymentQuery.data, token, verify.mutate]);

	if (!paymentId) {
		return (
			<PaymentResultView
				tone="failed"
				eyebrow="Payment status"
				title="Missing transaction reference"
				description="We could not locate a payment reference in this URL. Check your payment history or start a new checkout."
				details={[]}
				actions={
					<>
						<Button asChild size="xl">
							<AppLink href={LEARNER_ROUTES.accountPayments}>
								View Payment History
							</AppLink>
						</Button>
						<Button asChild variant="outline" size="xl">
							<AppLink href={LEARNER_ROUTES.checkout}>Go to Checkout</AppLink>
						</Button>
					</>
				}
			/>
		);
	}

	if (paymentQuery.isPending) {
		return <LoadingState label="Loading transaction details" />;
	}

	if (paymentQuery.isError || !paymentQuery.data) {
		return (
			<PaymentResultView
				tone="failed"
				eyebrow="Verification error"
				title="Transaction not found"
				description="We could not retrieve this payment record for your account."
				details={[]}
				actions={
					<>
						<Button asChild size="xl">
							<AppLink href={LEARNER_ROUTES.accountPayments}>
								Payment History
							</AppLink>
						</Button>
						<Button asChild variant="outline" size="xl">
							<AppLink href={LEARNER_ROUTES.home}>Return to Dashboard</AppLink>
						</Button>
					</>
				}
			/>
		);
	}

	const payment = settlement?.payment ?? paymentQuery.data.payment;
	const amountBdt = Math.round(payment.amountPoisha / 100);
	const amountText = `${formatCurrency(amountBdt, payment.currency)} ${payment.currency}`;

	// Active verification spinner
	if (verify.isPending) {
		return (
			<PaymentResultView
				tone="verifying"
				eyebrow="Verifying transaction"
				title="Confirming payment with gateway…"
				description="Subscription access activates only after mock payment verification completes. Please wait."
				details={[
					{ label: "Reference", value: payment.providerRef, mono: true },
					{
						label: "Payment method",
						value: getPaymentProviderLabel(payment.provider),
					},
					{ label: "Amount", value: amountText, mono: true },
				]}
				actions={
					<Button size="xl" disabled>
						Verifying payment…
					</Button>
				}
			/>
		);
	}

	// Verified & Activated
	if (payment.status === "completed") {
		const batch = settlement?.batchPlacement?.batch ?? null;
		const batchMeta = payment.batchPlacement;
		const passExpiresAt = settlement?.enrollment?.passExpiresAt ?? null;
		const passStartedAt =
			settlement?.enrollment?.passStartedAt ?? payment.settledAt;

		return (
			<PaymentResultView
				tone="completed"
				eyebrow={
					settlement?.alreadySettled
						? "Already verified · Idempotent check"
						: "Payment verified"
				}
				title="Your 3-Month Pass is now active"
				description={
					settlement?.alreadySettled
						? "This transaction was already verified. No duplicate charge, extension, or Batch membership was created."
						: "Your payment has been verified, your 90-day preparation pass is active, and you have been automatically placed into an eligible Batch."
				}
				details={[
					{ label: "Reference", value: payment.providerRef, mono: true },
					{
						label: "Status",
						value: <PaymentStatusBadge status={payment.status} />,
					},
					{
						label: "Payment method",
						value: getPaymentProviderLabel(payment.provider),
					},
					{
						label: "Amount paid",
						value: `${amountText} (Illustrative · One-time)`,
						mono: true,
					},
					...(payment.careerTrack
						? [{ label: "Career Track", value: payment.careerTrack.name }]
						: []),
					...(passStartedAt
						? [
								{
									label: "Activated",
									value: formatIsoTimestampInDhaka(passStartedAt),
									mono: true,
								},
							]
						: []),
					...(passExpiresAt
						? [
								{
									label: "Valid until",
									value: formatIsoTimestampInDhaka(passExpiresAt),
									mono: true,
								},
							]
						: []),
					...(batch || batchMeta
						? [
								{
									label: "Assigned Batch",
									value: batch
										? `${batch.name} (${batch.code}) · ${batch.enrolledCount}/${batch.capacity} learners`
										: `${batchMeta?.batchName} (${batchMeta?.batchCode})`,
								},
							]
						: []),
				]}
				notice={
					<div className="flex flex-col gap-1">
						{settlement?.batchPlacement?.autoCreatedBatch ? (
							<p className="font-medium">
								A new compatible Batch was automatically opened for your Career
								Track because existing Batches were at capacity.
							</p>
						) : null}
						<p className="text-muted-foreground">
							No automatic renewal applies. Professional Mock Interviews,
							Readiness Passport, and Verified Jobs unlock separately through
							assessment eligibility.
						</p>
					</div>
				}
				actions={
					<>
						<Button asChild size="xl">
							<AppLink href={LEARNER_ROUTES.sprint}>
								Set Up Your Sprint
								<ArrowRightIcon data-icon="inline-end" />
							</AppLink>
						</Button>
						<Button asChild variant="outline" size="xl">
							<AppLink href={LEARNER_ROUTES.home}>Go to Dashboard</AppLink>
						</Button>
						<Button asChild variant="ghost" size="xl">
							<AppLink href={LEARNER_ROUTES.accountBatch}>My Batch</AppLink>
						</Button>
					</>
				}
			/>
		);
	}

	// Pending state (pass NOT activated)
	if (payment.status === "pending") {
		return (
			<PaymentResultView
				tone="pending"
				eyebrow="Verification pending"
				title="Payment confirmation is still pending"
				description="Your payment has not yet been confirmed by the gateway. Paid preparation and Batch placement remain inactive until verification succeeds."
				details={[
					{ label: "Reference", value: payment.providerRef, mono: true },
					{
						label: "Status",
						value: <PaymentStatusBadge status={payment.status} />,
					},
					{
						label: "Payment method",
						value: getPaymentProviderLabel(payment.provider),
					},
					{ label: "Amount", value: amountText, mono: true },
					{ label: "3-Month Pass access", value: "Not activated yet" },
				]}
				notice={
					verifyError ? (
						<p className="text-destructive">{verifyError}</p>
					) : (
						<p className="text-muted-foreground">
							You can re-check status below or complete sandbox verification
							once gateway settlement is ready.
						</p>
					)
				}
				actions={
					<>
						<Button
							type="button"
							size="xl"
							disabled={verify.isPending}
							onClick={() => runVerification("completed")}
						>
							Confirm Sandbox Verification
						</Button>
						<Button
							type="button"
							variant="outline"
							size="xl"
							disabled={verify.isPending}
							onClick={() => {
								runVerification("pending");
								toast.info(
									"Transaction is still pending gateway confirmation.",
								);
							}}
						>
							<RefreshCwIcon data-icon="inline-start" />
							Check Status
						</Button>
						<Button asChild variant="ghost" size="xl">
							<AppLink href={LEARNER_ROUTES.accountPayments}>
								Payment History
							</AppLink>
						</Button>
					</>
				}
			/>
		);
	}

	// Cancelled state
	if (payment.cancelledByUser || settlement?.outcome === "cancelled") {
		return (
			<PaymentResultView
				tone="cancelled"
				eyebrow="Payment cancelled"
				title="Checkout was cancelled"
				description="No pass was activated and your enrollment remains on the Free Skill Check plan. You can return to checkout whenever you are ready."
				details={[
					{ label: "Reference", value: payment.providerRef, mono: true },
					{
						label: "Status",
						value: (
							<PaymentStatusBadge status={payment.status} cancelledByUser />
						),
					},
					{
						label: "Payment method",
						value: getPaymentProviderLabel(payment.provider),
					},
					{ label: "Amount", value: amountText, mono: true },
				]}
				actions={
					<>
						<Button asChild size="xl">
							<AppLink href={LEARNER_ROUTES.checkout}>
								Return to Checkout
							</AppLink>
						</Button>
						<Button asChild variant="outline" size="xl">
							<AppLink href={LEARNER_ROUTES.home}>Return to Dashboard</AppLink>
						</Button>
					</>
				}
			/>
		);
	}

	// Failed state
	return (
		<PaymentResultView
			tone="failed"
			eyebrow="Payment failed"
			title="Payment verification did not succeed"
			description={
				verifyError ??
				payment.failureReason ??
				"The simulated transaction could not be completed. No pass was activated."
			}
			details={[
				{ label: "Reference", value: payment.providerRef, mono: true },
				{
					label: "Status",
					value: <PaymentStatusBadge status={payment.status} />,
				},
				{
					label: "Payment method",
					value: getPaymentProviderLabel(payment.provider),
				},
				{ label: "Amount", value: amountText, mono: true },
				{ label: "3-Month Pass access", value: "Not activated" },
			]}
			actions={
				<>
					<Button asChild size="xl">
						<AppLink href={LEARNER_ROUTES.checkout}>Try Again</AppLink>
					</Button>
					<Button asChild variant="outline" size="xl">
						<AppLink href={LEARNER_ROUTES.accountPayments}>
							Payment History
						</AppLink>
					</Button>
					<Button asChild variant="ghost" size="xl">
						<AppLink href={LEARNER_ROUTES.home}>Return to Dashboard</AppLink>
					</Button>
				</>
			}
		/>
	);
}
