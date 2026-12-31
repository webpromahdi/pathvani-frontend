"use client";

import {
	Building2Icon,
	CalendarIcon,
	CheckCircle2Icon,
	ChevronLeftIcon,
	ChevronRightIcon,
	ClockIcon,
	WalletIcon,
} from "lucide-react";
import { useMemo, useState } from "react";
import type {
	InterviewReleaseStage,
	MentorInterviewEarningItem,
	MentorPaymentStatus,
} from "@/api/contracts/mentor";
import { getErrorMessage } from "@/api/errors";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { formatDhakaDateDayMonthYear } from "@/lib/dhaka-date";
import { cn } from "@/lib/utils";
import {
	formatBdtAmountString,
	formatEarningIsoDhaka,
	formatMonthKeyLabel,
} from "../../lib/schedule-utils";
import {
	useMentorCompensationAdjustments,
	useMentorEarningsSummary,
	useMentorInterviewEarnings,
	useMentorMonthlyEarnings,
	useMentorPaymentsList,
	useMentorProfile,
} from "../../shared/hooks/use-mentor-queries";
import EarningDetailSheet from "../components/EarningDetailSheet";
import PayoutDetailSheet from "../components/PayoutDetailSheet";

type EarningsTab = "earnings" | "history";
type StageFilter = "all" | InterviewReleaseStage;
type PaymentStatusFilter = "all" | MentorPaymentStatus;

const PAGE_SIZE = 6;

export default function MentorEarningsScreen() {
	const [monthFilter, setMonthFilter] = useState<string>("all");
	const [activeTab, setActiveTab] = useState<EarningsTab>("earnings");
	const [stageFilter, setStageFilter] = useState<StageFilter>("all");
	const [paymentStatusFilter, setPaymentStatusFilter] =
		useState<PaymentStatusFilter>("all");
	const [page, setPage] = useState(1);
	const [paymentsPage, setPaymentsPage] = useState(1);

	const [selectedEarning, setSelectedEarning] =
		useState<MentorInterviewEarningItem | null>(null);
	const [selectedPaymentId, setSelectedPaymentId] = useState<string | null>(
		null,
	);
	const [payoutSheetMode, setPayoutSheetMode] = useState<"batch" | "settings">(
		"batch",
	);
	const [payoutSheetOpen, setPayoutSheetOpen] = useState(false);

	const summaryQuery = useMentorEarningsSummary();
	const monthlyQuery = useMentorMonthlyEarnings(12);
	const profileQuery = useMentorProfile();
	const adjustmentsQuery = useMentorCompensationAdjustments();

	const interviewEarningsQuery = useMentorInterviewEarnings({
		month: monthFilter === "all" ? undefined : monthFilter,
		releaseStage: stageFilter === "all" ? undefined : stageFilter,
		page,
		limit: PAGE_SIZE,
	});

	const paymentsQuery = useMentorPaymentsList({
		status: paymentStatusFilter === "all" ? undefined : paymentStatusFilter,
		page: paymentsPage,
		limit: PAGE_SIZE,
	});

	const monthSeries = useMemo(
		() => [...(monthlyQuery.data?.series ?? [])].reverse(),
		[monthlyQuery.data?.series],
	);

	const selectedMonthBucket = useMemo(() => {
		if (monthFilter === "all") return null;
		return monthSeries.find((m) => m.month === monthFilter) ?? null;
	}, [monthFilter, monthSeries]);

	const summary = summaryQuery.data;
	const payoutMethod = profileQuery.data?.profile.payoutMethod ?? null;

	const earnedCardValue = selectedMonthBucket
		? formatBdtAmountString(selectedMonthBucket.netEarnedBdt)
		: summary
			? formatBdtAmountString(summary.totalEarnedBdt)
			: "৳0";

	const earnedCardLabel = selectedMonthBucket
		? `Earned in ${formatMonthKeyLabel(selectedMonthBucket.month)}`
		: "Total earned";

	const pendingCardValue = summary
		? formatBdtAmountString(summary.pendingCompensation.totalUnsettledBdt)
		: "৳0";

	const receivedCardValue = summary
		? formatBdtAmountString(summary.totalReceivedBdt)
		: "৳0";

	const earningsItems = interviewEarningsQuery.data?.items ?? [];
	const earningsMeta = interviewEarningsQuery.data?.meta;
	const earningsTotal = earningsMeta?.total ?? earningsItems.length;
	const totalPages = Math.max(1, Math.ceil(earningsTotal / PAGE_SIZE));
	const rangeStart = earningsTotal === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
	const rangeEnd = Math.min(page * PAGE_SIZE, earningsTotal);

	const paymentItems = paymentsQuery.data?.items ?? [];
	const paymentMeta = paymentsQuery.data?.meta;
	const paymentTotalPages = paymentMeta
		? Math.max(1, Math.ceil(paymentMeta.total / PAGE_SIZE))
		: 1;

	if (summaryQuery.isPending && monthlyQuery.isPending) {
		return <LoadingState label="Loading your earnings" />;
	}

	if (summaryQuery.isError) {
		return (
			<ErrorState
				description={getErrorMessage(summaryQuery.error)}
				onRetry={() => {
					void summaryQuery.refetch();
					void monthlyQuery.refetch();
					void interviewEarningsQuery.refetch();
				}}
			/>
		);
	}

	return (
		<div className="flex flex-col gap-6">
			{/* Page Heading */}
			<div className="flex flex-wrap items-end justify-between gap-3">
				<div>
					<h1 className="text-page font-bold tracking-tight text-foreground">
						My Earnings
					</h1>
					<p className="mt-1 text-sm text-muted-foreground">
						Track your interview earnings and payments.
						{summary?.policy
							? ` · Base rate ${formatBdtAmountString(summary.policy.baseRatePerInterviewBdt)}/interview · ${summary.policy.stagedReleaseHoldDays}-day release hold`
							: ""}
					</p>
				</div>
				<Button
					type="button"
					variant="outline"
					size="sm"
					onClick={() => {
						setSelectedPaymentId(null);
						setPayoutSheetMode("settings");
						setPayoutSheetOpen(true);
					}}
					className="gap-2 text-xs font-medium"
				>
					<Building2Icon className="size-3.5 text-primary" aria-hidden="true" />
					{payoutMethod
						? `Payout details · ${payoutMethod.accountMasked}`
						: "Configure payout details"}
				</Button>
			</div>

			{/* Month Selector */}
			<div>
				<Select
					value={monthFilter}
					onValueChange={(value) => {
						setMonthFilter(value);
						setPage(1);
					}}
				>
					<SelectTrigger
						aria-label="Filter earnings by month"
						className="h-10 w-56 bg-card text-sm font-medium"
					>
						<span className="flex items-center gap-2">
							<CalendarIcon
								className="size-4 text-primary"
								aria-hidden="true"
							/>
							<SelectValue />
						</span>
					</SelectTrigger>
					<SelectContent>
						<SelectItem value="all">All months</SelectItem>
						{monthSeries.map((bucket) => (
							<SelectItem key={bucket.month} value={bucket.month}>
								{formatMonthKeyLabel(bucket.month)}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
			</div>

			{/* 3 KPI Summary Cards */}
			<div className="grid grid-cols-1 gap-4 md:grid-cols-3">
				<div className="flex items-center gap-4 border bg-card p-5">
					<div className="flex size-12 shrink-0 items-center justify-center bg-secondary text-primary">
						<WalletIcon className="size-5" aria-hidden="true" />
					</div>
					<div className="min-w-0">
						<p className="text-xs font-medium text-muted-foreground">
							{earnedCardLabel}
						</p>
						<p className="mt-1 text-2xl font-bold tracking-tight tabular-nums text-foreground">
							{earnedCardValue}
						</p>
					</div>
				</div>

				<div className="flex items-center gap-4 border bg-card p-5">
					<div className="flex size-12 shrink-0 items-center justify-center bg-secondary text-primary">
						<ClockIcon className="size-5" aria-hidden="true" />
					</div>
					<div className="min-w-0">
						<p className="text-xs font-medium text-muted-foreground">
							Pending payment
						</p>
						<p className="mt-1 text-2xl font-bold tracking-tight tabular-nums text-foreground">
							{pendingCardValue}
						</p>
						{summary &&
						(summary.pendingCompensation.inHoldPeriodPoisha > 0 ||
							summary.pendingCompensation.readyForReleasePoisha > 0) ? (
							<p className="mt-0.5 text-[11px] text-muted-foreground">
								Hold:{" "}
								{formatBdtAmountString(
									summary.pendingCompensation.inHoldPeriodBdt,
								)}{" "}
								· Ready:{" "}
								{formatBdtAmountString(
									summary.pendingCompensation.readyForReleaseBdt,
								)}
							</p>
						) : null}
					</div>
				</div>

				<div className="flex items-center gap-4 border bg-card p-5">
					<div className="flex size-12 shrink-0 items-center justify-center bg-secondary text-primary">
						<CheckCircle2Icon className="size-5" aria-hidden="true" />
					</div>
					<div className="min-w-0">
						<p className="text-xs font-medium text-muted-foreground">
							Total received
						</p>
						<p className="mt-1 text-2xl font-bold tracking-tight tabular-nums text-foreground">
							{receivedCardValue}
						</p>
					</div>
				</div>
			</div>

			{/* Tabs + Status Filter */}
			<div className="flex flex-col gap-4">
				<div className="flex flex-wrap items-end justify-between gap-3 border-b">
					<div
						role="tablist"
						aria-label="Earnings sections"
						className="flex items-center gap-6"
					>
						{(
							[
								{ id: "earnings", label: "Interview Earnings" },
								{ id: "history", label: "Payment History" },
							] as const
						).map((tab) => {
							const active = activeTab === tab.id;
							return (
								<button
									key={tab.id}
									type="button"
									role="tab"
									aria-selected={active}
									onClick={() => setActiveTab(tab.id)}
									className={cn(
										"-mb-px cursor-pointer border-b-2 pb-3 text-sm transition-colors outline-none",
										active
											? "border-primary font-semibold text-primary"
											: "border-transparent font-medium text-muted-foreground hover:text-foreground",
									)}
								>
									{tab.label}
								</button>
							);
						})}
					</div>

					<div className="pb-2">
						{activeTab === "earnings" ? (
							<Select
								value={stageFilter}
								onValueChange={(value) => {
									setStageFilter(value as StageFilter);
									setPage(1);
								}}
							>
								<SelectTrigger
									aria-label="Filter earnings by release stage"
									className="h-9 w-44 bg-card text-xs font-medium"
								>
									<SelectValue />
								</SelectTrigger>
								<SelectContent align="end">
									<SelectItem value="all">All statuses</SelectItem>
									<SelectItem value="in_hold_period">In hold period</SelectItem>
									<SelectItem value="ready_for_release">
										Ready for release
									</SelectItem>
									<SelectItem value="payout_pending">Payout pending</SelectItem>
									<SelectItem value="paid">Released</SelectItem>
								</SelectContent>
							</Select>
						) : (
							<Select
								value={paymentStatusFilter}
								onValueChange={(value) => {
									setPaymentStatusFilter(value as PaymentStatusFilter);
									setPaymentsPage(1);
								}}
							>
								<SelectTrigger
									aria-label="Filter payments by status"
									className="h-9 w-40 bg-card text-xs font-medium"
								>
									<SelectValue />
								</SelectTrigger>
								<SelectContent align="end">
									<SelectItem value="all">All statuses</SelectItem>
									<SelectItem value="completed">Paid</SelectItem>
									<SelectItem value="pending">Pending</SelectItem>
									<SelectItem value="under_review">Under review</SelectItem>
								</SelectContent>
							</Select>
						)}
					</div>
				</div>

				{/* Tab 1: Interview Earnings */}
				{activeTab === "earnings" ? (
					<div className="border bg-card">
						{interviewEarningsQuery.isPending ? (
							<div className="p-6">
								<LoadingState label="Loading interview earnings" />
							</div>
						) : interviewEarningsQuery.isError ? (
							<div className="p-6">
								<ErrorState
									description={getErrorMessage(interviewEarningsQuery.error)}
									onRetry={() => void interviewEarningsQuery.refetch()}
								/>
							</div>
						) : earningsItems.length === 0 ? (
							<div className="px-6 py-12 text-center">
								<p className="text-sm font-medium text-foreground">
									No qualifying interview earnings in this filter yet.
								</p>
								<p className="mt-1 text-xs text-muted-foreground">
									Completed interviews appear here once your qualifying Mentor
									Scorecard is submitted.
								</p>
							</div>
						) : (
							<>
								<Table>
									<TableHeader>
										<TableRow className="bg-surface/70 hover:bg-surface/70">
											<TableHead className="px-5 py-3 text-xs font-semibold text-foreground">
												Interview date
											</TableHead>
											<TableHead className="px-5 py-3 text-xs font-semibold text-foreground">
												Career Track
											</TableHead>
											<TableHead className="px-5 py-3 text-xs font-semibold text-foreground">
												Amount
											</TableHead>
											<TableHead className="px-5 py-3 text-xs font-semibold text-foreground">
												Status
											</TableHead>
											<TableHead className="w-10 px-4 py-3 text-right">
												<span className="sr-only">Details</span>
											</TableHead>
										</TableRow>
									</TableHeader>
									<TableBody>
										{earningsItems.map((record) => {
											const isReleased = record.releaseStage === "paid";
											return (
												<TableRow
													key={record.interviewId}
													onClick={() => setSelectedEarning(record)}
													className="cursor-pointer"
												>
													<TableCell className="px-5 py-3.5 text-sm font-medium text-foreground">
														{formatEarningIsoDhaka(record.completedAt)}
													</TableCell>
													<TableCell className="px-5 py-3.5 text-sm text-foreground">
														{record.careerTrackName}
													</TableCell>
													<TableCell className="px-5 py-3.5 text-sm font-medium tabular-nums text-foreground">
														{formatBdtAmountString(record.netBdt)}
													</TableCell>
													<TableCell className="px-5 py-3.5">
														<Badge
															variant="secondary"
															className={cn(
																"min-w-20 justify-center text-xs font-medium",
																isReleased
																	? "border border-success/25 bg-success/10 text-success"
																	: "border border-warning/30 bg-warning/10 text-warning",
															)}
														>
															{isReleased
																? "Released"
																: record.releaseStage === "ready_for_release"
																	? "Ready"
																	: "Pending"}
														</Badge>
													</TableCell>
													<TableCell className="px-4 py-3.5 text-right">
														<button
															type="button"
															aria-label={`View earning details for ${record.careerTrackName}`}
															onClick={(e) => {
																e.stopPropagation();
																setSelectedEarning(record);
															}}
															className="inline-flex size-7 cursor-pointer items-center justify-center text-muted-foreground hover:text-foreground"
														>
															<ChevronRightIcon
																className="size-4"
																aria-hidden="true"
															/>
														</button>
													</TableCell>
												</TableRow>
											);
										})}
									</TableBody>
								</Table>

								<div className="flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3.5 text-xs text-muted-foreground">
									<p className="tabular-nums">
										Showing {rangeStart}–{rangeEnd} of {earningsTotal}
									</p>
									<div className="flex items-center gap-2">
										<Button
											type="button"
											variant="outline"
											size="sm"
											disabled={page <= 1}
											onClick={() => setPage((p) => Math.max(1, p - 1))}
											className="h-8 gap-1 px-2.5 text-xs"
										>
											<ChevronLeftIcon
												className="size-3.5"
												aria-hidden="true"
											/>
											Previous
										</Button>
										<span className="px-2 font-medium tabular-nums text-foreground">
											{page} / {totalPages}
										</span>
										<Button
											type="button"
											variant="outline"
											size="sm"
											disabled={page >= totalPages}
											onClick={() =>
												setPage((p) => Math.min(totalPages, p + 1))
											}
											className="h-8 gap-1 px-2.5 text-xs"
										>
											Next
											<ChevronRightIcon
												className="size-3.5"
												aria-hidden="true"
											/>
										</Button>
									</div>
								</div>
							</>
						)}
					</div>
				) : (
					/* Tab 2: Payment History */
					<div className="flex flex-col gap-4">
						<div className="flex flex-wrap items-center justify-between gap-3 border bg-surface px-5 py-4">
							<div className="flex items-center gap-3">
								<div className="flex size-10 shrink-0 items-center justify-center bg-secondary text-primary">
									<Building2Icon className="size-4" aria-hidden="true" />
								</div>
								<div>
									<p className="text-sm font-semibold text-foreground">
										{payoutMethod
											? `${payoutMethod.provider.toUpperCase()} (${payoutMethod.accountMasked})`
											: "No payout destination saved"}
									</p>
									<p className="text-xs text-muted-foreground">
										{adjustmentsQuery.data
											? `Quality incentives: ${adjustmentsQuery.data.totals.incentivesCount} · Deductions: ${adjustmentsQuery.data.totals.deductionsCount}`
											: "Configure your preferred BDT settlement account."}
									</p>
								</div>
							</div>
							<Button
								type="button"
								variant="outline"
								size="sm"
								onClick={() => {
									setSelectedPaymentId(null);
									setPayoutSheetMode("settings");
									setPayoutSheetOpen(true);
								}}
							>
								Edit payout details
							</Button>
						</div>

						<div className="border bg-card">
							{paymentsQuery.isPending ? (
								<div className="p-6">
									<LoadingState label="Loading payment history" />
								</div>
							) : paymentsQuery.isError ? (
								<div className="p-6">
									<ErrorState
										description={getErrorMessage(paymentsQuery.error)}
										onRetry={() => void paymentsQuery.refetch()}
									/>
								</div>
							) : paymentItems.length === 0 ? (
								<div className="px-6 py-12 text-center">
									<p className="text-sm font-medium text-foreground">
										No payout batches recorded yet.
									</p>
								</div>
							) : (
								<>
									<Table>
										<TableHeader>
											<TableRow className="bg-surface/70 hover:bg-surface/70">
												<TableHead className="px-5 py-3 text-xs font-semibold text-foreground">
													Payout date
												</TableHead>
												<TableHead className="px-5 py-3 text-xs font-semibold text-foreground">
													Reference
												</TableHead>
												<TableHead className="px-5 py-3 text-xs font-semibold text-foreground">
													Interviews
												</TableHead>
												<TableHead className="px-5 py-3 text-xs font-semibold text-foreground">
													Amount
												</TableHead>
												<TableHead className="px-5 py-3 text-xs font-semibold text-foreground">
													Status
												</TableHead>
												<TableHead className="w-10 px-4 py-3 text-right">
													<span className="sr-only">Details</span>
												</TableHead>
											</TableRow>
										</TableHeader>
										<TableBody>
											{paymentItems.map((payout) => (
												<TableRow
													key={payout.id}
													onClick={() => {
														setSelectedPaymentId(payout.id);
														setPayoutSheetMode("batch");
														setPayoutSheetOpen(true);
													}}
													className="cursor-pointer"
												>
													<TableCell className="px-5 py-3.5 text-sm font-medium text-foreground">
														{formatDhakaDateDayMonthYear(
															payout.settledAt ?? payout.createdAt,
														)}
													</TableCell>
													<TableCell className="px-5 py-3.5 font-mono text-xs text-muted-foreground">
														{payout.providerRef ?? payout.id.slice(0, 12)}
													</TableCell>
													<TableCell className="px-5 py-3.5 text-sm tabular-nums text-foreground">
														{payout.interviewsCount}
													</TableCell>
													<TableCell className="px-5 py-3.5 text-sm font-semibold tabular-nums text-foreground">
														{formatBdtAmountString(payout.amountBdt)}
													</TableCell>
													<TableCell className="px-5 py-3.5">
														<Badge
															variant="secondary"
															className={cn(
																"text-xs font-medium",
																payout.status === "completed"
																	? "border border-success/25 bg-success/10 text-success"
																	: "border border-warning/30 bg-warning/10 text-warning",
															)}
														>
															{payout.status === "completed"
																? "Paid"
																: payout.status.replaceAll("_", " ")}
														</Badge>
													</TableCell>
													<TableCell className="px-4 py-3.5 text-right">
														<button
															type="button"
															aria-label={`View payout ${payout.providerRef ?? payout.id}`}
															onClick={(e) => {
																e.stopPropagation();
																setSelectedPaymentId(payout.id);
																setPayoutSheetMode("batch");
																setPayoutSheetOpen(true);
															}}
															className="inline-flex size-7 cursor-pointer items-center justify-center text-muted-foreground hover:text-foreground"
														>
															<ChevronRightIcon
																className="size-4"
																aria-hidden="true"
															/>
														</button>
													</TableCell>
												</TableRow>
											))}
										</TableBody>
									</Table>

									{paymentTotalPages > 1 ? (
										<div className="flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3 text-xs text-muted-foreground">
											<p className="tabular-nums">
												Total {paymentMeta?.total ?? paymentItems.length}{" "}
												payouts
											</p>
											<div className="flex items-center gap-2">
												<Button
													type="button"
													variant="outline"
													size="sm"
													disabled={paymentsPage <= 1}
													onClick={() =>
														setPaymentsPage((p) => Math.max(1, p - 1))
													}
													className="h-8 gap-1 px-2.5 text-xs"
												>
													<ChevronLeftIcon
														className="size-3.5"
														aria-hidden="true"
													/>
													Previous
												</Button>
												<span className="px-2 font-medium tabular-nums text-foreground">
													{paymentsPage} / {paymentTotalPages}
												</span>
												<Button
													type="button"
													variant="outline"
													size="sm"
													disabled={paymentsPage >= paymentTotalPages}
													onClick={() =>
														setPaymentsPage((p) =>
															Math.min(paymentTotalPages, p + 1),
														)
													}
													className="h-8 gap-1 px-2.5 text-xs"
												>
													Next
													<ChevronRightIcon
														className="size-3.5"
														aria-hidden="true"
													/>
												</Button>
											</div>
										</div>
									) : null}
								</>
							)}
						</div>
					</div>
				)}
			</div>

			<EarningDetailSheet
				record={selectedEarning}
				open={Boolean(selectedEarning)}
				onOpenChange={(open) => {
					if (!open) setSelectedEarning(null);
				}}
			/>

			<PayoutDetailSheet
				paymentId={selectedPaymentId}
				mode={payoutSheetMode}
				open={payoutSheetOpen}
				onOpenChange={setPayoutSheetOpen}
			/>
		</div>
	);
}
