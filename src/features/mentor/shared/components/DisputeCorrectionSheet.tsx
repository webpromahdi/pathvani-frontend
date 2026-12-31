"use client";

import {
	AlertCircleIcon,
	CheckCircle2Icon,
	FileEditIcon,
	LockIcon,
	MessageSquareIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { getErrorMessage } from "@/api/errors";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { formatDhakaDateDayMonthYear } from "@/lib/dhaka-date";
import { cn } from "@/lib/utils";
import {
	useRequestScorecardCorrection,
	useRespondToMentorDispute,
	useSubmittedScorecardDetail,
} from "../hooks/use-mentor-queries";

interface DisputeCorrectionSheetProps {
	scorecardId: string | null;
	candidateName?: string;
	trackName?: string;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	initialMode?: "overview" | "request_correction";
}

export default function DisputeCorrectionSheet({
	scorecardId,
	candidateName,
	trackName,
	open,
	onOpenChange,
	initialMode = "overview",
}: DisputeCorrectionSheetProps) {
	const detailQuery = useSubmittedScorecardDetail(open ? scorecardId : null);
	const requestCorrectionMutation = useRequestScorecardCorrection();
	const respondDisputeMutation = useRespondToMentorDispute();

	const [showCorrectionForm, setShowCorrectionForm] = useState(
		initialMode === "request_correction",
	);
	const [reason, setReason] = useState("");
	const [proposedStrength, setProposedStrength] = useState("");
	const [proposedImprovement, setProposedImprovement] = useState("");
	const [proposedNote, setProposedNote] = useState("");

	const [disputeReplies, setDisputeReplies] = useState<Record<string, string>>(
		{},
	);
	const [disputeSupportsCorrection, setDisputeSupportsCorrection] = useState<
		Record<string, boolean>
	>({});

	const detail = detailQuery.data;
	const reviewRequests = detail?.reviewRequests ?? [];
	const disputes = reviewRequests.filter(
		(r) => r.requestType === "score_dispute",
	);
	const corrections = reviewRequests.filter(
		(r) => r.requestType === "scorecard_correction",
	);
	const hasOpenCorrection = corrections.some(
		(c) => c.status === "open" || c.status === "in_review",
	);

	const handleSubmitCorrection = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!scorecardId) return;
		if (reason.trim().length < 10) {
			toast.error(
				"Please provide a detailed reason for correction (at least 10 characters).",
			);
			return;
		}
		try {
			await requestCorrectionMutation.mutateAsync({
				scorecardId,
				reason: reason.trim(),
				...(proposedStrength.trim().length >= 5
					? { proposedStrength: proposedStrength.trim() }
					: {}),
				...(proposedImprovement.trim().length >= 5
					? { proposedImprovementPoint: proposedImprovement.trim() }
					: {}),
				...(proposedNote.trim().length >= 5
					? { proposedAssessmentNote: proposedNote.trim() }
					: {}),
			});
			setReason("");
			setProposedStrength("");
			setProposedImprovement("");
			setProposedNote("");
			setShowCorrectionForm(false);
			toast.success(
				"Scorecard correction request submitted for Platform Admin review.",
			);
		} catch (error) {
			toast.error(getErrorMessage(error));
		}
	};

	const handleSendDisputeResponse = async (reviewRequestId: string) => {
		const text = disputeReplies[reviewRequestId]?.trim() ?? "";
		if (text.length < 10) {
			toast.error("Please enter a mentor clarification (at least 10 chars).");
			return;
		}
		try {
			await respondDisputeMutation.mutateAsync({
				reviewRequestId,
				responseText: text,
				supportsCorrection: Boolean(disputeSupportsCorrection[reviewRequestId]),
				scorecardId,
			});
			setDisputeReplies((prev) => ({ ...prev, [reviewRequestId]: "" }));
			toast.success("Mentor clarification saved to dispute record.");
		} catch (error) {
			toast.error(getErrorMessage(error));
		}
	};

	return (
		<Sheet open={open} onOpenChange={onOpenChange}>
			<SheetContent
				side="right"
				className="flex w-full flex-col gap-0 p-0 sm:max-w-xl"
			>
				<SheetHeader className="border-b px-6 py-5">
					<SheetTitle className="text-lg font-bold tracking-tight">
						Disputes &amp; Scorecard Corrections
					</SheetTitle>
					<SheetDescription>
						{[candidateName, trackName].filter(Boolean).join(" · ") ||
							"Submitted Scorecard governance record"}
					</SheetDescription>
				</SheetHeader>

				<ScrollArea className="min-h-0 flex-1">
					<div className="flex flex-col gap-6 p-6">
						{detailQuery.isPending ? (
							<LoadingState label="Loading scorecard review records" />
						) : detailQuery.isError ? (
							<ErrorState
								description={getErrorMessage(detailQuery.error)}
								onRetry={() => void detailQuery.refetch()}
							/>
						) : !detail ? null : (
							<>
								<div className="flex items-start gap-2.5 border bg-surface px-4 py-3 text-xs text-muted-foreground">
									<LockIcon
										className="mt-0.5 size-4 shrink-0 text-primary"
										aria-hidden="true"
									/>
									<span>
										Submitted Scorecards are read-only and never directly
										edited. Approved corrections are recorded as append-only
										Score Ledger entries.
									</span>
								</div>

								{/* Scorecard Correction Requests */}
								<section className="flex flex-col gap-3">
									<div className="flex items-center justify-between gap-2">
										<h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
											<FileEditIcon
												className="size-4 text-primary"
												aria-hidden="true"
											/>
											Correction requests ({corrections.length})
										</h3>
										{!hasOpenCorrection ? (
											<Button
												type="button"
												variant={showCorrectionForm ? "outline" : "default"}
												size="sm"
												onClick={() => setShowCorrectionForm((prev) => !prev)}
											>
												{showCorrectionForm ? "Cancel" : "Request correction"}
											</Button>
										) : null}
									</div>

									{showCorrectionForm && !hasOpenCorrection ? (
										<form
											onSubmit={(e) => void handleSubmitCorrection(e)}
											className="flex flex-col gap-3.5 border bg-surface p-4"
											noValidate
										>
											<div className="flex flex-col gap-1.5">
												<Label htmlFor="corr-reason">
													Reason for correction (required)
												</Label>
												<Textarea
													id="corr-reason"
													rows={2}
													value={reason}
													onChange={(e) => setReason(e.target.value)}
													placeholder="Explain why an append-only correction is required..."
													className="bg-card"
												/>
											</div>

											<div className="flex flex-col gap-1.5">
												<Label htmlFor="corr-str" className="text-xs">
													Proposed strength update (optional)
												</Label>
												<Input
													id="corr-str"
													value={proposedStrength}
													onChange={(e) => setProposedStrength(e.target.value)}
													placeholder="Leave blank to keep existing strength"
													className="bg-card"
												/>
											</div>

											<div className="flex flex-col gap-1.5">
												<Label htmlFor="corr-imp" className="text-xs">
													Proposed improvement update (optional)
												</Label>
												<Input
													id="corr-imp"
													value={proposedImprovement}
													onChange={(e) =>
														setProposedImprovement(e.target.value)
													}
													placeholder="Leave blank to keep existing improvement point"
													className="bg-card"
												/>
											</div>

											<div className="flex flex-col gap-1.5">
												<Label htmlFor="corr-note" className="text-xs">
													Proposed assessment note (optional)
												</Label>
												<Textarea
													id="corr-note"
													rows={2}
													value={proposedNote}
													onChange={(e) => setProposedNote(e.target.value)}
													placeholder="Leave blank to keep existing note"
													className="bg-card"
												/>
											</div>

											<div className="flex justify-end gap-2">
												<Button
													type="button"
													variant="outline"
													size="sm"
													onClick={() => setShowCorrectionForm(false)}
												>
													Cancel
												</Button>
												<Button
													type="submit"
													size="sm"
													disabled={requestCorrectionMutation.isPending}
												>
													{requestCorrectionMutation.isPending
														? "Submitting..."
														: "Submit correction request"}
												</Button>
											</div>
										</form>
									) : null}

									{corrections.length === 0 ? (
										<p className="border bg-card px-4 py-3 text-xs text-muted-foreground">
											No correction requests submitted for this Scorecard.
										</p>
									) : (
										<div className="flex flex-col gap-3">
											{corrections.map((corr) => (
												<div key={corr.id} className="border bg-card p-4">
													<div className="flex flex-wrap items-center justify-between gap-2">
														<p className="text-xs font-semibold text-foreground">
															Correction request
														</p>
														<Badge
															variant="secondary"
															className={cn(
																"text-[11px] font-medium",
																corr.status === "resolved"
																	? "bg-success/15 text-success"
																	: corr.status === "rejected"
																		? "bg-destructive/15 text-destructive"
																		: "bg-warning/15 text-warning",
															)}
														>
															{corr.status.replaceAll("_", " ")}
														</Badge>
													</div>
													<p className="mt-1.5 text-xs text-foreground">
														{corr.reason}
													</p>
													{corr.resolutionNote ? (
														<p className="mt-2 flex items-center gap-1.5 text-xs text-success">
															<CheckCircle2Icon
																className="size-3.5 shrink-0"
																aria-hidden="true"
															/>
															{corr.resolutionNote}
														</p>
													) : null}
													<p className="mt-2 font-mono text-[11px] text-muted-foreground">
														Requested{" "}
														{formatDhakaDateDayMonthYear(corr.createdAt)}
													</p>
												</div>
											))}
										</div>
									)}
								</section>

								{/* Append-only Scorecard Version Chain */}
								{detail.correctionHistory.length > 1 ? (
									<>
										<Separator />
										<section className="flex flex-col gap-2.5">
											<h3 className="text-sm font-semibold text-foreground">
												Append-only scorecard history
											</h3>
											<ul className="divide-y border bg-card text-xs">
												{detail.correctionHistory.map((item) => (
													<li
														key={item.id}
														className="flex items-start justify-between gap-3 px-4 py-3"
													>
														<div>
															<p className="font-medium text-foreground">
																{item.supersedesId
																	? "Correction entry"
																	: "Original submission"}{" "}
																· {item.overallNormalized.toFixed(1)}/100
															</p>
															{item.correctionReason ? (
																<p className="mt-0.5 text-muted-foreground">
																	{item.correctionReason}
																</p>
															) : null}
														</div>
														<span className="shrink-0 font-mono text-[11px] text-muted-foreground">
															{formatDhakaDateDayMonthYear(item.submittedAt)}
														</span>
													</li>
												))}
											</ul>
										</section>
									</>
								) : null}

								<Separator />

								{/* Candidate Disputes */}
								<section className="flex flex-col gap-3">
									<h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
										<MessageSquareIcon
											className="size-4 text-primary"
											aria-hidden="true"
										/>
										Scorecard disputes ({disputes.length})
									</h3>

									{disputes.length === 0 ? (
										<p className="border bg-card px-4 py-3 text-xs text-muted-foreground">
											No learner disputes have been raised on this Scorecard.
										</p>
									) : (
										<div className="flex flex-col gap-3">
											{disputes.map((dispute) => {
												const mentorResponse = (
													dispute.payload as {
														mentorResponse?: {
															responseText?: string;
															supportsCorrection?: boolean;
															respondedAt?: string;
														};
													} | null
												)?.mentorResponse;
												const isClosed =
													dispute.status === "resolved" ||
													dispute.status === "rejected";

												return (
													<div key={dispute.id} className="border bg-card p-4">
														<div className="flex flex-wrap items-center justify-between gap-2">
															<span className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
																<AlertCircleIcon
																	className="size-3.5 text-warning"
																	aria-hidden="true"
																/>
																Dispute raised{" "}
																{formatDhakaDateDayMonthYear(dispute.createdAt)}
															</span>
															<Badge
																variant="secondary"
																className={cn(
																	"text-[11px] font-medium",
																	dispute.status === "resolved"
																		? "bg-success/15 text-success"
																		: dispute.status === "rejected"
																			? "bg-muted text-muted-foreground"
																			: "bg-warning/15 text-warning",
																)}
															>
																{dispute.status.replaceAll("_", " ")}
															</Badge>
														</div>
														<p className="mt-2 text-xs leading-relaxed text-foreground">
															{dispute.reason}
														</p>

														{mentorResponse?.responseText ? (
															<div className="mt-3 border-l-2 border-primary bg-surface px-3 py-2 text-xs">
																<p className="font-medium text-primary">
																	Your clarification
																	{mentorResponse.supportsCorrection
																		? " (supports correction)"
																		: ""}
																</p>
																<p className="mt-0.5 text-muted-foreground">
																	{mentorResponse.responseText}
																</p>
															</div>
														) : null}

														{dispute.resolutionNote ? (
															<div className="mt-2 border bg-success/5 px-3 py-2 text-xs text-success">
																<strong className="font-medium">
																	Admin resolution:
																</strong>{" "}
																{dispute.resolutionNote}
															</div>
														) : null}

														{!isClosed ? (
															<div className="mt-3 flex flex-col gap-2.5">
																<Label
																	htmlFor={`dispute-reply-${dispute.id}`}
																	className="text-xs"
																>
																	{mentorResponse?.responseText
																		? "Update mentor clarification"
																		: "Add mentor clarification"}
																</Label>
																<Textarea
																	id={`dispute-reply-${dispute.id}`}
																	rows={2}
																	value={disputeReplies[dispute.id] ?? ""}
																	onChange={(e) =>
																		setDisputeReplies((prev) => ({
																			...prev,
																			[dispute.id]: e.target.value,
																		}))
																	}
																	placeholder="Provide concise evidence referencing the approved Scoring Guide..."
																/>
																<label
																	htmlFor={`dispute-support-${dispute.id}`}
																	className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground"
																>
																	<Checkbox
																		id={`dispute-support-${dispute.id}`}
																		checked={Boolean(
																			disputeSupportsCorrection[dispute.id],
																		)}
																		onCheckedChange={(v) =>
																			setDisputeSupportsCorrection((prev) => ({
																				...prev,
																				[dispute.id]: Boolean(v),
																			}))
																		}
																	/>
																	Support issuing a scorecard correction
																</label>
																<div className="flex justify-end">
																	<Button
																		type="button"
																		size="sm"
																		variant="outline"
																		disabled={respondDisputeMutation.isPending}
																		onClick={() =>
																			void handleSendDisputeResponse(dispute.id)
																		}
																	>
																		{respondDisputeMutation.isPending
																			? "Saving..."
																			: "Save clarification"}
																	</Button>
																</div>
															</div>
														) : null}
													</div>
												);
											})}
										</div>
									)}
								</section>
							</>
						)}
					</div>
				</ScrollArea>
			</SheetContent>
		</Sheet>
	);
}
