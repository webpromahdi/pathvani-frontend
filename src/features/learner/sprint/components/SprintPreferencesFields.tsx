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
 * Shared preference controls reused by both Sprint Setup (01-Sprint-Setup)
 * and Edit Schedule dialog (04-Edit-Schedule) so validation and behavior stay identical.
 */
export default function SprintPreferencesFields({
	draft,
	validation,
	todayDate,
	variant,
	idPrefix,
	disabled = false,
	onChange,
}: SprintPreferencesFieldsProps) {
	const hasAnyOverride = draft.preferredStudyDays.some(
		(day) => (draft.dayOverrideInputs[day] ?? "").trim() !== "",
	);
	const [customizeOpen, setCustomizeOpen] = useState(hasAnyOverride);

	const selectedPaceMeta = SPRINT_PACE_OPTIONS.find(
		(opt) => opt.value === draft.preferredPace,
	) ??
		SPRINT_PACE_OPTIONS[1] ?? {
			value: "standard" as const,
			label: "Standard",
			description: "A balance of guided practice and independent challenges.",
		};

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
			{/* A. PREPARATION DAYS */}
			<fieldset className="m-0 flex flex-col gap-2.5 border-0 p-0">
				<legend className={headingClass}>
					{variant === "setup"
						? "Which days can you prepare?"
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
								aria-label={`${day.full}${selected ? ", selected" : ", rest day"}`}
								onClick={() => toggleDay(day.value)}
								className={cn(
									"relative flex min-h-11 flex-col items-center justify-center border px-1 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 sm:text-sm",
									selected
										? "border-primary bg-primary font-semibold text-primary-foreground"
										: "border-border bg-card text-foreground hover:border-primary/50 hover:bg-surface",
								)}
							>
								<span>{day.short}</span>
								<span
									aria-hidden="true"
									className={cn(
										"mt-0.5 h-0.5 w-3.5 transition-opacity",
										selected
											? "bg-primary-foreground/80 opacity-100"
											: "opacity-0",
									)}
								/>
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

			{variant === "setup" ? <hr className="border-border" /> : null}

			{/* B. DAILY PREPARATION TIME */}
			<div className="flex flex-col gap-3">
				<div className="flex items-center justify-between gap-2">
					<Label htmlFor={`${idPrefix}-daily-time`} className={headingClass}>
						Time per day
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
						<div className="flex items-center gap-2.5">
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
					<div className="flex items-center justify-between gap-2">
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
								Select at least one preparation day above to customize daily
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

			{variant === "setup" ? <hr className="border-border" /> : null}

			{/* C. PREPARATION PACE */}
			<fieldset className="m-0 flex flex-col gap-2.5 border-0 p-0">
				<legend className={headingClass}>Preparation pace</legend>
				<div className="grid grid-cols-3 border border-border bg-card">
					{SPRINT_PACE_OPTIONS.map((option) => {
						const selected = draft.preferredPace === option.value;
						return (
							<button
								key={option.value}
								type="button"
								aria-pressed={selected}
								disabled={disabled}
								onClick={() => handlePaceChange(option.value)}
								className={cn(
									"inline-flex min-h-11 items-center justify-center gap-1.5 border-r border-border px-2 text-xs font-medium transition-colors outline-none last:border-r-0 focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 sm:text-sm",
									selected
										? "border-primary bg-secondary font-semibold text-primary ring-1 ring-inset ring-primary"
										: "bg-card text-foreground hover:bg-surface",
								)}
							>
								{selected ? (
									<CheckIcon className="size-3.5 shrink-0" aria-hidden="true" />
								) : null}
								<span>{option.label}</span>
							</button>
						);
					})}
				</div>
				<p className="text-xs/relaxed text-muted-foreground">
					{selectedPaceMeta.description}
				</p>
			</fieldset>

			{variant === "setup" ? <hr className="border-border" /> : null}

			{/* D. PREPARATION GOAL */}
			<div className="flex flex-col gap-2.5">
				<Label htmlFor={`${idPrefix}-goal`} className={headingClass}>
					Preparation goal
				</Label>
				<Select
					value={draft.preparationGoal}
					disabled={disabled}
					onValueChange={(value) =>
						handleGoalChange(value as SprintPreparationGoal)
					}
				>
					<SelectTrigger
						id={`${idPrefix}-goal`}
						className="h-11 w-full bg-card text-sm"
					>
						<SelectValue placeholder="Select preparation goal" />
					</SelectTrigger>
					<SelectContent>
						{SPRINT_GOAL_OPTIONS.map((option) => (
							<SelectItem
								key={option.value}
								value={option.value}
								className="text-sm"
							>
								{option.label}
							</SelectItem>
						))}
					</SelectContent>
				</Select>

				{draft.preparationGoal === "upcoming_interview" ? (
					<div className="mt-1 flex flex-col gap-1.5 border border-border bg-surface p-3.5">
						<Label
							htmlFor={`${idPrefix}-interview-date`}
							className="text-xs font-medium text-foreground"
						>
							Target interview date{" "}
							<span className="font-normal text-muted-foreground">
								(optional)
							</span>
						</Label>
						<Input
							id={`${idPrefix}-interview-date`}
							type="date"
							min={todayDate}
							disabled={disabled}
							value={draft.upcomingInterviewDate}
							aria-invalid={validation.errors.interviewDate ? true : undefined}
							onChange={(e) =>
								onChange({
									...draft,
									upcomingInterviewDate: e.target.value,
								})
							}
							className="h-10 max-w-xs bg-card text-sm"
						/>
						{validation.errors.interviewDate ? (
							<FieldError className="text-xs">
								{validation.errors.interviewDate}
							</FieldError>
						) : (
							<p className="text-xs text-muted-foreground">
								Used to prioritize high-impact interview topics before your
								target date.
							</p>
						)}
					</div>
				) : null}
			</div>
		</div>
	);
}
