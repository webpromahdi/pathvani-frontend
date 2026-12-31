"use client";

import {
	BanknoteIcon,
	CreditCardIcon,
	RotateCcwIcon,
	SearchIcon,
	SlidersHorizontalIcon,
	TicketCheckIcon,
} from "lucide-react";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import {
	type AdminPaymentListItem,
	type AdminRefundItem,
	type AdminSubscriptionItem,
	formatAdminPaymentDisplayStatus,
	poishaToBdt,
} from "@/api/contracts/admin";
import { getErrorMessage } from "@/api/errors";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ADMIN_ROUTES } from "@/config/routes";
import {
	ManagePricingDialog,
	MentorPayoutReleaseDialog,
	PassExtensionSheet,
	RefundDecisionSheet,
	TransactionDetailSheet,
} from "@/features/admin/payments/components/PaymentDetailSheets";
import AdminEmptyState from "@/features/admin/shared/components/AdminEmptyState";
import AdminPageHeader from "@/features/admin/shared/components/AdminPageHeader";
import AdminPagination from "@/features/admin/shared/components/AdminPagination";
import AdminStatusBadge from "@/features/admin/shared/components/AdminStatusBadge";
import {
	useAdminFinancialSummary,
	useAdminMentorPayoutSummary,
	useAdminMentorPayouts,
	useAdminPayments,
	useAdminRefunds,
	useAdminRevenueAnalytics,
	useAdminSubscriptions,
} from "@/features/admin/shared/hooks/use-admin-queries";
import {
	formatDhakaDateDayMonthYear,
	formatIsoTimestampInDhaka,
} from "@/lib/dhaka-date";
import { formatCurrency } from "@/lib/format";

const RevenueTrendChart = dynamic(
	() => import("@/features/admin/payments/components/RevenueTrendChart"),
	{ ssr: false, loading: () => <Skeleton className="h-[156px] w-full" /> },
);

type PaymentsTab = "transactions" | "passes" | "refunds" | "payouts";

const PAGE_SIZE = 8;

export default function AdminPaymentsScreen() {
	const router = useRouter();
	const searchParams = useSearchParams();

	const urlTab = searchParams.get("tab");
	const activeTab: PaymentsTab =
		urlTab === "passes" || urlTab === "refunds" || urlTab === "payouts"
			? urlTab
			: "transactions";

	const [rangeDays, setRangeDays] = useState<7 | 30 | 90>(30);
	const [search, setSearch] = useState("");
	const [statusFilter, setStatusFilter] = useState(
		searchParams.get("status") ?? "all",
	);
	const [page, setPage] = useState(1);

	const [selectedTx, setSelectedTx] = useState<AdminPaymentListItem | null>(
		null,
	);
	const [selectedPass, setSelectedPass] =
		useState<AdminSubscriptionItem | null>(null);
	const [selectedRefund, setSelectedRefund] = useState<AdminRefundItem | null>(
		null,
	);
	const [releasePayoutTarget, setReleasePayoutTarget] = useState<{
		mentorUserId: string;
		fullName: string;
		unsettledCount: number;
		netPayableBdt: string;
	} | null>(null);
	const [pricingOpen, setPricingOpen] = useState(false);

	const summaryQuery = useAdminFinancialSummary();
	const revenueQuery = useAdminRevenueAnalytics({
		days: rangeDays,
		granularity: "day",
	});

	const mappedTxStatus =
		statusFilter === "settled"
			? "completed"
			: statusFilter === "under_review"
				? "pending"
				: statusFilter === "pending" ||
						statusFilter === "failed" ||
						statusFilter === "refunded"
					? statusFilter
					: undefined;

	const paymentsQuery = useAdminPayments({
		page: activeTab === "transactions" ? page : 1,
		limit: PAGE_SIZE,
		paymentType: "pass_purchase",
		status: activeTab === "transactions" ? mappedTxStatus : undefined,
		search:
			activeTab === "transactions" ? search.trim() || undefined : undefined,
	});

	const passesQuery = useAdminSubscriptions({
		page: activeTab === "passes" ? page : 1,
		limit: PAGE_SIZE,
		passState:
			activeTab === "passes" &&
			(statusFilter === "active" ||
				statusFilter === "expiring_soon" ||
				statusFilter === "expired")
				? statusFilter
				: "all",
		search: activeTab === "passes" ? search.trim() || undefined : undefined,
	});

	const refundsQuery = useAdminRefunds({
		page: activeTab === "refunds" ? page : 1,
		limit: PAGE_SIZE,
		refundStatus:
			activeTab === "refunds" &&
			(statusFilter === "pending" ||
				statusFilter === "approved" ||
				statusFilter === "rejected")
				? statusFilter
				: undefined,
	});

	const payoutSummaryQuery = useAdminMentorPayoutSummary();
	const payoutHistoryQuery = useAdminMentorPayouts({
		page: activeTab === "payouts" ? page : 1,
		limit: PAGE_SIZE,
		status:
			activeTab === "payouts" &&
			(statusFilter === "pending" || statusFilter === "completed")
				? statusFilter
				: undefined,
	});

	const summary = summaryQuery.data;
	const revenueThisMonthBdt = poishaToBdt(
		summary?.currentMonth.netRevenuePoisha ?? 0,
	);
	const activePassesCount = summary?.operations.activePassesCount ?? 0;
	const pendingRefundsCount =
		summary?.operations.pendingRefundRequestsCount ?? 0;

	const transactionsRaw = paymentsQuery.data?.items ?? [];
	const transactions =
		statusFilter === "under_review"
			? transactionsRaw.filter((tx) => tx.riskReviewRequired)
			: transactionsRaw;
	const txTotal = paymentsQuery.data?.meta.total ?? 0;

	const passes = passesQuery.data?.items ?? [];
	const passesTotal = passesQuery.data?.meta.total ?? 0;

	const refunds = refundsQuery.data?.items ?? [];
	const refundsTotal = refundsQuery.data?.meta.total ?? 0;

	const unsettledMentors = (payoutSummaryQuery.data?.mentors ?? []).filter(
		(m) => m.unsettled.eligibleInterviewsCount > 0,
	);
	const payoutHistory = payoutHistoryQuery.data?.items ?? [];
	const payoutsTotal = payoutHistoryQuery.data?.meta.total ?? 0;

	const handleTabChange = (next: string) => {
		setStatusFilter("all");
		setSearch("");
		setPage(1);
		router.replace(`${ADMIN_ROUTES.payments}?tab=${next}`);
	};

	return (
		<div className="flex flex-col gap-5">
			<AdminPageHeader
				title="Payments & Passes"
				description="Manage one-time passes, payments, refunds, and mentor compensation."
				actions={
					<div className="flex flex-wrap items-center gap-2">
						<Select
							value={String(rangeDays)}
							onValueChange={(v) => setRangeDays(Number(v) as 7 | 30 | 90)}
						>
							<SelectTrigger
								aria-label="Revenue date range"
								className="h-9 w-36 text-xs"
							>
								<SelectValue />
							</SelectTrigger>
							<SelectContent position="popper" align="end">
								<SelectItem value="7">Last 7 days</SelectItem>
								<SelectItem value="30">Last 30 days</SelectItem>
								<SelectItem value="90">Last 90 days</SelectItem>
							</SelectContent>
						</Select>
						<Button
							type="button"
							variant="outline"
							size="lg"
							onClick={() => setPricingOpen(true)}
						>
							<SlidersHorizontalIcon data-icon="inline-start" />
							Manage Pricing
						</Button>
					</div>
				}
			/>

			{/* Row 1: Three Financial KPI Cards */}
			{summaryQuery.isError ? (
				<ErrorState
					title="Unable to load financial summary"
					description={getErrorMessage(summaryQuery.error)}
					onRetry={() => void summaryQuery.refetch()}
				/>
			) : (
				<section
					aria-label="Revenue summary"
					className="grid grid-cols-1 gap-4 md:grid-cols-3"
				>
					<div className="flex items-center gap-4 border border-border bg-card p-5">
						<div className="flex size-11 shrink-0 items-center justify-center bg-secondary text-primary">
							<BanknoteIcon className="size-5" aria-hidden="true" />
						</div>
						<div className="min-w-0">
							<p className="text-xs font-medium text-muted-foreground">
								Revenue This Month (Net)
							</p>
							{summaryQuery.isLoading ? (
								<Skeleton className="mt-1.5 h-7 w-28" />
							) : (
								<p className="mt-0.5 font-mono text-[1.75rem]/tight font-bold tracking-tight text-foreground tabular-nums">
									{formatCurrency(revenueThisMonthBdt, "BDT")}
								</p>
							)}
						</div>
					</div>

					<div className="flex items-center gap-4 border border-border bg-card p-5">
						<div className="flex size-11 shrink-0 items-center justify-center bg-secondary text-primary">
							<TicketCheckIcon className="size-5" aria-hidden="true" />
						</div>
						<div className="min-w-0">
							<p className="text-xs font-medium text-muted-foreground">
								Active 3-Month Passes
							</p>
							{summaryQuery.isLoading ? (
								<Skeleton className="mt-1.5 h-7 w-16" />
							) : (
								<p className="mt-0.5 font-mono text-[1.75rem]/tight font-bold tracking-tight text-foreground tabular-nums">
									{activePassesCount.toLocaleString()}
								</p>
							)}
						</div>
					</div>

					<div className="flex items-center gap-4 border border-border bg-card p-5">
						<div className="flex size-11 shrink-0 items-center justify-center bg-secondary text-primary">
							<RotateCcwIcon className="size-5" aria-hidden="true" />
						</div>
						<div className="min-w-0">
							<p className="text-xs font-medium text-muted-foreground">
								Pending Refunds
							</p>
							{summaryQuery.isLoading ? (
								<Skeleton className="mt-1.5 h-7 w-12" />
							) : (
								<p className="mt-0.5 font-mono text-[1.75rem]/tight font-bold tracking-tight text-foreground tabular-nums">
									{pendingRefundsCount}
								</p>
							)}
						</div>
					</div>
				</section>
			)}

			{/* Row 2: Compact Revenue Trend Chart with Top-Right Inline Legend */}
			<section className="border border-border bg-card px-5 py-4">
				<div className="mb-3 flex flex-wrap items-center justify-between gap-3">
					<h2 className="text-base font-bold text-foreground">
						Revenue Trend (BDT)
					</h2>
					<div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
						<span className="inline-flex items-center gap-1.5">
							<span aria-hidden="true" className="size-2 shrink-0 bg-chart-1" />
							Settled Payments (BDT)
						</span>
						<span className="inline-flex items-center gap-1.5">
							<span aria-hidden="true" className="size-2 shrink-0 bg-chart-3" />
							Refunds (BDT)
						</span>
					</div>
				</div>
				{revenueQuery.isLoading ? (
					<Skeleton className="h-[156px] w-full" />
				) : revenueQuery.isError ? (
					<ErrorState
						title="Failed to load revenue chart"
						description={getErrorMessage(revenueQuery.error)}
						onRetry={() => void revenueQuery.refetch()}
					/>
				) : (
					<RevenueTrendChart
						series={revenueQuery.data?.series ?? []}
						rangeDays={rangeDays}
					/>
				)}
			</section>

			{/* Tabs & Paginated Tables */}
			<Tabs value={activeTab} onValueChange={handleTabChange} className="gap-4">
				<TabsList
					variant="line"
					className="h-auto w-full justify-start gap-6 overflow-x-auto overflow-y-hidden border-b border-border p-0"
				>
					<TabsTrigger
						value="transactions"
						className="h-10 flex-none px-0 text-sm after:bottom-0 after:bg-primary data-active:font-semibold data-active:text-primary"
					>
						Transactions ({txTotal.toLocaleString()})
					</TabsTrigger>
					<TabsTrigger
						value="passes"
						className="h-10 flex-none px-0 text-sm after:bottom-0 after:bg-primary data-active:font-semibold data-active:text-primary"
					>
						Passes ({passesTotal.toLocaleString()})
					</TabsTrigger>
					<TabsTrigger
						value="refunds"
						className="h-10 flex-none px-0 text-sm after:bottom-0 after:bg-primary data-active:font-semibold data-active:text-primary"
					>
						Refunds ({refundsTotal})
					</TabsTrigger>
					<TabsTrigger
						value="payouts"
						className="h-10 flex-none px-0 text-sm after:bottom-0 after:bg-primary data-active:font-semibold data-active:text-primary"
					>
						Mentor Payouts ({payoutsTotal})
					</TabsTrigger>
				</TabsList>

				{/* Contextual Filter Row */}
				<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
					{activeTab === "transactions" || activeTab === "passes" ? (
						<div className="relative w-full sm:max-w-xs">
							<SearchIcon
								className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
								aria-hidden="true"
							/>
							<Input
								value={search}
								onChange={(e) => {
									setSearch(e.target.value);
									setPage(1);
								}}
								placeholder={
									activeTab === "transactions"
										? "Search reference or learner..."
										: "Search learner name or email..."
								}
								className="h-9 pl-9 text-xs"
							/>
						</div>
					) : (
						<div />
					)}

					<Select
						value={statusFilter}
						onValueChange={(v) => {
							setStatusFilter(v);
							setPage(1);
						}}
					>
						<SelectTrigger className="h-9 w-40 text-xs">
							<SelectValue placeholder="All Statuses" />
						</SelectTrigger>
						<SelectContent position="popper">
							<SelectItem value="all">All Statuses</SelectItem>
							{activeTab === "transactions" ? (
								<>
									<SelectItem value="under_review">Under Review</SelectItem>
									<SelectItem value="settled">Settled</SelectItem>
									<SelectItem value="pending">Pending</SelectItem>
									<SelectItem value="failed">Failed</SelectItem>
									<SelectItem value="refunded">Refunded</SelectItem>
								</>
							) : activeTab === "passes" ? (
								<>
									<SelectItem value="active">Active</SelectItem>
									<SelectItem value="expiring_soon">Expiring Soon</SelectItem>
									<SelectItem value="expired">Expired</SelectItem>
								</>
							) : activeTab === "refunds" ? (
								<>
									<SelectItem value="pending">Pending</SelectItem>
									<SelectItem value="approved">Approved</SelectItem>
									<SelectItem value="rejected">Rejected</SelectItem>
								</>
							) : (
								<>
									<SelectItem value="pending">Pending</SelectItem>
									<SelectItem value="completed">Completed</SelectItem>
								</>
							)}
						</SelectContent>
					</Select>
				</div>

				{/* TRANSACTIONS TAB */}
				<TabsContent value="transactions" className="mt-0">
					{paymentsQuery.isLoading ? (
						<LoadingState label="Loading transactions..." />
					) : paymentsQuery.isError ? (
						<ErrorState
							title="Unable to load transactions"
							description={getErrorMessage(paymentsQuery.error)}
							onRetry={() => void paymentsQuery.refetch()}
						/>
					) : transactions.length === 0 ? (
						<AdminEmptyState
							icon={CreditCardIcon}
							title="No transactions match"
							description="Adjust search or payment status filters."
						/>
					) : (
						<div className="border border-border bg-card">
							<Table>
								<TableHeader className="bg-surface/80">
									<TableRow className="hover:bg-transparent">
										<TableHead className="px-4 font-semibold text-foreground">
											Payment Reference
										</TableHead>
										<TableHead className="px-4 font-semibold text-foreground">
											Learner
										</TableHead>
										<TableHead className="px-4 font-semibold text-foreground">
											Amount
										</TableHead>
										<TableHead className="px-4 font-semibold text-foreground">
											Method
										</TableHead>
										<TableHead className="px-4 font-semibold text-foreground">
											Date
										</TableHead>
										<TableHead className="px-4 font-semibold text-foreground">
											Status
										</TableHead>
										<TableHead className="px-4 text-right font-semibold text-foreground">
											Actions
										</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{transactions.map((tx) => {
										const displayStatus = formatAdminPaymentDisplayStatus(tx);
										return (
											<TableRow
												key={tx.id}
												className="cursor-pointer"
												onClick={() => setSelectedTx(tx)}
											>
												<TableCell className="px-4 py-3 font-mono text-xs font-medium text-foreground">
													{tx.providerRef}
												</TableCell>
												<TableCell className="px-4 py-3">
													<p className="text-[13px] font-semibold text-foreground">
														{tx.learner?.fullName ?? "Learner"}
													</p>
													<p className="text-xs text-muted-foreground">
														{tx.careerTrack?.name ?? "3-Month Pass"}
													</p>
												</TableCell>
												<TableCell className="px-4 py-3 font-mono text-[13px] font-bold text-foreground tabular-nums">
													{formatCurrency(poishaToBdt(tx.amountPoisha), "BDT")}
												</TableCell>
												<TableCell className="px-4 py-3 text-[13px] capitalize text-muted-foreground">
													{tx.paymentMethod ?? tx.provider}
												</TableCell>
												<TableCell className="px-4 py-3 font-mono text-xs text-muted-foreground">
													{formatIsoTimestampInDhaka(tx.createdAt)}
												</TableCell>
												<TableCell className="px-4 py-3">
													<AdminStatusBadge status={displayStatus} />
												</TableCell>
												<TableCell
													className="px-4 py-3 text-right"
													onClick={(e) => e.stopPropagation()}
												>
													<Button
														type="button"
														variant={
															displayStatus === "under_review"
																? "default"
																: "outline"
														}
														size="sm"
														className="h-7 min-w-16 px-3 text-xs font-medium"
														onClick={() => setSelectedTx(tx)}
													>
														{displayStatus === "under_review"
															? "Verify"
															: "Details"}
													</Button>
												</TableCell>
											</TableRow>
										);
									})}
								</TableBody>
							</Table>
							<AdminPagination
								page={page}
								totalItems={txTotal}
								pageSize={PAGE_SIZE}
								onPageChange={setPage}
							/>
						</div>
					)}
				</TabsContent>

				{/* PASSES TAB */}
				<TabsContent value="passes" className="mt-0">
					{passesQuery.isLoading ? (
						<LoadingState label="Loading active passes..." />
					) : passesQuery.isError ? (
						<ErrorState
							title="Unable to load passes"
							description={getErrorMessage(passesQuery.error)}
							onRetry={() => void passesQuery.refetch()}
						/>
					) : passes.length === 0 ? (
						<AdminEmptyState
							icon={TicketCheckIcon}
							title="No 3-Month Passes found"
							description="No learner passes match the current filter."
						/>
					) : (
						<div className="border border-border bg-card">
							<Table>
								<TableHeader className="bg-surface/80">
									<TableRow className="hover:bg-transparent">
										<TableHead className="px-4 font-semibold text-foreground">
											Learner
										</TableHead>
										<TableHead className="px-4 font-semibold text-foreground">
											Career Track
										</TableHead>
										<TableHead className="px-4 font-semibold text-foreground">
											Activation Date
										</TableHead>
										<TableHead className="px-4 font-semibold text-foreground">
											Expiry Date
										</TableHead>
										<TableHead className="px-4 font-semibold text-foreground">
											Days Left
										</TableHead>
										<TableHead className="px-4 font-semibold text-foreground">
											Status
										</TableHead>
										<TableHead className="px-4 text-right font-semibold text-foreground">
											Actions
										</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{passes.map((passItem) => {
										const passStatus = passItem.isExpired
											? "expired"
											: passItem.daysRemaining <= 14
												? "expiring_soon"
												: "active";
										return (
											<TableRow
												key={passItem.enrollmentId}
												className="cursor-pointer"
												onClick={() => setSelectedPass(passItem)}
											>
												<TableCell className="px-4 py-3">
													<p className="text-[13px] font-semibold text-foreground">
														{passItem.learnerName}
													</p>
													<p className="text-xs text-muted-foreground">
														{passItem.batchCode ?? "Unassigned"}
													</p>
												</TableCell>
												<TableCell className="px-4 py-3 text-[13px] text-foreground">
													{passItem.careerTrackName}
												</TableCell>
												<TableCell className="px-4 py-3 font-mono text-xs text-muted-foreground">
													{passItem.passStartedAt
														? formatDhakaDateDayMonthYear(
																passItem.passStartedAt.slice(0, 10),
															)
														: "—"}
												</TableCell>
												<TableCell className="px-4 py-3 font-mono text-xs text-foreground">
													{passItem.passExpiresAt
														? formatDhakaDateDayMonthYear(
																passItem.passExpiresAt.slice(0, 10),
															)
														: "—"}
												</TableCell>
												<TableCell className="px-4 py-3 font-mono text-xs text-muted-foreground">
													{passItem.daysRemaining}d
												</TableCell>
												<TableCell className="px-4 py-3">
													<AdminStatusBadge status={passStatus} />
												</TableCell>
												<TableCell
													className="px-4 py-3 text-right"
													onClick={(e) => e.stopPropagation()}
												>
													<Button
														type="button"
														variant="outline"
														size="sm"
														className="h-7 px-3 text-xs font-medium"
														onClick={() => setSelectedPass(passItem)}
													>
														Manage
													</Button>
												</TableCell>
											</TableRow>
										);
									})}
								</TableBody>
							</Table>
							<AdminPagination
								page={page}
								totalItems={passesTotal}
								pageSize={PAGE_SIZE}
								onPageChange={setPage}
							/>
						</div>
					)}
				</TabsContent>

				{/* REFUNDS TAB */}
				<TabsContent value="refunds" className="mt-0">
					{refundsQuery.isLoading ? (
						<LoadingState label="Loading refund requests..." />
					) : refundsQuery.isError ? (
						<ErrorState
							title="Unable to load refunds"
							description={getErrorMessage(refundsQuery.error)}
							onRetry={() => void refundsQuery.refetch()}
						/>
					) : refunds.length === 0 ? (
						<AdminEmptyState
							icon={RotateCcwIcon}
							title="No refund requests"
							description="No learner refund requests match the selected status."
						/>
					) : (
						<div className="border border-border bg-card">
							<Table>
								<TableHeader className="bg-surface/80">
									<TableRow className="hover:bg-transparent">
										<TableHead className="px-4 font-semibold text-foreground">
											Payment Reference
										</TableHead>
										<TableHead className="px-4 font-semibold text-foreground">
											Request Reason
										</TableHead>
										<TableHead className="px-4 font-semibold text-foreground">
											Eligibility
										</TableHead>
										<TableHead className="px-4 font-semibold text-foreground">
											Amount
										</TableHead>
										<TableHead className="px-4 font-semibold text-foreground">
											Status
										</TableHead>
										<TableHead className="px-4 text-right font-semibold text-foreground">
											Actions
										</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{refunds.map((refund) => {
										const completedPro =
											refund.refundRequest?.completedProInterviewsAtRequest ??
											0;
										return (
											<TableRow
												key={refund.paymentId}
												className="cursor-pointer"
												onClick={() => setSelectedRefund(refund)}
											>
												<TableCell className="px-4 py-3">
													<p className="font-mono text-xs font-medium text-foreground">
														{refund.providerRef}
													</p>
													<p className="text-xs text-muted-foreground">
														{refund.learnerName}
													</p>
												</TableCell>
												<TableCell className="max-w-sm px-4 py-3 whitespace-normal text-xs text-muted-foreground">
													{refund.refundRequest?.reason ?? "—"}
												</TableCell>
												<TableCell className="px-4 py-3">
													<Badge
														variant={
															completedPro < 3 ? "success" : "destructive"
														}
														className="h-6 px-2.5 text-[11px]"
													>
														{completedPro} pro used
													</Badge>
												</TableCell>
												<TableCell className="px-4 py-3 font-mono text-[13px] font-bold text-foreground">
													{formatCurrency(
														poishaToBdt(refund.amountPoisha),
														"BDT",
													)}
												</TableCell>
												<TableCell className="px-4 py-3">
													<AdminStatusBadge
														status={refund.refundRequest?.status ?? "pending"}
													/>
												</TableCell>
												<TableCell
													className="px-4 py-3 text-right"
													onClick={(e) => e.stopPropagation()}
												>
													<Button
														type="button"
														variant="outline"
														size="sm"
														className="h-7 px-3 text-xs font-medium"
														onClick={() => setSelectedRefund(refund)}
													>
														Review
													</Button>
												</TableCell>
											</TableRow>
										);
									})}
								</TableBody>
							</Table>
							<AdminPagination
								page={page}
								totalItems={refundsTotal}
								pageSize={PAGE_SIZE}
								onPageChange={setPage}
							/>
						</div>
					)}
				</TabsContent>

				{/* MENTOR PAYOUTS TAB */}
				<TabsContent value="payouts" className="mt-0 flex flex-col gap-5">
					{/* Unsettled Mentor Balances Ready to Disburse */}
					{unsettledMentors.length > 0 ? (
						<section className="border border-border bg-card">
							<div className="border-b border-border px-4 py-3">
								<h3 className="text-sm font-bold text-foreground">
									Pending Mentor Balances Ready for Settlement
								</h3>
							</div>
							<Table>
								<TableHeader className="bg-surface/80">
									<TableRow className="hover:bg-transparent">
										<TableHead className="px-4">Mentor</TableHead>
										<TableHead className="px-4">Unsettled Sessions</TableHead>
										<TableHead className="px-4">Payable Amount</TableHead>
										<TableHead className="px-4 text-right">Action</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{unsettledMentors.map((m) => (
										<TableRow key={m.mentorUserId}>
											<TableCell className="px-4 py-3 text-[13px] font-semibold text-foreground">
												{m.fullName}
											</TableCell>
											<TableCell className="px-4 py-3 font-mono text-xs text-foreground">
												{m.unsettled.eligibleInterviewsCount} sessions
											</TableCell>
											<TableCell className="px-4 py-3 font-mono text-[13px] font-bold text-primary">
												{formatCurrency(
													poishaToBdt(m.unsettled.netPayablePoisha),
													"BDT",
												)}
											</TableCell>
											<TableCell className="px-4 py-3 text-right">
												<Button
													type="button"
													size="xs"
													onClick={() =>
														setReleasePayoutTarget({
															mentorUserId: m.mentorUserId,
															fullName: m.fullName,
															unsettledCount:
																m.unsettled.eligibleInterviewsCount,
															netPayableBdt: m.unsettled.netPayableBdt,
														})
													}
												>
													Release Payout
												</Button>
											</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
						</section>
					) : null}

					{/* Historical Payout Ledger */}
					{payoutHistoryQuery.isLoading ? (
						<LoadingState label="Loading mentor payouts..." />
					) : payoutHistoryQuery.isError ? (
						<ErrorState
							title="Unable to load mentor payouts"
							description={getErrorMessage(payoutHistoryQuery.error)}
							onRetry={() => void payoutHistoryQuery.refetch()}
						/>
					) : payoutHistory.length === 0 ? (
						<AdminEmptyState
							icon={BanknoteIcon}
							title="No mentor payouts recorded yet"
							description="Disbursed mentor settlements will appear here with full audit references."
						/>
					) : (
						<div className="border border-border bg-card">
							<Table>
								<TableHeader className="bg-surface/80">
									<TableRow className="hover:bg-transparent">
										<TableHead className="px-4 font-semibold text-foreground">
											Mentor
										</TableHead>
										<TableHead className="px-4 font-semibold text-foreground">
											Reference
										</TableHead>
										<TableHead className="px-4 font-semibold text-foreground">
											Sessions
										</TableHead>
										<TableHead className="px-4 font-semibold text-foreground">
											Amount
										</TableHead>
										<TableHead className="px-4 font-semibold text-foreground">
											Status
										</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{payoutHistory.map((payout) => (
										<TableRow key={payout.id}>
											<TableCell className="px-4 py-3 text-[13px] font-semibold text-foreground">
												{payout.mentorName}
											</TableCell>
											<TableCell className="px-4 py-3 font-mono text-xs text-muted-foreground">
												{payout.providerRef}
											</TableCell>
											<TableCell className="px-4 py-3 font-mono text-xs text-foreground">
												{payout.metadata.interviewsCount ?? "—"}
											</TableCell>
											<TableCell className="px-4 py-3 font-mono text-[13px] font-bold text-foreground">
												{formatCurrency(
													poishaToBdt(payout.amountPoisha),
													"BDT",
												)}
											</TableCell>
											<TableCell className="px-4 py-3">
												<AdminStatusBadge
													status={
														payout.status === "completed"
															? "paid"
															: payout.status
													}
												/>
											</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
							<AdminPagination
								page={page}
								totalItems={payoutsTotal}
								pageSize={PAGE_SIZE}
								onPageChange={setPage}
							/>
						</div>
					)}
				</TabsContent>
			</Tabs>

			{/* Detail Sheets & Dialogs */}
			<TransactionDetailSheet
				transaction={selectedTx}
				open={Boolean(selectedTx)}
				onOpenChange={(open) => {
					if (!open) setSelectedTx(null);
				}}
			/>
			<PassExtensionSheet
				passRecord={selectedPass}
				open={Boolean(selectedPass)}
				onOpenChange={(open) => {
					if (!open) setSelectedPass(null);
				}}
			/>
			<RefundDecisionSheet
				refund={selectedRefund}
				open={Boolean(selectedRefund)}
				onOpenChange={(open) => {
					if (!open) setSelectedRefund(null);
				}}
			/>
			<MentorPayoutReleaseDialog
				mentor={releasePayoutTarget}
				open={Boolean(releasePayoutTarget)}
				onOpenChange={(open) => {
					if (!open) setReleasePayoutTarget(null);
				}}
			/>
			<ManagePricingDialog open={pricingOpen} onOpenChange={setPricingOpen} />
		</div>
	);
}
