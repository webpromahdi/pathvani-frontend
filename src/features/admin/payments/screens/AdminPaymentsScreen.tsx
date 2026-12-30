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
import { useMemo, useState } from "react";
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
import type {
	AdminMentorPayoutRecord,
	AdminPassRecord,
	AdminPaymentTransaction,
	AdminRefundRecord,
} from "@/features/admin/data/types";
import {
	ManagePricingDialog,
	MentorPayoutDetailSheet,
	PassExtensionSheet,
	RefundDecisionSheet,
	TransactionDetailSheet,
} from "@/features/admin/payments/components/PaymentDetailSheets";
import AdminEmptyState from "@/features/admin/shared/components/AdminEmptyState";
import AdminPageHeader from "@/features/admin/shared/components/AdminPageHeader";
import AdminPagination from "@/features/admin/shared/components/AdminPagination";
import AdminStatusBadge from "@/features/admin/shared/components/AdminStatusBadge";
import { useAdminStore } from "@/features/admin/store/admin-store";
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

const PAGE_SIZE = 5;

export default function AdminPaymentsScreen() {
	const router = useRouter();
	const searchParams = useSearchParams();
	const {
		tracks,
		transactions,
		passes,
		refunds,
		mentorPayouts,
		dailyActivations,
		getTrackName,
	} = useAdminStore();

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

	const [selectedTxId, setSelectedTxId] = useState<string | null>(null);
	const [selectedPassId, setSelectedPassId] = useState<string | null>(null);
	const [selectedRefundId, setSelectedRefundId] = useState<string | null>(null);
	const [selectedPayoutId, setSelectedPayoutId] = useState<string | null>(null);
	const [pricingOpen, setPricingOpen] = useState(false);

	const selectedTx: AdminPaymentTransaction | null = useMemo(
		() => transactions.find((t) => t.id === selectedTxId) ?? null,
		[selectedTxId, transactions],
	);
	const selectedPass: AdminPassRecord | null = useMemo(
		() => passes.find((p) => p.id === selectedPassId) ?? null,
		[passes, selectedPassId],
	);
	const selectedRefund: AdminRefundRecord | null = useMemo(
		() => refunds.find((r) => r.id === selectedRefundId) ?? null,
		[refunds, selectedRefundId],
	);
	const selectedPayout: AdminMentorPayoutRecord | null = useMemo(
		() => mentorPayouts.find((p) => p.id === selectedPayoutId) ?? null,
		[mentorPayouts, selectedPayoutId],
	);

	// KPI summary
	const revenueThisMonthBdt = useMemo(
		() =>
			dailyActivations
				.slice(-30)
				.reduce((sum, pt) => sum + pt.settledBdt - pt.refundsBdt, 0),
		[dailyActivations],
	);
	const activePassesCount = useMemo(
		() => tracks.reduce((sum, t) => sum + t.activeLearnersCount, 0),
		[tracks],
	);
	const pendingRefundsCount = useMemo(
		() => refunds.filter((r) => r.status === "pending").length,
		[refunds],
	);

	const filteredTransactions = useMemo(() => {
		const q = search.trim().toLowerCase();
		return transactions.filter((tx) => {
			if (statusFilter !== "all" && tx.status !== statusFilter) return false;
			if (
				q &&
				!tx.reference.toLowerCase().includes(q) &&
				!tx.learnerName.toLowerCase().includes(q) &&
				!tx.method.toLowerCase().includes(q)
			) {
				return false;
			}
			return true;
		});
	}, [search, statusFilter, transactions]);

	const filteredPasses = useMemo(() => {
		const q = search.trim().toLowerCase();
		return passes.filter((p) => {
			if (statusFilter !== "all" && p.status !== statusFilter) return false;
			if (
				q &&
				!p.learnerName.toLowerCase().includes(q) &&
				!p.batchName.toLowerCase().includes(q)
			) {
				return false;
			}
			return true;
		});
	}, [passes, search, statusFilter]);

	const filteredRefunds = useMemo(() => {
		const q = search.trim().toLowerCase();
		return refunds.filter((r) => {
			if (statusFilter !== "all" && r.status !== statusFilter) return false;
			if (
				q &&
				!r.paymentReference.toLowerCase().includes(q) &&
				!r.learnerName.toLowerCase().includes(q)
			) {
				return false;
			}
			return true;
		});
	}, [refunds, search, statusFilter]);

	const filteredPayouts = useMemo(() => {
		const q = search.trim().toLowerCase();
		return mentorPayouts.filter((p) => {
			if (statusFilter !== "all" && p.status !== statusFilter) return false;
			if (q && !p.mentorName.toLowerCase().includes(q)) return false;
			return true;
		});
	}, [mentorPayouts, search, statusFilter]);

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
				description="Manage one-time passes, payments and refunds."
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
						<p className="mt-0.5 font-mono text-[1.75rem]/tight font-bold tracking-tight text-foreground tabular-nums">
							{formatCurrency(revenueThisMonthBdt, "BDT")}
						</p>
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
						<p className="mt-0.5 font-mono text-[1.75rem]/tight font-bold tracking-tight text-foreground tabular-nums">
							{activePassesCount.toLocaleString()}
						</p>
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
						<p className="mt-0.5 font-mono text-[1.75rem]/tight font-bold tracking-tight text-foreground tabular-nums">
							{pendingRefundsCount}
						</p>
					</div>
				</div>
			</section>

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
				<RevenueTrendChart series={dailyActivations} rangeDays={rangeDays} />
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
						Transactions ({transactions.length.toLocaleString()})
					</TabsTrigger>
					<TabsTrigger
						value="passes"
						className="h-10 flex-none px-0 text-sm after:bottom-0 after:bg-primary data-active:font-semibold data-active:text-primary"
					>
						Passes ({passes.length.toLocaleString()})
					</TabsTrigger>
					<TabsTrigger
						value="refunds"
						className="h-10 flex-none px-0 text-sm after:bottom-0 after:bg-primary data-active:font-semibold data-active:text-primary"
					>
						Refunds ({refunds.length})
					</TabsTrigger>
					<TabsTrigger
						value="payouts"
						className="h-10 flex-none px-0 text-sm after:bottom-0 after:bg-primary data-active:font-semibold data-active:text-primary"
					>
						Mentor Payouts ({mentorPayouts.length})
					</TabsTrigger>
				</TabsList>

				{/* Contextual Filter Row */}
				<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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
									? "Search transactions..."
									: activeTab === "payouts"
										? "Search mentor name..."
										: "Search reference or learner..."
							}
							className="h-9 pl-9 text-xs"
						/>
					</div>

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
									<SelectItem value="processed">Processed</SelectItem>
									<SelectItem value="rejected">Rejected</SelectItem>
								</>
							) : (
								<>
									<SelectItem value="pending">Pending</SelectItem>
									<SelectItem value="approved">Approved</SelectItem>
									<SelectItem value="paid">Paid</SelectItem>
									<SelectItem value="on_hold">On Hold</SelectItem>
								</>
							)}
						</SelectContent>
					</Select>
				</div>

				{/* TRANSACTIONS TAB */}
				<TabsContent value="transactions" className="mt-0">
					{filteredTransactions.length === 0 ? (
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
									{filteredTransactions
										.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
										.map((tx) => (
											<TableRow
												key={tx.id}
												className="cursor-pointer"
												onClick={() => setSelectedTxId(tx.id)}
											>
												<TableCell className="px-4 py-3 font-mono text-xs font-medium text-foreground">
													{tx.reference}
												</TableCell>
												<TableCell className="px-4 py-3">
													<p className="text-[13px] font-semibold text-foreground">
														{tx.learnerName}
													</p>
													<p className="text-xs text-muted-foreground">
														{getTrackName(tx.trackId)}
													</p>
												</TableCell>
												<TableCell className="px-4 py-3 font-mono text-[13px] font-bold text-foreground tabular-nums">
													{formatCurrency(tx.amountBdt, "BDT")}
												</TableCell>
												<TableCell className="px-4 py-3 text-[13px] text-muted-foreground">
													{tx.method}
												</TableCell>
												<TableCell className="px-4 py-3 font-mono text-xs text-muted-foreground">
													{formatIsoTimestampInDhaka(tx.createdAt)}
												</TableCell>
												<TableCell className="px-4 py-3">
													<AdminStatusBadge status={tx.status} />
												</TableCell>
												<TableCell
													className="px-4 py-3 text-right"
													onClick={(e) => e.stopPropagation()}
												>
													<Button
														type="button"
														variant={
															tx.status === "under_review"
																? "default"
																: "outline"
														}
														size="sm"
														className="h-7 min-w-16 px-3 text-xs font-medium"
														onClick={() => setSelectedTxId(tx.id)}
													>
														{tx.status === "under_review"
															? "Verify"
															: "Details"}
													</Button>
												</TableCell>
											</TableRow>
										))}
								</TableBody>
							</Table>
							<AdminPagination
								page={page}
								totalItems={filteredTransactions.length}
								pageSize={PAGE_SIZE}
								onPageChange={setPage}
							/>
						</div>
					)}
				</TabsContent>

				{/* PASSES TAB */}
				<TabsContent value="passes" className="mt-0">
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
										Pro Interviews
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
								{filteredPasses
									.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
									.map((passItem) => (
										<TableRow
											key={passItem.id}
											className="cursor-pointer"
											onClick={() => setSelectedPassId(passItem.id)}
										>
											<TableCell className="px-4 py-3">
												<p className="text-[13px] font-semibold text-foreground">
													{passItem.learnerName}
												</p>
												<p className="text-xs text-muted-foreground">
													{passItem.batchName}
												</p>
											</TableCell>
											<TableCell className="px-4 py-3 text-[13px] text-foreground">
												{getTrackName(passItem.trackId)}
											</TableCell>
											<TableCell className="px-4 py-3 font-mono text-xs text-muted-foreground">
												{formatDhakaDateDayMonthYear(passItem.activatedAt)}
											</TableCell>
											<TableCell className="px-4 py-3 font-mono text-xs text-foreground">
												{formatDhakaDateDayMonthYear(passItem.expiresAt)}
											</TableCell>
											<TableCell className="px-4 py-3 font-mono text-xs text-muted-foreground">
												{passItem.proInterviewsUsed} /{" "}
												{passItem.proInterviewsCap}
											</TableCell>
											<TableCell className="px-4 py-3">
												<AdminStatusBadge status={passItem.status} />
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
													onClick={() => setSelectedPassId(passItem.id)}
												>
													Manage
												</Button>
											</TableCell>
										</TableRow>
									))}
							</TableBody>
						</Table>
						<AdminPagination
							page={page}
							totalItems={filteredPasses.length}
							pageSize={PAGE_SIZE}
							onPageChange={setPage}
						/>
					</div>
				</TabsContent>

				{/* REFUNDS TAB */}
				<TabsContent value="refunds" className="mt-0">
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
								{filteredRefunds
									.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
									.map((refund) => (
										<TableRow
											key={refund.id}
											className="cursor-pointer"
											onClick={() => setSelectedRefundId(refund.id)}
										>
											<TableCell className="px-4 py-3">
												<p className="font-mono text-xs font-medium text-foreground">
													{refund.paymentReference}
												</p>
												<p className="text-xs text-muted-foreground">
													{refund.learnerName}
												</p>
											</TableCell>
											<TableCell className="max-w-sm px-4 py-3 whitespace-normal text-xs text-muted-foreground">
												{refund.reason}
											</TableCell>
											<TableCell className="px-4 py-3">
												<Badge
													variant={
														refund.completedProInterviews < 3
															? "success"
															: "destructive"
													}
													className="h-6 px-2.5 text-[11px]"
												>
													{refund.completedProInterviews} pro used
												</Badge>
											</TableCell>
											<TableCell className="px-4 py-3 font-mono text-[13px] font-bold text-foreground">
												{formatCurrency(refund.amountBdt, "BDT")}
											</TableCell>
											<TableCell className="px-4 py-3">
												<AdminStatusBadge status={refund.status} />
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
													onClick={() => setSelectedRefundId(refund.id)}
												>
													Review
												</Button>
											</TableCell>
										</TableRow>
									))}
							</TableBody>
						</Table>
						<AdminPagination
							page={page}
							totalItems={filteredRefunds.length}
							pageSize={PAGE_SIZE}
							onPageChange={setPage}
						/>
					</div>
				</TabsContent>

				{/* MENTOR PAYOUTS TAB */}
				<TabsContent value="payouts" className="mt-0">
					<div className="border border-border bg-card">
						<Table>
							<TableHeader className="bg-surface/80">
								<TableRow className="hover:bg-transparent">
									<TableHead className="px-4 font-semibold text-foreground">
										Mentor
									</TableHead>
									<TableHead className="px-4 font-semibold text-foreground">
										Period
									</TableHead>
									<TableHead className="px-4 font-semibold text-foreground">
										Completed Sessions
									</TableHead>
									<TableHead className="px-4 font-semibold text-foreground">
										Payable Amount
									</TableHead>
									<TableHead className="px-4 font-semibold text-foreground">
										Settlement Status
									</TableHead>
									<TableHead className="px-4 text-right font-semibold text-foreground">
										Actions
									</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{filteredPayouts
									.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
									.map((payout) => (
										<TableRow
											key={payout.id}
											className="cursor-pointer"
											onClick={() => setSelectedPayoutId(payout.id)}
										>
											<TableCell className="px-4 py-3 text-[13px] font-semibold text-foreground">
												{payout.mentorName}
											</TableCell>
											<TableCell className="px-4 py-3 text-[13px] text-muted-foreground">
												{payout.periodLabel}
											</TableCell>
											<TableCell className="px-4 py-3 font-mono text-xs text-foreground">
												{payout.completedSessions} sessions
											</TableCell>
											<TableCell className="px-4 py-3 font-mono text-[13px] font-bold text-foreground">
												{formatCurrency(payout.payableAmountBdt, "BDT")}
											</TableCell>
											<TableCell className="px-4 py-3">
												<AdminStatusBadge status={payout.status} />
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
													onClick={() => setSelectedPayoutId(payout.id)}
												>
													Manage
												</Button>
											</TableCell>
										</TableRow>
									))}
							</TableBody>
						</Table>
						<AdminPagination
							page={page}
							totalItems={filteredPayouts.length}
							pageSize={PAGE_SIZE}
							onPageChange={setPage}
						/>
					</div>
				</TabsContent>
			</Tabs>

			{/* Detail Sheets & Dialogs */}
			<TransactionDetailSheet
				transaction={selectedTx}
				open={Boolean(selectedTx)}
				onOpenChange={(open) => {
					if (!open) setSelectedTxId(null);
				}}
			/>
			<PassExtensionSheet
				passRecord={selectedPass}
				open={Boolean(selectedPass)}
				onOpenChange={(open) => {
					if (!open) setSelectedPassId(null);
				}}
			/>
			<RefundDecisionSheet
				refund={selectedRefund}
				open={Boolean(selectedRefund)}
				onOpenChange={(open) => {
					if (!open) setSelectedRefundId(null);
				}}
			/>
			<MentorPayoutDetailSheet
				payout={selectedPayout}
				open={Boolean(selectedPayout)}
				onOpenChange={(open) => {
					if (!open) setSelectedPayoutId(null);
				}}
			/>
			<ManagePricingDialog open={pricingOpen} onOpenChange={setPricingOpen} />
		</div>
	);
}
