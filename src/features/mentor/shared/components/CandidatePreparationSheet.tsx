"use client";

import {
	AlertTriangleIcon,
	BookOpenIcon,
	CalendarClockIcon,
	ClipboardListIcon,
	LockIcon,
	UserXIcon,
	VideoIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { getErrorMessage } from "@/api/errors";
import AppLink from "@/components/shared/AppLink";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { MENTOR_ROUTES } from "@/config/routes";
import { toDhakaDateString } from "@/lib/dhaka-date";
import {
	formatDhakaFullDayHeading,
	formatIsoSlotRangeDhaka,
	getInitialsFromName,
} from "../../lib/schedule-utils";
import {
	useCancelMentorInterview,
	useMentorAssignedCandidate,
	useMentorInterviewDetail,
	useRecordCandidateNoShow,
} from "../hooks/use-mentor-queries";

interface CandidatePreparationSheetProps {
	interviewId: string | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onOpenScoringGuide: (interviewId: string) => void;
}

export default function CandidatePreparationSheet({
	interviewId,
	open,
	onOpenChange,
	onOpenScoringGuide,
}: CandidatePreparationSheetProps) {
	const detailQuery = useMentorInterviewDetail(open ? interviewId : null);
	const candidateQuery = useMentorAssignedCandidate(open ? interviewId : null);
	const cancelMutation = useCancelMentorInterview();
	const noShowMutation = useRecordCandidateNoShow();

	const [showCancelForm, setShowCancelForm] = useState(false);
	const [cancelReason, setCancelReason] = useState("");
	const [releaseSlot, setReleaseSlot] = useState(true);
	const [showNoShowForm, setShowNoShowForm] = useState(false);
	const [noShowNote, setNoShowNote] = useState("");

	const detail = detailQuery.data;
	const candidateData = candidateQuery.data;
	const candidateName =
		candidateData?.candidate.fullName ??
		detail?.candidate?.fullName ??
		"Assigned candidate";

	const isUpcoming =
		detail?.interview.status === "scheduled" ||
		detail?.interview.status === "in_progress";
	const hasScorecard = (detail?.scorecards.length ?? 0) > 0;

	const handleCancelInterview = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!interviewId) return;
		if (cancelReason.trim().length < 5) {
			toast.error("Provide a cancellation reason (at least 5 characters).");
			return;
		}
		try {
			await cancelMutation.mutateAsync({
				interviewId,
				reason: cancelReason.trim(),
				releaseSlot,
			});
			toast.success("Interview cancelled.");
			setCancelReason("");
			setShowCancelForm(false);
			onOpenChange(false);
		} catch (error) {
			toast.error(getErrorMessage(error));
		}
	};

	const handleRecordNoShow = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!interviewId) return;
		try {
			await noShowMutation.mutateAsync({
				interviewId,
				note: noShowNote.trim() || undefined,
			});
			toast.success("Candidate no-show recorded.");
			setNoShowNote("");
			setShowNoShowForm(false);
			onOpenChange(false);
		} catch (error) {
			toast.error(getErrorMessage(error));
		}
	};

	return (
		<Sheet open={open} onOpenChange={onOpenChange}>
			<SheetContent
				side="right"
				className="flex w-full flex-col gap-0 p-0 sm:max-w-lg"
			>
				<SheetHeader className="border-b px-6 py-5">
					<div className="flex items-center gap-3">
						<span className="flex size-10 shrink-0 items-center justify-center bg-secondary font-mono text-sm font-semibold text-primary">
							{getInitialsFromName(candidateName)}
						</span>
						<div className="min-w-0">
							<SheetTitle className="truncate text-lg font-bold tracking-tight">
								{candidateName}
							</SheetTitle>
							<SheetDescription className="truncate">
								{detail?.interview.careerTrack.name ?? "Professional Interview"}{" "}
								· Assigned candidate
							</SheetDescription>
						</div>
					</div>
				</SheetHeader>

				<ScrollArea className="min-h-0 flex-1">
					<div className="flex flex-col gap-5 p-6">
						{detailQuery.isPending || candidateQuery.isPending ? (
							<LoadingState label="Loading candidate preparation summary" />
						) : detailQuery.isError ? (
							<ErrorState
								description={getErrorMessage(detailQuery.error)}
								onRetry={() => {
									void detailQuery.refetch();
									void candidateQuery.refetch();
								}}
							/>
						) : !detail ? null : (
							<>
								{/* Schedule Summary */}
								<div className="flex flex-wrap items-center justify-between gap-2 border bg-surface px-4 py-3 text-xs">
									<span className="flex items-center gap-2 font-medium text-foreground">
										<CalendarClockIcon
											className="size-4 text-primary"
											aria-hidden="true"
										/>
										{formatDhakaFullDayHeading(
											toDhakaDateString(detail.interview.scheduledStartAt),
										)}{" "}
										·{" "}
										{formatIsoSlotRangeDhaka(
											detail.interview.scheduledStartAt,
											detail.interview.scheduledEndAt,
										)}{" "}
										(UTC+6)
									</span>
									<Badge
										variant="secondary"
										className="bg-secondary text-xs font-medium text-primary"
									>
										{Math.round(detail.interview.durationSeconds / 60)} min ·
										1-on-1
									</Badge>
								</div>

								{/* Candidate Preparation Summary */}
								{candidateQuery.isError ? (
									<ErrorState
										description={getErrorMessage(candidateQuery.error)}
										onRetry={() => void candidateQuery.refetch()}
									/>
								) : candidateData ? (
									<>
										<section className="flex flex-col gap-3">
											<div className="flex flex-wrap items-center justify-between gap-2">
												<h3 className="text-sm font-semibold text-foreground">
													Candidate preparation summary
												</h3>
												{candidateData.candidate.batchCode ? (
													<Badge
														variant="outline"
														className="font-mono text-[11px]"
													>
														Batch {candidateData.candidate.batchCode}
													</Badge>
												) : null}
											</div>

											<div className="grid grid-cols-2 gap-3">
												<div className="border bg-card p-3.5">
													<p className="text-xs text-muted-foreground">
														Pre-Mentor Score
													</p>
													<p className="mt-1 text-lg font-bold tabular-nums text-foreground">
														{candidateData.preparationSummary.preMentorScore.toFixed(
															1,
														)}{" "}
														<span className="text-xs font-normal text-muted-foreground">
															/ 60
														</span>
													</p>
												</div>
												<div className="border bg-card p-3.5">
													<p className="text-xs text-muted-foreground">
														Readiness Score
													</p>
													<p className="mt-1 text-lg font-bold tabular-nums text-foreground">
														{candidateData.preparationSummary.readinessScore.toFixed(
															1,
														)}{" "}
														<span className="text-xs font-normal text-muted-foreground">
															/ 100
														</span>
													</p>
												</div>
												<div className="border bg-card p-3.5">
													<p className="text-xs text-muted-foreground">
														Diagnostic Score
													</p>
													<p className="mt-1 text-base font-bold tabular-nums text-foreground">
														{candidateData.preparationSummary
															.diagnosticOverallScore !== null
															? `${candidateData.preparationSummary.diagnosticOverallScore.toFixed(1)}%`
															: "—"}
													</p>
												</div>
												<div className="border bg-card p-3.5">
													<p className="text-xs text-muted-foreground">
														Prior Pro Interviews
													</p>
													<p className="mt-1 text-base font-bold tabular-nums text-foreground">
														{
															candidateData.preparationSummary
																.completedProfessionalInterviewsCount
														}
													</p>
												</div>
											</div>

											{candidateData.candidate.targetRole ||
											candidateData.candidate.headline ? (
												<div className="border bg-surface p-3.5 text-xs">
													{candidateData.candidate.targetRole ? (
														<p className="text-foreground">
															<strong className="font-medium">
																Target role:
															</strong>{" "}
															{candidateData.candidate.targetRole}
														</p>
													) : null}
													{candidateData.candidate.headline ? (
														<p className="mt-1 text-muted-foreground">
															{candidateData.candidate.headline}
														</p>
													) : null}
												</div>
											) : null}
										</section>

										{/* Skill Gaps & Strengths */}
										<section className="flex flex-col gap-2.5">
											<h3 className="text-sm font-semibold text-foreground">
												Skill gaps to probe
											</h3>
											{candidateData.skillGaps.length === 0 ? (
												<p className="text-xs text-muted-foreground">
													No weak or developing skills flagged on this
													candidate&apos;s Skill Map.
												</p>
											) : (
												<div className="flex flex-wrap gap-1.5">
													{candidateData.skillGaps.map((gap) => (
														<Badge
															key={gap.skillNodeId}
															variant="secondary"
															className="bg-warning/15 px-2.5 py-1 text-xs font-medium text-warning"
														>
															{gap.skillName}
															{gap.masteryScore !== null
																? ` (${Math.round(gap.masteryScore)}%)`
																: ""}
														</Badge>
													))}
												</div>
											)}
										</section>

										{candidateData.strengths.length > 0 ? (
											<section className="flex flex-col gap-2.5">
												<h3 className="text-sm font-semibold text-foreground">
													Demonstrated strengths
												</h3>
												<div className="flex flex-wrap gap-1.5">
													{candidateData.strengths.map((item) => (
														<Badge
															key={item.skillNodeId}
															variant="outline"
															className="bg-surface px-2.5 py-1 text-xs font-normal text-foreground"
														>
															{item.skillName}
															{item.masteryScore !== null
																? ` (${Math.round(item.masteryScore)}%)`
																: ""}
														</Badge>
													))}
												</div>
											</section>
										) : null}
									</>
								) : null}

								{detail.interview.focusCriteria.length > 0 ? (
									<>
										<Separator />
										<section className="flex flex-col gap-2">
											<h3 className="text-sm font-semibold text-foreground">
												Focus criteria
											</h3>
											<div className="flex flex-wrap gap-1.5">
												{detail.interview.focusCriteria.map((criterion) => (
													<Badge
														key={criterion}
														variant="secondary"
														className="bg-secondary text-xs font-medium text-primary"
													>
														{criterion}
													</Badge>
												))}
											</div>
										</section>
									</>
								) : null}

								{/* Mentor Schedule Management: Cancel / Candidate No-Show */}
								{isUpcoming ? (
									<>
										<Separator />
										<section className="flex flex-col gap-3">
											<div className="flex flex-wrap items-center gap-2">
												{detail.interview.status === "scheduled" ? (
													<Button
														type="button"
														variant="outline"
														size="sm"
														onClick={() => {
															setShowCancelForm((p) => !p);
															setShowNoShowForm(false);
														}}
														className="gap-1.5 text-xs text-destructive hover:text-destructive"
													>
														<AlertTriangleIcon
															className="size-3.5"
															aria-hidden="true"
														/>
														Cancel interview
													</Button>
												) : null}
												{!detail.interview.candidateJoinedAt ? (
													<Button
														type="button"
														variant="outline"
														size="sm"
														onClick={() => {
															setShowNoShowForm((p) => !p);
															setShowCancelForm(false);
														}}
														className="gap-1.5 text-xs"
													>
														<UserXIcon
															className="size-3.5"
															aria-hidden="true"
														/>
														Record no-show
													</Button>
												) : null}
											</div>

											{showCancelForm ? (
												<form
													onSubmit={(e) => void handleCancelInterview(e)}
													className="flex flex-col gap-3 border bg-surface p-4"
													noValidate
												>
													<p className="text-xs text-muted-foreground">
														Mentor cancellations require at least 2 hours notice
														before the scheduled start time.
													</p>
													<div className="flex flex-col gap-1">
														<Label htmlFor="cancel-reason" className="text-xs">
															Cancellation reason
														</Label>
														<Textarea
															id="cancel-reason"
															rows={2}
															value={cancelReason}
															onChange={(e) => setCancelReason(e.target.value)}
															placeholder="Explain why this interview must be cancelled..."
															className="bg-card text-xs"
														/>
													</div>
													<label
														htmlFor="release-slot"
														className="flex cursor-pointer items-center gap-2 text-xs text-foreground"
													>
														<Checkbox
															id="release-slot"
															checked={releaseSlot}
															onCheckedChange={(v) =>
																setReleaseSlot(Boolean(v))
															}
														/>
														Re-open this time slot for booking
													</label>
													<div className="flex justify-end gap-2">
														<Button
															type="button"
															variant="outline"
															size="sm"
															onClick={() => setShowCancelForm(false)}
														>
															Keep booking
														</Button>
														<Button
															type="submit"
															size="sm"
															variant="destructive"
															disabled={cancelMutation.isPending}
														>
															{cancelMutation.isPending
																? "Cancelling..."
																: "Confirm cancellation"}
														</Button>
													</div>
												</form>
											) : null}

											{showNoShowForm ? (
												<form
													onSubmit={(e) => void handleRecordNoShow(e)}
													className="flex flex-col gap-3 border bg-surface p-4"
													noValidate
												>
													<p className="text-xs text-muted-foreground">
														Record a candidate no-show only after the scheduled
														start time has passed and the candidate has not
														joined.
													</p>
													<div className="flex flex-col gap-1">
														<Label htmlFor="noshow-note" className="text-xs">
															Optional note
														</Label>
														<Textarea
															id="noshow-note"
															rows={2}
															value={noShowNote}
															onChange={(e) => setNoShowNote(e.target.value)}
															placeholder="e.g. Waited 5 minutes in room; candidate did not join."
															className="bg-card text-xs"
														/>
													</div>
													<div className="flex justify-end gap-2">
														<Button
															type="button"
															variant="outline"
															size="sm"
															onClick={() => setShowNoShowForm(false)}
														>
															Cancel
														</Button>
														<Button
															type="submit"
															size="sm"
															disabled={noShowMutation.isPending}
														>
															{noShowMutation.isPending
																? "Recording..."
																: "Confirm no-show"}
														</Button>
													</div>
												</form>
											) : null}
										</section>
									</>
								) : null}

								{/* Privacy Note */}
								<div className="flex items-start gap-2 border bg-surface px-3.5 py-2.5 text-xs text-muted-foreground">
									<LockIcon
										className="mt-0.5 size-3.5 shrink-0 text-primary"
										aria-hidden="true"
									/>
									<span>
										Only authorized preparation data for your assigned candidate
										is shown. Private speaking-delivery notes remain hidden
										unless shared by the learner.
									</span>
								</div>
							</>
						)}
					</div>
				</ScrollArea>

				{detail ? (
					<div className="flex flex-wrap items-center justify-between gap-2 border-t bg-background px-6 py-4">
						<Button
							type="button"
							variant="outline"
							onClick={() => onOpenScoringGuide(detail.interview.id)}
							className="gap-1.5"
						>
							<BookOpenIcon className="size-4" aria-hidden="true" />
							Scoring guide
						</Button>
						{isUpcoming ? (
							<Button asChild className="gap-2">
								<AppLink
									href={MENTOR_ROUTES.interviewRoom(detail.interview.id)}
									onClick={() => onOpenChange(false)}
								>
									<VideoIcon className="size-4" aria-hidden="true" />
									Join interview
								</AppLink>
							</Button>
						) : (
							<Button asChild className="gap-2">
								<AppLink
									href={MENTOR_ROUTES.scorecard(detail.interview.id)}
									onClick={() => onOpenChange(false)}
								>
									<ClipboardListIcon className="size-4" aria-hidden="true" />
									{hasScorecard ? "View scorecard" : "Complete scorecard"}
								</AppLink>
							</Button>
						)}
					</div>
				) : null}
			</SheetContent>
		</Sheet>
	);
}
