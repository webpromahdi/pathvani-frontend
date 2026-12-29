"use client";

import {
	AlertTriangleIcon,
	CalendarCheck2Icon,
	CheckCircle2Icon,
	ClockIcon,
	FlagIcon,
	LockIcon,
	ShieldCheckIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
	type AvailableMentorView,
	type BackendScorecard,
	normalizeDisputeStatus,
	normalizedScoreToScoringLevel,
	numericLevelToScoringLevel,
	type ScorecardDisputeStatus,
	type ScoringLevel,
} from "@/api/contracts/learner/interview";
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
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import {
	usePeerHistory,
	useProfessionalHistory,
	useSubmitScorecardDispute,
} from "../hooks/use-interviews";
import { formatDhakaDateTimeLabel } from "../lib/eligibility";

const LEVEL_STYLES: Record<ScoringLevel, { label: string; className: string }> =
	{
		developing: {
			label: "Developing",
			className: "border-warning/30 bg-warning/10 text-warning",
		},
		approaching: {
			label: "Approaching",
			className: "border-border bg-muted text-foreground",
		},
		proficient: {
			label: "Proficient",
			className: "border-primary/25 bg-secondary text-primary",
		},
		strong: {
			label: "Strong",
			className: "border-success/30 bg-success/10 text-success",
		},
	};

export function ScoringLevelBadge({ level }: { level: ScoringLevel }) {
	const cfg = LEVEL_STYLES[level];
	return (
		<Badge variant="outline" className={cfg.className}>
			{cfg.label}
		</Badge>
	);
}

function DisputeStatusBadge({ status }: { status: ScorecardDisputeStatus }) {
	if (status === "open") {
		return (
			<span className="inline-flex items-center gap-1 text-[11px] font-medium text-warning">
				<AlertTriangleIcon className="size-3" aria-hidden="true" />
				Dispute under review
			</span>
		);
	}
	if (status === "resolved") {
		return (
			<span className="inline-flex items-center gap-1 text-[11px] font-medium text-success">
				<CheckCircle2Icon className="size-3" aria-hidden="true" />
				Correction recorded
			</span>
		);
	}
	if (status === "dismissed") {
		return (
			<span className="text-[11px] text-muted-foreground">
				Dispute reviewed
			</span>
		);
	}
	return null;
}

interface PeerHistorySheetProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	enrollmentId: string;
	currentUserId: string;
	topicNameById?: Readonly<Record<string, string>>;
}

export function PeerInterviewHistorySheet({
	open,
	onOpenChange,
	enrollmentId,
	currentUserId,
	topicNameById = {},
}: PeerHistorySheetProps) {
	const [page, setPage] = useState(1);
	const [disputeScorecardId, setDisputeScorecardId] = useState<string | null>(
		null,
	);
	const [disputeReason, setDisputeReason] = useState("");

	const historyQuery = usePeerHistory(
		enrollmentId,
		{ page, limit: 20 },
		open && Boolean(enrollmentId),
	);
	const disputeMutation = useSubmitScorecardDispute();

	const handleConfirmDispute = () => {
		if (!disputeScorecardId) return;
		const trimmed = disputeReason.trim();
		if (trimmed.length < 10) {
			toast.error(
				"Please describe the scorecard concern (at least 10 characters).",
			);
			return;
		}
		disputeMutation.mutate(
			{ scorecardId: disputeScorecardId, reason: trimmed },
			{
				onSuccess: () => {
					setDisputeScorecardId(null);
					setDisputeReason("");
					toast.success(
						"Scorecard dispute submitted for review. Original record remains immutable.",
					);
				},
				onError: (err) => {
					toast.error(getErrorMessage(err));
				},
			},
		);
	};

	const items = historyQuery.data?.items ?? [];
	const meta = historyQuery.data?.meta;
	const totalPages = meta
		? Math.max(1, Math.ceil(meta.total / Math.max(1, meta.limit)))
		: 1;

	return (
		<>
			<Sheet open={open} onOpenChange={onOpenChange}>
				<SheetContent
					side="right"
					className="w-full overflow-y-auto sm:max-w-lg"
				>
					<SheetHeader className="border-b pb-4">
						<SheetTitle className="text-base font-semibold">
							Peer interview history
						</SheetTitle>
						<SheetDescription>
							Private received and submitted peer scorecards. Submitted feedback
							is read-only; corrections go through disputes.
						</SheetDescription>
					</SheetHeader>

					<div className="flex flex-col gap-4 p-4">
						{historyQuery.isPending ? (
							<LoadingState label="Loading peer history" />
						) : historyQuery.isError ? (
							<ErrorState
								description={getErrorMessage(historyQuery.error)}
								onRetry={() => historyQuery.refetch()}
							/>
						) : items.length === 0 ? (
							<div className="border border-dashed bg-surface p-6 text-center text-sm text-muted-foreground">
								No completed peer interviews yet. Join a scheduled room or start
								private practice to build peer interview evidence.
							</div>
						) : (
							<>
								{items.map(({ scorecard, disputeStatus }) => {
									const isCandidate =
										scorecard.candidateUserId === currentUserId;
									const overallNumeric = Number(scorecard.overallNormalized);
									const overallLevel = normalizedScoreToScoringLevel(
										Number.isFinite(overallNumeric) ? overallNumeric : 0,
									);
									const normalizedDispute =
										normalizeDisputeStatus(disputeStatus);

									return (
										<div
											key={scorecard.id}
											className="flex flex-col gap-3 border bg-card p-4"
										>
											<div className="flex flex-wrap items-start justify-between gap-2">
												<div>
													<p className="text-sm font-semibold text-foreground">
														{isCandidate
															? "Peer interview · Candidate"
															: "Peer interview · Interviewer"}
													</p>
													<p className="text-xs text-muted-foreground">
														{formatDhakaDateTimeLabel(scorecard.submittedAt)}{" "}
														Dhaka time
													</p>
												</div>
												<ScoringLevelBadge level={overallLevel} />
											</div>

											<PeerScorecardReadonlyBlock
												title={
													isCandidate
														? "Received feedback (private to you)"
														: "Submitted by you (read-only)"
												}
												scorecard={scorecard}
												disputeStatus={normalizedDispute}
												topicNameById={topicNameById}
												onDispute={
													isCandidate && normalizedDispute === "none"
														? () => setDisputeScorecardId(scorecard.id)
														: undefined
												}
											/>
										</div>
									);
								})}

								{totalPages > 1 ? (
									<div className="flex items-center justify-between border-t pt-3 text-xs">
										<span className="text-muted-foreground">
											Page {page} of {totalPages}
										</span>
										<div className="flex gap-2">
											<Button
												type="button"
												variant="outline"
												size="xs"
												disabled={page <= 1}
												onClick={() => setPage((p) => Math.max(1, p - 1))}
											>
												Previous
											</Button>
											<Button
												type="button"
												variant="outline"
												size="xs"
												disabled={page >= totalPages}
												onClick={() =>
													setPage((p) => Math.min(totalPages, p + 1))
												}
											>
												Next
											</Button>
										</div>
									</div>
								) : null}
							</>
						)}
					</div>
				</SheetContent>
			</Sheet>

			<Dialog
				open={Boolean(disputeScorecardId)}
				onOpenChange={(next) => {
					if (!next) {
						setDisputeScorecardId(null);
						setDisputeReason("");
					}
				}}
			>
				<DialogContent className="sm:max-w-md">
					<DialogHeader>
						<DialogTitle>Dispute peer scorecard</DialogTitle>
						<DialogDescription>
							Submitted scorecards cannot be edited directly. Explain the
							technical or fairness concern so reviewers can record a separate
							correction if needed.
						</DialogDescription>
					</DialogHeader>
					<Textarea
						value={disputeReason}
						onChange={(e) => setDisputeReason(e.target.value)}
						placeholder="Describe which criterion or feedback point seems inaccurate..."
						rows={4}
					/>
					<DialogFooter>
						<Button
							variant="outline"
							onClick={() => {
								setDisputeScorecardId(null);
								setDisputeReason("");
							}}
						>
							Cancel
						</Button>
						<Button
							disabled={disputeMutation.isPending}
							onClick={handleConfirmDispute}
						>
							{disputeMutation.isPending ? "Submitting…" : "Submit dispute"}
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</>
	);
}

function PeerScorecardReadonlyBlock({
	title,
	scorecard,
	disputeStatus,
	topicNameById,
	onDispute,
}: {
	title: string;
	scorecard: BackendScorecard;
	disputeStatus: ScorecardDisputeStatus;
	topicNameById: Readonly<Record<string, string>>;
	onDispute?: () => void;
}) {
	return (
		<div className="flex flex-col gap-2.5 border-t bg-surface/60 p-3 text-xs">
			<div className="flex items-center justify-between gap-2">
				<span className="font-medium text-foreground">{title}</span>
				<span className="font-mono text-[11px] text-muted-foreground tabular-nums">
					{Math.round(Number(scorecard.overallNormalized) || 0)}/100
				</span>
			</div>

			{scorecard.criteriaScores.length > 0 ? (
				<div className="grid grid-cols-1 gap-1.5 text-[11px] text-muted-foreground sm:grid-cols-2">
					{scorecard.criteriaScores.map((entry) => {
						const lvl = numericLevelToScoringLevel(entry.level);
						return (
							<span key={entry.criterionKey}>
								{entry.criterionName}: {LEVEL_STYLES[lvl].label}
							</span>
						);
					})}
				</div>
			) : null}

			<p className="text-foreground">
				<span className="font-medium text-muted-foreground">Strength: </span>
				{scorecard.strength}
			</p>
			<p className="text-foreground">
				<span className="font-medium text-muted-foreground">Improvement: </span>
				{scorecard.improvementPoint}
			</p>
			{scorecard.assessmentNote ? (
				<p className="text-muted-foreground">{scorecard.assessmentNote}</p>
			) : null}

			{scorecard.recommendedTopicIds.length > 0 ? (
				<div className="flex flex-wrap gap-1 pt-0.5">
					{scorecard.recommendedTopicIds.map((tid) => (
						<Badge key={tid} variant="outline" className="text-[11px]">
							{topicNameById[tid] ?? "Recommended topic"}
						</Badge>
					))}
				</div>
			) : null}

			<div className="flex items-center justify-between border-t pt-2">
				<span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
					<ShieldCheckIcon className="size-3" aria-hidden="true" />
					Read-only
				</span>
				{disputeStatus !== "none" ? (
					<DisputeStatusBadge status={disputeStatus} />
				) : onDispute ? (
					<Button
						type="button"
						variant="ghost"
						size="xs"
						onClick={onDispute}
						className="text-muted-foreground hover:text-foreground"
					>
						<FlagIcon className="size-3" aria-hidden="true" />
						Dispute
					</Button>
				) : null}
			</div>
		</div>
	);
}

const INTERVIEW_STATUS_LABEL: Record<string, string> = {
	scheduled: "Scheduled",
	in_progress: "In progress",
	completed: "Completed",
	cancelled: "Cancelled",
	no_show_candidate: "Missed",
	no_show_interviewer: "Mentor absent",
	tech_failure_redo: "Technical redo issued",
};

interface ProfessionalHistorySheetProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	enrollmentId: string;
	mentorByUserId?: Readonly<Record<string, AvailableMentorView>>;
	topicNameById?: Readonly<Record<string, string>>;
}

export function ProfessionalInterviewHistorySheet({
	open,
	onOpenChange,
	enrollmentId,
	mentorByUserId = {},
	topicNameById = {},
}: ProfessionalHistorySheetProps) {
	const [disputeScorecardId, setDisputeScorecardId] = useState<string | null>(
		null,
	);
	const [disputeReason, setDisputeReason] = useState("");

	const historyQuery = useProfessionalHistory(
		enrollmentId,
		open && Boolean(enrollmentId),
	);
	const disputeMutation = useSubmitScorecardDispute();

	const handleConfirmDispute = () => {
		if (!disputeScorecardId) return;
		const trimmed = disputeReason.trim();
		if (trimmed.length < 10) {
			toast.error(
				"Please describe your dispute reason (at least 10 characters).",
			);
			return;
		}
		disputeMutation.mutate(
			{ scorecardId: disputeScorecardId, reason: trimmed },
			{
				onSuccess: () => {
					setDisputeScorecardId(null);
					setDisputeReason("");
					toast.success(
						"Mentor scorecard dispute logged. Corrections are recorded separately.",
					);
				},
				onError: (err) => {
					toast.error(getErrorMessage(err));
				},
			},
		);
	};

	const items = historyQuery.data ?? [];

	return (
		<>
			<Sheet open={open} onOpenChange={onOpenChange}>
				<SheetContent
					side="right"
					className="w-full overflow-y-auto sm:max-w-lg"
				>
					<SheetHeader className="border-b pb-4">
						<SheetTitle className="text-base font-semibold">
							Professional interview history
						</SheetTitle>
						<SheetDescription>
							Past mentor interviews and read-only Mentor Scorecards remain
							accessible even when new weekly bookings are paused.
						</SheetDescription>
					</SheetHeader>

					<div className="flex flex-col gap-4 p-4">
						{historyQuery.isPending ? (
							<LoadingState label="Loading interview history" />
						) : historyQuery.isError ? (
							<ErrorState
								description={getErrorMessage(historyQuery.error)}
								onRetry={() => historyQuery.refetch()}
							/>
						) : items.length === 0 ? (
							<div className="border border-dashed bg-surface p-6 text-center text-sm text-muted-foreground">
								No professional mock interviews yet.
							</div>
						) : (
							items.map(({ interview, scorecard, disputeStatus }) => {
								const mentor = mentorByUserId[interview.interviewerUserId];
								const durationMin = Math.max(
									10,
									Math.round(
										(new Date(interview.scheduledEndAt).getTime() -
											new Date(interview.scheduledStartAt).getTime()) /
											60_000,
									),
								);
								const normalizedDispute = normalizeDisputeStatus(disputeStatus);

								return (
									<div
										key={interview.id}
										className="flex flex-col gap-3 border bg-card p-4"
									>
										<div className="flex flex-wrap items-start justify-between gap-2">
											<div>
												<p className="text-sm font-semibold text-foreground">
													{mentor?.fullName ?? "Verified Mentor"}
												</p>
												{mentor?.title || mentor?.company ? (
													<p className="text-xs text-muted-foreground">
														{[mentor.title, mentor.company]
															.filter(Boolean)
															.join(" · ")}
													</p>
												) : null}
											</div>
											<Badge variant="secondary">
												{INTERVIEW_STATUS_LABEL[interview.status] ??
													interview.status}
											</Badge>
										</div>

										<div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
											<span className="inline-flex items-center gap-1">
												<CalendarCheck2Icon
													className="size-3.5"
													aria-hidden="true"
												/>
												{formatDhakaDateTimeLabel(interview.scheduledStartAt)}{" "}
												Dhaka time
											</span>
											<span className="inline-flex items-center gap-1">
												<ClockIcon className="size-3.5" aria-hidden="true" />
												{durationMin} min · 1-on-1
											</span>
										</div>

										{scorecard ? (
											<MentorScorecardReadonlyBlock
												scorecard={scorecard}
												disputeStatus={normalizedDispute}
												topicNameById={topicNameById}
												onDispute={
													normalizedDispute === "none"
														? () => setDisputeScorecardId(scorecard.id)
														: undefined
												}
											/>
										) : interview.status === "completed" ||
											interview.status === "in_progress" ? (
											<div className="border-t pt-2.5 text-xs text-muted-foreground">
												Mentor scorecard is being finalized and will appear here
												once submitted.
											</div>
										) : null}
									</div>
								);
							})
						)}
					</div>
				</SheetContent>
			</Sheet>

			<Dialog
				open={Boolean(disputeScorecardId)}
				onOpenChange={(next) => {
					if (!next) {
						setDisputeScorecardId(null);
						setDisputeReason("");
					}
				}}
			>
				<DialogContent className="sm:max-w-md">
					<DialogHeader>
						<DialogTitle>Request mentor scorecard review</DialogTitle>
						<DialogDescription>
							Submitted Mentor Scorecards are immutable. If an error occurred, a
							calibrated review records a separate Scorecard Correction entry.
						</DialogDescription>
					</DialogHeader>
					<Textarea
						value={disputeReason}
						onChange={(e) => setDisputeReason(e.target.value)}
						placeholder="Explain the specific assessment criterion or technical issue..."
						rows={4}
					/>
					<DialogFooter>
						<Button
							variant="outline"
							onClick={() => {
								setDisputeScorecardId(null);
								setDisputeReason("");
							}}
						>
							Cancel
						</Button>
						<Button
							disabled={disputeMutation.isPending}
							onClick={handleConfirmDispute}
						>
							{disputeMutation.isPending ? "Submitting…" : "Submit dispute"}
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</>
	);
}

function MentorScorecardReadonlyBlock({
	scorecard,
	disputeStatus,
	topicNameById,
	onDispute,
}: {
	scorecard: BackendScorecard;
	disputeStatus: ScorecardDisputeStatus;
	topicNameById: Readonly<Record<string, string>>;
	onDispute?: () => void;
}) {
	return (
		<div className="flex flex-col gap-3 border-t bg-surface/60 p-3 text-xs">
			{scorecard.criteriaScores.length > 0 ? (
				<div className="grid gap-1.5">
					{scorecard.criteriaScores.map((entry) => (
						<div
							key={entry.criterionKey}
							className="flex items-center justify-between gap-2"
						>
							<span className="text-foreground">{entry.criterionName}</span>
							<ScoringLevelBadge
								level={numericLevelToScoringLevel(entry.level)}
							/>
						</div>
					))}
				</div>
			) : null}

			<div className="flex flex-col gap-1.5 border-t pt-2.5">
				<p className="text-foreground">
					<span className="font-medium text-muted-foreground">Strength: </span>
					{scorecard.strength}
				</p>
				<p className="text-foreground">
					<span className="font-medium text-muted-foreground">
						Improvement:{" "}
					</span>
					{scorecard.improvementPoint}
				</p>
				{scorecard.assessmentNote ? (
					<p className="text-muted-foreground">{scorecard.assessmentNote}</p>
				) : null}
			</div>

			{scorecard.privateDeliveryFeedback ? (
				<div className="border bg-background p-2.5 text-xs">
					<p className="inline-flex items-center gap-1 font-medium text-primary">
						<LockIcon className="size-3" aria-hidden="true" />
						Private delivery feedback (only you)
					</p>
					<p className="mt-1 text-foreground">
						{scorecard.privateDeliveryFeedback}
					</p>
				</div>
			) : null}

			{scorecard.mustHaveFlags.length > 0 ? (
				<div className="flex flex-wrap gap-1.5">
					{scorecard.mustHaveFlags.map((flag) => (
						<span
							key={`${flag.skillNodeId}-${flag.skillName}`}
							className="inline-flex items-center gap-1 border border-warning/35 bg-warning/10 px-2 py-0.5 text-[11px] font-medium text-warning"
						>
							<AlertTriangleIcon className="size-3" aria-hidden="true" />
							{flag.skillName}
							{flag.note ? ` · ${flag.note}` : ""}
						</span>
					))}
				</div>
			) : null}

			{scorecard.recommendedTopicIds.length > 0 ? (
				<div className="flex flex-wrap items-center gap-1">
					<span className="text-[11px] font-medium text-muted-foreground">
						Next focus:
					</span>
					{scorecard.recommendedTopicIds.map((tid) => (
						<Badge key={tid} variant="outline" className="text-[11px]">
							{topicNameById[tid] ?? "Recommended topic"}
						</Badge>
					))}
				</div>
			) : null}

			<div className="flex items-center justify-between border-t pt-2">
				<span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
					<ShieldCheckIcon className="size-3" aria-hidden="true" />
					Read-only · {formatDhakaDateTimeLabel(scorecard.submittedAt)}
				</span>
				{disputeStatus !== "none" ? (
					<DisputeStatusBadge status={disputeStatus} />
				) : onDispute ? (
					<Button
						type="button"
						variant="ghost"
						size="xs"
						onClick={onDispute}
						className="text-muted-foreground hover:text-foreground"
					>
						<FlagIcon className="size-3" aria-hidden="true" />
						Dispute
					</Button>
				) : null}
			</div>
		</div>
	);
}
