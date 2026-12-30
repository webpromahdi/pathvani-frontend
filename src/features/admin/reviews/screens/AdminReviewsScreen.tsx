"use client";

import { useMutation } from "@tanstack/react-query";
import { ClipboardListIcon, SearchIcon, ShieldOffIcon } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { adminClient } from "@/api/clients/admin.client";
import type {
	AdminCentralReviewItem,
	AdminPassportItem,
	BackendReviewRequestStatus,
	BackendReviewRequestType,
} from "@/api/contracts/admin";
import { getErrorMessage } from "@/api/errors";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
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
import { Textarea } from "@/components/ui/textarea";
import { ADMIN_ROUTES } from "@/config/routes";
import ReviewDetailSheet, {
	REVIEW_TYPE_LABELS,
} from "@/features/admin/reviews/components/ReviewDetailSheet";
import AdminEmptyState from "@/features/admin/shared/components/AdminEmptyState";
import AdminPageHeader from "@/features/admin/shared/components/AdminPageHeader";
import AdminPagination from "@/features/admin/shared/components/AdminPagination";
import AdminStatusBadge from "@/features/admin/shared/components/AdminStatusBadge";
import {
	useAdminCentralReviews,
	useAdminOverviewSummary,
	useAdminPassports,
	useInvalidateAdmin,
} from "@/features/admin/shared/hooks/use-admin-queries";
import { formatIsoTimestampInDhaka } from "@/lib/dhaka-date";

const PAGE_SIZE = 8;

type ReviewTab = "open" | "in_review" | "resolved";

const CATEGORY_TO_BACKEND: Record<
	string,
	BackendReviewRequestType | undefined
> = {
	interview_dispute: "score_dispute",
	score_dispute: "score_dispute",
	technical_issue: "technical_issue",
	extended_pause: "extended_pause",
	content_moderation: "content_moderation",
	fraud_suspicious: "fraud_investigation",
	fraud_investigation: "fraud_investigation",
	mentor_screening: "mentor_screening",
	payment_risk_review: "payment_risk_review",
	subscription_extension: "subscription_extension",
};

export default function AdminReviewsScreen() {
	const router = useRouter();
	const searchParams = useSearchParams();
	const invalidate = useInvalidateAdmin();

	const urlTab = searchParams.get("tab");
	const activeTab: ReviewTab =
		urlTab === "in_review" || urlTab === "resolved" ? urlTab : "open";

	const [search, setSearch] = useState("");
	const [categoryFilter, setCategoryFilter] = useState(
		searchParams.get("category") ?? "all",
	);
	const [page, setPage] = useState(1);

	const [selectedReview, setSelectedReview] =
		useState<AdminCentralReviewItem | null>(null);
	const [revokeTarget, setRevokeTarget] = useState<AdminPassportItem | null>(
		null,
	);
	const [revokeReason, setRevokeReason] = useState("");

	const isPassportsView = categoryFilter === "credential_revocation";
	const mappedRequestType = CATEGORY_TO_BACKEND[categoryFilter];
	const statusQueryParam: BackendReviewRequestStatus | undefined =
		activeTab === "open"
			? "open"
			: activeTab === "in_review"
				? "in_review"
				: "resolved";

	const summaryQuery = useAdminOverviewSummary();
	const reviewsQuery = useAdminCentralReviews({
		page,
		limit: PAGE_SIZE,
		status: statusQueryParam,
		requestType: mappedRequestType,
		search: search.trim() || undefined,
	});
	const passportsQuery = useAdminPassports(
		{
			page,
			limit: PAGE_SIZE,
			search: search.trim() || undefined,
		},
		isPassportsView,
	);

	const revokeMutation = useMutation({
		mutationFn: () => {
			if (!revokeTarget) throw new Error("Missing passport.");
			return adminClient.revokePassport(revokeTarget.id, {
				revocationReason: revokeReason.trim(),
			});
		},
		onSuccess: () => {
			toast.success("Readiness Passport revoked with audit log entry.");
			setRevokeTarget(null);
			setRevokeReason("");
			invalidate.reviews();
		},
		onError: (err) => toast.error(getErrorMessage(err)),
	});

	const items = reviewsQuery.data?.items ?? [];
	const totalItems = reviewsQuery.data?.meta.total ?? 0;
	const pendingCount = summaryQuery.data?.pendingReviews ?? 0;
	const passports = passportsQuery.data?.items ?? [];
	const passportsTotal = passportsQuery.data?.meta.total ?? 0;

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
						{pendingCount} pending
					</Badge>
				}
				description="Review flagged activity, disputes, extended pauses, fraud investigations, and credential revocations."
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
						Open
					</TabsTrigger>
					<TabsTrigger
						value="in_review"
						className="h-10 flex-none px-0 text-sm after:bottom-0 after:bg-primary data-active:font-semibold data-active:text-primary"
					>
						In Review
					</TabsTrigger>
					<TabsTrigger
						value="resolved"
						className="h-10 flex-none px-0 text-sm after:bottom-0 after:bg-primary data-active:font-semibold data-active:text-primary"
					>
						Resolved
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
							placeholder={
								isPassportsView
									? "Search verification code or learner..."
									: "Search reason or target type..."
							}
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
							<SelectTrigger className="h-9 w-56 text-xs">
								<SelectValue placeholder="All Categories" />
							</SelectTrigger>
							<SelectContent position="popper">
								<SelectItem value="all">All Categories</SelectItem>
								<SelectItem value="score_dispute">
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
								<SelectItem value="fraud_investigation">
									Fraud &amp; Suspicious Activity
								</SelectItem>
								<SelectItem value="payment_risk_review">
									Payment Risk Review
								</SelectItem>
								<SelectItem value="mentor_screening">
									Mentor Screening
								</SelectItem>
								<SelectItem value="credential_revocation">
									Readiness Passports &amp; Revocation
								</SelectItem>
							</SelectContent>
						</Select>
					</div>
				</div>

				{/* Passports Revocation Directory */}
				{isPassportsView ? (
					passportsQuery.isLoading ? (
						<LoadingState label="Loading Readiness Passports..." />
					) : passportsQuery.isError ? (
						<ErrorState
							title="Unable to load Readiness Passports"
							description={getErrorMessage(passportsQuery.error)}
							onRetry={() => void passportsQuery.refetch()}
						/>
					) : passports.length === 0 ? (
						<AdminEmptyState
							icon={ShieldOffIcon}
							title="No Readiness Passports issued"
							description="Passports issued to qualified learners appear here for audit and revocation governance."
						/>
					) : (
						<div className="border border-border bg-card">
							<Table>
								<TableHeader className="bg-surface/80">
									<TableRow className="hover:bg-transparent">
										<TableHead className="px-4">Verification Code</TableHead>
										<TableHead className="px-4">Assessment Level</TableHead>
										<TableHead className="px-4">Issued</TableHead>
										<TableHead className="px-4">Status</TableHead>
										<TableHead className="px-4 text-right">Actions</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{passports.map((passport) => (
										<TableRow key={passport.id}>
											<TableCell className="px-4 py-3 font-mono text-xs font-semibold text-foreground">
												{passport.verificationCode}
											</TableCell>
											<TableCell className="px-4 py-3 text-xs text-foreground capitalize">
												{passport.assessmentLevel.replace(/_/g, " ")}
											</TableCell>
											<TableCell className="px-4 py-3 font-mono text-xs text-muted-foreground">
												{formatIsoTimestampInDhaka(passport.issuedAt)}
											</TableCell>
											<TableCell className="px-4 py-3">
												<AdminStatusBadge status={passport.status} />
											</TableCell>
											<TableCell className="px-4 py-3 text-right">
												{passport.status !== "revoked" ? (
													<Button
														type="button"
														variant="destructive"
														size="xs"
														onClick={() => setRevokeTarget(passport)}
													>
														Revoke
													</Button>
												) : (
													<span className="text-xs text-muted-foreground">
														Revoked
													</span>
												)}
											</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
							<AdminPagination
								page={page}
								totalItems={passportsTotal}
								pageSize={PAGE_SIZE}
								onPageChange={setPage}
							/>
						</div>
					)
				) : (
					<TabsContent value={activeTab} className="mt-0">
						{reviewsQuery.isLoading ? (
							<LoadingState label="Loading review queue..." />
						) : reviewsQuery.isError ? (
							<ErrorState
								title="Unable to load review requests"
								description={getErrorMessage(reviewsQuery.error)}
								onRetry={() => void reviewsQuery.refetch()}
							/>
						) : items.length === 0 ? (
							<AdminEmptyState
								icon={ClipboardListIcon}
								title={
									activeTab === "open"
										? "No open review requests"
										: activeTab === "in_review"
											? "No items currently in review"
											: "No resolved requests match"
								}
								description="Adjust your search or category filter."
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
												Status
											</TableHead>
											<TableHead className="px-4 text-right font-semibold text-foreground">
												Actions
											</TableHead>
										</TableRow>
									</TableHeader>
									<TableBody>
										{items.map((item) => (
											<TableRow
												key={item.id}
												className="cursor-pointer"
												onClick={() => setSelectedReview(item)}
											>
												<TableCell className="max-w-sm px-4 py-3.5 whitespace-normal">
													<p className="line-clamp-2 text-[13px] font-semibold text-foreground">
														{item.reason}
													</p>
													<p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
														{item.targetType} · {item.targetId.slice(0, 8)}
													</p>
												</TableCell>
												<TableCell className="px-4 py-3.5">
													<Badge
														variant="outline"
														className="h-6 px-2.5 text-[11px] font-medium"
													>
														{REVIEW_TYPE_LABELS[item.requestType] ??
															item.requestType}
													</Badge>
												</TableCell>
												<TableCell className="px-4 py-3.5">
													<p className="text-[13px] font-medium text-foreground">
														{item.submittedBy.fullName}
													</p>
													<p className="text-xs text-muted-foreground">
														{item.submittedBy.email ?? "—"}
													</p>
												</TableCell>
												<TableCell className="px-4 py-3.5 font-mono text-xs text-muted-foreground">
													{formatIsoTimestampInDhaka(item.createdAt)}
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
														onClick={() => setSelectedReview(item)}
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
									totalItems={totalItems}
									pageSize={PAGE_SIZE}
									onPageChange={setPage}
								/>
							</div>
						)}
					</TabsContent>
				)}
			</Tabs>

			<ReviewDetailSheet
				review={selectedReview}
				open={Boolean(selectedReview)}
				onOpenChange={(open) => {
					if (!open) setSelectedReview(null);
				}}
			/>

			<Dialog
				open={Boolean(revokeTarget)}
				onOpenChange={(open) => {
					if (!open) {
						setRevokeTarget(null);
						setRevokeReason("");
					}
				}}
			>
				<DialogContent className="sm:max-w-md">
					<DialogHeader>
						<DialogTitle>
							Revoke Passport · {revokeTarget?.verificationCode}
						</DialogTitle>
						<DialogDescription>
							Passports are permanently revoked, never deleted. Provide a clear
							audit reason (minimum 10 characters).
						</DialogDescription>
					</DialogHeader>
					<Field className="gap-1.5">
						<FieldLabel htmlFor="revoke-reason">Revocation Reason</FieldLabel>
						<Textarea
							id="revoke-reason"
							rows={3}
							value={revokeReason}
							onChange={(e) => setRevokeReason(e.target.value)}
							placeholder="Document confirmed fraud or invalidated assessment evidence..."
							className="text-xs"
						/>
					</Field>
					<DialogFooter>
						<Button
							type="button"
							variant="outline"
							onClick={() => setRevokeTarget(null)}
						>
							Cancel
						</Button>
						<Button
							type="button"
							variant="destructive"
							disabled={
								revokeReason.trim().length < 10 || revokeMutation.isPending
							}
							onClick={() => revokeMutation.mutate()}
						>
							{revokeMutation.isPending ? "Revoking..." : "Confirm Revocation"}
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</div>
	);
}
