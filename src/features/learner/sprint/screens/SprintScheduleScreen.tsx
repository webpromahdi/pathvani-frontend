"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
	ArrowLeftIcon,
	InfoIcon,
	LockIcon,
	ShieldCheckIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import type { SprintWeekResponse } from "@/api/contracts/learner/sprint";
import { getErrorMessage } from "@/api/errors";
import AppLink from "@/components/shared/AppLink";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import SubmitButton from "@/components/shared/SubmitButton";
import ToggleTagGroup from "@/components/shared/ToggleTagGroup";
import WorkspacePageHeader from "@/components/shells/components/WorkspacePageHeader";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
	preparationPreferenceOptions,
	studyScheduleOptions,
} from "@/config/options";
import { LEARNER_ROUTES } from "@/config/routes";
import WeeklyHoursField from "@/features/learner/onboarding/components/WeeklyHoursField";
import { useLearnerJourney } from "@/features/learner/shared/hooks/use-learner-queries";
import WeekdayToggleGroup from "@/features/learner/sprint/components/WeekdayToggleGroup";
import {
	useCurrentSprint,
	useUpdateSprintSchedule,
} from "@/features/learner/sprint/hooks/use-sprint";
import {
	ISO_WEEKDAYS,
	PACE_OPTIONS,
} from "@/features/learner/sprint/lib/sprint-labels";
import {
	type SprintScheduleFormValues,
	sprintScheduleFormSchema,
} from "@/features/learner/sprint/schemas";
import { cn } from "@/lib/utils";

function ScheduleForm({ sprint }: { sprint: SprintWeekResponse }) {
	const router = useRouter();
	const updateSchedule = useUpdateSprintSchedule();
	const [pendingConfirm, setPendingConfirm] =
		useState<SprintScheduleFormValues | null>(null);

	const form = useForm<SprintScheduleFormValues>({
		resolver: zodResolver(sprintScheduleFormSchema),
		defaultValues: {
			preferredStudyDays: sprint.schedulePreferences.preferredStudyDays,
			weeklyHours: sprint.schedulePreferences.weeklyHours,
			preferredPace: sprint.schedulePreferences.preferredPace,
			preferredSchedule: sprint.schedulePreferences.preferredSchedule,
			preparationPreferences: sprint.schedulePreferences.preparationPreferences,
			goals: sprint.schedulePreferences.goals ?? "",
			applyToCurrentWeek: true,
			applyToNextWeek: true,
		},
	});

	const watchedDays = useWatch({
		control: form.control,
		name: "preferredStudyDays",
	});
	const { errors } = form.formState;

	const commitUpdate = (values: SprintScheduleFormValues) => {
		updateSchedule.mutate(
			{
				weeklyStudyDays: values.preferredStudyDays.length,
				preferredStudyDays: values.preferredStudyDays,
				preferredPace: values.preferredPace,
				weeklyHours: values.weeklyHours,
				preferredSchedule: values.preferredSchedule,
				preparationPreferences: values.preparationPreferences,
				goals: values.goals?.trim() ? values.goals.trim() : null,
				applyToCurrentWeek: values.applyToCurrentWeek,
				applyToNextWeek: values.applyToNextWeek,
			},
			{
				onSuccess: (result) => {
					setPendingConfirm(null);
					toast.success(
						result.currentWeekUpdated || result.nextWeekUpdated
							? "Schedule updated and upcoming Sprint tasks regenerated."
							: "Preparation schedule preferences saved.",
					);
					router.push(LEARNER_ROUTES.sprint);
				},
				onError: (error) => {
					setPendingConfirm(null);
					toast.error(getErrorMessage(error));
				},
			},
		);
	};

	const onSubmit = form.handleSubmit((values) => {
		// Require explicit confirmation before regenerating upcoming Sprint days
		if (
			sprint.hasGeneratedPlan &&
			(values.applyToCurrentWeek || values.applyToNextWeek)
		) {
			setPendingConfirm(values);
			return;
		}
		commitUpdate(values);
	});

	const selectedDayLabels = (watchedDays ?? [])
		.map((d) => ISO_WEEKDAYS.find((w) => w.value === d)?.short)
		.filter(Boolean)
		.join(", ");

	return (
		<>
			<form
				noValidate
				onSubmit={onSubmit}
				className="grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-12"
			>
				<div className="flex flex-col gap-8 lg:col-span-7">
					<Controller
						control={form.control}
						name="preferredStudyDays"
						render={({ field }) => (
							<Field
								data-invalid={errors.preferredStudyDays ? true : undefined}
								className="gap-2.5"
							>
								<div className="flex items-baseline justify-between gap-2">
									<p className="text-sm font-medium text-foreground">
										Preferred preparation days (Mon–Sun)
									</p>
									<span className="font-mono text-xs text-muted-foreground">
										{field.value.length} day
										{field.value.length === 1 ? "" : "s"} / week
									</span>
								</div>
								<WeekdayToggleGroup
									value={field.value}
									onChange={field.onChange}
								/>
								<p className="text-xs text-muted-foreground">
									Unselected days become scheduled weekly rest days in your
									future Sprints.
								</p>
								{errors.preferredStudyDays ? (
									<FieldError className="text-xs">
										{errors.preferredStudyDays.message}
									</FieldError>
								) : null}
							</Field>
						)}
					/>

					<Controller
						control={form.control}
						name="weeklyHours"
						render={({ field }) => (
							<Field
								data-invalid={errors.weeklyHours ? true : undefined}
								className="gap-2.5"
							>
								<p className="text-sm font-medium text-foreground">
									Available weekly preparation time
								</p>
								<WeeklyHoursField
									value={field.value}
									onChange={field.onChange}
									invalid={Boolean(errors.weeklyHours)}
								/>
								{errors.weeklyHours ? (
									<FieldError className="text-xs">
										{errors.weeklyHours.message}
									</FieldError>
								) : null}
							</Field>
						)}
					/>

					<Controller
						control={form.control}
						name="preferredPace"
						render={({ field }) => (
							<Field
								data-invalid={errors.preferredPace ? true : undefined}
								className="gap-2.5"
							>
								<p className="text-sm font-medium text-foreground">
									Preparation pace
								</p>
								<RadioGroup
									value={field.value}
									onValueChange={field.onChange}
									className="flex flex-col gap-2.5"
								>
									{PACE_OPTIONS.map((option) => {
										const selected = field.value === option.value;
										return (
											<Label
												key={option.value}
												htmlFor={`pace-${option.value}`}
												className={cn(
													"flex cursor-pointer items-start gap-3 border p-4 font-normal transition-colors",
													selected
														? "border-primary bg-surface ring-1 ring-primary"
														: "border-border bg-background hover:border-primary/40",
												)}
											>
												<RadioGroupItem
													id={`pace-${option.value}`}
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
							</Field>
						)}
					/>

					<Controller
						control={form.control}
						name="preferredSchedule"
						render={({ field }) => (
							<Field className="gap-2">
								<FieldLabel htmlFor="sprint-preferred-window">
									Preferred time of day
								</FieldLabel>
								<Select value={field.value} onValueChange={field.onChange}>
									<SelectTrigger
										id="sprint-preferred-window"
										className="w-full"
									>
										<SelectValue placeholder="Select preferred window" />
									</SelectTrigger>
									<SelectContent>
										{studyScheduleOptions.map((option) => (
											<SelectItem key={option.value} value={option.value}>
												{option.label}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</Field>
						)}
					/>

					<Controller
						control={form.control}
						name="preparationPreferences"
						render={({ field }) => (
							<div className="flex flex-col gap-2.5">
								<p className="text-sm font-medium text-foreground">
									Preparation preferences
								</p>
								<ToggleTagGroup
									options={preparationPreferenceOptions}
									value={field.value}
									onChange={field.onChange}
									label="Preparation preferences"
								/>
							</div>
						)}
					/>

					<Field
						data-invalid={errors.goals ? true : undefined}
						className="gap-2"
					>
						<FieldLabel htmlFor="sprint-goals">
							Preparation focus or goals{" "}
							<span className="font-normal text-muted-foreground">
								(optional)
							</span>
						</FieldLabel>
						<Textarea
							id="sprint-goals"
							rows={3}
							placeholder="e.g., Focus on TypeScript narrowing and React state management before starting interviews"
							{...form.register("goals")}
						/>
						{errors.goals ? (
							<FieldError className="text-xs">
								{errors.goals.message}
							</FieldError>
						) : null}
					</Field>

					<section
						aria-label="Plan regeneration options"
						className="flex flex-col gap-3 border bg-surface p-5"
					>
						<p className="text-sm font-semibold text-foreground">
							Regenerate upcoming Sprint days
						</p>
						<Controller
							control={form.control}
							name="applyToCurrentWeek"
							render={({ field }) => (
								<div className="flex items-start gap-2.5">
									<Checkbox
										id="apply-current-week"
										checked={field.value}
										onCheckedChange={(checked) =>
											field.onChange(checked === true)
										}
										className="mt-0.5"
									/>
									<Label
										htmlFor="apply-current-week"
										className="cursor-pointer text-sm/relaxed font-normal"
									>
										Re-balance remaining unlocked days in Week{" "}
										{sprint.week.sprintWeekNumber}
									</Label>
								</div>
							)}
						/>
						<Controller
							control={form.control}
							name="applyToNextWeek"
							render={({ field }) => (
								<div className="flex items-start gap-2.5">
									<Checkbox
										id="apply-next-week"
										checked={field.value}
										onCheckedChange={(checked) =>
											field.onChange(checked === true)
										}
										className="mt-0.5"
									/>
									<Label
										htmlFor="apply-next-week"
										className="cursor-pointer text-sm/relaxed font-normal"
									>
										Apply schedule to Week {sprint.week.sprintWeekNumber + 1}
									</Label>
								</div>
							)}
						/>
					</section>

					<div className="flex flex-wrap gap-3">
						<SubmitButton
							pending={updateSchedule.isPending}
							pendingLabel="Updating schedule…"
							className="w-full sm:w-fit sm:px-6"
						>
							Save Schedule &amp; Pace
						</SubmitButton>
						<Button asChild variant="outline" size="xl">
							<AppLink href={LEARNER_ROUTES.sprint}>Cancel</AppLink>
						</Button>
					</div>
				</div>

				<aside className="flex flex-col gap-5 border bg-surface p-6 lg:sticky lg:top-24 lg:col-span-5">
					<div className="flex items-start gap-2.5">
						<ShieldCheckIcon
							className="mt-0.5 size-4 shrink-0 text-primary"
							aria-hidden="true"
						/>
						<div className="flex flex-col gap-1">
							<h2 className="text-sm font-semibold text-foreground">
								Protected by Pathvani rules
							</h2>
							<p className="text-xs/relaxed text-muted-foreground">
								Adjusting your weekly cadence adapts future tasks without
								compromising assessment fairness or history.
							</p>
						</div>
					</div>

					<ul className="divide-y border-y text-xs/relaxed text-muted-foreground">
						<li className="py-2.5">
							Completed preparation tasks, focused minutes, and historical
							Sprint weeks are always preserved.
						</li>
						<li className="py-2.5">
							Self-declared rest days, exam/holiday pauses, and approved
							extended pauses are never overwritten.
						</li>
						<li className="py-2.5">
							Mandatory Chapter Checkpoints and professional assessment
							eligibility rules cannot be bypassed by changing pace.
						</li>
						<li className="py-2.5">
							Schedule changes never alter your 3-Month Pass expiry date.
						</li>
					</ul>

					<div className="flex items-start gap-2 text-xs text-muted-foreground">
						<InfoIcon
							className="mt-0.5 size-3.5 shrink-0 text-primary"
							aria-hidden="true"
						/>
						<span>
							Selected days:{" "}
							<strong className="font-mono text-foreground">
								{selectedDayLabels || "None"}
							</strong>
						</span>
					</div>
				</aside>
			</form>

			<AlertDialog
				open={Boolean(pendingConfirm)}
				onOpenChange={(open) => {
					if (!open) setPendingConfirm(null);
				}}
			>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>
							Confirm Sprint schedule regeneration
						</AlertDialogTitle>
						<AlertDialogDescription>
							Updating your schedule to{" "}
							<strong>
								{pendingConfirm?.preferredStudyDays.length} days/week (
								{pendingConfirm?.preferredPace} pace)
							</strong>{" "}
							will regenerate upcoming unlocked days
							{pendingConfirm?.applyToCurrentWeek &&
							pendingConfirm?.applyToNextWeek
								? " in this week and next week"
								: pendingConfirm?.applyToCurrentWeek
									? " in this week"
									: " in next week"}
							. All completed tasks, historical plans, mandatory checkpoints,
							and approved pauses will be preserved.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel disabled={updateSchedule.isPending}>
							Cancel
						</AlertDialogCancel>
						<AlertDialogAction
							disabled={updateSchedule.isPending}
							onClick={() => {
								if (pendingConfirm) commitUpdate(pendingConfirm);
							}}
						>
							{updateSchedule.isPending
								? "Regenerating…"
								: "Confirm & Update Plan"}
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</>
	);
}

export default function SprintScheduleView() {
	const journey = useLearnerJourney();
	const hasEnrollment = Boolean(journey.data?.enrollment);
	const sprint = useCurrentSprint(hasEnrollment);

	if (journey.isPending || (hasEnrollment && sprint.isPending)) {
		return <LoadingState label="Loading schedule preferences" />;
	}
	if (journey.isError) return <ErrorState onRetry={() => journey.refetch()} />;

	if (!hasEnrollment || !sprint.data) {
		return (
			<ErrorState
				title="Schedule unavailable"
				description="Select a Career Track first to configure preparation schedule settings."
				onRetry={() => sprint.refetch()}
			/>
		);
	}

	const isActivePaid = sprint.data.accessState.hasActivePaidPass;

	return (
		<div className="flex flex-col gap-8">
			<WorkspacePageHeader
				eyebrow="Sprint · Schedule"
				title="Schedule and Preparation Pace"
				description="Adjust your preferred study days, available time, and pace for upcoming Sprint weeks."
				actions={
					<Button asChild variant="outline" size="lg">
						<AppLink href={LEARNER_ROUTES.sprint}>
							<ArrowLeftIcon data-icon="inline-start" />
							Back to Weekly Sprint
						</AppLink>
					</Button>
				}
			/>

			{!isActivePaid ? (
				<div className="flex max-w-2xl flex-col gap-4 border bg-surface p-6">
					<div className="flex items-start gap-3">
						<LockIcon
							className="mt-0.5 size-5 shrink-0 text-muted-foreground"
							aria-hidden="true"
						/>
						<div className="flex flex-col gap-1">
							<h2 className="text-base font-semibold">
								Active 3-Month Pass required
							</h2>
							<p className="text-sm/relaxed text-muted-foreground">
								{sprint.data.accessState.isPassExpired
									? "Your 3-Month Pass has expired. Renew your pass to adjust future Sprint schedules."
									: "Activate the 3-Month Pass to customize and regenerate personalized weekly Sprints."}
							</p>
						</div>
					</div>
					<Button asChild size="xl" className="w-fit">
						<AppLink href={LEARNER_ROUTES.checkout}>
							{sprint.data.accessState.isPassExpired
								? "Renew Preparation Access"
								: "Select 3-Month Pass"}
						</AppLink>
					</Button>
				</div>
			) : (
				<ScheduleForm sprint={sprint.data} />
			)}
		</div>
	);
}
