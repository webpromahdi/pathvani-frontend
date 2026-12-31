"use client";

import { BookOpenIcon, CheckIcon, ShieldAlertIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
} from "@/components/ui/sheet";
import { formatDhakaDateDayMonthYear } from "@/lib/dhaka-date";
import { useMentorStore } from "../../store/MentorStoreContext";
import { type MentorTrackId, SCORING_LEVELS } from "../../types";

interface ScoringGuideSheetProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	trackId: MentorTrackId;
}

export default function ScoringGuideSheet({
	open,
	onOpenChange,
	trackId,
}: ScoringGuideSheetProps) {
	const { scoringGuides } = useMentorStore();
	const guide = scoringGuides[trackId];

	if (!guide) return null;

	return (
		<Sheet open={open} onOpenChange={onOpenChange}>
			<SheetContent
				side="right"
				className="flex w-full flex-col gap-0 p-0 sm:max-w-2xl"
			>
				<SheetHeader className="border-b px-6 py-5">
					<div className="flex flex-wrap items-center gap-2">
						<Badge
							variant="secondary"
							className="gap-1.5 bg-secondary text-xs font-medium text-primary"
						>
							<BookOpenIcon className="size-3.5" aria-hidden="true" />
							Approved Scoring Guide
						</Badge>
						<span className="font-mono text-xs text-muted-foreground">
							{guide.packVersion} · Approved{" "}
							{formatDhakaDateDayMonthYear(guide.approvedAt)}
						</span>
					</div>
					<SheetTitle className="mt-1 text-lg font-bold tracking-tight">
						{guide.trackName}
					</SheetTitle>
					<SheetDescription>
						Standardized four-level observable behaviors, criterion weights,
						must-have skills, and feedback requirements.
					</SheetDescription>
				</SheetHeader>

				<ScrollArea className="min-h-0 flex-1">
					<div className="flex flex-col gap-6 p-6">
						{/* Criteria Rubric */}
						<section className="flex flex-col gap-4">
							<h3 className="text-sm font-semibold text-foreground">
								Assessment criteria &amp; observable behaviors
							</h3>
							{guide.criteria.map((criterion) => (
								<div key={criterion.id} className="border bg-card">
									<div className="flex items-center justify-between gap-2 border-b bg-surface px-4 py-3">
										<p className="text-sm font-semibold text-foreground">
											{criterion.name}
										</p>
										<Badge
											variant="outline"
											className="font-mono text-[11px] text-muted-foreground"
										>
											Weight {criterion.weightPercent}%
										</Badge>
									</div>
									<div className="grid grid-cols-1 divide-y sm:grid-cols-2 sm:divide-x sm:divide-y">
										{SCORING_LEVELS.map((level) => (
											<div key={level.value} className="p-3.5">
												<p className="text-xs font-semibold text-primary">
													{level.label}
												</p>
												<p className="mt-1 text-xs leading-relaxed text-muted-foreground">
													{criterion.observableBehaviors[level.value]}
												</p>
											</div>
										))}
									</div>
									<div className="border-t bg-surface/50 px-4 py-3 text-xs">
										<p className="font-medium text-foreground">
											Reference explanation
										</p>
										<p className="mt-0.5 leading-relaxed text-muted-foreground">
											{criterion.referenceExplanation}
										</p>
										{criterion.commonMisconceptions.length > 0 ? (
											<div className="mt-2.5">
												<p className="font-medium text-foreground">
													Common misconceptions
												</p>
												<ul className="mt-1 list-disc space-y-0.5 pl-4 text-muted-foreground">
													{criterion.commonMisconceptions.map((item) => (
														<li key={item}>{item}</li>
													))}
												</ul>
											</div>
										) : null}
									</div>
								</div>
							))}
						</section>

						<Separator />

						{/* Must-have Skills */}
						<section className="flex flex-col gap-2.5">
							<h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
								<ShieldAlertIcon
									className="size-4 text-warning"
									aria-hidden="true"
								/>
								Must-have skills to flag when missing
							</h3>
							<div className="flex flex-wrap gap-2">
								{guide.mustHaveSkills.map((skill) => (
									<Badge
										key={skill}
										variant="outline"
										className="bg-surface px-2.5 py-1 text-xs font-normal text-foreground"
									>
										{skill}
									</Badge>
								))}
							</div>
						</section>

						<Separator />

						{/* Feedback Requirements */}
						<section className="flex flex-col gap-2.5">
							<h3 className="text-sm font-semibold text-foreground">
								Feedback requirements
							</h3>
							<ul className="flex flex-col gap-2 border bg-surface p-4 text-xs text-muted-foreground">
								{guide.feedbackRequirements.map((req) => (
									<li key={req} className="flex items-start gap-2">
										<CheckIcon
											className="mt-0.5 size-3.5 shrink-0 text-primary"
											aria-hidden="true"
										/>
										<span>{req}</span>
									</li>
								))}
							</ul>
						</section>
					</div>
				</ScrollArea>
			</SheetContent>
		</Sheet>
	);
}
