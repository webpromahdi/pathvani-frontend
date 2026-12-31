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
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";
import { formatEarningDateTime } from "../../lib/schedule-utils";
import { useMentorStore } from "../../store/MentorStoreContext";
import type { InterviewEarningRecord, PayoutRecord } from "../../types";
import EarningDetailSheet from "../components/EarningDetailSheet";
import PayoutDetailSheet from "../components/PayoutDetailSheet";

type EarningsTab = "earnings" | "history";
type MonthFilter = "2026-12" | "2026-11" | "2026-10" | "all";
type StatusFilter = "all" | "pending" | "released";

const MONTH_OPTIONS: { value: MonthFilter; label: string }[] = [
	{ value: "2026-12", label: "December 2026" },
	{ value: "2026-11", label: "November 2026" },
	{ value: "2026-10", label: "October 2026" },
	{ value: "all", label: "All months" },
];

const PAGE_SIZE = 6;

export default function MentorEarningsScreen() {
	const { earnings, payouts, payoutDetails } = useMentorStore();

	const [monthFilter, setMonthFilter] = useState<MonthFilter>("2026-12");
	const [activeTab, setActiveTab] = useState<EarningsTab>("earnings");
	const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
	const [page, setPage] = useState(1);

	const [selectedEarning, setSelectedEarning] =
		useState<InterviewEarningRecord | null>(null);
	const [selectedPayout, setSelectedPayout] = useState<PayoutRecord | null>(
		null,
	);
	const [payoutSheetMode, setPayoutSheetMode] = useState<"batch" | "settings">(
		"batch",
	);
	const [payoutSheetOpen, setPayoutSheetOpen] = useState(false);

	const monthEarnings = useMemo(() => {
		if (monthFilter === "all") return earnings;
		return earnings.filter((e) => e.monthKey === monthFilter);
	}, [earnings, monthFilter]);

	const filteredEarnings = useMemo(() => {
		if (statusFilter === "all") return monthEarnings;
		return monthEarnings.filter((e) => e.status === statusFilter);
	}, [monthEarnings, statusFilter]);

	const filteredPayouts = useMemo(() => {
		if (monthFilter === "all") return payouts;
		return payouts.filter((p) => p.monthKey === monthFilter);
	}, [monthFilter, payouts]);

	// KPI summaries (BDT, illustrative)
	const earnedThisPeriod = useMemo(
		() => monthEarnings.reduce((sum, item) => sum + item.amountBdt, 0),
		[monthEarnings],
	);
	const pendingPayment = useMemo(
		() =>
			earnings
				.filter((item) => item.status === "pending")
				.reduce((sum, item) => sum + item.amountBdt, 0),
		[earnings],
	);
	const totalReceived = useMemo(
		() =>
			payouts
				.filter((p) => p.status === "paid")
				.reduce((sum, item) => sum + item.totalAmountBdt, 0),
		[payouts],
	);

	const totalPages = Math.max(
		1,
		Math.ceil(filteredEarnings.length / PAGE_SIZE),
	);
	const safePage = Math.min(page, totalPages);
	const paginatedEarnings = useMemo(() => {
		const start = (safePage - 1) * PAGE_SIZE;
		return filteredEarnings.slice(start, start + PAGE_SIZE);
	}, [filteredEarnings, safePage]);

	const rangeStart =
		filteredEarnings.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
	const rangeEnd = Math.min(safePage * PAGE_SIZE, filteredEarnings.length);

	return (
		<div className="flex flex-col gap-6">
			{/* Page Heading */}
			<div className="flex flex-wrap items-end justify-between gap-3">
				<div>
					<h1 className="text-page font-bold tracking-tight text-foreground">
						My Earnings
					</h1>
					<p className="mt-1 text-sm text-muted-foreground">
						Track your interview earnings and payments.{" "}
						<span className="text-xs text-muted-foreground/85">
							(Illustrative BDT amounts)
						</span>
					</p>
				</div>
				<Button
					type="button"
					variant="outline"
					size="sm"
					onClick={() => {
						setSelectedPayout(null);
						setPayoutSheetMode("settings");
						setPayoutSheetOpen(true);
					}}
					className="gap-2 text-xs font-medium"
				>
					<Building2Icon className="size-3.5 text-primary" aria-hidden="true" />
					Payout details · {payoutDetails.accountMask}
				</Button>
			</div>

			{/* Month Selector */}
			<div>
				<Select
					value={monthFilter}
					onValueChange={(value) => {
						setMonthFilter(value as MonthFilter);
						setPage(1);
					}}
				>
					<SelectTrigger
						aria-label="Filter earnings by month"
						className="h-10 w-52 bg-card text-sm font-medium"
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
						{MONTH_OPTIONS.map((opt) => (
							<SelectItem key={opt.value} value={opt.value}>
								{opt.label}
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
							{monthFilter === "2026-12"
								? "Earned this month"
								: monthFilter === "all"
									? "Earned across months"
									: "Earned in selected month"}
						</p>
						<p className="mt-1 text-2xl font-bold tracking-tight tabular-nums text-foreground">
							{formatCurrency(earnedThisPeriod, "BDT")}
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
							{formatCurrency(pendingPayment, "BDT")}
						</p>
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
							{formatCurrency(totalReceived, "BDT")}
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

					{activeTab === "earnings" ? (
						<div className="pb-2">
							<Select
								value={statusFilter}
								onValueChange={(value) => {
									setStatusFilter(value as StatusFilter);
									setPage(1);
								}}
							>
								<SelectTrigger
									aria-label="Filter earnings by status"
									className="h-9 w-40 bg-card text-xs font-medium"
								>
									<SelectValue />
								</SelectTrigger>
								<SelectContent align="end">
									<SelectItem value="all">All statuses</SelectItem>
									<SelectItem value="pending">Pending</SelectItem>
									<SelectItem value="released">Released</SelectItem>
								</SelectContent>
							</Select>
						</div>
					) : null}
				</div>

				{/* Tab 1: Interview Earnings */}
				{activeTab === "earnings" ? (
					<div className="border bg-card">
						{paginatedEarnings.length === 0 ? (
							<div className="px-6 py-12 text-center">
								<p className="text-sm font-medium text-foreground">
									No interview earnings match this filter.
								</p>
							</div>
						) : (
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
									{paginatedEarnings.map((record) => (
										<TableRow
											key={record.id}
											onClick={() => setSelectedEarning(record)}
											className="cursor-pointer"
										>
											<TableCell className="px-5 py-3.5 text-sm font-medium text-foreground">
												{formatEarningDateTime(record.date, record.startMinute)}
											</TableCell>
											<TableCell className="px-5 py-3.5 text-sm text-foreground">
												{record.trackName}
											</TableCell>
											<TableCell className="px-5 py-3.5 text-sm font-medium tabular-nums text-foreground">
												{formatCurrency(record.amountBdt, "BDT")}
											</TableCell>
											<TableCell className="px-5 py-3.5">
												<Badge
													variant="secondary"
													className={cn(
														"min-w-20 justify-center text-xs font-medium",
														record.status === "released"
															? "border border-success/25 bg-success/10 text-success"
															: "border border-warning/30 bg-warning/10 text-warning",
													)}
												>
													{record.status === "released"
														? "Released"
														: "Pending"}
												</Badge>
											</TableCell>
											<TableCell className="px-4 py-3.5 text-right">
												<button
													type="button"
													aria-label={`View earning details for ${record.trackName} on ${record.date}`}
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
									))}
								</TableBody>
							</Table>
						)}

						{/* Footer Pagination */}
						<div className="flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3.5 text-xs text-muted-foreground">
							<p className="tabular-nums">
								Showing {rangeStart}–{rangeEnd} of {filteredEarnings.length}
							</p>
							<div className="flex items-center gap-2">
								<Button
									type="button"
									variant="outline"
									size="sm"
									disabled={safePage <= 1}
									onClick={() => setPage((p) => Math.max(1, p - 1))}
									className="h-8 gap-1 px-2.5 text-xs"
								>
									<ChevronLeftIcon className="size-3.5" aria-hidden="true" />
									Previous
								</Button>
								<span className="px-2 font-medium tabular-nums text-foreground">
									{safePage} / {totalPages}
								</span>
								<Button
									type="button"
									variant="outline"
									size="sm"
									disabled={safePage >= totalPages}
									onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
									className="h-8 gap-1 px-2.5 text-xs"
								>
									Next
									<ChevronRightIcon className="size-3.5" aria-hidden="true" />
								</Button>
							</div>
						</div>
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
										{payoutDetails.institutionName} ({payoutDetails.accountMask}
										)
									</p>
									<p className="text-xs text-muted-foreground">
										{payoutDetails.accountHolderName} ·{" "}
										{payoutDetails.routingNote}
									</p>
								</div>
							</div>
							<Button
								type="button"
								variant="outline"
								size="sm"
								onClick={() => {
									setSelectedPayout(null);
									setPayoutSheetMode("settings");
									setPayoutSheetOpen(true);
								}}
							>
								Edit payout details
							</Button>
						</div>

						<div className="border bg-card">
							{filteredPayouts.length === 0 ? (
								<div className="px-6 py-12 text-center">
									<p className="text-sm font-medium text-foreground">
										No payout batches in this period.
									</p>
								</div>
							) : (
								<Table>
									<TableHeader>
										<TableRow className="bg-surface/70 hover:bg-surface/70">
											<TableHead className="px-5 py-3 text-xs font-semibold text-foreground">
												Payout date
											</TableHead>
											<TableHead className="px-5 py-3 text-xs font-semibold text-foreground">
												Period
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
										{filteredPayouts.map((payout) => (
											<TableRow
												key={payout.id}
												onClick={() => {
													setSelectedPayout(payout);
													setPayoutSheetMode("batch");
													setPayoutSheetOpen(true);
												}}
												className="cursor-pointer"
											>
												<TableCell className="px-5 py-3.5 text-sm font-medium text-foreground">
													{formatDhakaDateDayMonthYear(payout.payoutDate)}
												</TableCell>
												<TableCell className="px-5 py-3.5 text-sm text-muted-foreground">
													{payout.periodLabel}
												</TableCell>
												<TableCell className="px-5 py-3.5 text-sm tabular-nums text-foreground">
													{payout.interviewCount}
												</TableCell>
												<TableCell className="px-5 py-3.5 text-sm font-semibold tabular-nums text-foreground">
													{formatCurrency(payout.totalAmountBdt, "BDT")}
												</TableCell>
												<TableCell className="px-5 py-3.5">
													<Badge
														variant="secondary"
														className="border border-success/25 bg-success/10 text-xs font-medium text-success"
													>
														{payout.status === "paid" ? "Paid" : "Processing"}
													</Badge>
												</TableCell>
												<TableCell className="px-4 py-3.5 text-right">
													<button
														type="button"
														aria-label={`View payout ${payout.referenceCode}`}
														onClick={(e) => {
															e.stopPropagation();
															setSelectedPayout(payout);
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
				payout={selectedPayout}
				mode={payoutSheetMode}
				open={payoutSheetOpen}
				onOpenChange={setPayoutSheetOpen}
			/>
		</div>
	);
}
