"use client";

import {
	ArrowRightIcon,
	ChevronLeftIcon,
	ChevronRightIcon,
	ReceiptTextIcon,
} from "lucide-react";
import { useState } from "react";
import AppLink from "@/components/shared/AppLink";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { Button } from "@/components/ui/button";
import { LEARNER_ROUTES } from "@/config/routes";
import AccountSectionShell from "@/features/learner/subscription/components/AccountSectionShell";
import PaymentStatusBadge from "@/features/learner/subscription/components/PaymentStatusBadge";
import TransactionDetailDrawer from "@/features/learner/subscription/components/TransactionDetailDrawer";
import { useMyPayments } from "@/features/learner/subscription/hooks/use-subscription";
import {
	formatPaymentMethodDisplay,
	getRefundStatusLabel,
} from "@/features/learner/subscription/lib/payment-labels";
import { formatIsoTimestampInDhaka } from "@/lib/dhaka-date";
import { formatCurrency } from "@/lib/format";

const PAGE_LIMIT = 20;

export default function PaymentHistoryView() {
	const [page, setPage] = useState(1);
	const payments = useMyPayments({ page, limit: PAGE_LIMIT });
	const [selectedPaymentId, setSelectedPaymentId] = useState<string | null>(
		null,
	);

	const totalPages = payments.data
		? Math.max(
				1,
				Math.ceil(payments.data.meta.total / payments.data.meta.limit),
			)
		: 1;
	const hasPagination = Boolean(
		payments.data && payments.data.meta.total > payments.data.meta.limit,
	);

	return (
		<AccountSectionShell
			title="Payment History"
			description="All 3-Month Pass transactions for your learner account. Payment status and refund request status are tracked separately."
		>
			{payments.isPending ? (
				<LoadingState label="Loading payment history" />
			) : payments.isError ? (
				<ErrorState
					title="Could not load payment history"
					description="We were unable to fetch your transactions. Please try again."
					onRetry={() => payments.refetch()}
				/>
			) : payments.data.items.length === 0 ? (
				<div className="flex max-w-xl flex-col gap-4 border bg-surface p-8">
					<ReceiptTextIcon
						className="size-5 text-muted-foreground"
						aria-hidden="true"
					/>
					<div className="flex flex-col gap-1">
						<h2 className="text-base font-semibold text-foreground">
							No payment transactions yet
						</h2>
						<p className="text-sm/relaxed text-muted-foreground">
							When you initiate or complete a 3-Month Pass checkout, your
							transaction references and verification records will appear here.
						</p>
					</div>
					<Button asChild size="xl" className="w-fit">
						<AppLink href={LEARNER_ROUTES.subscription}>
							Unlock 3-Month Pass
							<ArrowRightIcon data-icon="inline-end" />
						</AppLink>
					</Button>
				</div>
			) : (
				<div className="flex flex-col gap-4">
					{/* Desktop responsive table */}
					<div className="hidden overflow-x-auto border md:block">
						<table className="w-full border-collapse text-left text-sm">
							<thead className="border-b bg-surface font-mono text-[11px] tracking-[0.08em] text-muted-foreground uppercase">
								<tr>
									<th scope="col" className="px-4 py-3 font-medium">
										Reference
									</th>
									<th scope="col" className="px-4 py-3 font-medium">
										Date
									</th>
									<th scope="col" className="px-4 py-3 font-medium">
										Method
									</th>
									<th scope="col" className="px-4 py-3 font-medium">
										Plan
									</th>
									<th scope="col" className="px-4 py-3 text-right font-medium">
										Amount
									</th>
									<th scope="col" className="px-4 py-3 font-medium">
										Status
									</th>
									<th scope="col" className="px-4 py-3 text-right font-medium">
										Action
									</th>
								</tr>
							</thead>
							<tbody className="divide-y bg-background">
								{payments.data.items.map((tx) => {
									const amountBdt = Math.round(tx.amountPoisha / 100);
									return (
										<tr
											key={tx.id}
											className="transition-colors hover:bg-surface/60"
										>
											<td className="px-4 py-3.5 font-mono text-xs font-medium text-foreground">
												{tx.providerRef}
											</td>
											<td className="px-4 py-3.5 font-mono text-xs whitespace-nowrap text-muted-foreground">
												{formatIsoTimestampInDhaka(tx.createdAt)}
											</td>
											<td className="px-4 py-3.5 text-foreground">
												{formatPaymentMethodDisplay(tx)}
											</td>
											<td className="px-4 py-3.5">
												<div className="font-medium text-foreground">
													3-Month Pass
												</div>
												{tx.careerTrack ? (
													<div className="text-xs text-muted-foreground">
														{tx.careerTrack.name}
													</div>
												) : null}
											</td>
											<td className="px-4 py-3.5 text-right font-mono whitespace-nowrap text-foreground">
												{formatCurrency(amountBdt, tx.currency)} {tx.currency}
											</td>
											<td className="px-4 py-3.5">
												<div className="flex flex-col items-start gap-1">
													<PaymentStatusBadge
														status={tx.status}
														cancelledByUser={tx.cancelledByUser}
														riskReviewRequired={tx.riskReviewRequired}
													/>
													{tx.refundRequest ? (
														<span className="font-mono text-[10px] text-warning">
															Refund:{" "}
															{getRefundStatusLabel(tx.refundRequest.status)}
														</span>
													) : null}
												</div>
											</td>
											<td className="px-4 py-3.5 text-right">
												<Button
													type="button"
													variant="outline"
													size="sm"
													onClick={() => setSelectedPaymentId(tx.id)}
												>
													View Details
												</Button>
											</td>
										</tr>
									);
								})}
							</tbody>
						</table>
					</div>

					{/* Mobile transaction list (zero horizontal overflow at 320px) */}
					<ul className="divide-y border-y md:hidden">
						{payments.data.items.map((tx) => {
							const amountBdt = Math.round(tx.amountPoisha / 100);
							return (
								<li key={tx.id} className="flex flex-col gap-3 py-4">
									<div className="flex items-start justify-between gap-3">
										<div className="min-w-0">
											<p className="truncate font-mono text-xs font-medium text-foreground">
												{tx.providerRef}
											</p>
											<p className="mt-0.5 text-sm font-medium text-foreground">
												3-Month Pass
												{tx.careerTrack ? ` · ${tx.careerTrack.name}` : ""}
											</p>
										</div>
										<PaymentStatusBadge
											status={tx.status}
											cancelledByUser={tx.cancelledByUser}
											riskReviewRequired={tx.riskReviewRequired}
										/>
									</div>

									<div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
										<span>
											{formatPaymentMethodDisplay(tx)} ·{" "}
											{formatIsoTimestampInDhaka(tx.createdAt)}
										</span>
										<span className="font-mono font-medium text-foreground">
											{formatCurrency(amountBdt, tx.currency)} {tx.currency}
										</span>
									</div>

									{tx.refundRequest ? (
										<p className="font-mono text-[11px] text-warning">
											Refund request:{" "}
											{getRefundStatusLabel(tx.refundRequest.status)}
										</p>
									) : null}

									<Button
										type="button"
										variant="outline"
										size="lg"
										className="w-full"
										onClick={() => setSelectedPaymentId(tx.id)}
									>
										View Details
									</Button>
								</li>
							);
						})}
					</ul>

					{hasPagination ? (
						<div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
							<p className="font-mono text-xs text-muted-foreground">
								Page {payments.data.meta.page} of {totalPages} (
								{payments.data.meta.total} total)
							</p>
							<div className="flex items-center gap-2">
								<Button
									type="button"
									variant="outline"
									size="sm"
									disabled={page <= 1}
									onClick={() => setPage((prev) => Math.max(1, prev - 1))}
								>
									<ChevronLeftIcon
										data-icon="inline-start"
										aria-hidden="true"
									/>
									Previous
								</Button>
								<Button
									type="button"
									variant="outline"
									size="sm"
									disabled={page >= totalPages}
									onClick={() =>
										setPage((prev) => Math.min(totalPages, prev + 1))
									}
								>
									Next
									<ChevronRightIcon data-icon="inline-end" aria-hidden="true" />
								</Button>
							</div>
						</div>
					) : null}

					<p className="text-xs text-muted-foreground">
						Select any transaction to inspect verification details, receipt
						dates, or submit an eligible refund request.
					</p>
				</div>
			)}

			<TransactionDetailDrawer
				paymentId={selectedPaymentId}
				open={Boolean(selectedPaymentId)}
				onOpenChange={(open) => {
					if (!open) setSelectedPaymentId(null);
				}}
			/>
		</AccountSectionShell>
	);
}
