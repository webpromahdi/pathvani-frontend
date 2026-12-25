"use client";

import {
	ArrowRightIcon,
	ArrowUpRightIcon,
	CalendarCheckIcon,
} from "lucide-react";
import type { DiagnosticPrioritiesView } from "@/api/contracts/learner/diagnostic";
import type { SprintWeekResponse } from "@/api/contracts/learner/sprint";
import AppLink from "@/components/shared/AppLink";
import FormErrorAlert from "@/components/shared/FormErrorAlert";
import { Button } from "@/components/ui/button";
import { LEARNER_ROUTES } from "@/config/routes";
import SprintPreferencesFields from "@/features/learner/sprint/components/SprintPreferencesFields";
import WeeklyCommitmentChart from "@/features/learner/sprint/components/WeeklyCommitmentChart";
import {
	computeWeeklyCommitment,
	type SprintScheduleDraft,
	validateScheduleDraft,
} from "@/features/learner/sprint/lib/sprint-schedule";

interface SprintSetupViewProps {
	sprint: SprintWeekResponse;
	draft: SprintScheduleDraft;
	onDraftChange: (next: SprintScheduleDraft) => void;
	onSubmit: () => void;
	isSubmitting: boolean;
	submitError: string | null;
	priorities?: DiagnosticPrioritiesView | null;
	isPrioritiesLoading?: boolean;
}

/**
 * First-visit Sprint Setup screen.
 * Prefills saved preferences, updates the live Weekly Commitment summary and
 * dynamic 7-day bar chart immediately, shows real Skill Test preparation
 * priorities (with foundational fallback when assessment evidence is limited),
 * and prevents invalid or duplicate submissions.
 */
export default function SprintSetupView({
	sprint,
	draft,
	onDraftChange,
	onSubmit,
	isSubmitting,
	submitError,
	priorities = null,
	isPrioritiesLoading = false,
}: SprintSetupViewProps) {
	const validation = validateScheduleDraft(draft, sprint.todayDate);
	const commitment = computeWeeklyCommitment(draft, validation);

	const rankedPriorities = (priorities?.priorities ?? []).slice(0, 4);
	const fallbackDiagnosticPriorities =
		rankedPriorities.length === 0
			? sprint.personalization.diagnosticPriorities.slice(0, 4)
			: [];
	const unassessedCoreAreas = (priorities?.unassessedAreas ?? []).slice(0, 3);
	const emptyReason = priorities?.emptyReason ?? null;

	const handleFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		if (!validation.valid || isSubmitting) return;
		onSubmit();
	};

	return (
		<form
			noValidate
			onSubmit={handleFormSubmit}
			className="mx-auto flex w-full max-w-5xl flex-col gap-7 py-1 sm:py-2"
		>
			<header className="flex flex-col gap-2">
				<p className="inline-flex items-center gap-2 font-mono text-xs font-semibold tracking-[0.14em] text-primary uppercase">
					<span aria-hidden="true" className="size-2 shrink-0 bg-highlight" />
					<span>{sprint.careerTrackName}</span>
				</p>
				<h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-[2.25rem]">
					Build your weekly Sprint
				</h1>
				<p className="text-sm/relaxed text-muted-foreground sm:text-base">
					Choose when to study and what to focus on. We&apos;ll use your Skill
					Test results to plan your week.
				</p>
			</header>

			{submitError ? <FormErrorAlert message={submitError} /> : null}

			<div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-10 xl:grid-cols-[minmax(0,1fr)_23rem]">
				{/* Left column: preferences + real Skill Test preparation priorities */}
				<div className="flex min-w-0 flex-col gap-8">
					<SprintPreferencesFields
						draft={draft}
						validation={validation}
						todayDate={sprint.todayDate}
						variant="setup"
						idPrefix="sprint-setup"
						disabled={isSubmitting}
						onChange={onDraftChange}
					/>

					{/* Personalized Preparation Priorities from real Skill Test results */}
					<section
						aria-labelledby="sprint-setup-priorities-heading"
						className="flex flex-col gap-2.5 border-t border-border pt-6"
					>
						<div className="flex flex-wrap items-baseline justify-between gap-2">
							<h2
								id="sprint-setup-priorities-heading"
								className="text-base font-bold tracking-tight text-foreground"
							>
								Your preparation priorities
							</h2>
							<AppLink
								href={LEARNER_ROUTES.report}
								className="inline-flex items-center gap-1 text-xs font-semibold text-primary transition-colors hover:underline hover:underline-offset-4 sm:text-[13px]"
							>
								<span>View Skill Test Results</span>
								<ArrowUpRightIcon className="size-3.5" aria-hidden="true" />
							</AppLink>
						</div>

						{isPrioritiesLoading ? (
							<div
								role="status"
								aria-live="polite"
								className="flex flex-col gap-2 py-1"
							>
								<span className="sr-only">
									Loading your Skill Test priorities
								</span>
								<div className="h-4 w-56 animate-pulse bg-muted" />
								<div className="h-4 w-44 animate-pulse bg-muted" />
							</div>
						) : rankedPriorities.length > 0 ? (
							<>
								<p className="text-sm text-muted-foreground">
									Based on your Skill Test, we&apos;ll start with:
								</p>
								<ul className="mt-0.5 flex flex-col gap-2">
									{rankedPriorities.map((item) => (
										<li
											key={item.id}
											className="flex items-start gap-2.5 text-sm font-medium text-foreground"
										>
											<span
												aria-hidden="true"
												className="mt-1.5 size-1.5 shrink-0 bg-highlight"
											/>
											<span>{item.title}</span>
										</li>
									))}
								</ul>
							</>
						) : fallbackDiagnosticPriorities.length > 0 ? (
							<>
								<p className="text-sm text-muted-foreground">
									Based on your Skill Test, we&apos;ll start with:
								</p>
								<ul className="mt-0.5 flex flex-col gap-2">
									{fallbackDiagnosticPriorities.map((title) => (
										<li
											key={title}
											className="flex items-start gap-2.5 text-sm font-medium text-foreground"
										>
											<span
												aria-hidden="true"
												className="mt-1.5 size-1.5 shrink-0 bg-highlight"
											/>
											<span>{title}</span>
										</li>
									))}
								</ul>
							</>
						) : emptyReason === "no_priority_gaps" ? (
							<div className="flex flex-col gap-2">
								<p className="text-sm/relaxed text-muted-foreground">
									Your Skill Test answers showed solid fundamentals. We&apos;ll
									build on your strengths with advanced {sprint.careerTrackName}{" "}
									practice
									{unassessedCoreAreas.length > 0
										? " and foundational coverage of areas not yet tested:"
										: "."}
								</p>
								{unassessedCoreAreas.length > 0 ? (
									<ul className="flex flex-col gap-2">
										{unassessedCoreAreas.map((area) => (
											<li
												key={area.areaId}
												className="flex items-start gap-2.5 text-sm font-medium text-foreground"
											>
												<span
													aria-hidden="true"
													className="mt-1.5 size-1.5 shrink-0 bg-highlight"
												/>
												<span>{area.areaTitle}</span>
											</li>
										))}
									</ul>
								) : null}
							</div>
						) : (
							<div className="flex flex-col gap-2">
								<p className="text-sm/relaxed text-muted-foreground">
									Your Skill Test has limited assessment evidence, so we&apos;ll
									start with foundational {sprint.careerTrackName} preparation
									to build your baseline:
								</p>
								{unassessedCoreAreas.length > 0 ? (
									<ul className="flex flex-col gap-2">
										{unassessedCoreAreas.map((area) => (
											<li
												key={area.areaId}
												className="flex items-start gap-2.5 text-sm font-medium text-foreground"
											>
												<span
													aria-hidden="true"
													className="mt-1.5 size-1.5 shrink-0 bg-highlight"
												/>
												<span>{area.areaTitle}</span>
											</li>
										))}
									</ul>
								) : (
									<p className="flex items-start gap-2.5 text-sm font-medium text-foreground">
										<span
											aria-hidden="true"
											className="mt-1.5 size-1.5 shrink-0 bg-highlight"
										/>
										<span>
											Core {sprint.careerTrackName} fundamentals and guided
											practice
										</span>
									</p>
								)}
							</div>
						)}
					</section>
				</div>

				{/* Right-side live weekly commitment summary (sticky on desktop, stacked cleanly on mobile) */}
				<aside
					aria-label="Your weekly commitment"
					className="flex flex-col gap-5 border border-border bg-card p-5 sm:p-6 lg:sticky lg:top-24"
				>
					<div className="flex items-center gap-2.5">
						<CalendarCheckIcon
							className="size-5 shrink-0 text-primary"
							aria-hidden="true"
						/>
						<h2 className="text-lg font-bold tracking-tight text-foreground">
							Your weekly commitment
						</h2>
					</div>

					<div className="bg-surface px-4 py-4 dark:bg-surface-strong/70">
						<p className="flex flex-wrap items-baseline gap-2">
							<span className="text-3xl font-bold tracking-tight text-foreground tabular-nums">
								{commitment.formattedTotal}
							</span>
							<span className="text-sm text-muted-foreground">per week</span>
						</p>
						<p className="mt-1 text-sm text-muted-foreground">
							{commitment.studyRestSummaryLabel}
						</p>
					</div>

					<WeeklyCommitmentChart
						days={commitment.weeklyBarDays}
						maxDayMinutes={commitment.maxDayMinutes}
					/>

					<dl className="divide-y divide-border border-t border-border text-sm">
						<div className="flex items-baseline justify-between gap-4 py-3">
							<dt className="text-muted-foreground">Rest days</dt>
							<dd className="text-right font-semibold text-foreground">
								{commitment.restDayShorts.length > 0
									? commitment.restDayShorts.join(", ")
									: "None"}
							</dd>
						</div>
						<div className="flex items-baseline justify-between gap-4 py-3">
							<dt className="text-muted-foreground">Pace</dt>
							<dd className="text-right font-semibold text-foreground">
								{commitment.paceLabel}
							</dd>
						</div>
						<div className="flex items-baseline justify-between gap-4 py-3">
							<dt className="text-muted-foreground">Focus</dt>
							<dd className="text-right font-semibold text-foreground">
								{commitment.focusLabel}
							</dd>
						</div>
					</dl>

					<div className="flex flex-col gap-3">
						<Button
							type="submit"
							size="xl"
							disabled={!validation.valid || isSubmitting}
							className="h-12 w-full text-[15px] font-semibold"
						>
							{isSubmitting ? "Generating Sprint…" : "Generate My Sprint"}
							<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
						</Button>
						<p className="text-center text-xs text-muted-foreground">
							You can change this schedule later.
						</p>
					</div>
				</aside>
			</div>
		</form>
	);
}
