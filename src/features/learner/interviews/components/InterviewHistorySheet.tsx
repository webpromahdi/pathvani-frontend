"use client";

import {
	AlertTriangleIcon,
	CalendarCheck2Icon,
	CheckCircle2Icon,
	ClockIcon,
	FlagIcon,
	ShieldCheckIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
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
import type {
	MentorScorecard,
	PeerInterviewHistoryItem,
	PeerScorecard,
	ProfessionalInterviewHistoryItem,
	ScoringLevel,
} from "../data/types";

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

interface PeerHistorySheetProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	items: PeerInterviewHistoryItem[];
	onDisputeScorecard: (historyItemId: string, reason: string) => void;
}

export function PeerInterviewHistorySheet({
	open,
	onOpenChange,
	items,
	onDisputeScorecard,
}: PeerHistorySheetProps) {
	const [disputeTargetId, setDisputeTargetId] = useState<string | null>(null);
	const [disputeReason, setDisputeReason] = useState("");

	const handleConfirmDispute = () => {
		if (!disputeTargetId) return;
		const trimmed = disputeReason.trim();
		if (trimmed.length < 10) {
			toast.error(
				"Please describe the scorecard concern (at least 10 characters).",
			);
			return;
		}
		onDisputeScorecard(disputeTargetId, trimmed);
		setDisputeTargetId(null);
		setDisputeReason("");
		toast.success(
			"Scorecard dispute submitted for review. Original record remains immutable.",
		);
	};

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
						{items.length === 0 ? (
							<div className="border border-dashed bg-surface p-6 text-center text-sm text-muted-foreground">
								No completed peer interviews yet. Join a scheduled room or start
								private practice to build peer interview evidence.
							</div>
						) : (
							items.map((item) => (
								<div
									key={item.id}
									className="flex flex-col gap-3 border bg-card p-4"
								>
									<div className="flex flex-wrap items-start justify-between gap-2">
										<div>
											<p className="text-sm font-semibold text-foreground">
												{item.topic}
											</p>
											<p className="text-xs text-muted-foreground">
												{item.roomLabel} · {item.dateDhakaLabel}
											</p>
										</div>
										<div className="flex items-center gap-1.5">
											{!item.scored ? (
												<Badge variant="outline">Unscored</Badge>
											) : null}
											<Badge variant="secondary">{item.status}</Badge>
										</div>
									</div>

									<div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
										<span>Partner: {item.partnerName}</span>
										<span>Role: {item.yourRole}</span>
									</div>

									{item.receivedScorecard ? (
										<PeerScorecardReadonlyBlock
											title="Received feedback (private to you)"
											scorecard={item.receivedScorecard}
											onDispute={() => setDisputeTargetId(item.id)}
										/>
									) : null}

									{item.submittedScorecard ? (
										<PeerScorecardReadonlyBlock
											title="Submitted by you (read-only)"
											scorecard={item.submittedScorecard}
										/>
									) : null}
								</div>
							))
						)}
					</div>
				</SheetContent>
			</Sheet>

			<Dialog
				open={Boolean(disputeTargetId)}
				onOpenChange={(next) => {
					if (!next) {
						setDisputeTargetId(null);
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
								setDisputeTargetId(null);
								setDisputeReason("");
							}}
						>
							Cancel
						</Button>
						<Button onClick={handleConfirmDispute}>Submit dispute</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</>
	);
}

function PeerScorecardReadonlyBlock({
	title,
	scorecard,
	onDispute,
}: {
	title: string;
	scorecard: PeerScorecard;
	onDispute?: () => void;
}) {
	return (
		<div className="flex flex-col gap-2.5 border-t bg-surface/60 p-3 text-xs">
			<div className="flex items-center justify-between gap-2">
				<span className="font-medium text-foreground">{title}</span>
				<ScoringLevelBadge level={scorecard.overallLevel} />
			</div>
			<div className="grid grid-cols-2 gap-1.5 text-[11px] text-muted-foreground">
				<span>
					Technical accuracy:{" "}
					{LEVEL_STYLES[scorecard.criteria.technicalAccuracy].label}
				</span>
				<span>
					Concepts:{" "}
					{LEVEL_STYLES[scorecard.criteria.conceptualUnderstanding].label}
				</span>
				<span>
					Reasoning: {LEVEL_STYLES[scorecard.criteria.logicalReasoning].label}
				</span>
				<span>
					Communication:{" "}
					{LEVEL_STYLES[scorecard.criteria.communicationClarity].label}
				</span>
			</div>
			<p className="text-foreground">
				<span className="font-medium text-muted-foreground">Strength: </span>
				{scorecard.strength}
			</p>
			<p className="text-foreground">
				<span className="font-medium text-muted-foreground">Improvement: </span>
				{scorecard.improvement}
			</p>
			{scorecard.note ? (
				<p className="text-muted-foreground">{scorecard.note}</p>
			) : null}
			{scorecard.recommendedConcepts.length > 0 ? (
				<div className="flex flex-wrap gap-1 pt-0.5">
					{scorecard.recommendedConcepts.map((concept) => (
						<Badge key={concept} variant="outline" className="text-[11px]">
							{concept}
						</Badge>
					))}
				</div>
			) : null}
			{onDispute ? (
				<div className="flex items-center justify-between border-t pt-2">
					<span className="text-[11px] text-muted-foreground">
						Submitted {scorecard.submittedAtDhaka}
					</span>
					{scorecard.disputeStatus === "submitted" ? (
						<span className="inline-flex items-center gap-1 text-[11px] font-medium text-warning">
							<AlertTriangleIcon className="size-3" aria-hidden="true" />
							Dispute under review
						</span>
					) : (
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
					)}
				</div>
			) : null}
		</div>
	);
}

interface ProfessionalHistorySheetProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	items: ProfessionalInterviewHistoryItem[];
	onDisputeScorecard: (historyItemId: string, reason: string) => void;
}

export function ProfessionalInterviewHistorySheet({
	open,
	onOpenChange,
	items,
	onDisputeScorecard,
}: ProfessionalHistorySheetProps) {
	const [disputeTargetId, setDisputeTargetId] = useState<string | null>(null);
	const [disputeReason, setDisputeReason] = useState("");

	const handleConfirmDispute = () => {
		if (!disputeTargetId) return;
		const trimmed = disputeReason.trim();
		if (trimmed.length < 10) {
			toast.error(
				"Please describe your dispute reason (at least 10 characters).",
			);
			return;
		}
		onDisputeScorecard(disputeTargetId, trimmed);
		setDisputeTargetId(null);
		setDisputeReason("");
		toast.success(
			"Mentor scorecard dispute logged. Corrections are recorded separately.",
		);
	};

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
						{items.length === 0 ? (
							<div className="border border-dashed bg-surface p-6 text-center text-sm text-muted-foreground">
								No completed professional mock interviews yet.
							</div>
						) : (
							items.map((item) => (
								<div
									key={item.id}
									className="flex flex-col gap-3 border bg-card p-4"
								>
									<div className="flex flex-wrap items-start justify-between gap-2">
										<div>
											<p className="text-sm font-semibold text-foreground">
												{item.mentorName}
											</p>
											<p className="text-xs text-muted-foreground">
												{item.mentorTitle} · {item.mentorCompany}
											</p>
										</div>
										<Badge variant="secondary">{item.status}</Badge>
									</div>

									<div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
										<span className="inline-flex items-center gap-1">
											<CalendarCheck2Icon
												className="size-3.5"
												aria-hidden="true"
											/>
											{item.dateDhakaLabel}
										</span>
										<span className="inline-flex items-center gap-1">
											<ClockIcon className="size-3.5" aria-hidden="true" />
											{item.durationMinutes} min · 1-on-1
										</span>
									</div>

									{item.scorecard ? (
										<MentorScorecardReadonlyBlock
											scorecard={item.scorecard}
											onDispute={() => setDisputeTargetId(item.id)}
										/>
									) : (
										<div className="border-t pt-2.5 text-xs text-muted-foreground">
											Mentor scorecard is being finalized and will appear here
											once approved.
										</div>
									)}
								</div>
							))
						)}
					</div>
				</SheetContent>
			</Sheet>

			<Dialog
				open={Boolean(disputeTargetId)}
				onOpenChange={(next) => {
					if (!next) {
						setDisputeTargetId(null);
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
								setDisputeTargetId(null);
								setDisputeReason("");
							}}
						>
							Cancel
						</Button>
						<Button onClick={handleConfirmDispute}>Submit dispute</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</>
	);
}

function MentorScorecardReadonlyBlock({
	scorecard,
	onDispute,
}: {
	scorecard: MentorScorecard;
	onDispute: () => void;
}) {
	return (
		<div className="flex flex-col gap-3 border-t bg-surface/60 p-3 text-xs">
			<div className="grid gap-1.5">
				{scorecard.criteria.map((entry) => (
					<div
						key={entry.criterion}
						className="flex items-center justify-between gap-2"
					>
						<span className="text-foreground">{entry.criterion}</span>
						<ScoringLevelBadge level={entry.level} />
					</div>
				))}
			</div>
			<div className="flex flex-col gap-1.5 border-t pt-2.5">
				<p className="text-foreground">
					<span className="font-medium text-muted-foreground">Strength: </span>
					{scorecard.strength}
				</p>
				<p className="text-foreground">
					<span className="font-medium text-muted-foreground">
						Improvement:{" "}
					</span>
					{scorecard.improvement}
				</p>
				<p className="text-muted-foreground">{scorecard.assessmentNote}</p>
			</div>
			{scorecard.mustHaveFlags.length > 0 ? (
				<div className="flex flex-wrap gap-1.5">
					{scorecard.mustHaveFlags.map((flag) => (
						<span
							key={flag}
							className="inline-flex items-center gap-1 border border-success/30 bg-success/10 px-2 py-0.5 text-[11px] font-medium text-success"
						>
							<CheckCircle2Icon className="size-3" aria-hidden="true" />
							{flag}
						</span>
					))}
				</div>
			) : null}
			{scorecard.recommendedTopics.length > 0 ? (
				<div className="flex flex-wrap items-center gap-1">
					<span className="text-[11px] font-medium text-muted-foreground">
						Next focus:
					</span>
					{scorecard.recommendedTopics.map((topic) => (
						<Badge key={topic} variant="outline" className="text-[11px]">
							{topic}
						</Badge>
					))}
				</div>
			) : null}
			<div className="flex items-center justify-between border-t pt-2">
				<span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
					<ShieldCheckIcon className="size-3" aria-hidden="true" />
					Read-only · {scorecard.dateDhakaLabel}
				</span>
				{scorecard.disputeStatus === "submitted" ? (
					<span className="inline-flex items-center gap-1 text-[11px] font-medium text-warning">
						<AlertTriangleIcon className="size-3" aria-hidden="true" />
						Dispute logged
					</span>
				) : (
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
				)}
			</div>
		</div>
	);
}
