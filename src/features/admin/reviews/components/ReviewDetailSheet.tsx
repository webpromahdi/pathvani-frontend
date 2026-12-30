"use client";

import {
	CheckCircle2Icon,
	ClockIcon,
	FileWarningIcon,
	LockIcon,
	XCircleIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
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
import type {
	AdminReviewRecord,
	ReviewCategory,
} from "@/features/admin/data/types";
import AdminStatusBadge from "@/features/admin/shared/components/AdminStatusBadge";
import { useAdminStore } from "@/features/admin/store/admin-store";
import { formatIsoTimestampInDhaka } from "@/lib/dhaka-date";

export const REVIEW_CATEGORY_LABELS: Record<ReviewCategory, string> = {
	ai_content: "AI-Generated Content",
	interview_dispute: "Interview Dispute",
	technical_issue: "Technical Issue",
	extended_pause: "Extended Pause",
	content_moderation: "Content Moderation",
	fraud_suspicious: "Fraud & Suspicious Activity",
	credential_revocation: "Credential Revocation (Feature 8)",
};

interface ReviewDetailSheetProps {
	review: AdminReviewRecord | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}

export default function ReviewDetailSheet({
	review,
	open,
	onOpenChange,
}: ReviewDetailSheetProps) {
	const { getTrackName, moveReviewToInReview, resolveReview } = useAdminStore();
	const [remark, setRemark] = useState("");
	const [remarkError, setRemarkError] = useState<string | null>(null);

	if (!review) return null;

	const handleDecision = (
		decision: "approved" | "rejected" | "resolved" | "correction_requested",
	) => {
		if (
			(decision === "rejected" || decision === "correction_requested") &&
			!remark.trim()
		) {
			setRemarkError(
				"Reviewer remarks are required when rejecting or requesting a correction.",
			);
			return;
		}
		resolveReview(review.id, decision, remark);
		const msg =
			decision === "approved"
				? review.category === "interview_dispute"
					? "Approved dispute and appended an audited Scorecard Correction entry."
					: "Approved review request and updated linked records."
				: decision === "correction_requested"
					? "Requested correction from submitting party."
					: decision === "rejected"
						? "Rejected request with documented remarks."
						: "Marked request resolved.";
		toast.success(msg);
		setRemark("");
		setRemarkError(null);
		onOpenChange(false);
	};

	const isResolved = review.status === "resolved";

	return (
		<Sheet open={open} onOpenChange={onOpenChange}>
			<SheetContent
				side="right"
				className="flex w-full flex-col gap-0 p-0 sm:max-w-xl"
			>
				<SheetHeader className="border-b border-border px-6 py-5 pr-12">
					<div className="flex flex-wrap items-center gap-2">
						<Badge variant="outline">
							{REVIEW_CATEGORY_LABELS[review.category]}
						</Badge>
						<AdminStatusBadge status={review.priority} />
						<AdminStatusBadge status={review.status} />
					</div>
					<SheetTitle className="mt-1.5 text-base font-bold">
						{review.title}
					</SheetTitle>
					<SheetDescription className="text-xs">
						Submitted by {review.submittedBy} ({review.submittedByRole}) ·{" "}
						{formatIsoTimestampInDhaka(review.submittedAt)}
						{review.trackId ? ` · ${getTrackName(review.trackId)}` : ""}
					</SheetDescription>
				</SheetHeader>

				<ScrollArea className="min-h-0 flex-1">
					<div className="flex flex-col gap-6 p-6">
						{/* Summary */}
						<section className="flex flex-col gap-2">
							<h3 className="font-mono text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
								Request Summary
							</h3>
							<p className="border border-border bg-surface/50 p-4 text-xs/relaxed text-foreground">
								{review.summary}
							</p>
						</section>

						{/* Supporting Evidence */}
						<section className="flex flex-col gap-2.5">
							<div className="flex items-center justify-between">
								<h3 className="font-mono text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
									Supporting Evidence &amp; Linked Record
								</h3>
								<Badge variant="secondary" className="font-mono text-[10px]">
									{review.relatedRecordLabel}
								</Badge>
							</div>
							<dl className="divide-y divide-border border border-border bg-card text-xs">
								{review.evidenceItems.map((item) => (
									<div
										key={item.label}
										className="grid grid-cols-1 gap-1 px-4 py-2.5 sm:grid-cols-3"
									>
										<dt className="font-medium text-muted-foreground">
											{item.label}
										</dt>
										<dd className="text-foreground sm:col-span-2">
											{item.value}
										</dd>
									</div>
								))}
							</dl>
						</section>

						{/* Scoring integrity safeguard notice */}
						{review.category === "interview_dispute" ? (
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
								Decision History (Append-Only)
							</h3>
							{review.decisionHistory.length === 0 ? (
								<p className="border border-border bg-surface/40 p-3.5 text-xs text-muted-foreground">
									No reviewer actions recorded yet.
								</p>
							) : (
								<ol className="flex flex-col gap-2 border border-border bg-card p-4">
									{review.decisionHistory.map((entry) => (
										<li
											key={entry.id}
											className="flex flex-col gap-0.5 border-l-2 border-primary/40 pl-3 text-xs"
										>
											<div className="flex items-center justify-between gap-2">
												<span className="font-semibold text-foreground">
													{entry.action} · {entry.actor}
												</span>
												<span className="font-mono text-[10px] text-muted-foreground">
													{formatIsoTimestampInDhaka(entry.timestamp)}
												</span>
											</div>
											<p className="text-muted-foreground">{entry.remark}</p>
										</li>
									))}
								</ol>
							)}
						</section>

						{!isResolved ? (
							<>
								<Separator />
								<Field className="gap-1.5">
									<FieldLabel htmlFor="reviewer-remarks">
										Reviewer Remarks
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
						) : null}
					</div>
				</ScrollArea>

				{!isResolved ? (
					<SheetFooter className="border-t border-border bg-surface/50 px-6 py-4">
						<div className="flex flex-wrap items-center justify-between gap-2">
							{review.status === "open" ? (
								<Button
									type="button"
									variant="outline"
									size="sm"
									onClick={() => {
										moveReviewToInReview(review.id);
										toast.success("Moved request to In Review.");
									}}
								>
									<ClockIcon data-icon="inline-start" />
									Move to In Review
								</Button>
							) : (
								<span />
							)}

							<div className="flex flex-wrap items-center gap-2">
								<Button
									type="button"
									variant="outline"
									size="sm"
									onClick={() => handleDecision("correction_requested")}
								>
									<FileWarningIcon data-icon="inline-start" />
									Request Correction
								</Button>
								<Button
									type="button"
									variant="destructive"
									size="sm"
									onClick={() => handleDecision("rejected")}
								>
									<XCircleIcon data-icon="inline-start" />
									Reject
								</Button>
								<Button
									type="button"
									size="sm"
									onClick={() =>
										handleDecision(
											review.category === "content_moderation" ||
												review.category === "fraud_suspicious"
												? "resolved"
												: "approved",
										)
									}
								>
									<CheckCircle2Icon data-icon="inline-start" />
									{review.category === "interview_dispute"
										? "Approve & Issue Correction"
										: review.category === "content_moderation" ||
												review.category === "fraud_suspicious"
											? "Resolve Case"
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
