"use client";

import {
	ArrowRightIcon,
	CheckCircle2Icon,
	FlagIcon,
	InfoIcon,
	RotateCcwIcon,
	SnowflakeIcon,
} from "lucide-react";
import { useState } from "react";
import AppLink from "@/components/shared/AppLink";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import WorkspacePageHeader from "@/components/shared/workspace/WorkspacePageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { findMissionById } from "@/data/mocks/career-quest";
import { ExpiredPassBanner } from "@/features/career-quest/components/QuestAccessGate";
import ProficiencyBadge from "@/features/diagnose/components/ProficiencyBadge";
import { useLearnerJourney } from "@/features/learner/hooks/use-learner-queries";
import SkillMapTree from "@/features/scoring/components/SkillMapTree";
import { useSkillMap } from "@/features/scoring/hooks/use-scoring";
import { formatIsoTimestampInDhaka } from "@/lib/dhaka-date";
import { LEARNER_ROUTES } from "@/lib/routes";

export default function SkillMapView() {
	const journey = useLearnerJourney();
	const hasEnrollment = Boolean(journey.data?.enrollment);
	const mapQuery = useSkillMap(hasEnrollment);
	const [selectedSkillId, setSelectedSkillId] = useState<string | null>(null);

	if (journey.isPending || (hasEnrollment && mapQuery.isPending)) {
		return <LoadingState label="Loading Skill Map" />;
	}
	if (journey.isError || mapQuery.isError) {
		return (
			<ErrorState
				onRetry={() =>
					journey.isError ? journey.refetch() : mapQuery.refetch()
				}
			/>
		);
	}

	if (!journey.data?.enrollment) {
		return (
			<div className="flex max-w-xl flex-col gap-5 py-4">
				<WorkspacePageHeader
					eyebrow="Preparation"
					title="Skill Map"
					description="Select a Career Track and complete your diagnostic to populate your interactive Skill Map."
				/>
				<Button asChild size="xl" className="w-fit">
					<AppLink href={LEARNER_ROUTES.onboardingTrack}>
						Select Career Track
						<ArrowRightIcon data-icon="inline-end" />
					</AppLink>
				</Button>
			</div>
		);
	}

	const data = mapQuery.data;
	if (!data) return null;

	const activeSkill =
		data.skills.find((s) => s.skillNodeId === selectedSkillId) ??
		data.skills[0] ??
		null;
	const isFree = data.accessState.accessTier === "free";
	const isExpired = data.accessState.isPassExpired;

	return (
		<div className="flex flex-col gap-10">
			<WorkspacePageHeader
				eyebrow={`Skill Map · ${data.careerTrackName} · Pack v${data.packVersion}`}
				title="Technical proficiency hierarchy"
				description="Reflects eligible Mastery evidence from the Scoring Engine across Skill → Topic (Chapter) → Concept. Unassessed skills are shown clearly and never treated as failed."
				actions={
					<div className="flex flex-wrap gap-2.5">
						<Button asChild variant="outline" size="lg">
							<AppLink href={LEARNER_ROUTES.readiness}>Readiness Score</AppLink>
						</Button>
						<Button asChild size="lg">
							<AppLink href={LEARNER_ROUTES.careerQuest}>
								Open Career Quest
								<ArrowRightIcon data-icon="inline-end" />
							</AppLink>
						</Button>
					</div>
				}
			/>

			{isExpired ? (
				<ExpiredPassBanner contextNote="Your assessed Skill Map stays preserved and skill freshness decay is suspended while your pass is expired." />
			) : null}

			{/* Compact Mastery & Checkpoint summary line (no card grid) */}
			<div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-y bg-surface px-5 py-3.5 text-xs">
				<div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
					<span>
						<span className="text-muted-foreground">Weighted Mastery: </span>
						<strong className="font-mono font-semibold text-foreground">
							{data.assessedSkillsCount > 0
								? `${Math.round(data.overallMastery)} / 100`
								: "Not yet assessed"}
						</strong>
					</span>
					<span>
						<span className="text-muted-foreground">Skills assessed: </span>
						<strong className="font-mono font-semibold text-foreground">
							{data.assessedSkillsCount}/{data.totalSkillsCount}
						</strong>
					</span>
					<span>
						<span className="text-muted-foreground">
							Required checkpoints:{" "}
						</span>
						<strong className="font-mono font-semibold text-foreground">
							{data.requiredCheckpointsPassed}/{data.requiredCheckpointsTotal}{" "}
							passed
						</strong>
					</span>
				</div>
				{data.decaySuspendedByPassExpiry ? (
					<span className="inline-flex items-center gap-1 font-mono text-primary">
						<SnowflakeIcon className="size-3.5" aria-hidden="true" />
						Freshness decay suspended
					</span>
				) : (
					<span className="font-mono text-muted-foreground">
						Best 3 of last 5 eligible assessments
					</span>
				)}
			</div>

			{/* Central visual: Skill Hierarchy (left) + Selected Skill Inspector (right) */}
			<div className="grid gap-10 lg:grid-cols-12 lg:items-start">
				<section
					aria-label="Interactive Skill Hierarchy"
					className="lg:col-span-7"
				>
					<SkillMapTree
						trackName={data.careerTrackName}
						skills={data.skills}
						selectedSkillId={activeSkill?.skillNodeId ?? ""}
						onSelectSkill={setSelectedSkillId}
					/>
				</section>

				{activeSkill ? (
					<aside
						aria-labelledby="inspector-title"
						className="flex flex-col gap-6 border bg-surface p-6 lg:sticky lg:top-24 lg:col-span-5"
					>
						<div className="flex flex-col gap-2 border-b pb-5">
							<div className="flex flex-wrap items-center justify-between gap-2">
								<span className="font-mono text-[11px] tracking-[0.12em] text-muted-foreground uppercase">
									Selected skill · Weight {activeSkill.weight}%
								</span>
								<ProficiencyBadge level={activeSkill.status} />
							</div>
							<h2
								id="inspector-title"
								className="text-xl font-semibold text-foreground"
							>
								{activeSkill.name}
							</h2>
							{activeSkill.assessmentsCount === 0 ? (
								<p className="text-sm/relaxed text-muted-foreground">
									This skill has not been assessed yet. Unassessed skills are
									not failures — complete an independent mission or checkpoint
									to record Mastery evidence.
								</p>
							) : (
								<dl className="mt-2 grid grid-cols-2 gap-4 text-xs">
									<div>
										<dt className="text-muted-foreground">Effective Mastery</dt>
										<dd className="mt-0.5 font-mono text-lg font-semibold text-foreground">
											{activeSkill.masteryScore} / 100
										</dd>
									</div>
									<div>
										<dt className="text-muted-foreground">Skill Freshness</dt>
										<dd className="mt-0.5 font-mono text-lg font-semibold text-foreground">
											{Math.round(activeSkill.freshnessFactor * 100)}%
										</dd>
									</div>
									<div>
										<dt className="text-muted-foreground">
											Eligible Assessments
										</dt>
										<dd className="mt-0.5 font-mono text-foreground">
											{activeSkill.assessmentsCount} recorded
											{activeSkill.windowScoresUsed.length > 0
												? ` (${activeSkill.windowScoresUsed.map((n) => Math.round(n)).join(", ")})`
												: ""}
										</dd>
									</div>
									<div>
										<dt className="text-muted-foreground">Last Practiced</dt>
										<dd className="mt-0.5 font-mono text-foreground">
											{activeSkill.lastPracticedAt
												? formatIsoTimestampInDhaka(activeSkill.lastPracticedAt)
												: "—"}
										</dd>
									</div>
								</dl>
							)}
						</div>

						{/* Chapters & Concepts */}
						<div className="flex flex-col gap-3">
							<h3 className="font-mono text-xs font-medium tracking-[0.12em] text-muted-foreground uppercase">
								Chapters &amp; Concepts
							</h3>
							<ul className="divide-y border-y bg-background">
								{activeSkill.topics.map((topic) => (
									<li
										key={topic.chapterId}
										className="flex flex-col gap-2 p-3.5"
									>
										<div className="flex items-center justify-between gap-2">
											<AppLink
												href={LEARNER_ROUTES.careerQuestChapter(
													topic.chapterId,
												)}
												className="text-sm font-medium text-foreground underline-offset-4 hover:text-primary hover:underline"
											>
												{topic.name}
											</AppLink>
											{topic.isCheckpointRequired ? (
												<Badge
													variant={
														topic.checkpointPassed ? "secondary" : "outline"
													}
													className="gap-1 font-mono text-[10px]"
												>
													{topic.checkpointPassed ? (
														<CheckCircle2Icon
															className="size-3 text-success"
															aria-hidden="true"
														/>
													) : (
														<FlagIcon className="size-3" aria-hidden="true" />
													)}
													{topic.checkpointPassed
														? "Checkpoint passed"
														: "Checkpoint pending"}
												</Badge>
											) : null}
										</div>
										<div className="flex flex-wrap gap-1.5">
											{topic.concepts.map((concept) => (
												<span
													key={concept.conceptId}
													className="border bg-surface px-2 py-0.5 text-[11px] text-muted-foreground"
												>
													{concept.name}
												</span>
											))}
										</div>
									</li>
								))}
							</ul>
						</div>

						{/* Weak concepts & Targeted Reviews */}
						{activeSkill.dueReviews.length > 0 ? (
							<div className="flex flex-col gap-2">
								<h3 className="font-mono text-xs font-medium tracking-[0.12em] text-highlight-strong uppercase">
									Targeted Review Recommended
								</h3>
								<ul className="divide-y border-y bg-background">
									{activeSkill.dueReviews.map((rev) => (
										<li
											key={rev.id}
											className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
										>
											<span className="font-medium text-foreground">
												{rev.conceptName}
											</span>
											{!isFree ? (
												<AppLink
													href={`${LEARNER_ROUTES.careerQuestMission(rev.missionId)}?reviewId=${encodeURIComponent(rev.id)}`}
													className="inline-flex shrink-0 items-center gap-1 font-medium text-primary underline-offset-4 hover:underline"
												>
													<RotateCcwIcon
														className="size-3"
														aria-hidden="true"
													/>
													Review
												</AppLink>
											) : null}
										</li>
									))}
								</ul>
							</div>
						) : null}

						{/* Recommended Quest Missions */}
						<div className="flex flex-col gap-2.5">
							<h3 className="font-mono text-xs font-medium tracking-[0.12em] text-muted-foreground uppercase">
								Recommended Actions
							</h3>
							{isFree ? (
								<div className="border bg-background p-3.5 text-xs/relaxed text-muted-foreground">
									Activate the 3-Month Pass to start Career Quest missions and
									strengthen this skill.
									<Button asChild size="sm" className="mt-2.5 block w-fit">
										<AppLink href={LEARNER_ROUTES.checkout}>
											Select 3-Month Pass
										</AppLink>
									</Button>
								</div>
							) : activeSkill.recommendedMissionIds.length > 0 ? (
								<ul className="flex flex-col gap-2">
									{activeSkill.recommendedMissionIds.map((mId) => {
										const m = findMissionById(mId);
										if (!m) return null;
										return (
											<li
												key={m.id}
												className="flex items-center justify-between gap-3 border bg-background px-3.5 py-2.5 text-xs"
											>
												<span className="truncate font-medium text-foreground">
													{m.title}
												</span>
												<AppLink
													href={LEARNER_ROUTES.careerQuestMission(m.id)}
													className="shrink-0 font-medium text-primary underline-offset-4 hover:underline"
												>
													{isExpired ? "Inspect" : "Open"}
												</AppLink>
											</li>
										);
									})}
								</ul>
							) : (
								<Button asChild variant="outline" size="sm" className="w-fit">
									<AppLink
										href={LEARNER_ROUTES.careerQuestSkill(
											activeSkill.skillNodeId,
										)}
									>
										Browse all missions in {activeSkill.name}
									</AppLink>
								</Button>
							)}
						</div>

						<p className="flex items-start gap-2 border-t pt-4 text-[11px]/relaxed text-muted-foreground">
							<InfoIcon
								className="mt-0.5 size-3.5 shrink-0 text-primary"
								aria-hidden="true"
							/>
							Mastery reflects only eligible independent assessments
							(Diagnostic, Quest Missions, Checkpoints, Daily Quests, and Mentor
							Scorecards), never mission completion percentage.
						</p>
					</aside>
				) : null}
			</div>
		</div>
	);
}
