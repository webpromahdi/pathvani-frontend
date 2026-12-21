"use client";

import { ArrowRightIcon } from "lucide-react";
import AppLink from "@/components/shared/AppLink";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { Button } from "@/components/ui/button";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
} from "@/components/ui/sheet";
import { LEARNER_ROUTES } from "@/config/routes";
import CopyTransactionIdButton from "@/features/learner/subscription/components/CopyTransactionIdButton";
import PaymentStatusBadge from "@/features/learner/subscription/components/PaymentStatusBadge";
import RefundRequestSection from "@/features/learner/subscription/components/RefundRequestSection";
import { usePaymentDetail } from "@/features/learner/subscription/hooks/use-subscription";
import { formatPaymentMethodDisplay } from "@/features/learner/subscription/lib/payment-labels";
import { formatIsoTimestampInDhaka } from "@/lib/dhaka-date";
import { formatCurrency } from "@/lib/format";

type TransactionDetailDrawerProps = {
	paymentId: string | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
};

export default function TransactionDetailDrawer({
	paymentId,
	open,
	onOpenChange,
}: TransactionDetailDrawerProps) {
	const detail = usePaymentDetail(open ? paymentId : null);

	return (
		<Sheet open={open} onOpenChange={onOpenChange}>
			<SheetContent
				side="right"
				className="flex w-full flex-col gap-0 overflow-y-auto p-0 sm:max-w-lg"
			>
				<SheetHeader className="border-b px-6 py-5">
					<SheetTitle className="text-lg font-semibold">
						Transaction details
					</SheetTitle>
					<SheetDescription className="text-xs">
						Payment status, settlement details, and refund eligibility are
						tracked independently.
					</SheetDescription>
				</SheetHeader>

				<div className="flex flex-1 flex-col gap-6 p-6">
					{detail.isPending ? (
						<LoadingState label="Loading transaction" className="py-12" />
					) : detail.isError || !detail.data ? (
						<ErrorState onRetry={() => detail.refetch()} className="py-12" />
					) : (
						(() => {
							const { payment, refundEligibility } = detail.data;
							const amountBdt = Math.round(payment.amountPoisha / 100);
							return (
								<>
									<div className="flex items-start justify-between gap-4 border bg-surface p-4">
										<div className="min-w-0">
											<div className="flex items-center gap-1.5">
												<p className="font-mono text-xs break-all text-muted-foreground">
													{payment.providerRef}
												</p>
												<CopyTransactionIdButton
													transactionId={payment.providerRef}
												/>
											</div>
											<p className="mt-1 font-mono text-2xl font-semibold text-foreground">
												{formatCurrency(amountBdt, payment.currency)}{" "}
												<span className="text-xs font-normal text-muted-foreground">
													{payment.currency}
												</span>
											</p>
											<p className="mt-0.5 text-[11px] text-muted-foreground">
												One-time payment · No auto-renewal
											</p>
										</div>
										<PaymentStatusBadge
											status={payment.status}
											cancelledByUser={payment.cancelledByUser}
											riskReviewRequired={payment.riskReviewRequired}
										/>
									</div>

									{payment.status === "pending" &&
									payment.riskReviewRequired ? (
										<div
											role="status"
											className="border border-warning/40 bg-warning/5 p-3.5 text-xs/relaxed text-foreground"
										>
											<p className="font-semibold text-warning">
												Held for manual risk review
											</p>
											<p className="mt-1 text-muted-foreground">
												{payment.riskTitle
													? `SSLCommerz flagged this transaction (${payment.riskTitle}). Pathvani Platform Admin will review it before pass activation.`
													: "Pathvani Platform Admin is reviewing this transaction before pass activation."}
											</p>
										</div>
									) : null}

									<dl className="divide-y border-y text-sm">
										<div className="flex items-center justify-between gap-4 py-3">
											<dt className="text-muted-foreground">Plan</dt>
											<dd className="font-medium text-foreground">
												3-Month Pass ({payment.planSnapshot?.durationDays ?? 90}{" "}
												days)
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
										<div className="flex items-center justify-between gap-4 py-3">
											<dt className="text-muted-foreground">Payment method</dt>
											<dd className="font-medium text-foreground">
												{formatPaymentMethodDisplay(payment)}
											</dd>
										</div>
										<div className="flex items-center justify-between gap-4 py-3">
											<dt className="text-muted-foreground">Created</dt>
											<dd className="font-mono text-xs text-foreground">
												{formatIsoTimestampInDhaka(payment.createdAt, {
													month: "short",
													day: "numeric",
													year: "numeric",
													hour: "2-digit",
													minute: "2-digit",
												})}
											</dd>
										</div>
										{payment.settledAt ? (
											<div className="flex items-center justify-between gap-4 py-3">
												<dt className="text-muted-foreground">Verified</dt>
												<dd className="font-mono text-xs text-foreground">
													{formatIsoTimestampInDhaka(payment.settledAt, {
														month: "short",
														day: "numeric",
														year: "numeric",
														hour: "2-digit",
														minute: "2-digit",
													})}
												</dd>
											</div>
										) : null}
										{payment.activatedAt ? (
											<div className="flex items-center justify-between gap-4 py-3">
												<dt className="text-muted-foreground">
													Pass activated
												</dt>
												<dd className="font-mono text-xs text-foreground">
													{formatIsoTimestampInDhaka(payment.activatedAt)}
												</dd>
											</div>
										) : null}
										{payment.expiresAt ? (
											<div className="flex items-center justify-between gap-4 py-3">
												<dt className="text-muted-foreground">Pass expires</dt>
												<dd className="font-mono text-xs text-foreground">
													{formatIsoTimestampInDhaka(payment.expiresAt)}
												</dd>
											</div>
										) : null}
										{payment.batchPlacement ? (
											<div className="flex items-center justify-between gap-4 py-3">
												<dt className="text-muted-foreground">
													Batch placement
												</dt>
												<dd className="text-right font-mono text-xs text-foreground">
													{payment.batchPlacement.batchCode}
												</dd>
											</div>
										) : null}
										{payment.failureReason ? (
											<div className="flex flex-col gap-1 py-3">
												<dt className="text-muted-foreground">
													Outcome detail
												</dt>
												<dd className="text-xs/relaxed text-destructive">
													{payment.failureReason}
												</dd>
											</div>
										) : null}
									</dl>

									{payment.status === "pending" ? (
										<div className="flex flex-col gap-2 sm:flex-row">
											<Button asChild size="lg">
												<AppLink
													href={LEARNER_ROUTES.subscription}
													onClick={() => onOpenChange(false)}
												>
													{payment.riskReviewRequired
														? "Check Review Status"
														: "Check Payment Status"}
													<ArrowRightIcon data-icon="inline-end" />
												</AppLink>
											</Button>
										</div>
									) : null}

									{refundEligibility ? (
										<section
											aria-label="Refund status and request"
											className="flex flex-col gap-2"
										>
											<h3 className="font-mono text-xs tracking-[0.12em] text-muted-foreground uppercase">
												Refund eligibility
											</h3>
											<RefundRequestSection
												payment={payment}
												eligibility={refundEligibility}
											/>
										</section>
									) : null}
								</>
							);
						})()
					)}
				</div>
			</SheetContent>
		</Sheet>
	);
}
