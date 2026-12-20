"use client";

import { ArrowRightIcon, CalendarCheckIcon } from "lucide-react";
import type { SprintWeekResponse } from "@/api/contracts/learner/sprint";
import FormErrorAlert from "@/components/shared/FormErrorAlert";
import { Button } from "@/components/ui/button";
import SprintPreferencesFields from "@/features/learner/sprint/components/SprintPreferencesFields";
import {
	computeWeeklyCommitment,
	formatPauseDisplayDate,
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
}

/**
 * First-visit Sprint Setup screen closely matching 01-Sprint-Setup.png.
 * Prefills saved preferences, computes weekly commitment live, and prevents
 * invalid or duplicate submissions.
 */
export default function SprintSetupView({
	sprint,
	draft,
	onDraftChange,
	onSubmit,
	isSubmitting,
	submitError,
}: SprintSetupViewProps) {
	const validation = validateScheduleDraft(draft, sprint.todayDate);
	const commitment = computeWeeklyCommitment(draft, validation);

	const handleFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		if (!validation.valid || isSubmitting) return;
		onSubmit();
	};

	return (
		<form
			noValidate
			onSubmit={handleFormSubmit}
			className="mx-auto flex w-full max-w-5xl flex-col gap-8 py-1 sm:py-2"
		>
			<header className="flex flex-col gap-2">
				<p className="inline-flex items-center gap-2 font-mono text-xs font-semibold tracking-[0.14em] text-primary uppercase">
					<span aria-hidden="true" className="size-2 shrink-0 bg-highlight" />
					<span>{sprint.careerTrackName}</span>
				</p>
				<h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-[2.25rem]">
					Let&apos;s plan your preparation
				</h1>
				<p className="text-sm/relaxed text-muted-foreground sm:text-base">
					We&apos;ll build your Sprint around your schedule and skill gaps.
				</p>
			</header>

			{submitError ? <FormErrorAlert message={submitError} /> : null}

			<div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-10">
				<div className="min-w-0">
					<SprintPreferencesFields
						draft={draft}
						validation={validation}
						todayDate={sprint.todayDate}
						variant="setup"
						idPrefix="sprint-setup"
						disabled={isSubmitting}
						onChange={onDraftChange}
					/>
				</div>

				{/* Right-side live weekly commitment summary */}
				<aside
					aria-label="Your weekly commitment"
					className="flex flex-col gap-5 border border-border bg-card p-6 lg:sticky lg:top-24"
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
							{commitment.breakdownLabel}
						</p>
						{commitment.isCustomized &&
						commitment.perDayBreakdown.length > 0 ? (
							<p className="mt-2 font-mono text-[11px] text-muted-foreground">
								{commitment.perDayBreakdown
									.map((item) => `${item.short} ${item.minutes}m`)
									.join(" · ")}
							</p>
						) : null}
					</div>

					<dl className="divide-y divide-border text-sm">
						<div className="flex items-baseline justify-between gap-4 py-3">
							<dt className="text-muted-foreground">Rest days</dt>
							<dd className="font-semibold text-foreground text-right">
								{commitment.restDayShorts.length > 0
									? commitment.restDayShorts.join(", ")
									: "None"}
							</dd>
						</div>
						<div className="flex items-baseline justify-between gap-4 py-3">
							<dt className="text-muted-foreground">Pace</dt>
							<dd className="font-semibold text-foreground text-right">
								{commitment.paceLabel}
							</dd>
						</div>
						<div className="flex items-baseline justify-between gap-4 py-3">
							<dt className="text-muted-foreground">Focus</dt>
							<dd className="font-semibold text-foreground text-right">
								{commitment.focusLabel}
							</dd>
						</div>
						{draft.preparationGoal === "upcoming_interview" &&
						draft.upcomingInterviewDate &&
						!validation.errors.interviewDate ? (
							<div className="flex items-baseline justify-between gap-4 py-3">
								<dt className="text-muted-foreground">Interview date</dt>
								<dd className="font-semibold text-foreground text-right">
									{formatPauseDisplayDate(draft.upcomingInterviewDate)}
								</dd>
							</div>
						) : null}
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
