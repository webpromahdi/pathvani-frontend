"use client";

import { useMutation } from "@tanstack/react-query";
import {
	CheckCircle2Icon,
	ClockIcon,
	LockIcon,
	XCircleIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { adminClient } from "@/api/clients/admin.client";
import type {
	AdminCentralReviewItem,
	BackendReviewRequestType,
} from "@/api/contracts/admin";
import { getErrorMessage } from "@/api/errors";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetFooter,
	SheetHeader,
	SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import AdminStatusBadge from "@/features/admin/shared/components/AdminStatusBadge";
import {
	useAdminReviewEvidence,
	useInvalidateAdmin,
} from "@/features/admin/shared/hooks/use-admin-queries";
import { formatIsoTimestampInDhaka } from "@/lib/dhaka-date";

export const REVIEW_TYPE_LABELS: Record<BackendReviewRequestType, string> = {
	mentor_screening: "Mentor Screening",
	score_dispute: "Interview Dispute",
	extended_pause: "Extended Pause",
	subscription_extension: "Pass Extension",
	technical_issue: "Technical Issue",
	content_moderation: "Content Moderation",
	fraud_investigation: "Fraud Investigation",
	user_report: "User Report",
	payment_risk_review: "Payment Risk Review",
};

interface ReviewDetailSheetProps {
	review: AdminCentralReviewItem | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}

export default function ReviewDetailSheet({
	review,
	open,
	onOpenChange,
}: ReviewDetailSheetProps) {
	const invalidate = useInvalidateAdmin();
	const evidenceQuery = useAdminReviewEvidence(
		open && review ? review.id : null,
	);
	const [remark, setRemark] = useState("");
	const [remarkError, setRemarkError] = useState<string | null>(null);

	const assignMutation = useMutation({
		mutationFn: (reviewId: string) => adminClient.assignReviewRequest(reviewId),
		onSuccess: () => {
			toast.success("Assigned and moved request to In Review.");
			invalidate.reviews();
		},
		onError: (err) => toast.error(getErrorMessage(err)),
	});

	const resolveMutation = useMutation({
		mutationFn: async ({
			item,
			action,
			note,
		}: {
			item: AdminCentralReviewItem;
			action: "approve" | "reject";
			note: string;
		}) => {
			switch (item.requestType) {
				case "extended_pause":
					return adminClient.reviewExtendedPause(item.id, {
						decision: action === "approve" ? "approved" : "rejected",
						resolutionNote: note,
					});
				case "score_dispute":
					return adminClient.resolveScoreDispute(item.id, {
						decision: action === "approve" ? "correct" : "dismiss",
						resolutionNote: note,
						...(action === "approve" ? { correctedAssessmentNote: note } : {}),
					});
				case "content_moderation":
					return adminClient.resolveContentModeration(item.id, {
						decision:
							action === "approve" ? "archive_content" : "reject_report",
						resolutionNote: note,
					});
				case "fraud_investigation":
					return adminClient.resolveFraudInvestigation(item.id, {
						decision: action === "approve" ? "confirm_fraud" : "dismiss",
						resolutionNote: note,
						action: "none",
					});
				case "payment_risk_review":
					return adminClient.reviewRiskPayment(item.targetId, {
						decision: action === "approve" ? "approve" : "reject",
						resolutionNote: note,
					});
				case "mentor_screening":
					return adminClient.updateMentorScreening(item.targetId, {
						screeningStatus: action === "approve" ? "approved" : "rejected",
						note,
					});
				case "technical_issue":
					return adminClient.resolveTechnicalIssue(item.targetId, {
						decision: action === "approve" ? "issue_redo" : "dismiss",
						resolutionNote: note,
					});
				default:
					return adminClient.assignReviewRequest(item.id);
			}
		},
		onSuccess: (_data, vars) => {
			toast.success(
				vars.action === "approve"
					? "Review request approved and linked records updated."
					: "Review request rejected with documented remarks.",
			);
			setRemark("");
			setRemarkError(null);
			invalidate.reviews();
			invalidate.payments();
			invalidate.users();
			onOpenChange(false);
		},
		onError: (err) => toast.error(getErrorMessage(err)),
	});

	if (!review) return null;

	const detail = evidenceQuery.data;
	const currentStatus = detail?.reviewRequest.status ?? review.status;
	const isClosed =
		currentStatus === "resolved" ||
		currentStatus === "approved" ||
		currentStatus === "rejected";

	const handleDecision = (action: "approve" | "reject") => {
		const trimmed = remark.trim();
		if (trimmed.length < 5) {
			setRemarkError(
				"Provide reviewer remarks (at least 5 characters) for the audit log.",
			);
			return;
		}
		setRemarkError(null);
		resolveMutation.mutate({ item: review, action, note: trimmed });
	};

	const payloadEntries = Object.entries(review.payload ?? {}).filter(
		([, value]) => value !== null && value !== undefined,
	);

	return (
		<Sheet open={open} onOpenChange={onOpenChange}>
			<SheetContent
				side="right"
				className="flex w-full flex-col gap-0 p-0 sm:max-w-xl"
			>
				<SheetHeader className="border-b border-border px-6 py-5 pr-12">
					<div className="flex flex-wrap items-center gap-2">
						<Badge variant="outline">
							{REVIEW_TYPE_LABELS[review.requestType] ?? review.requestType}
						</Badge>
						<AdminStatusBadge status={currentStatus} />
					</div>
					<SheetTitle className="mt-1.5 text-base font-bold">
						{REVIEW_TYPE_LABELS[review.requestType] ?? "Review Request"} ·{" "}
						{review.id.slice(0, 8)}
					</SheetTitle>
					<SheetDescription className="text-xs">
						Submitted by {review.submittedBy.fullName} ·{" "}
						{formatIsoTimestampInDhaka(review.createdAt)}
					</SheetDescription>
				</SheetHeader>

				<ScrollArea className="min-h-0 flex-1">
					{evidenceQuery.isLoading ? (
						<LoadingState className="py-10" label="Loading evidence..." />
					) : evidenceQuery.isError ? (
						<div className="p-6">
							<ErrorState
								title="Failed to load review evidence"
								description={getErrorMessage(evidenceQuery.error)}
								onRetry={() => void evidenceQuery.refetch()}
							/>
						</div>
					) : (
						<div className="flex flex-col gap-6 p-6">
							{/* Summary */}
							<section className="flex flex-col gap-2">
								<h3 className="font-mono text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
									Request Reason
								</h3>
								<p className="border border-border bg-surface/50 p-4 text-xs/relaxed text-foreground">
									{review.reason}
								</p>
							</section>

							{/* Supporting Evidence */}
							<section className="flex flex-col gap-2.5">
								<div className="flex items-center justify-between">
									<h3 className="font-mono text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
										Supporting Evidence &amp; Linked Record
									</h3>
									<Badge variant="secondary" className="font-mono text-[10px]">
										{review.targetType}: {review.targetId.slice(0, 8)}
									</Badge>
								</div>
								<dl className="divide-y divide-border border border-border bg-card text-xs">
									<div className="grid grid-cols-1 gap-1 px-4 py-2.5 sm:grid-cols-3">
										<dt className="font-medium text-muted-foreground">
											Submitted By
										</dt>
										<dd className="text-foreground sm:col-span-2">
											{detail?.submittedBy?.fullName ??
												review.submittedBy.fullName}{" "}
											(
											{detail?.submittedBy?.email ??
												review.submittedBy.email ??
												"—"}
											)
										</dd>
									</div>
									{detail?.assignedAdmin ? (
										<div className="grid grid-cols-1 gap-1 px-4 py-2.5 sm:grid-cols-3">
											<dt className="font-medium text-muted-foreground">
												Assigned Admin
											</dt>
											<dd className="text-foreground sm:col-span-2">
												{detail.assignedAdmin.fullName}
											</dd>
										</div>
									) : null}
									{payloadEntries.map(([key, value]) => (
										<div
											key={key}
											className="grid grid-cols-1 gap-1 px-4 py-2.5 sm:grid-cols-3"
										>
											<dt className="font-medium text-muted-foreground capitalize">
												{key.replace(/([A-Z])/g, " $1").replace(/_/g, " ")}
											</dt>
											<dd className="font-mono text-foreground sm:col-span-2">
												{typeof value === "object"
													? JSON.stringify(value)
													: String(value)}
											</dd>
										</div>
									))}
								</dl>
								{detail?.targetEvidence ? (
									<pre className="max-h-48 overflow-auto border border-border bg-surface p-3 font-mono text-[11px] text-foreground">
										{JSON.stringify(detail.targetEvidence, null, 2)}
									</pre>
								) : null}
							</section>

							{review.requestType === "score_dispute" ? (
								<div className="flex items-start gap-2.5 border border-border bg-surface/40 px-3.5 py-2.5 text-xs text-muted-foreground">
									<LockIcon className="mt-0.5 size-3.5 shrink-0 text-primary" />
									<p>
										Historical Scorecards and Score Ledger rows are immutable.
										Approving a dispute appends a versioned{" "}
										<span className="font-mono text-foreground">
											scorecard_correction
										</span>{" "}
										record; direct Readiness Score editing is never permitted.
									</p>
								</div>
							) : null}

							{/* Decision History */}
							<section className="flex flex-col gap-2.5">
								<h3 className="font-mono text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
									Audit &amp; Decision History (Append-Only)
								</h3>
								{(detail?.decisionHistory ?? []).length === 0 ? (
									<p className="border border-border bg-surface/40 p-3.5 text-xs text-muted-foreground">
										No reviewer audit entries recorded yet.
									</p>
								) : (
									<ol className="flex flex-col gap-2 border border-border bg-card p-4">
										{(detail?.decisionHistory ?? []).map((entry) => (
											<li
												key={entry.id}
												className="flex flex-col gap-0.5 border-l-2 border-primary/40 pl-3 text-xs"
											>
												<div className="flex items-center justify-between gap-2">
													<span className="font-semibold text-foreground">
														{entry.action}
													</span>
													<span className="font-mono text-[10px] text-muted-foreground">
														{formatIsoTimestampInDhaka(entry.createdAt)}
													</span>
												</div>
												<p className="font-mono text-[11px] text-muted-foreground">
													{JSON.stringify(entry.metadata)}
												</p>
											</li>
										))}
									</ol>
								)}
							</section>

							{!isClosed ? (
								<>
									<Separator />
									<Field className="gap-1.5">
										<FieldLabel htmlFor="reviewer-remarks">
											Reviewer Remarks (Required, min 5 characters)
										</FieldLabel>
										<Textarea
											id="reviewer-remarks"
											rows={3}
											value={remark}
											onChange={(e) => {
												setRemark(e.target.value);
												if (remarkError) setRemarkError(null);
											}}
											placeholder="Document evidence rationale, scorecard correction details, or rejection reason..."
											className="text-xs"
										/>
										{remarkError ? (
											<p className="text-xs text-destructive">{remarkError}</p>
										) : null}
									</Field>
								</>
							) : review.resolutionNote ? (
								<div className="border border-border bg-surface/50 p-4 text-xs">
									<p className="font-mono text-[10px] text-muted-foreground uppercase">
										Resolution Note
									</p>
									<p className="mt-1 text-foreground">
										{review.resolutionNote}
									</p>
								</div>
							) : null}
						</div>
					)}
				</ScrollArea>

				{!isClosed ? (
					<SheetFooter className="border-t border-border bg-surface/50 px-6 py-4">
						<div className="flex flex-wrap items-center justify-between gap-2">
							{currentStatus === "open" ? (
								<Button
									type="button"
									variant="outline"
									size="sm"
									disabled={assignMutation.isPending}
									onClick={() => assignMutation.mutate(review.id)}
								>
									<ClockIcon data-icon="inline-start" />
									{assignMutation.isPending
										? "Assigning..."
										: "Move to In Review"}
								</Button>
							) : (
								<span />
							)}

							<div className="flex flex-wrap items-center gap-2">
								<Button
									type="button"
									variant="destructive"
									size="sm"
									disabled={resolveMutation.isPending}
									onClick={() => handleDecision("reject")}
								>
									<XCircleIcon data-icon="inline-start" />
									Reject / Dismiss
								</Button>
								<Button
									type="button"
									size="sm"
									disabled={resolveMutation.isPending}
									onClick={() => handleDecision("approve")}
								>
									<CheckCircle2Icon data-icon="inline-start" />
									{review.requestType === "score_dispute"
										? "Approve & Issue Correction"
										: review.requestType === "content_moderation"
											? "Archive Flagged Content"
											: review.requestType === "fraud_investigation"
												? "Confirm Fraud"
												: "Approve"}
								</Button>
							</div>
						</div>
					</SheetFooter>
				) : null}
			</SheetContent>
		</Sheet>
	);
}
