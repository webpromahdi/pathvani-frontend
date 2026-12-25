"use client";

import {
	CheckIcon,
	ChevronDownIcon,
	ChevronUpIcon,
	RotateCcwIcon,
} from "lucide-react";
import { useState } from "react";
import type {
	PreparationPace,
	SprintPreparationGoal,
} from "@/api/contracts/learner/enrollment";
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import {
	DAILY_MINUTE_PRESETS,
	ISO_WEEKDAY_ITEMS,
	MAX_DAILY_MINUTES,
	MIN_DAILY_MINUTES,
	normalizeSetupPreparationGoal,
	SPRINT_GOAL_OPTIONS,
	SPRINT_PACE_OPTIONS,
	type SprintDraftValidation,
	type SprintScheduleDraft,
} from "@/features/learner/sprint/lib/sprint-schedule";
import { cn } from "@/lib/utils";

interface SprintPreferencesFieldsProps {
	draft: SprintScheduleDraft;
	validation: SprintDraftValidation;
	todayDate: string;
	variant: "setup" | "dialog";
	idPrefix: string;
	disabled?: boolean;
	onChange: (next: SprintScheduleDraft) => void;
}

/**
 * Shared preference controls reused by both Sprint Setup and Edit Schedule dialog
 * so validation, pace intensity options, and focus goal selections stay consistent.
 */
export default function SprintPreferencesFields({
	draft,
	validation,
	variant,
	idPrefix,
	disabled = false,
	onChange,
}: SprintPreferencesFieldsProps) {
	const hasAnyOverride = draft.preferredStudyDays.some(
		(day) => (draft.dayOverrideInputs[day] ?? "").trim() !== "",
	);
	const [customizeOpen, setCustomizeOpen] = useState(hasAnyOverride);

	const normalizedGoal = normalizeSetupPreparationGoal(draft.preparationGoal);

	const toggleDay = (isoDay: number) => {
		if (disabled) return;
		const exists = draft.preferredStudyDays.includes(isoDay);
		const nextDays = exists
			? draft.preferredStudyDays.filter((d) => d !== isoDay)
			: [...draft.preferredStudyDays, isoDay].sort((a, b) => a - b);
		onChange({
			...draft,
			preferredStudyDays: nextDays,
		});
	};

	const selectPresetDuration = (minutes: number) => {
		if (disabled) return;
		onChange({
			...draft,
			dailyMinutes: minutes,
			isCustomDailyMinutes: false,
			customDailyMinutesText: "",
		});
	};

	const selectCustomDuration = () => {
		if (disabled) return;
		onChange({
			...draft,
			isCustomDailyMinutes: true,
			customDailyMinutesText:
				draft.customDailyMinutesText || String(draft.dailyMinutes),
		});
	};

	const handleCustomDurationText = (raw: string) => {
		const cleaned = raw.replace(/[^\d]/g, "");
		const parsed = Number.parseInt(cleaned, 10);
		onChange({
			...draft,
			isCustomDailyMinutes: true,
			customDailyMinutesText: cleaned,
			dailyMinutes:
				Number.isSafeInteger(parsed) &&
				parsed >= MIN_DAILY_MINUTES &&
				parsed <= MAX_DAILY_MINUTES
					? parsed
					: draft.dailyMinutes,
		});
	};

	const handleDayOverrideChange = (isoDay: number, raw: string) => {
		const cleaned = raw.replace(/[^\d]/g, "");
		onChange({
			...draft,
			dayOverrideInputs: {
				...draft.dayOverrideInputs,
				[isoDay]: cleaned,
			},
		});
	};

	const clearAllOverrides = () => {
		onChange({
			...draft,
			dayOverrideInputs: {},
		});
	};

	const handlePaceChange = (pace: PreparationPace) => {
		if (disabled) return;
		onChange({ ...draft, preferredPace: pace });
	};

	const handleGoalChange = (goal: SprintPreparationGoal) => {
		if (disabled) return;
		onChange({
			...draft,
			preparationGoal: goal,
			upcomingInterviewDate:
				goal === "upcoming_interview" ? draft.upcomingInterviewDate : "",
		});
	};

	const durationSelectValue = draft.isCustomDailyMinutes
		? "custom"
		: String(draft.dailyMinutes);

	const sectionSpacing = variant === "setup" ? "gap-7" : "gap-5";
	const headingClass =
		variant === "setup"
			? "text-base font-bold tracking-tight text-foreground"
			: "text-sm font-semibold text-foreground";

	return (
		<div className={cn("flex flex-col", sectionSpacing)}>
			{/* A. STUDY DAYS WITH CHECKMARK INDICATORS */}
			<fieldset className="m-0 flex flex-col gap-2.5 border-0 p-0">
				<legend className={headingClass}>
					{variant === "setup"
						? "Which days can you study?"
						: "Preparation days"}
				</legend>
				<div className="grid grid-cols-7 gap-1.5 sm:gap-2">
					{ISO_WEEKDAY_ITEMS.map((day) => {
						const selected = draft.preferredStudyDays.includes(day.value);
						return (
							<button
								key={day.value}
								type="button"
								disabled={disabled}
								aria-pressed={selected}
								aria-label={`${day.full}${selected ? ", study day" : ", rest day"}`}
								onClick={() => toggleDay(day.value)}
								className={cn(
									"relative flex min-h-11 flex-col items-center justify-center gap-0.5 border px-1 py-1.5 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 sm:flex-row sm:gap-1.5 sm:px-2 sm:text-sm",
									selected
										? "border-primary bg-primary font-semibold text-primary-foreground"
										: "border-border bg-card text-foreground hover:border-primary/50 hover:bg-surface",
								)}
							>
								{selected ? (
									<CheckIcon
										className="size-3 shrink-0 sm:size-3.5"
										strokeWidth={2.5}
										aria-hidden="true"
									/>
								) : null}
								<span>{day.short}</span>
							</button>
						);
					})}
				</div>
				{validation.errors.days ? (
					<FieldError className="text-xs">{validation.errors.days}</FieldError>
				) : variant === "setup" ? (
					<p className="text-xs text-muted-foreground">
						Unselected days are rest days.
					</p>
				) : null}
			</fieldset>

			{/* B. DAILY PREPARATION TIME */}
			<div className="flex flex-col gap-3">
				<div className="flex items-center justify-between gap-2">
					<Label htmlFor={`${idPrefix}-daily-time`} className={headingClass}>
						{variant === "setup"
							? "How much time can you study each day?"
							: "Time per day"}
					</Label>
				</div>

				{variant === "setup" ? (
					<fieldset className="m-0 grid grid-cols-3 border border-border bg-card p-0 sm:grid-cols-6">
						<legend className="sr-only">Daily preparation time</legend>
						{DAILY_MINUTE_PRESETS.map((minutes) => {
							const selected =
								!draft.isCustomDailyMinutes && draft.dailyMinutes === minutes;
							return (
								<button
									key={minutes}
									type="button"
									aria-pressed={selected}
									disabled={disabled}
									onClick={() => selectPresetDuration(minutes)}
									className={cn(
										"min-h-11 border-r border-b border-border px-2 text-xs font-medium transition-colors outline-none focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 sm:border-b-0 sm:last:border-r-0 sm:text-sm",
										selected
											? "border-primary bg-secondary font-semibold text-primary ring-1 ring-inset ring-primary"
											: "bg-card text-foreground hover:bg-surface",
									)}
								>
									{minutes} min
								</button>
							);
						})}
						<button
							type="button"
							aria-pressed={draft.isCustomDailyMinutes}
							disabled={disabled}
							onClick={selectCustomDuration}
							className={cn(
								"min-h-11 border-b border-border px-2 text-xs font-medium transition-colors outline-none focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 sm:border-b-0 sm:text-sm",
								draft.isCustomDailyMinutes
									? "border-primary bg-secondary font-semibold text-primary ring-1 ring-inset ring-primary"
									: "bg-card text-foreground hover:bg-surface",
							)}
						>
							Custom
						</button>
					</fieldset>
				) : (
					<Select
						value={durationSelectValue}
						disabled={disabled}
						onValueChange={(value) => {
							if (value === "custom") {
								selectCustomDuration();
							} else {
								selectPresetDuration(Number(value));
							}
						}}
					>
						<SelectTrigger
							id={`${idPrefix}-daily-time`}
							className="h-11 w-full bg-card text-sm"
						>
							<SelectValue placeholder="Select time per day" />
						</SelectTrigger>
						<SelectContent>
							{DAILY_MINUTE_PRESETS.map((minutes) => (
								<SelectItem
									key={minutes}
									value={String(minutes)}
									className="text-sm"
								>
									{minutes} min
								</SelectItem>
							))}
							<SelectItem value="custom" className="text-sm">
								Custom
							</SelectItem>
						</SelectContent>
					</Select>
				)}

				{draft.isCustomDailyMinutes ? (
					<div className="flex flex-col gap-1.5">
						<div className="flex flex-wrap items-center gap-2.5">
							<Label
								htmlFor={`${idPrefix}-custom-minutes`}
								className="text-xs font-medium text-muted-foreground"
							>
								Custom minutes per day
							</Label>
							<Input
								id={`${idPrefix}-custom-minutes`}
								type="text"
								inputMode="numeric"
								disabled={disabled}
								value={draft.customDailyMinutesText}
								placeholder={String(draft.dailyMinutes)}
								aria-invalid={validation.errors.dailyMinutes ? true : undefined}
								aria-describedby={
									validation.errors.dailyMinutes
										? `${idPrefix}-custom-minutes-err`
										: undefined
								}
								onChange={(e) => handleCustomDurationText(e.target.value)}
								className="h-9 w-28 bg-card font-mono text-sm"
							/>
							<span className="text-xs text-muted-foreground">
								min ({MIN_DAILY_MINUTES}–{MAX_DAILY_MINUTES})
							</span>
						</div>
						{validation.errors.dailyMinutes ? (
							<FieldError
								id={`${idPrefix}-custom-minutes-err`}
								className="text-xs"
							>
								{validation.errors.dailyMinutes}
							</FieldError>
						) : null}
					</div>
				) : validation.errors.dailyMinutes ? (
					<FieldError className="text-xs">
						{validation.errors.dailyMinutes}
					</FieldError>
				) : null}

				{/* Expandable per-day override editor */}
				<Collapsible open={customizeOpen} onOpenChange={setCustomizeOpen}>
					<div className="flex flex-wrap items-center justify-between gap-2">
						<CollapsibleTrigger
							type="button"
							disabled={disabled || draft.preferredStudyDays.length === 0}
							className="inline-flex items-center gap-1.5 text-xs font-medium text-primary transition-colors hover:underline focus-visible:outline-2 disabled:opacity-50 sm:text-[13px]"
						>
							<span>Customize time by day</span>
							{customizeOpen ? (
								<ChevronUpIcon className="size-3.5" aria-hidden="true" />
							) : (
								<ChevronDownIcon className="size-3.5" aria-hidden="true" />
							)}
						</CollapsibleTrigger>

						{customizeOpen && hasAnyOverride ? (
							<button
								type="button"
								disabled={disabled}
								onClick={clearAllOverrides}
								className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
							>
								<RotateCcwIcon className="size-3" aria-hidden="true" />
								Reset to {validation.resolvedDailyMinutes} min
							</button>
						) : null}
					</div>

					<CollapsibleContent className="pt-3">
						{draft.preferredStudyDays.length === 0 ? (
							<p className="border bg-surface px-3.5 py-2.5 text-xs text-muted-foreground">
								Select at least one study day above to customize daily
								durations.
							</p>
						) : (
							<div className="flex flex-col gap-2 border border-border bg-surface p-3.5">
								<p className="text-xs text-muted-foreground">
									Leave a day blank to use your default (
									{validation.resolvedDailyMinutes} min). Valid range:{" "}
									{MIN_DAILY_MINUTES}–{MAX_DAILY_MINUTES} min.
								</p>
								<div className="grid gap-2 sm:grid-cols-2">
									{draft.preferredStudyDays.map((dayNum) => {
										const meta = ISO_WEEKDAY_ITEMS.find(
											(d) => d.value === dayNum,
										);
										const rawValue = draft.dayOverrideInputs[dayNum] ?? "";
										const dayError = validation.errors.overrides[dayNum];
										return (
											<div
												key={dayNum}
												className="flex flex-col gap-1 border border-border bg-card px-3 py-2"
											>
												<div className="flex items-center justify-between gap-2">
													<Label
														htmlFor={`${idPrefix}-override-${dayNum}`}
														className="text-xs font-medium text-foreground"
													>
														{meta?.full}
													</Label>
													<div className="flex items-center gap-1.5">
														<Input
															id={`${idPrefix}-override-${dayNum}`}
															type="text"
															inputMode="numeric"
															disabled={disabled}
															value={rawValue}
															placeholder={String(
																validation.resolvedDailyMinutes,
															)}
															aria-invalid={dayError ? true : undefined}
															onChange={(e) =>
																handleDayOverrideChange(dayNum, e.target.value)
															}
															className="h-8 w-20 bg-background text-right font-mono text-xs"
														/>
														<span className="text-[11px] text-muted-foreground">
															min
														</span>
													</div>
												</div>
												{dayError ? (
													<p className="text-[11px] text-destructive">
														{dayError}
													</p>
												) : null}
											</div>
										);
									})}
								</div>
							</div>
						)}
					</CollapsibleContent>
				</Collapsible>
			</div>

			{/* C. DESCRIPTIVE PREPARATION PACE CARDS */}
			<fieldset className="m-0 flex flex-col gap-2.5 border-0 p-0">
				<legend className={headingClass}>
					{variant === "setup"
						? "Choose your preparation pace"
						: "Preparation pace"}
				</legend>
				<RadioGroup
					value={draft.preferredPace}
					disabled={disabled}
					onValueChange={(value) => handlePaceChange(value as PreparationPace)}
					className={cn(
						"grid grid-cols-1 sm:grid-cols-3",
						variant === "setup" ? "gap-3" : "gap-2",
					)}
				>
					{SPRINT_PACE_OPTIONS.map((option) => {
						const selected = draft.preferredPace === option.value;
						const radioId = `${idPrefix}-pace-${option.value}`;
						return (
							<label
								key={option.value}
								htmlFor={radioId}
								className={cn(
									"group flex cursor-pointer items-start gap-2.5 border p-3.5 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
									disabled && "cursor-not-allowed opacity-50",
									selected
										? "border-primary bg-secondary/75 dark:bg-secondary/60"
										: "border-border bg-card hover:border-primary/45 hover:bg-surface",
								)}
							>
								<RadioGroupItem
									id={radioId}
									value={option.value}
									className="mt-0.5 shrink-0"
								/>
								<span className="flex min-w-0 flex-col gap-1">
									<span
										className={cn(
											"text-sm leading-tight font-semibold",
											selected ? "text-primary" : "text-foreground",
										)}
									>
										{option.label}
									</span>
									<span className="text-xs/relaxed text-muted-foreground">
										{option.description}
									</span>
								</span>
							</label>
						);
					})}
				</RadioGroup>
			</fieldset>

			{/* D. 2×2 SELECTABLE PREPARATION GOAL CARDS */}
			<fieldset className="m-0 flex flex-col gap-2.5 border-0 p-0">
				<legend className={headingClass}>
					{variant === "setup"
						? "What would you like to focus on?"
						: "Preparation focus"}
				</legend>
				<RadioGroup
					value={normalizedGoal}
					disabled={disabled}
					onValueChange={(value) =>
						handleGoalChange(value as SprintPreparationGoal)
					}
					className={cn(
						"grid grid-cols-1 sm:grid-cols-2",
						variant === "setup" ? "gap-3" : "gap-2",
					)}
				>
					{SPRINT_GOAL_OPTIONS.map((option) => {
						const selected = normalizedGoal === option.value;
						const radioId = `${idPrefix}-goal-${option.value}`;
						return (
							<label
								key={option.value}
								htmlFor={radioId}
								className={cn(
									"group flex cursor-pointer items-start gap-2.5 border p-3.5 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
									disabled && "cursor-not-allowed opacity-50",
									selected
										? "border-primary bg-secondary/75 dark:bg-secondary/60"
										: "border-border bg-card hover:border-primary/45 hover:bg-surface",
								)}
							>
								<RadioGroupItem
									id={radioId}
									value={option.value}
									className="mt-0.5 shrink-0"
								/>
								<span className="flex min-w-0 flex-col gap-1">
									<span
										className={cn(
											"text-sm leading-tight font-semibold",
											selected ? "text-primary" : "text-foreground",
										)}
									>
										{option.label}
									</span>
									<span className="text-xs/relaxed text-muted-foreground">
										{option.description}
									</span>
								</span>
							</label>
						);
					})}
				</RadioGroup>
			</fieldset>
		</div>
	);
}
