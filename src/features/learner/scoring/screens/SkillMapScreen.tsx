"use client";

import {
	ArrowRightIcon,
	CompassIcon,
	ListIcon,
	NetworkIcon,
	SnowflakeIcon,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import type { SkillProficiencyStatus } from "@/api/contracts/learner/scoring";
import { getErrorMessage } from "@/api/errors";
import AppLink from "@/components/shared/AppLink";
import Eyebrow from "@/components/shared/Eyebrow";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { LEARNER_ROUTES } from "@/config/routes";
import { ExpiredPassBanner } from "@/features/learner/career-quest/components/QuestAccessGate";
import {
	freshnessStatusLabels,
	skillStatusLabels,
	skillStatusStyles,
} from "@/features/learner/career-quest/lib/quest-labels";
import SkillMapCanvas from "@/features/learner/scoring/components/SkillMapCanvas";
import SkillMapInspector from "@/features/learner/scoring/components/SkillMapInspector";
import { useSkillMap } from "@/features/learner/scoring/hooks/use-scoring";
import { useLearnerJourney } from "@/features/learner/shared/hooks/use-learner-queries";
import { cn } from "@/lib/utils";

type StatusFilter = SkillProficiencyStatus | "all";

const STATUS_FILTER_OPTIONS: Array<{ value: StatusFilter; label: string }> = [
	{ value: "all", label: "All statuses" },
	{ value: "mastered", label: "Mastered" },
	{ value: "proficient", label: "Proficient" },
	{ value: "developing", label: "Developing" },
	{ value: "needs_improvement", label: "Needs improvement" },
	{ value: "not_assessed", label: "Not assessed" },
];

export default function SkillMapScreen() {
	const searchParams = useSearchParams();
	const initialSkillParam = searchParams.get("skill");

	const journey = useLearnerJourney();
	const enrollment = journey.data?.enrollment ?? null;
	const enrollmentId = enrollment?.id ?? journey.data?.enrollmentId ?? null;
	const hasEnrollment = Boolean(enrollmentId);

	const [selectedSkillId, setSelectedSkillId] = useState<string | null>(
		initialSkillParam,
	);
	const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
	const [viewMode, setViewMode] = useState<"map" | "list">("map");

	const mapQuery = useSkillMap(
		enrollmentId,
		{ status: statusFilter },
		hasEnrollment,
	);

	if (journey.isPending || (hasEnrollment && mapQuery.isPending)) {
		return <LoadingState label="Loading Skill Map" />;
	}
	if (journey.isError || mapQuery.isError) {
		return (
			<ErrorState
				description={getErrorMessage(
					journey.isError ? journey.error : mapQuery.error,
				)}
				onRetry={() =>
					journey.isError ? journey.refetch() : mapQuery.refetch()
				}
			/>
		);
	}

	if (!enrollment || !enrollmentId) {
		return (
			<div className="mx-auto flex max-w-xl flex-col gap-5 border border-border bg-card p-6 sm:p-8">
				<div className="flex items-start gap-3">
					<CompassIcon
						className="mt-1 size-5 shrink-0 text-primary"
						aria-hidden="true"
					/>
					<div className="flex flex-col gap-1.5">
						<h1 className="text-xl font-bold tracking-tight text-foreground">
							Select a Career Track first
						</h1>
						<p className="text-sm/relaxed text-muted-foreground">
							Choose your target Career Track and complete your free Skill Test
							to populate your interactive Skill Map.
						</p>
					</div>
				</div>
				<Button asChild size="xl" className="w-full sm:w-fit">
					<AppLink href={LEARNER_ROUTES.onboardingTrack}>
						Select Career Track
						<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
					</AppLink>
				</Button>
			</div>
		);
	}

	const data = mapQuery.data;
	if (!data) return null;

	const visibleSkills = data.skills;

	// Default selection: explicit click -> query param -> first developing/weak skill -> first skill
	const activeSkill =
		visibleSkills.find((s) => s.skillNodeId === selectedSkillId) ??
		visibleSkills.find(
			(s) => s.status === "developing" || s.status === "needs_improvement",
		) ??
		visibleSkills[0] ??
		null;

	const isFree = data.accessState.accessTier === "free";
	const isExpired = data.accessState.isPassExpired;

	return (
		<div className="mx-auto flex w-full max-w-5xl flex-col gap-6 py-1 sm:py-2">
			<header className="flex flex-col gap-1.5">
				<Eyebrow className="font-semibold text-primary">
					{data.careerTrackName}
				</Eyebrow>
				<h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-[2.25rem]">
					Skill Map
				</h1>
				<p className="text-sm text-muted-foreground sm:text-base">
					Explore your mastery and find what to practice next.
				</p>
			</header>

			{isExpired ? (
				<ExpiredPassBanner
					passExpiresAt={data.accessState.passExpiresAt}
					contextNote="Your assessed Skill Map stays preserved and skill freshness decay is suspended while your pass is expired."
				/>
			) : null}

			{isFree ? (
				<div
					role="status"
					className="flex flex-col gap-3 border border-border bg-surface px-5 py-3.5 text-sm sm:flex-row sm:items-center sm:justify-between"
				>
					<p className="text-muted-foreground">
						<strong className="font-semibold text-foreground">
							Read-only Skill Map preview:
						</strong>{" "}
						Activate the 3-Month Pass to launch Career Quest missions and
						strengthen each skill.
					</p>
					<Button asChild size="sm" className="w-fit shrink-0">
						<AppLink href={LEARNER_ROUTES.subscription}>
							Unlock 3-Month Pass
						</AppLink>
					</Button>
				</div>
			) : null}

			{/* Main Two-Column Skill Map + Selected Skill Inspector */}
			<div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_22rem] xl:gap-8">
				{/* Left Panel: Your skills (Map or List) */}
				<section
					aria-labelledby="your-skills-heading"
					className="flex flex-col border border-border bg-card"
				>
					<div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
						<h2
							id="your-skills-heading"
							className="text-lg font-bold tracking-tight text-foreground"
						>
							Your skills
						</h2>

						<Select
							value={statusFilter}
							onValueChange={(value) => setStatusFilter(value as StatusFilter)}
						>
							<SelectTrigger
								aria-label="Filter skills by mastery status"
								className="h-9 w-44 bg-background text-xs font-medium"
							>
								<SelectValue placeholder="All statuses" />
							</SelectTrigger>
							<SelectContent>
								{STATUS_FILTER_OPTIONS.map((opt) => (
									<SelectItem key={opt.value} value={opt.value}>
										{opt.label}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>

					{/* Canvas or List Body */}
					{visibleSkills.length === 0 ? (
						<div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
							<p className="text-sm font-semibold text-foreground">
								{statusFilter === "all"
									? "No skills available for this Career Track yet"
									: `No skills match “${STATUS_FILTER_OPTIONS.find((o) => o.value === statusFilter)?.label ?? statusFilter}”`}
							</p>
							{statusFilter !== "all" ? (
								<>
									<p className="text-xs text-muted-foreground">
										Reset the status filter to explore your full{" "}
										{data.careerTrackName} skill hierarchy.
									</p>
									<Button
										type="button"
										variant="outline"
										size="sm"
										onClick={() => setStatusFilter("all")}
									>
										Show all statuses
									</Button>
								</>
							) : null}
						</div>
					) : viewMode === "map" ? (
						<SkillMapCanvas
							trackName={data.careerTrackName}
							skills={visibleSkills}
							selectedSkillId={activeSkill?.skillNodeId ?? ""}
							onSelectSkill={setSelectedSkillId}
						/>
					) : (
						<ul className="divide-y divide-border">
							{visibleSkills.map((skill) => {
								const isSelected =
									skill.skillNodeId === activeSkill?.skillNodeId;
								const style = skillStatusStyles[skill.status];
								const isUnassessed = skill.status === "not_assessed";
								const masteryPct = Math.round(skill.masteryScore);

								return (
									<li key={skill.skillNodeId}>
										<button
											type="button"
											aria-pressed={isSelected}
											onClick={() => setSelectedSkillId(skill.skillNodeId)}
											className={cn(
												"flex w-full flex-col gap-2.5 px-5 py-4 text-left transition-colors hover:bg-surface/70",
												isSelected &&
													"border-l-[3px] border-l-primary bg-surface",
											)}
										>
											<div className="flex flex-wrap items-center justify-between gap-2">
												<span className="text-[15px] font-semibold text-foreground">
													{skill.name}
												</span>
												<span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
													<span
														aria-hidden="true"
														className={cn(
															"size-2 rounded-full",
															style.dotClass,
														)}
													/>
													<span>{skillStatusLabels[skill.status]}</span>
												</span>
											</div>

											<div className="flex items-center gap-3">
												<Progress
													value={isUnassessed ? 0 : masteryPct}
													aria-label={`${skill.name} mastery`}
													className="h-1.5 flex-1 bg-primary/15"
												/>
												<span className="w-16 text-right font-mono text-xs text-foreground tabular-nums">
													{isUnassessed ? "—" : `${masteryPct}%`}
												</span>
											</div>

											<div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
												<span className="tabular-nums">
													{skill.completedMissionsCount}/
													{skill.totalMissionsCount} missions
												</span>
												{skill.requiredCheckpointTopicsCount > 0 ? (
													<span className="tabular-nums">
														{skill.passedCheckpointTopicsCount}/
														{skill.requiredCheckpointTopicsCount} checkpoints
													</span>
												) : null}
												{!isUnassessed ? (
													<span className="font-mono tabular-nums">
														{freshnessStatusLabels[skill.freshnessStatus]} (
														{Math.round(skill.freshnessFactor * 100)}%)
													</span>
												) : null}
											</div>
										</button>
									</li>
								);
							})}
						</ul>
					)}

					{/* Panel Footer: View toggle + subtle summary */}
					<div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-3.5">
						<button
							type="button"
							onClick={() =>
								setViewMode((prev) => (prev === "map" ? "list" : "map"))
							}
							className="inline-flex items-center gap-2 text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
						>
							{viewMode === "map" ? (
								<>
									<ListIcon className="size-4" aria-hidden="true" />
									<span>View as list</span>
								</>
							) : (
								<>
									<NetworkIcon className="size-4" aria-hidden="true" />
									<span>View as map</span>
								</>
							)}
						</button>

						<div className="flex items-center gap-3 font-mono text-xs text-muted-foreground tabular-nums">
							{data.decaySuspendedByPassExpiry ? (
								<span className="inline-flex items-center gap-1 text-primary">
									<SnowflakeIcon className="size-3.5" aria-hidden="true" />
									Decay suspended
								</span>
							) : null}
							<span>
								{data.assessedSkillsCount > 0
									? `Mastery ${Math.round(data.overallMastery)}%`
									: "Not yet assessed"}{" "}
								· {data.assessedSkillsCount}/{data.totalSkillsCount} assessed
							</span>
						</div>
					</div>
				</section>

				{/* Right Panel: Selected Skill Inspector */}
				{activeSkill ? (
					<SkillMapInspector
						enrollmentId={enrollmentId}
						skill={activeSkill}
						isFree={isFree}
						isExpired={isExpired}
					/>
				) : null}
			</div>
		</div>
	);
}
