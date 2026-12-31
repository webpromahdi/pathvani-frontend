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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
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
import { useMentorStore } from "../../store/MentorStoreContext";
import type { MentorInterview } from "../../types";

interface DisputeCorrectionSheetProps {
	interview: MentorInterview | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	initialMode?: "overview" | "request_correction";
}

export default function DisputeCorrectionSheet({
	interview,
	open,
	onOpenChange,
	initialMode = "overview",
}: DisputeCorrectionSheetProps) {
	const {
		disputes,
		corrections,
		scorecards,
		respondToDispute,
		submitCorrectionRequest,
	} = useMentorStore();

	const [affectedSection, setAffectedSection] = useState("Assessment criteria");
	const [reason, setReason] = useState("");
	const [proposedSummary, setProposedSummary] = useState("");
	const [disputeReplies, setDisputeReplies] = useState<Record<string, string>>(
		{},
	);
	const [showCorrectionForm, setShowCorrectionForm] = useState(
		initialMode === "request_correction",
	);

	if (!interview) return null;

	const interviewDisputes = disputes.filter(
		(d) => d.interviewId === interview.id,
	);
	const interviewCorrections = corrections.filter(
		(c) => c.interviewId === interview.id,
	);
	const scorecard = scorecards[interview.id];
	const isSubmitted = scorecard?.status === "submitted";

	const handleSubmitCorrection = (e: React.FormEvent) => {
		e.preventDefault();
		if (reason.trim().length < 8) {
			toast.error("Please provide a clear reason for the correction request.");
			return;
		}
		if (proposedSummary.trim().length < 8) {
			toast.error("Please describe the proposed correction summary.");
			return;
		}
		submitCorrectionRequest({
			interviewId: interview.id,
			affectedSection,
			reason,
			proposedSummary,
		});
		setReason("");
		setProposedSummary("");
		setShowCorrectionForm(false);
		toast.success(
			"Correction request submitted for Platform Admin review. Original scorecard remains unchanged until approved.",
		);
	};

	const handleSendDisputeResponse = (disputeId: string) => {
		const text = disputeReplies[disputeId]?.trim() ?? "";
		if (text.length < 6) {
			toast.error("Please write a brief clarifying response.");
			return;
		}
		respondToDispute(disputeId, text);
		setDisputeReplies((prev) => ({ ...prev, [disputeId]: "" }));
		toast.success("Mentor clarification saved to dispute record.");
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
						{interview.candidateName} · {interview.trackName}
					</SheetDescription>
				</SheetHeader>

				<ScrollArea className="min-h-0 flex-1">
					<div className="flex flex-col gap-6 p-6">
						<div className="flex items-start gap-2.5 border bg-surface px-4 py-3 text-xs text-muted-foreground">
							<LockIcon
								className="mt-0.5 size-4 shrink-0 text-primary"
								aria-hidden="true"
							/>
							<span>
								Submitted Scorecards are read-only and never directly edited.
								Approved corrections are recorded as append-only ledger entries.
							</span>
						</div>

						{/* Correction Request Form (for Submitted Scorecards) */}
						{isSubmitted ? (
							<section className="flex flex-col gap-3">
								<div className="flex items-center justify-between gap-2">
									<h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
										<FileEditIcon
											className="size-4 text-primary"
											aria-hidden="true"
										/>
										Scorecard corrections ({interviewCorrections.length})
									</h3>
									<Button
										type="button"
										variant={showCorrectionForm ? "outline" : "default"}
										size="sm"
										onClick={() => setShowCorrectionForm((prev) => !prev)}
									>
										{showCorrectionForm ? "Cancel" : "Request correction"}
									</Button>
								</div>

								{showCorrectionForm ? (
									<form
										onSubmit={handleSubmitCorrection}
										className="flex flex-col gap-4 border bg-surface p-4"
										noValidate
									>
										<div className="flex flex-col gap-1.5">
											<Label htmlFor="corr-section">Affected section</Label>
											<Select
												value={affectedSection}
												onValueChange={setAffectedSection}
											>
												<SelectTrigger id="corr-section">
													<SelectValue />
												</SelectTrigger>
												<SelectContent>
													<SelectItem value="Assessment criteria">
														Assessment criteria rating
													</SelectItem>
													<SelectItem value="Candidate strength / improvement">
														Candidate strength / improvement
													</SelectItem>
													<SelectItem value="Assessment note">
														Assessment note
													</SelectItem>
													<SelectItem value="Must-have skill flags">
														Must-have skill flags
													</SelectItem>
													<SelectItem value="Recommended topics">
														Recommended topics
													</SelectItem>
												</SelectContent>
											</Select>
										</div>

										<div className="flex flex-col gap-1.5">
											<Label htmlFor="corr-reason">Reason for correction</Label>
											<Textarea
												id="corr-reason"
												rows={2}
												value={reason}
												onChange={(e) => setReason(e.target.value)}
												placeholder="Explain why an append-only correction is needed..."
											/>
										</div>

										<div className="flex flex-col gap-1.5">
											<Label htmlFor="corr-proposed">
												Proposed correction detail
											</Label>
											<Textarea
												id="corr-proposed"
												rows={3}
												value={proposedSummary}
												onChange={(e) => setProposedSummary(e.target.value)}
												placeholder="Specify the exact updated rating, flag, or note..."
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
											<Button type="submit" size="sm">
												Submit correction request
											</Button>
										</div>
									</form>
								) : null}

								{interviewCorrections.length === 0 ? (
									<p className="border bg-card px-4 py-3 text-xs text-muted-foreground">
										No correction requests submitted for this Scorecard.
									</p>
								) : (
									<div className="flex flex-col gap-3">
										{interviewCorrections.map((corr) => (
											<div key={corr.id} className="border bg-card p-4">
												<div className="flex flex-wrap items-center justify-between gap-2">
													<p className="text-xs font-semibold text-foreground">
														{corr.affectedSection}
													</p>
													<Badge
														variant="secondary"
														className={cn(
															"text-[11px] font-medium",
															corr.status === "approved"
																? "bg-success/15 text-success"
																: corr.status === "declined"
																	? "bg-destructive/15 text-destructive"
																	: "bg-warning/15 text-warning",
														)}
													>
														{corr.status === "approved"
															? "Approved"
															: corr.status === "declined"
																? "Declined"
																: "Pending review"}
													</Badge>
												</div>
												<p className="mt-1.5 text-xs text-muted-foreground">
													<strong className="font-medium text-foreground">
														Reason:
													</strong>{" "}
													{corr.reason}
												</p>
												<p className="mt-1 text-xs text-muted-foreground">
													<strong className="font-medium text-foreground">
														Proposed update:
													</strong>{" "}
													{corr.proposedSummary}
												</p>
												{corr.adminNote ? (
													<p className="mt-2 flex items-center gap-1.5 text-xs text-success">
														<CheckCircle2Icon
															className="size-3.5 shrink-0"
															aria-hidden="true"
														/>
														{corr.adminNote}
													</p>
												) : null}
												<p className="mt-2 font-mono text-[11px] text-muted-foreground">
													Requested{" "}
													{formatDhakaDateDayMonthYear(corr.requestedAtIso)}
												</p>
											</div>
										))}
									</div>
								)}
							</section>
						) : null}

						<Separator />

						{/* Candidate Disputes */}
						<section className="flex flex-col gap-3">
							<h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
								<MessageSquareIcon
									className="size-4 text-primary"
									aria-hidden="true"
								/>
								Scorecard disputes ({interviewDisputes.length})
							</h3>

							{interviewDisputes.length === 0 ? (
								<p className="border bg-card px-4 py-3 text-xs text-muted-foreground">
									No learner disputes have been raised on this interview.
								</p>
							) : (
								<div className="flex flex-col gap-3">
									{interviewDisputes.map((dispute) => (
										<div key={dispute.id} className="border bg-card p-4">
											<div className="flex flex-wrap items-center justify-between gap-2">
												<span className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
													<AlertCircleIcon
														className="size-3.5 text-warning"
														aria-hidden="true"
													/>
													Dispute · {dispute.interviewDateLabel}
												</span>
												<Badge
													variant="secondary"
													className={cn(
														"text-[11px] font-medium",
														dispute.status === "resolved"
															? "bg-success/15 text-success"
															: "bg-warning/15 text-warning",
													)}
												>
													{dispute.status === "resolved"
														? "Resolved"
														: dispute.status === "under_review"
															? "Under review"
															: "Open"}
												</Badge>
											</div>
											<p className="mt-2 text-xs leading-relaxed text-foreground">
												{dispute.reason}
											</p>

											{dispute.mentorResponse ? (
												<div className="mt-3 border-l-2 border-primary bg-surface px-3 py-2 text-xs">
													<p className="font-medium text-primary">
														Your clarification
													</p>
													<p className="mt-0.5 text-muted-foreground">
														{dispute.mentorResponse}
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

											{dispute.status !== "resolved" ? (
												<div className="mt-3 flex flex-col gap-2">
													<Label
														htmlFor={`dispute-reply-${dispute.id}`}
														className="text-xs"
													>
														{dispute.mentorResponse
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
													<div className="flex justify-end">
														<Button
															type="button"
															size="sm"
															variant="outline"
															onClick={() =>
																handleSendDisputeResponse(dispute.id)
															}
														>
															Save clarification
														</Button>
													</div>
												</div>
											) : null}
										</div>
									))}
								</div>
							)}
						</section>
					</div>
				</ScrollArea>
			</SheetContent>
		</Sheet>
	);
}
