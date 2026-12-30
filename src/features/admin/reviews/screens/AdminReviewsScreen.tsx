"use client";

import {
	ArrowDownIcon,
	ArrowUpIcon,
	ClipboardListIcon,
	LockIcon,
	SearchIcon,
} from "lucide-react";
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
	AdminReviewRecord,
	ReviewPriority,
} from "@/features/admin/data/types";
import ReviewDetailSheet, {
	REVIEW_CATEGORY_LABELS,
} from "@/features/admin/reviews/components/ReviewDetailSheet";
import AdminEmptyState from "@/features/admin/shared/components/AdminEmptyState";
import AdminPageHeader from "@/features/admin/shared/components/AdminPageHeader";
import AdminPagination from "@/features/admin/shared/components/AdminPagination";
import AdminStatusBadge from "@/features/admin/shared/components/AdminStatusBadge";
import { useAdminStore } from "@/features/admin/store/admin-store";
import { formatIsoTimestampInDhaka } from "@/lib/dhaka-date";

const PAGE_SIZE = 8;

type ReviewTab = "open" | "in_review" | "resolved";

const PRIORITY_RANK: Record<ReviewPriority, number> = {
	urgent: 0,
	high: 1,
	medium: 2,
	low: 3,
};

export default function AdminReviewsScreen() {
	const router = useRouter();
	const searchParams = useSearchParams();
	const { reviews, pendingReviewCount } = useAdminStore();

	const urlTab = searchParams.get("tab");
	const activeTab: ReviewTab =
		urlTab === "in_review" || urlTab === "resolved" ? urlTab : "open";

	const [search, setSearch] = useState("");
	const [categoryFilter, setCategoryFilter] = useState(
		searchParams.get("category") ?? "all",
	);
	const [priorityFilter, setPriorityFilter] = useState("all");
	const [dateFilter, setDateFilter] = useState("all");
	const [prioritySortDir, setPrioritySortDir] = useState<"desc" | "asc">(
		"desc",
	);
	const [page, setPage] = useState(1);

	const [selectedReviewId, setSelectedReviewId] = useState<string | null>(null);

	const selectedReview: AdminReviewRecord | null = useMemo(
		() => reviews.find((r) => r.id === selectedReviewId) ?? null,
		[reviews, selectedReviewId],
	);

	const openCount = reviews.filter((r) => r.status === "open").length;
	const inReviewCount = reviews.filter((r) => r.status === "in_review").length;
	const resolvedCount = reviews.filter((r) => r.status === "resolved").length;

	const filtered = useMemo(() => {
		const q = search.trim().toLowerCase();
		const list = reviews.filter((r) => {
			if (r.status !== activeTab) return false;
			if (categoryFilter !== "all" && r.category !== categoryFilter)
				return false;
			if (priorityFilter !== "all" && r.priority !== priorityFilter)
				return false;
			if (dateFilter === "today" && !r.submittedAt.startsWith("2026-12-30")) {
				return false;
			}
			if (dateFilter === "7d" && r.submittedAt < "2026-12-23T00:00:00+06:00") {
				return false;
			}
			if (
				q &&
				!r.title.toLowerCase().includes(q) &&
				!r.submittedBy.toLowerCase().includes(q) &&
				!r.relatedRecordLabel.toLowerCase().includes(q)
			) {
				return false;
			}
			return true;
		});

		return [...list].sort((a, b) => {
			const diff = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
			if (diff !== 0) {
				return prioritySortDir === "desc" ? diff : -diff;
			}
			return b.submittedAt.localeCompare(a.submittedAt);
		});
	}, [
		activeTab,
		categoryFilter,
		dateFilter,
		priorityFilter,
		prioritySortDir,
		reviews,
		search,
	]);

	const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

	const handleTabChange = (next: string) => {
		setPage(1);
		router.replace(`${ADMIN_ROUTES.reviews}?tab=${next}`);
	};

	return (
		<div className="flex flex-col gap-6">
			<AdminPageHeader
				title="Reviews"
				badge={
					<Badge
						variant="secondary"
						className="h-6 border-primary/15 px-2.5 font-mono text-xs font-semibold text-primary"
					>
						{pendingReviewCount} pending
					</Badge>
				}
				description="Review flagged activity, disputes and approval requests."
			/>

			<Tabs value={activeTab} onValueChange={handleTabChange} className="gap-5">
				<TabsList
					variant="line"
					className="h-auto w-full justify-start gap-6 overflow-x-auto overflow-y-hidden border-b border-border p-0"
				>
					<TabsTrigger
						value="open"
						className="h-10 flex-none px-0 text-sm after:bottom-0 after:bg-primary data-active:font-semibold data-active:text-primary"
					>
						Open ({openCount})
					</TabsTrigger>
					<TabsTrigger
						value="in_review"
						className="h-10 flex-none px-0 text-sm after:bottom-0 after:bg-primary data-active:font-semibold data-active:text-primary"
					>
						In Review ({inReviewCount})
					</TabsTrigger>
					<TabsTrigger
						value="resolved"
						className="h-10 flex-none px-0 text-sm after:bottom-0 after:bg-primary data-active:font-semibold data-active:text-primary"
					>
						Resolved ({resolvedCount})
					</TabsTrigger>
				</TabsList>

				{/* Filter Bar */}
				<div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
					<div className="relative w-full xl:max-w-xs">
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
							placeholder="Search request title, user, or record ID..."
							className="h-9 pl-9 text-xs"
						/>
					</div>

					<div className="flex flex-wrap items-center gap-2">
						<Select
							value={categoryFilter}
							onValueChange={(v) => {
								setCategoryFilter(v);
								setPage(1);
							}}
						>
							<SelectTrigger className="h-9 w-48 text-xs">
								<SelectValue placeholder="All Categories" />
							</SelectTrigger>
							<SelectContent position="popper">
								<SelectItem value="all">All Categories</SelectItem>
								<SelectItem value="ai_content">AI-Generated Content</SelectItem>
								<SelectItem value="interview_dispute">
									Interview Disputes
								</SelectItem>
								<SelectItem value="technical_issue">
									Technical Issues
								</SelectItem>
								<SelectItem value="extended_pause">
									Extended Pause Requests
								</SelectItem>
								<SelectItem value="content_moderation">
									Content Moderation
								</SelectItem>
								<SelectItem value="fraud_suspicious">
									Fraud &amp; Suspicious Activity
								</SelectItem>
								<SelectItem value="credential_revocation">
									Credential Revocation (Feature 8)
								</SelectItem>
							</SelectContent>
						</Select>

						<Select
							value={priorityFilter}
							onValueChange={(v) => {
								setPriorityFilter(v);
								setPage(1);
							}}
						>
							<SelectTrigger className="h-9 w-36 text-xs">
								<SelectValue placeholder="All Priorities" />
							</SelectTrigger>
							<SelectContent position="popper">
								<SelectItem value="all">All Priorities</SelectItem>
								<SelectItem value="urgent">Urgent</SelectItem>
								<SelectItem value="high">High</SelectItem>
								<SelectItem value="medium">Medium</SelectItem>
								<SelectItem value="low">Low</SelectItem>
							</SelectContent>
						</Select>

						<Select
							value={dateFilter}
							onValueChange={(v) => {
								setDateFilter(v);
								setPage(1);
							}}
						>
							<SelectTrigger className="h-9 w-32 text-xs">
								<SelectValue placeholder="All Dates" />
							</SelectTrigger>
							<SelectContent position="popper">
								<SelectItem value="all">All Dates</SelectItem>
								<SelectItem value="today">Today</SelectItem>
								<SelectItem value="7d">Last 7 days</SelectItem>
							</SelectContent>
						</Select>
					</div>
				</div>

				{/* Feature 8 gated category notice */}
				{categoryFilter === "credential_revocation" ? (
					<div className="flex items-start gap-3 border border-border bg-surface p-5 text-xs">
						<LockIcon className="mt-0.5 size-4 shrink-0 text-primary" />
						<div>
							<p className="font-semibold text-foreground">
								Credential Revocation activates with Feature 8 (Readiness
								Passport)
							</p>
							<p className="mt-1 text-muted-foreground">
								Once Readiness Passports are enabled, revocation requests for
								fraudulent or invalidated credentials will route directly into
								this unified Reviews queue with full cryptographic audit trails.
							</p>
						</div>
					</div>
				) : null}

				<TabsContent value={activeTab} className="mt-0">
					{filtered.length === 0 ? (
						<AdminEmptyState
							icon={ClipboardListIcon}
							title={
								activeTab === "open"
									? "No open review requests"
									: activeTab === "in_review"
										? "No items currently in review"
										: "No resolved requests match"
							}
							description="Adjust your search, category, priority, or date filter."
						/>
					) : (
						<div className="border border-border bg-card">
							<Table>
								<TableHeader className="bg-surface/80">
									<TableRow className="hover:bg-transparent">
										<TableHead className="px-4 font-semibold text-foreground">
											Request
										</TableHead>
										<TableHead className="px-4 font-semibold text-foreground">
											Category
										</TableHead>
										<TableHead className="px-4 font-semibold text-foreground">
											Submitted By
										</TableHead>
										<TableHead className="px-4 font-semibold text-foreground">
											Date
										</TableHead>
										<TableHead className="px-4 font-semibold text-foreground">
											<button
												type="button"
												onClick={() =>
													setPrioritySortDir((prev) =>
														prev === "desc" ? "asc" : "desc",
													)
												}
												className="inline-flex cursor-pointer items-center gap-1 font-semibold text-foreground hover:text-primary"
											>
												Priority
												{prioritySortDir === "desc" ? (
													<ArrowDownIcon
														className="size-3.5"
														aria-hidden="true"
													/>
												) : (
													<ArrowUpIcon
														className="size-3.5"
														aria-hidden="true"
													/>
												)}
											</button>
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
									{paged.map((item) => (
										<TableRow
											key={item.id}
											className="cursor-pointer"
											onClick={() => setSelectedReviewId(item.id)}
										>
											<TableCell className="max-w-sm px-4 py-3.5 whitespace-normal">
												<p className="text-[13px] font-semibold text-foreground">
													{item.title}
												</p>
												<p className="mt-0.5 text-xs text-muted-foreground">
													{item.relatedRecordLabel}
												</p>
											</TableCell>
											<TableCell className="px-4 py-3.5">
												<Badge
													variant="outline"
													className="h-6 px-2.5 text-[11px] font-medium"
												>
													{REVIEW_CATEGORY_LABELS[item.category]}
												</Badge>
											</TableCell>
											<TableCell className="px-4 py-3.5">
												<p className="text-[13px] font-medium text-foreground">
													{item.submittedBy}
												</p>
												<p className="text-xs text-muted-foreground">
													{item.submittedByRole}
												</p>
											</TableCell>
											<TableCell className="px-4 py-3.5 font-mono text-xs text-muted-foreground">
												{formatIsoTimestampInDhaka(item.submittedAt)}
											</TableCell>
											<TableCell className="px-4 py-3.5">
												<AdminStatusBadge status={item.priority} />
											</TableCell>
											<TableCell className="px-4 py-3.5">
												<AdminStatusBadge status={item.status} />
											</TableCell>
											<TableCell
												className="px-4 py-3.5 text-right"
												onClick={(e) => e.stopPropagation()}
											>
												<Button
													type="button"
													variant="outline"
													size="sm"
													className="h-7 px-3 text-xs font-medium"
													onClick={() => setSelectedReviewId(item.id)}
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
								totalItems={filtered.length}
								pageSize={PAGE_SIZE}
								onPageChange={setPage}
							/>
						</div>
					)}
				</TabsContent>
			</Tabs>

			<ReviewDetailSheet
				review={selectedReview}
				open={Boolean(selectedReview)}
				onOpenChange={(open) => {
					if (!open) setSelectedReviewId(null);
				}}
			/>
		</div>
	);
}
