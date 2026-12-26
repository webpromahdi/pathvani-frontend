"use client";

import {
	ArrowLeftIcon,
	ChevronLeftIcon,
	ChevronRightIcon,
	EyeIcon,
	LockIcon,
	ShieldAlertIcon,
	ShieldCheckIcon,
} from "lucide-react";
import { useState } from "react";
import type {
	ScoreLedgerEntry,
	ScoreLedgerEventType,
	ScoreLedgerListFilters,
} from "@/api/contracts/learner/scoring";
import AppLink from "@/components/shared/AppLink";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import WorkspacePageHeader from "@/components/shells/components/WorkspacePageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
} from "@/components/ui/sheet";
import { LEARNER_ROUTES } from "@/config/routes";
import {
	useScoreLedger,
	useSkillMap,
} from "@/features/learner/scoring/hooks/use-scoring";
import { useLearnerJourney } from "@/features/learner/shared/hooks/use-learner-queries";
import { formatIsoTimestampInDhaka } from "@/lib/dhaka-date";
import { cn } from "@/lib/utils";

const eventTypeLabels: Record<ScoreLedgerEventType, string> = {
	diagnostic: "Skill Test",
	quest_mission: "Quest Mission",
	chapter_checkpoint: "Chapter Checkpoint",
	daily_quest: "Daily Quest",
	active_day: "Active Preparation Day",
	peer_scorecard: "Peer Scorecard",
	mentor_scorecard: "Mentor Scorecard",
	scorecard_correction: "Scorecard Correction",
	freshness_decay: "Freshness Decay",
	freshness_restore: "Freshness Restored",
};

function getEligibilityPresentation(entry: ScoreLedgerEntry) {
	if (entry.eventType === "active_day") {
		return {
			label: "Consistency activity",
			eligible: true,
		};
	}
	if (
		entry.eventType === "freshness_decay" ||
		entry.eventType === "freshness_restore"
	) {
		return {
			label: "Freshness adjustment",
			eligible: true,
		};
	}
	if (entry.evidence.isScoringEligible === false || !entry.isMasteryEligible) {
		return {
			label:
				entry.evidence.isScoringEligible === false
					? "Assisted (excluded)"
					: "Activity / Info",
			eligible: false,
		};
	}
	return {
		label: "Eligible independent",
		eligible: true,
	};
}

export default function ScoreLedgerView() {
	const journey = useLearnerJourney();
	const [eventType, setEventType] = useState<ScoreLedgerEventType | "all">(
		"all",
	);
	const [skillNodeId, setSkillNodeId] = useState<string>("all");
	const [eligibility, setEligibility] =
		useState<NonNullable<ScoreLedgerListFilters["eligibility"]>>("all");
	const [page, setPage] = useState(1);
	const [selectedEntry, setSelectedEntry] = useState<ScoreLedgerEntry | null>(
		null,
	);

	const enrollmentId =
		journey.data?.enrollment?.id ?? journey.data?.enrollmentId ?? null;
	const hasEnrollment = Boolean(enrollmentId);
	const ledgerQuery = useScoreLedger(
		enrollmentId,
		{ page, limit: 12, eventType, skillNodeId, eligibility },
		hasEnrollment,
	);
	const skillMapQuery = useSkillMap(enrollmentId, {}, hasEnrollment);
	const availableSkills = (skillMapQuery.data?.skills ?? []).map((skill) => ({
		id: skill.skillNodeId,
		name: skill.name,
	}));

	if (journey.isPending || (hasEnrollment && ledgerQuery.isPending)) {
		return <LoadingState label="Loading Score Ledger" />;
	}
	if (journey.isError || ledgerQuery.isError) {
		return (
			<ErrorState
				onRetry={() =>
					journey.isError ? journey.refetch() : ledgerQuery.refetch()
				}
			/>
		);
	}

	const data = ledgerQuery.data;
	if (!data) return null;

	const totalPages = Math.max(1, Math.ceil(data.total / data.limit));

	return (
		<div className="flex flex-col gap-8">
			<div className="flex flex-col gap-4">
				<AppLink
					href={LEARNER_ROUTES.readiness}
					className="inline-flex w-fit items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-primary"
				>
					<ArrowLeftIcon className="size-3.5" aria-hidden="true" />
					Back to Readiness Score
				</AppLink>

				<WorkspacePageHeader
					eyebrow={`Append-only audit trail · Config v${data.activeConfigVersion}`}
					title="Score Ledger"
					description="Every scoring-relevant assessment, active preparation day, freshness event, and auditable Scorecard Correction is appended permanently. Existing records are never edited or deleted."
				/>
			</div>

			{/* Immutability notice + Contextual filters */}
			<div className="flex flex-col gap-4 border-y bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
				<div className="flex flex-wrap items-center gap-3">
					<Select
						value={eventType}
						onValueChange={(value) => {
							setEventType(value as ScoreLedgerEventType | "all");
							setPage(1);
						}}
					>
						<SelectTrigger
							aria-label="Filter by activity type"
							className="h-9 w-44 bg-background text-xs"
						>
							<SelectValue placeholder="Activity type" />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="all">All activities</SelectItem>
							{Object.entries(eventTypeLabels).map(([key, label]) => (
								<SelectItem key={key} value={key}>
									{label}
								</SelectItem>
							))}
						</SelectContent>
					</Select>

					<Select
						value={skillNodeId}
						onValueChange={(value) => {
							setSkillNodeId(value);
							setPage(1);
						}}
					>
						<SelectTrigger
							aria-label="Filter by skill"
							className="h-9 w-44 bg-background text-xs"
						>
							<SelectValue placeholder="All skills" />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="all">All skills</SelectItem>
							{availableSkills.map((skill) => (
								<SelectItem key={skill.id} value={skill.id}>
									{skill.name}
								</SelectItem>
							))}
						</SelectContent>
					</Select>

					<Select
						value={eligibility}
						onValueChange={(value) => {
							setEligibility(
								value as NonNullable<ScoreLedgerListFilters["eligibility"]>,
							);
							setPage(1);
						}}
					>
						<SelectTrigger
							aria-label="Filter by eligibility"
							className="h-9 w-44 bg-background text-xs"
						>
							<SelectValue placeholder="Eligibility" />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="all">All records</SelectItem>
							<SelectItem value="eligible">Mastery-eligible</SelectItem>
							<SelectItem value="assisted_or_info">
								Assisted / Activity
							</SelectItem>
						</SelectContent>
					</Select>
				</div>

				<span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
					<LockIcon className="size-3" aria-hidden="true" />
					Append-only · {data.total} record{data.total === 1 ? "" : "s"}
				</span>
			</div>

			{data.items.length === 0 ? (
				<div className="border-y py-12 text-center">
					<p className="text-sm font-medium text-foreground">
						No matching Score Ledger records
					</p>
					<p className="mt-1 text-xs text-muted-foreground">
						Adjust filters or complete an independent Career Quest mission to
						append a new entry.
					</p>
				</div>
			) : (
				<>
					{/* Desktop Table */}
					<div className="hidden overflow-x-auto border-y md:block">
						<table className="w-full border-collapse text-left text-sm">
							<thead>
								<tr className="border-b bg-surface font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
									<th scope="col" className="px-4 py-3 font-medium">
										Activity
									</th>
									<th scope="col" className="px-4 py-3 font-medium">
										Skill
									</th>
									<th scope="col" className="px-4 py-3 font-medium">
										Date (Dhaka)
									</th>
									<th scope="col" className="px-4 py-3 font-medium">
										Result
									</th>
									<th scope="col" className="px-4 py-3 font-medium">
										Eligibility
									</th>
									<th scope="col" className="px-4 py-3 font-medium">
										Config
									</th>
									<th scope="col" className="px-4 py-3 text-right font-medium">
										Evidence
									</th>
								</tr>
							</thead>
							<tbody className="divide-y">
								{data.items.map((entry) => {
									const elig = getEligibilityPresentation(entry);
									return (
										<tr
											key={entry.id}
											className={cn(
												"transition-colors hover:bg-surface/70",
												entry.isSuperseded && "opacity-70",
											)}
										>
											<td className="px-4 py-3.5">
												<div className="flex flex-wrap items-center gap-2">
													<span className="font-medium text-foreground">
														{eventTypeLabels[entry.eventType]}
													</span>
													{entry.isSuperseded ? (
														<Badge
															variant="outline"
															className="h-5 px-1.5 font-mono text-[10px]"
														>
															Superseded
														</Badge>
													) : null}
													{entry.correctsEntryId ? (
														<Badge
															variant="secondary"
															className="h-5 px-1.5 font-mono text-[10px]"
														>
															Correction
														</Badge>
													) : null}
												</div>
												{entry.evidence.activityTitle ? (
													<p className="mt-0.5 max-w-xs truncate text-xs text-muted-foreground">
														{entry.evidence.activityTitle}
													</p>
												) : null}
											</td>
											<td className="px-4 py-3.5 text-xs text-muted-foreground">
												{entry.skillNodeName ?? "Track-wide"}
											</td>
											<td className="px-4 py-3.5 font-mono text-xs text-muted-foreground">
												{formatIsoTimestampInDhaka(entry.createdAt)}
											</td>
											<td className="px-4 py-3.5 font-mono text-xs font-medium text-foreground">
												{entry.eventType === "active_day"
													? "Active"
													: `${Math.round(entry.normalizedScore)} / 100`}
												{entry.pointsDelta !== 0 ? (
													<span className="ml-1.5 text-[11px] text-muted-foreground">
														({entry.pointsDelta > 0 ? "+" : ""}
														{entry.pointsDelta.toFixed(2)})
													</span>
												) : null}
											</td>
											<td className="px-4 py-3.5">
												<span
													className={cn(
														"inline-flex items-center gap-1 border px-2 py-0.5 font-mono text-[11px]",
														elig.eligible
															? "border-success/35 bg-success/5 text-success"
															: "border-warning/40 bg-warning/5 text-warning",
													)}
												>
													{elig.eligible ? (
														<ShieldCheckIcon
															className="size-3"
															aria-hidden="true"
														/>
													) : (
														<ShieldAlertIcon
															className="size-3"
															aria-hidden="true"
														/>
													)}
													{elig.label}
												</span>
											</td>
											<td className="px-4 py-3.5 font-mono text-xs text-muted-foreground">
												v{entry.configVersion}
											</td>
											<td className="px-4 py-3.5 text-right">
												<Button
													type="button"
													variant="ghost"
													size="sm"
													onClick={() => setSelectedEntry(entry)}
													className="gap-1.5 text-xs"
												>
													<EyeIcon className="size-3.5" aria-hidden="true" />
													Inspect
												</Button>
											</td>
										</tr>
									);
								})}
							</tbody>
						</table>
					</div>

					{/* Mobile Compact Activity List */}
					<ul className="divide-y border-y md:hidden">
						{data.items.map((entry) => {
							const elig = getEligibilityPresentation(entry);
							return (
								<li key={entry.id} className="flex flex-col gap-2.5 py-4">
									<div className="flex items-start justify-between gap-3">
										<div>
											<p className="text-sm font-medium text-foreground">
												{eventTypeLabels[entry.eventType]}
											</p>
											<p className="text-xs text-muted-foreground">
												{entry.skillNodeName ?? "Track-wide"} ·{" "}
												{formatIsoTimestampInDhaka(entry.createdAt)}
											</p>
										</div>
										<span className="font-mono text-sm font-semibold text-foreground">
											{entry.eventType === "active_day"
												? "Active"
												: `${Math.round(entry.normalizedScore)}%`}
										</span>
									</div>
									<div className="flex items-center justify-between gap-2">
										<span className="font-mono text-[11px] text-muted-foreground">
											{elig.label} · v{entry.configVersion}
										</span>
										<Button
											type="button"
											variant="outline"
											size="sm"
											onClick={() => setSelectedEntry(entry)}
										>
											Details
										</Button>
									</div>
								</li>
							);
						})}
					</ul>

					{/* Pagination */}
					{totalPages > 1 ? (
						<div className="flex items-center justify-between gap-3 text-xs">
							<span className="font-mono text-muted-foreground">
								Page {data.page} of {totalPages}
							</span>
							<div className="flex gap-2">
								<Button
									type="button"
									variant="outline"
									size="sm"
									disabled={data.page <= 1}
									onClick={() => setPage((p) => Math.max(1, p - 1))}
								>
									<ChevronLeftIcon data-icon="inline-start" />
									Previous
								</Button>
								<Button
									type="button"
									variant="outline"
									size="sm"
									disabled={data.page >= totalPages}
									onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
								>
									Next
									<ChevronRightIcon data-icon="inline-end" />
								</Button>
							</div>
						</div>
					) : null}
				</>
			)}

			{/* Evidence Details Drawer (Strictly Read-Only) */}
			<Sheet
				open={Boolean(selectedEntry)}
				onOpenChange={(open) => {
					if (!open) setSelectedEntry(null);
				}}
			>
				<SheetContent
					side="right"
					className="flex w-full flex-col gap-0 overflow-y-auto p-0 sm:max-w-md"
				>
					{selectedEntry ? (
						<>
							<SheetHeader className="border-b px-6 py-5">
								<SheetTitle className="text-base font-semibold">
									{eventTypeLabels[selectedEntry.eventType]}
								</SheetTitle>
								<SheetDescription className="font-mono text-xs">
									Ledger ID: {selectedEntry.id}
								</SheetDescription>
							</SheetHeader>

							<div className="flex flex-col gap-6 px-6 py-5 text-sm">
								{selectedEntry.evidence.summary ? (
									<div className="border-l-2 border-primary bg-surface px-4 py-3 text-sm/relaxed text-foreground">
										{selectedEntry.evidence.summary}
									</div>
								) : null}

								<dl className="divide-y border-y text-xs">
									<div className="flex justify-between gap-4 py-3">
										<dt className="text-muted-foreground">Normalized Result</dt>
										<dd className="font-mono font-semibold text-foreground">
											{selectedEntry.normalizedScore} / 100
										</dd>
									</div>
									<div className="flex justify-between gap-4 py-3">
										<dt className="text-muted-foreground">Score Effect</dt>
										<dd className="font-mono text-foreground">
											{selectedEntry.pointsDelta > 0 ? "+" : ""}
											{selectedEntry.pointsDelta.toFixed(3)} pts
										</dd>
									</div>
									<div className="flex justify-between gap-4 py-3">
										<dt className="text-muted-foreground">Eligibility</dt>
										<dd className="font-medium text-foreground">
											{getEligibilityPresentation(selectedEntry).label}
										</dd>
									</div>
									<div className="flex justify-between gap-4 py-3">
										<dt className="text-muted-foreground">Recorded (Dhaka)</dt>
										<dd className="font-mono text-foreground">
											{formatIsoTimestampInDhaka(selectedEntry.createdAt)}
										</dd>
									</div>
									<div className="flex justify-between gap-4 py-3">
										<dt className="text-muted-foreground">
											Scoring Configuration
										</dt>
										<dd className="font-mono text-foreground">
											{selectedEntry.configId} (v{selectedEntry.configVersion})
										</dd>
									</div>
									{selectedEntry.packId ? (
										<div className="flex justify-between gap-4 py-3">
											<dt className="text-muted-foreground">
												Role Knowledge Pack
											</dt>
											<dd className="font-mono text-foreground">
												{selectedEntry.packId} · v
												{selectedEntry.packVersion ?? "1.0.0"}
											</dd>
										</div>
									) : null}
									{selectedEntry.missionAttemptId ? (
										<div className="flex justify-between gap-4 py-3">
											<dt className="text-muted-foreground">Attempt Ref</dt>
											<dd className="font-mono text-foreground">
												{selectedEntry.missionAttemptId}
											</dd>
										</div>
									) : null}
									{selectedEntry.scorecardId ? (
										<div className="flex justify-between gap-4 py-3">
											<dt className="text-muted-foreground">Scorecard Ref</dt>
											<dd className="font-mono text-foreground">
												{selectedEntry.scorecardId}
											</dd>
										</div>
									) : null}
									{selectedEntry.correctsEntryId ? (
										<div className="flex justify-between gap-4 py-3">
											<dt className="text-muted-foreground">Corrects Entry</dt>
											<dd className="font-mono text-primary">
												{selectedEntry.correctsEntryId}
											</dd>
										</div>
									) : null}
									<div className="flex justify-between gap-4 py-3">
										<dt className="text-muted-foreground">Assistance Flags</dt>
										<dd className="font-mono text-foreground">
											{selectedEntry.evidence.usedHint ||
											selectedEntry.evidence.usedWorkedExample ||
											selectedEntry.evidence.usedReview
												? [
														selectedEntry.evidence.usedHint ? "Hint" : null,
														selectedEntry.evidence.usedWorkedExample
															? "Worked Example"
															: null,
														selectedEntry.evidence.usedReview ? "Review" : null,
													]
														.filter(Boolean)
														.join(", ")
												: "None (Independent)"}
										</dd>
									</div>
								</dl>

								{selectedEntry.isSuperseded ? (
									<p className="border border-warning/40 bg-surface px-3.5 py-2.5 text-xs text-foreground">
										This entry has been superseded by a newer auditable
										Scorecard Correction record. The original row remains
										preserved in the append-only ledger.
									</p>
								) : null}

								<p className="text-xs/relaxed text-muted-foreground">
									Score Ledger entries are immutable. Corrections are recorded
									only as separate auditable entries.
								</p>
							</div>
						</>
					) : null}
				</SheetContent>
			</Sheet>
		</div>
	);
}
