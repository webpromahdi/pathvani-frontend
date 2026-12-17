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
import PaymentStatusBadge from "@/features/learner/subscription/components/PaymentStatusBadge";
import RefundRequestSection from "@/features/learner/subscription/components/RefundRequestSection";
import { usePaymentDetail } from "@/features/learner/subscription/hooks/use-subscription";
import { getPaymentProviderLabel } from "@/features/learner/subscription/lib/payment-labels";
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
										<div>
											<p className="font-mono text-xs text-muted-foreground">
												{payment.providerRef}
											</p>
											<p className="mt-1 font-mono text-2xl font-semibold text-foreground">
												{formatCurrency(amountBdt, payment.currency)}{" "}
												<span className="text-xs font-normal text-muted-foreground">
													{payment.currency}
												</span>
											</p>
											{payment.planSnapshot?.isIllustrative ? (
												<p className="mt-0.5 text-[11px] text-highlight-strong">
													Illustrative prototype price · One-time payment
												</p>
											) : null}
										</div>
										<PaymentStatusBadge
											status={payment.status}
											cancelledByUser={payment.cancelledByUser}
										/>
									</div>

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
												{getPaymentProviderLabel(payment.provider)}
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
													href={`${LEARNER_ROUTES.checkoutPayment}?paymentId=${encodeURIComponent(payment.id)}`}
													onClick={() => onOpenChange(false)}
												>
													Continue Sandbox Payment
													<ArrowRightIcon data-icon="inline-end" />
												</AppLink>
											</Button>
											<Button asChild variant="outline" size="lg">
												<AppLink
													href={`${LEARNER_ROUTES.checkoutStatus}?paymentId=${encodeURIComponent(payment.id)}`}
													onClick={() => onOpenChange(false)}
												>
													Check Status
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
