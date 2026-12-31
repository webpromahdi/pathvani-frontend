"use client";

import { BookOpenIcon, CheckIcon, ShieldAlertIcon } from "lucide-react";
import type { BackendScoringGuideJson } from "@/api/contracts/mentor";
import { getErrorMessage } from "@/api/errors";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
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
import { useMentorInterviewScoringGuide } from "../hooks/use-mentor-queries";

interface ScoringGuideSheetProps {
	interviewId: string | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	/** Optional preloaded guide (e.g. from scorecard/init) to avoid a redundant fetch. */
	preloaded?: {
		trackName: string;
		packVersion: string;
		scoringGuide: BackendScoringGuideJson | null;
		mustHaveSkills: Array<{ id: string; name: string }>;
	};
}

export default function ScoringGuideSheet({
	interviewId,
	open,
	onOpenChange,
	preloaded,
}: ScoringGuideSheetProps) {
	const shouldFetch = open && Boolean(interviewId) && !preloaded;
	const guideQuery = useMentorInterviewScoringGuide(
		shouldFetch ? interviewId : null,
	);

	const resolved = preloaded
		? preloaded
		: guideQuery.data
			? {
					trackName: guideQuery.data.careerTrack.name,
					packVersion: guideQuery.data.pack.version,
					scoringGuide: guideQuery.data.scoringGuide,
					mustHaveSkills: guideQuery.data.mustHaveSkills.map((s) => ({
						id: s.id,
						name: s.name,
					})),
				}
			: null;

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
						{resolved?.packVersion ? (
							<span className="font-mono text-xs text-muted-foreground">
								Pack v{resolved.packVersion}
							</span>
						) : null}
					</div>
					<SheetTitle className="mt-1 text-lg font-bold tracking-tight">
						{resolved?.trackName ?? "Scoring Guide"}
					</SheetTitle>
					<SheetDescription>
						Standardized four-level observable behaviors, criterion weights,
						must-have skills, and feedback requirements.
					</SheetDescription>
				</SheetHeader>

				<ScrollArea className="min-h-0 flex-1">
					<div className="flex flex-col gap-6 p-6">
						{shouldFetch && guideQuery.isPending ? (
							<LoadingState label="Loading approved Scoring Guide" />
						) : shouldFetch && guideQuery.isError ? (
							<ErrorState
								description={getErrorMessage(guideQuery.error)}
								onRetry={() => void guideQuery.refetch()}
							/>
						) : !resolved?.scoringGuide ? (
							<div className="border bg-surface p-5 text-xs text-muted-foreground">
								No published Scoring Guide is attached to the active Role
								Knowledge Pack yet.
							</div>
						) : (
							<>
								{/* Four Scoring Levels */}
								<section className="flex flex-col gap-2.5">
									<h3 className="text-sm font-semibold text-foreground">
										Four scoring levels
									</h3>
									<div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
										{resolved.scoringGuide.levels.map((lvl) => (
											<div key={lvl.level} className="border bg-card p-3.5">
												<div className="flex items-center justify-between gap-2">
													<p className="text-xs font-semibold text-primary">
														Level {lvl.level} · {lvl.label}
													</p>
													<span className="font-mono text-[11px] text-muted-foreground">
														{lvl.normalizedScore}/100
													</span>
												</div>
												<p className="mt-1 text-xs leading-relaxed text-muted-foreground">
													{lvl.description}
												</p>
											</div>
										))}
									</div>
								</section>

								<Separator />

								{/* Assessment Criteria & Observable Behaviors */}
								<section className="flex flex-col gap-3">
									<h3 className="text-sm font-semibold text-foreground">
										Assessment criteria &amp; observable behaviors
									</h3>
									{resolved.scoringGuide.criteria.map((criterion) => (
										<div key={criterion.key} className="border bg-card">
											<div className="flex items-center justify-between gap-2 border-b bg-surface px-4 py-3">
												<p className="text-sm font-semibold text-foreground">
													{criterion.name}
												</p>
												<Badge
													variant="outline"
													className="font-mono text-[11px] text-muted-foreground"
												>
													Weight {criterion.weight}
												</Badge>
											</div>
											<div className="p-4">
												{criterion.observableBehaviors.length === 0 ? (
													<p className="text-xs text-muted-foreground">
														Assess candidate responses against the four levels
														above.
													</p>
												) : (
													<ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-muted-foreground">
														{criterion.observableBehaviors.map((behavior) => (
															<li key={behavior}>{behavior}</li>
														))}
													</ul>
												)}
											</div>
										</div>
									))}
								</section>

								{resolved.mustHaveSkills.length > 0 ? (
									<>
										<Separator />
										<section className="flex flex-col gap-2.5">
											<h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
												<ShieldAlertIcon
													className="size-4 text-warning"
													aria-hidden="true"
												/>
												Must-have skills to flag when missing
											</h3>
											<div className="flex flex-wrap gap-2">
												{resolved.mustHaveSkills.map((skill) => (
													<Badge
														key={skill.id}
														variant="outline"
														className="bg-surface px-2.5 py-1 text-xs font-normal text-foreground"
													>
														{skill.name}
													</Badge>
												))}
											</div>
										</section>
									</>
								) : null}

								{resolved.scoringGuide.feedbackRequirements.length > 0 ? (
									<>
										<Separator />
										<section className="flex flex-col gap-2.5">
											<h3 className="text-sm font-semibold text-foreground">
												Feedback requirements
											</h3>
											<ul className="flex flex-col gap-2 border bg-surface p-4 text-xs text-muted-foreground">
												{resolved.scoringGuide.feedbackRequirements.map(
													(req) => (
														<li key={req} className="flex items-start gap-2">
															<CheckIcon
																className="mt-0.5 size-3.5 shrink-0 text-primary"
																aria-hidden="true"
															/>
															<span>{req}</span>
														</li>
													),
												)}
											</ul>
										</section>
									</>
								) : null}
							</>
						)}
					</div>
				</ScrollArea>
			</SheetContent>
		</Sheet>
	);
}
