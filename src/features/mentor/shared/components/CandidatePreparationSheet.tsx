"use client";

import {
	BookOpenIcon,
	CalendarClockIcon,
	ClipboardListIcon,
	LockIcon,
	SparklesIcon,
	VideoIcon,
} from "lucide-react";
import AppLink from "@/components/shared/AppLink";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
} from "@/components/ui/sheet";
import { MENTOR_ROUTES } from "@/config/routes";
import {
	formatDhakaFullDayHeading,
	formatSlotTimeRange,
} from "../../lib/schedule-utils";
import type { MentorInterview, MentorTrackId } from "../../types";

interface CandidatePreparationSheetProps {
	interview: MentorInterview | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onOpenScoringGuide: (trackId: MentorTrackId) => void;
}

export default function CandidatePreparationSheet({
	interview,
	open,
	onOpenChange,
	onOpenScoringGuide,
}: CandidatePreparationSheetProps) {
	if (!interview) return null;

	const { preparation } = interview;
	const isUpcoming =
		interview.status === "upcoming" || interview.status === "in_progress";
	const isAwaitingScorecard = interview.status === "awaiting_scorecard";

	return (
		<Sheet open={open} onOpenChange={onOpenChange}>
			<SheetContent
				side="right"
				className="flex w-full flex-col gap-0 p-0 sm:max-w-lg"
			>
				<SheetHeader className="border-b px-6 py-5">
					<div className="flex items-center gap-3">
						<span className="flex size-10 shrink-0 items-center justify-center bg-secondary font-mono text-sm font-semibold text-primary">
							{interview.candidateInitials}
						</span>
						<div className="min-w-0">
							<SheetTitle className="truncate text-lg font-bold tracking-tight">
								{interview.candidateName}
							</SheetTitle>
							<SheetDescription className="truncate">
								{interview.trackName} · Assigned candidate
							</SheetDescription>
						</div>
					</div>
				</SheetHeader>

				<ScrollArea className="min-h-0 flex-1">
					<div className="flex flex-col gap-5 p-6">
						{/* Schedule Summary */}
						<div className="flex flex-wrap items-center justify-between gap-2 border bg-surface px-4 py-3 text-xs">
							<span className="flex items-center gap-2 font-medium text-foreground">
								<CalendarClockIcon
									className="size-4 text-primary"
									aria-hidden="true"
								/>
								{formatDhakaFullDayHeading(interview.date)} ·{" "}
								{formatSlotTimeRange(
									interview.startMinute,
									interview.endMinute,
								)}{" "}
								(UTC+6)
							</span>
							<Badge
								variant="secondary"
								className="bg-secondary text-xs font-medium text-primary"
							>
								10 min · 1-on-1
							</Badge>
						</div>

						{/* Candidate Preparation Summary */}
						<section className="flex flex-col gap-3">
							<h3 className="text-sm font-semibold text-foreground">
								Candidate preparation summary
							</h3>
							<div className="grid grid-cols-2 gap-3">
								<div className="border bg-card p-3.5">
									<p className="text-xs text-muted-foreground">
										Pre-Mentor Score
									</p>
									<p className="mt-1 text-lg font-bold tabular-nums text-foreground">
										{preparation.preMentorScore.toFixed(1)}{" "}
										<span className="text-xs font-normal text-muted-foreground">
											/ {preparation.preMentorMax}
										</span>
									</p>
								</div>
								<div className="border bg-card p-3.5">
									<p className="text-xs text-muted-foreground">
										Chapter Checkpoints
									</p>
									<p className="mt-1 text-lg font-bold tabular-nums text-foreground">
										{preparation.checkpointsPassed} /{" "}
										{preparation.checkpointsRequired}
									</p>
								</div>
								<div className="border bg-card p-3.5">
									<p className="text-xs text-muted-foreground">
										Completed Quests
									</p>
									<p className="mt-1 text-base font-bold tabular-nums text-foreground">
										{preparation.completedQuestsCount}
									</p>
								</div>
								<div className="border bg-card p-3.5">
									<p className="text-xs text-muted-foreground">
										Prior Pro Interviews
									</p>
									<p className="mt-1 text-base font-bold tabular-nums text-foreground">
										{preparation.previousProInterviewsCount}
									</p>
								</div>
							</div>

							<div className="border bg-surface p-3.5 text-xs">
								<p className="font-medium text-foreground">
									Weekly Sprint consistency
								</p>
								<p className="mt-0.5 text-muted-foreground">
									{preparation.weeklySprintConsistency}
								</p>
								<p className="mt-2.5 flex items-start gap-1.5 text-foreground">
									<SparklesIcon
										className="mt-0.5 size-3.5 shrink-0 text-primary"
										aria-hidden="true"
									/>
									<span>{preparation.recentHighlight}</span>
								</p>
							</div>
						</section>

						{/* Weak Areas & Focus Topics */}
						<section className="flex flex-col gap-2.5">
							<h3 className="text-sm font-semibold text-foreground">
								Areas to probe in this session
							</h3>
							<div className="flex flex-wrap gap-1.5">
								{preparation.weakAreas.map((area) => (
									<Badge
										key={area}
										variant="secondary"
										className="bg-warning/15 px-2.5 py-1 text-xs font-medium text-warning"
									>
										{area}
									</Badge>
								))}
								{preparation.focusTopics.map((topic) => (
									<Badge
										key={topic}
										variant="outline"
										className="bg-surface px-2.5 py-1 text-xs font-normal text-foreground"
									>
										{topic}
									</Badge>
								))}
							</div>
						</section>

						<Separator />

						{/* Focused Assessment Criteria */}
						<section className="flex flex-col gap-2.5">
							<div className="flex items-center justify-between gap-2">
								<h3 className="text-sm font-semibold text-foreground">
									Session criteria ({interview.criteriaPrompts.length})
								</h3>
								<Button
									type="button"
									variant="ghost"
									size="sm"
									onClick={() => onOpenScoringGuide(interview.trackId)}
									className="h-8 gap-1.5 px-2 text-xs text-primary hover:text-primary"
								>
									<BookOpenIcon className="size-3.5" aria-hidden="true" />
									Scoring guide
								</Button>
							</div>
							<ol className="divide-y border bg-card">
								{interview.criteriaPrompts.map((prompt, index) => (
									<li key={prompt.criterionId} className="px-4 py-3">
										<p className="font-mono text-[11px] font-medium text-primary uppercase">
											Criterion {index + 1} · {prompt.criterionName}
										</p>
										<p className="mt-1 text-xs leading-relaxed text-muted-foreground">
											{prompt.question}
										</p>
									</li>
								))}
							</ol>
						</section>

						{/* Privacy Note per Feature 6.7 */}
						<div className="flex items-start gap-2 border bg-surface px-3.5 py-2.5 text-xs text-muted-foreground">
							<LockIcon
								className="mt-0.5 size-3.5 shrink-0 text-primary"
								aria-hidden="true"
							/>
							<span>
								Only authorized preparation data for your assigned candidate is
								shown. Private speaking-delivery notes remain hidden unless
								shared by the learner.
							</span>
						</div>
					</div>
				</ScrollArea>

				<div className="flex flex-wrap items-center justify-between gap-2 border-t bg-background px-6 py-4">
					<Button
						type="button"
						variant="outline"
						onClick={() => onOpenScoringGuide(interview.trackId)}
						className="gap-1.5"
					>
						<BookOpenIcon className="size-4" aria-hidden="true" />
						Scoring guide
					</Button>
					{isUpcoming ? (
						<Button asChild className="gap-2">
							<AppLink
								href={MENTOR_ROUTES.interviewRoom(interview.id)}
								onClick={() => onOpenChange(false)}
							>
								<VideoIcon className="size-4" aria-hidden="true" />
								Join interview
							</AppLink>
						</Button>
					) : (
						<Button asChild className="gap-2">
							<AppLink
								href={MENTOR_ROUTES.scorecard(interview.id)}
								onClick={() => onOpenChange(false)}
							>
								<ClipboardListIcon className="size-4" aria-hidden="true" />
								{isAwaitingScorecard ? "Complete scorecard" : "View scorecard"}
							</AppLink>
						</Button>
					)}
				</div>
			</SheetContent>
		</Sheet>
	);
}
