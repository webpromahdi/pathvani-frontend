"use client";

import { useSearchParams } from "next/navigation";
import { Fragment, useMemo, useState } from "react";
import Eyebrow from "@/components/shared/Eyebrow";
import { Button } from "@/components/ui/button";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import RecommendedNextCard from "@/features/learner/skill-progress/components/RecommendedNextCard";
import SkillMasteryAccordion from "@/features/learner/skill-progress/components/SkillMasteryAccordion";
import { SKILL_PROGRESS_DUMMY_DATA } from "@/features/learner/skill-progress/data/skill-progress.dummy";
import {
	getSkillProgressSummary,
	SKILL_FILTER_OPTIONS,
} from "@/features/learner/skill-progress/lib/skill-progress-meta";
import type {
	SkillProgressData,
	SkillProgressFilterValue,
} from "@/features/learner/skill-progress/types";

interface SkillProgressScreenProps {
	data?: SkillProgressData;
}

export default function SkillProgressScreen({
	data = SKILL_PROGRESS_DUMMY_DATA,
}: SkillProgressScreenProps) {
	const searchParams = useSearchParams();
	const requestedSkillId = searchParams.get("skill");

	const [statusFilter, setStatusFilter] =
		useState<SkillProgressFilterValue>("all");

	const [expandedIds, setExpandedIds] = useState<string[]>(() => {
		if (
			requestedSkillId &&
			data.skills.some((skill) => skill.id === requestedSkillId)
		) {
			return [requestedSkillId];
		}
		const firstSkill = data.skills[0];
		return firstSkill ? [firstSkill.id] : [];
	});

	const summary = useMemo(
		() => getSkillProgressSummary(data.skills),
		[data.skills],
	);

	const filteredSkills = useMemo(() => {
		if (statusFilter === "all") return data.skills;
		return data.skills.filter((skill) => skill.status === statusFilter);
	}, [data.skills, statusFilter]);

	const activeFilterLabel =
		SKILL_FILTER_OPTIONS.find((opt) => opt.value === statusFilter)?.label ??
		statusFilter;

	const handleFilterChange = (nextValue: string) => {
		const nextFilter = nextValue as SkillProgressFilterValue;
		setStatusFilter(nextFilter);

		const matching =
			nextFilter === "all"
				? data.skills
				: data.skills.filter((skill) => skill.status === nextFilter);

		if (matching.length === 0) return;

		setExpandedIds((current) => {
			const hasVisibleExpanded = matching.some((skill) =>
				current.includes(skill.id),
			);
			return hasVisibleExpanded ? current : [matching[0].id];
		});
	};

	return (
		<div className="mx-auto flex w-full max-w-5xl flex-col gap-7 py-1 sm:py-2">
			<header className="flex flex-col gap-1.5">
				<Eyebrow className="font-semibold text-primary">
					{data.careerTrackName}
				</Eyebrow>
				<h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-[2.25rem]">
					My Skill Progress
				</h1>
				<p className="flex flex-wrap items-center gap-y-1 text-sm text-muted-foreground">
					{summary.segments.map((segment, index) => (
						<Fragment key={segment}>
							{index > 0 ? (
								<span
									aria-hidden="true"
									className="mx-2 text-muted-foreground/60"
								>
									&bull;
								</span>
							) : null}
							<span>{segment}</span>
						</Fragment>
					))}
				</p>
			</header>

			{data.recommendedNext ? (
				<RecommendedNextCard recommendation={data.recommendedNext} />
			) : null}

			<section
				aria-labelledby="skill-mastery-heading"
				className="flex flex-col gap-4"
			>
				<div className="flex flex-wrap items-center justify-between gap-3">
					<h2
						id="skill-mastery-heading"
						className="text-xl font-bold tracking-tight text-foreground"
					>
						Skill mastery
					</h2>

					<Select value={statusFilter} onValueChange={handleFilterChange}>
						<SelectTrigger
							aria-label="Filter skills by mastery status"
							className="h-9 w-44 bg-card text-sm font-medium"
						>
							<SelectValue placeholder="All statuses" />
						</SelectTrigger>
						<SelectContent align="end">
							{SKILL_FILTER_OPTIONS.map((option) => (
								<SelectItem key={option.value} value={option.value}>
									{option.label}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>

				{filteredSkills.length === 0 ? (
					<div
						role="status"
						className="flex flex-col items-center gap-3 border border-border bg-card px-6 py-12 text-center"
					>
						<p className="text-sm font-semibold text-foreground">
							No skills match &ldquo;{activeFilterLabel}&rdquo;
						</p>
						<p className="text-xs text-muted-foreground">
							Clear the status filter to view all {data.skills.length} skills in{" "}
							{data.careerTrackName}.
						</p>
						<Button
							type="button"
							variant="outline"
							size="sm"
							onClick={() => handleFilterChange("all")}
						>
							Show all statuses
						</Button>
					</div>
				) : (
					<SkillMasteryAccordion
						skills={filteredSkills}
						expandedIds={expandedIds}
						onExpandedChange={setExpandedIds}
					/>
				)}
			</section>
		</div>
	);
}
