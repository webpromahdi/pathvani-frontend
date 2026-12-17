"use client";

import { ArrowRightIcon, CheckIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type {
	PreparationPace,
	WeeklyHours,
} from "@/api/contracts/learner/enrollment";
import type { SprintWeekResponse } from "@/api/contracts/learner/sprint";
import { getErrorMessage } from "@/api/errors";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import WeeklyHoursField from "@/features/learner/onboarding/components/WeeklyHoursField";
import WeekdayToggleGroup from "@/features/learner/sprint/components/WeekdayToggleGroup";
import { useGenerateSprint } from "@/features/learner/sprint/hooks/use-sprint";
import { PACE_OPTIONS } from "@/features/learner/sprint/lib/sprint-labels";
import { cn } from "@/lib/utils";

type SprintSetupPanelProps = {
	sprint: SprintWeekResponse;
	onGenerated?: () => void;
};

/**
 * First-time Sprint confirmation panel for newly activated paid learners.
 * Pre-fills preferences from onboarding and shows diagnostic focus areas.
 */
export default function SprintSetupPanel({
	sprint,
	onGenerated,
}: SprintSetupPanelProps) {
	const generate = useGenerateSprint();
	const [studyDays, setStudyDays] = useState<number[]>(
		sprint.schedulePreferences.preferredStudyDays,
	);
	const [pace, setPace] = useState<PreparationPace>(
		sprint.schedulePreferences.preferredPace,
	);
	const [weeklyHours, setWeeklyHours] = useState<WeeklyHours>(
		sprint.schedulePreferences.weeklyHours,
	);

	const handleGenerate = () => {
		if (generate.isPending) return;
		generate.mutate(
			{
				preferredStudyDays: studyDays,
				preferredPace: pace,
				weeklyHours,
				regenerate: false,
			},
			{
				onSuccess: () => {
					toast.success("Your personalized weekly Sprint is ready.");
					onGenerated?.();
				},
				onError: (error) => {
					toast.error(getErrorMessage(error));
				},
			},
		);
	};

	return (
		<div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
			<div className="flex flex-col gap-8 lg:col-span-7">
				<section className="flex flex-col gap-3">
					<div className="flex items-baseline justify-between gap-2">
						<h2 className="text-base font-semibold text-foreground">
							1. Confirm your study days
						</h2>
						<span className="font-mono text-xs text-muted-foreground">
							{studyDays.length} day{studyDays.length === 1 ? "" : "s"} / week
						</span>
					</div>
					<WeekdayToggleGroup value={studyDays} onChange={setStudyDays} />
					<p className="text-xs text-muted-foreground">
						Unselected days are scheduled as weekly rest days (Asia/Dhaka
						Monday–Sunday calendar).
					</p>
				</section>

				<section className="flex flex-col gap-3">
					<h2 className="text-base font-semibold text-foreground">
						2. Weekly preparation time
					</h2>
					<WeeklyHoursField
						value={weeklyHours}
						onChange={(val) => setWeeklyHours(val as WeeklyHours)}
					/>
				</section>

				<section className="flex flex-col gap-3">
					<h2 className="text-base font-semibold text-foreground">
						3. Preparation pace
					</h2>
					<RadioGroup
						value={pace}
						onValueChange={(val) => setPace(val as PreparationPace)}
						className="flex flex-col gap-2.5"
					>
						{PACE_OPTIONS.map((option) => {
							const selected = pace === option.value;
							return (
								<Label
									key={option.value}
									htmlFor={`setup-pace-${option.value}`}
									className={cn(
										"flex cursor-pointer items-start gap-3 border p-4 font-normal transition-colors",
										selected
											? "border-primary bg-surface ring-1 ring-primary"
											: "border-border bg-background hover:border-primary/40",
									)}
								>
									<RadioGroupItem
										id={`setup-pace-${option.value}`}
										value={option.value}
										className="mt-0.5"
									/>
									<div>
										<p className="text-sm font-semibold text-foreground">
											{option.label}
										</p>
										<p className="mt-0.5 text-xs/relaxed text-muted-foreground">
											{option.detail}
										</p>
									</div>
								</Label>
							);
						})}
					</RadioGroup>
				</section>

				<Button
					type="button"
					size="xl"
					disabled={generate.isPending || studyDays.length === 0}
					onClick={handleGenerate}
					className="w-full sm:w-fit"
				>
					{generate.isPending
						? "Generating Weekly Sprint…"
						: "Generate My Weekly Sprint"}
					<ArrowRightIcon data-icon="inline-end" />
				</Button>
			</div>

			<aside className="flex flex-col gap-6 border bg-surface p-6 lg:col-span-5">
				<div className="flex flex-col gap-1">
					<p className="font-mono text-[11px] tracking-[0.12em] text-highlight-strong uppercase">
						Personalization inputs
					</p>
					<h2 className="text-base font-semibold text-foreground">
						Built from your Skill-Gap Report
					</h2>
					<p className="text-xs/relaxed text-muted-foreground">
						Your {sprint.careerTrackName} Sprint prioritizes weaker Skill Test
						skills while preserving mandatory Chapter Checkpoints.
					</p>
				</div>

				{sprint.personalization.priorityWeakSkills.length > 0 ? (
					<div className="flex flex-col gap-2">
						<p className="font-mono text-[11px] text-muted-foreground uppercase">
							Priority focus skills
						</p>
						<ul className="divide-y border-y text-sm">
							{sprint.personalization.priorityWeakSkills.map((skill) => (
								<li
									key={skill.skillId}
									className="flex items-center justify-between gap-3 py-2.5"
								>
									<span className="font-medium text-foreground">
										{skill.name}
									</span>
									<span className="font-mono text-xs text-muted-foreground">
										{skill.estimate !== null
											? `${skill.estimate}%`
											: "Baseline"}
									</span>
								</li>
							))}
						</ul>
					</div>
				) : null}

				{sprint.personalization.diagnosticWeakConcepts.length > 0 ? (
					<div className="flex flex-col gap-2">
						<p className="font-mono text-[11px] text-muted-foreground uppercase">
							Weak concepts for targeted review
						</p>
						<ul className="flex flex-col gap-1.5 text-xs text-foreground">
							{sprint.personalization.diagnosticWeakConcepts.map((concept) => (
								<li key={concept} className="flex items-start gap-2">
									<CheckIcon
										className="mt-0.5 size-3.5 shrink-0 text-primary"
										aria-hidden="true"
									/>
									<span>{concept}</span>
								</li>
							))}
						</ul>
					</div>
				) : null}
			</aside>
		</div>
	);
}
