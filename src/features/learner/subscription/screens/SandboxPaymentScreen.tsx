"use client";

import {
	BanIcon,
	CheckCircle2Icon,
	ClockIcon,
	ShieldAlertIcon,
	XCircleIcon,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import type { PaymentVerificationOutcome } from "@/api/contracts/learner/subscription";
import AppLink from "@/components/shared/AppLink";
import PrototypeNote from "@/components/shared/PrototypeNote";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { Button } from "@/components/ui/button";
import { LEARNER_ROUTES } from "@/config/routes";
import PaymentMethodIcon from "@/features/learner/subscription/components/PaymentMethodIcon";
import PaymentStatusBadge from "@/features/learner/subscription/components/PaymentStatusBadge";
import {
	usePaymentDetail,
	useSubscriptionStatus,
} from "@/features/learner/subscription/hooks/use-subscription";
import { getPaymentProviderLabel } from "@/features/learner/subscription/lib/payment-labels";
import { formatCurrency } from "@/lib/format";

export default function SandboxPaymentView() {
	const router = useRouter();
	const searchParams = useSearchParams();
	const subscription = useSubscriptionStatus();
	const explicitPaymentId = searchParams.get("paymentId");
	const tokenParam = searchParams.get("token");

	const resolvedPaymentId =
		explicitPaymentId ?? subscription.data?.pendingPayment?.id ?? null;
	const paymentQuery = usePaymentDetail(resolvedPaymentId);
	const [submittingOutcome, setSubmittingOutcome] =
		useState<PaymentVerificationOutcome | null>(null);

	if (
		(!explicitPaymentId && subscription.isPending) ||
		(resolvedPaymentId && paymentQuery.isPending)
	) {
		return <LoadingState label="Preparing sandbox gateway" />;
	}

	if (!resolvedPaymentId || paymentQuery.isError || !paymentQuery.data) {
		return (
			<div className="mx-auto flex max-w-xl flex-col gap-6 border bg-background p-8">
				<div className="flex flex-col gap-2">
					<p className="font-mono text-xs tracking-[0.12em] text-muted-foreground uppercase">
						Sandbox gateway
					</p>
					<h1 className="text-2xl font-semibold">No active checkout session</h1>
					<p className="text-sm/relaxed text-muted-foreground">
						Start from the checkout page to create a simulated 3-Month Pass
						transaction.
					</p>
				</div>
				<Button asChild size="xl" className="w-fit">
					<AppLink href={LEARNER_ROUTES.checkout}>Return to Checkout</AppLink>
				</Button>
			</div>
		);
	}

	const { payment } = paymentQuery.data;

	if (payment.status === "completed") {
		return (
			<div className="mx-auto flex max-w-xl flex-col gap-6 border bg-background p-8">
				<div className="flex items-start gap-3">
					<CheckCircle2Icon
						className="mt-1 size-5 shrink-0 text-success"
						aria-hidden="true"
					/>
					<div className="flex flex-col gap-1.5">
						<h1 className="text-2xl font-semibold">
							Transaction already verified
						</h1>
						<p className="text-sm/relaxed text-muted-foreground">
							Reference <span className="font-mono">{payment.providerRef}</span>{" "}
							has already been settled. View your verification summary below.
						</p>
					</div>
				</div>
				<Button asChild size="xl" className="w-fit">
					<AppLink
						href={`${LEARNER_ROUTES.checkoutStatus}?paymentId=${encodeURIComponent(payment.id)}`}
					>
						View Payment Status
					</AppLink>
				</Button>
			</div>
		);
	}

	if (payment.status === "failed") {
		return (
			<div className="mx-auto flex max-w-xl flex-col gap-6 border bg-background p-8">
				<div className="flex items-start gap-3">
					<XCircleIcon
						className="mt-1 size-5 shrink-0 text-destructive"
						aria-hidden="true"
					/>
					<div className="flex flex-col gap-1.5">
						<h1 className="text-2xl font-semibold">
							This checkout session is closed
						</h1>
						<p className="text-sm/relaxed text-muted-foreground">
							Reference <span className="font-mono">{payment.providerRef}</span>{" "}
							was already finalized as{" "}
							{payment.cancelledByUser ? "cancelled" : "failed"}. Start a new
							checkout to try again.
						</p>
					</div>
				</div>
				<div className="flex flex-wrap gap-3">
					<Button asChild size="xl">
						<AppLink href={LEARNER_ROUTES.checkout}>Start New Checkout</AppLink>
					</Button>
					<Button asChild variant="outline" size="xl">
						<AppLink href={LEARNER_ROUTES.accountPayments}>
							Payment History
						</AppLink>
					</Button>
				</div>
			</div>
		);
	}

	const amountBdt = Math.round(payment.amountPoisha / 100);
	const sandboxToken = tokenParam ?? payment.sandboxVerificationToken ?? "";

	/**
	 * Redirects back to the verification route with the simulated gateway outcome.
	 * Crucially, this redirect alone does NOT activate paid access; the Status page
	 * runs idempotent mock payment verification before activating the pass.
	 */
	const triggerSandboxOutcome = (outcome: PaymentVerificationOutcome) => {
		if (submittingOutcome !== null) return;
		setSubmittingOutcome(outcome);
		const params = new URLSearchParams({
			paymentId: payment.id,
			outcome,
			...(sandboxToken ? { token: sandboxToken } : {}),
		});
		router.push(`${LEARNER_ROUTES.checkoutStatus}?${params.toString()}`);
	};

	return (
		<div className="mx-auto flex w-full max-w-2xl flex-col gap-8">
			<div className="flex flex-col gap-2">
				<p className="font-mono text-xs tracking-[0.12em] text-highlight-strong uppercase">
					Sandbox payment simulator
				</p>
				<h1 className="text-page font-semibold text-foreground">
					Complete simulated payment
				</h1>
				<p className="text-sm/relaxed text-muted-foreground">
					Choose a sandbox outcome to test the return redirect and server-style
					verification flow. Paid access activates only after verification
					succeeds.
				</p>
			</div>

			<section
				aria-labelledby="sandbox-tx-title"
				className="flex flex-col gap-6 border bg-background p-6 sm:p-8"
			>
				<div className="flex flex-wrap items-center justify-between gap-4 border-b pb-5">
					<div className="flex items-center gap-3.5">
						<PaymentMethodIcon provider={payment.provider} active />
						<div>
							<h2
								id="sandbox-tx-title"
								className="text-base font-semibold text-foreground"
							>
								{getPaymentProviderLabel(payment.provider)} · Sandbox
							</h2>
							<p className="font-mono text-xs text-muted-foreground">
								Ref: {payment.providerRef}
							</p>
						</div>
					</div>
					<PaymentStatusBadge status={payment.status} />
				</div>

				<dl className="divide-y border-b text-sm">
					<div className="flex items-center justify-between gap-4 py-3">
						<dt className="text-muted-foreground">Plan</dt>
						<dd className="font-medium text-foreground">
							3-Month Pass ({payment.planSnapshot?.durationDays ?? 90} days)
						</dd>
					</div>
					{payment.careerTrack ? (
						<div className="flex items-center justify-between gap-4 py-3">
							<dt className="text-muted-foreground">Career Track</dt>
							<dd className="font-medium text-foreground">
								{payment.careerTrack.name}
							</dd>
						</div>
					) : null}
					<div className="flex items-baseline justify-between gap-4 py-3.5">
						<dt className="text-muted-foreground">Amount</dt>
						<dd className="font-mono text-xl font-semibold text-foreground">
							{formatCurrency(amountBdt, payment.currency)} {payment.currency}
							<span className="ml-2 text-xs font-normal text-highlight-strong">
								Illustrative
							</span>
						</dd>
					</div>
				</dl>

				<div className="flex items-start gap-2.5 border-l-2 border-primary bg-surface px-4 py-3 text-xs/relaxed text-foreground">
					<ShieldAlertIcon
						className="mt-0.5 size-4 shrink-0 text-primary"
						aria-hidden="true"
					/>
					<p>
						Do not enter real credentials. This sandbox never collects phone
						numbers, wallet PINs, OTP codes, or card details.
					</p>
				</div>

				<div className="flex flex-col gap-3">
					<p className="font-mono text-[11px] tracking-[0.12em] text-muted-foreground uppercase">
						Select simulated gateway outcome
					</p>
					<div className="grid gap-3 sm:grid-cols-2">
						<Button
							type="button"
							size="xl"
							disabled={submittingOutcome !== null}
							onClick={() => triggerSandboxOutcome("completed")}
							className="justify-start"
						>
							<CheckCircle2Icon data-icon="inline-start" />
							{submittingOutcome === "completed"
								? "Redirecting…"
								: "Simulate Success"}
						</Button>

						<Button
							type="button"
							variant="outline"
							size="xl"
							disabled={submittingOutcome !== null}
							onClick={() => triggerSandboxOutcome("pending")}
							className="justify-start"
						>
							<ClockIcon data-icon="inline-start" />
							{submittingOutcome === "pending"
								? "Redirecting…"
								: "Simulate Pending"}
						</Button>

						<Button
							type="button"
							variant="outline"
							size="xl"
							disabled={submittingOutcome !== null}
							onClick={() => triggerSandboxOutcome("failed")}
							className="justify-start border-destructive/30 text-destructive hover:bg-destructive/5 hover:text-destructive"
						>
							<XCircleIcon data-icon="inline-start" />
							{submittingOutcome === "failed"
								? "Redirecting…"
								: "Simulate Failed"}
						</Button>

						<Button
							type="button"
							variant="ghost"
							size="xl"
							disabled={submittingOutcome !== null}
							onClick={() => triggerSandboxOutcome("cancelled")}
							className="justify-start text-muted-foreground"
						>
							<BanIcon data-icon="inline-start" />
							{submittingOutcome === "cancelled"
								? "Redirecting…"
								: "Cancel Payment"}
						</Button>
					</div>
				</div>
			</section>

			<PrototypeNote>
				<p>
					Redirecting from a gateway never grants access by itself. The next
					screen verifies transaction{" "}
					<span className="font-mono">{payment.providerRef}</span> idempotently
					before activating your pass and assigning your Batch.
				</p>
			</PrototypeNote>

			{subscription.isError ? (
				<ErrorState onRetry={() => subscription.refetch()} />
			) : null}
		</div>
	);
}
