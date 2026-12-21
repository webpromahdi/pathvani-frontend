"use client";

import { AlertTriangleIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import type { SprintWeekResponse } from "@/api/contracts/learner/sprint";
import { getErrorMessage } from "@/api/errors";
import FormErrorAlert from "@/components/shared/FormErrorAlert";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import SprintPreferencesFields from "@/features/learner/sprint/components/SprintPreferencesFields";
import { useUpdateSprintSchedule } from "@/features/learner/sprint/hooks/use-sprint";
import {
	computeWeeklyCommitment,
	createScheduleDraftFromSprint,
	formatPauseDisplayDate,
	type SprintScheduleDraft,
	validateScheduleDraft,
} from "@/features/learner/sprint/lib/sprint-schedule";
import { getIsoDayOfWeek } from "@/lib/dhaka-date";

interface EditScheduleDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	sprint: SprintWeekResponse;
}

type EffectiveScope = "rest_of_week" | "next_week";

/**
 * Edit Schedule dialog matching 04-Edit-Schedule.png.
 * Reuses SprintPreferencesFields & validation, defaults to Next week,
 * preserves completed work and confirmed appointments, and discards unsaved edits on dismiss.
 */
export default function EditScheduleDialog({
	open,
	onOpenChange,
	sprint,
}: EditScheduleDialogProps) {
	const updateSchedule = useUpdateSprintSchedule();
	const [scope, setScope] = useState<EffectiveScope>("next_week");
	const [draft, setDraft] = useState<SprintScheduleDraft>(() =>
		createScheduleDraftFromSprint(sprint, true),
	);
	const [submitError, setSubmitError] = useState<string | null>(null);

	// Reset local draft cleanly every time dialog opens so Cancel/Escape leaves saved values intact
	useEffect(() => {
		if (open) {
			setScope("next_week");
			setDraft(createScheduleDraftFromSprint(sprint, true));
			setSubmitError(null);
		}
	}, [open, sprint]);

	const validation = validateScheduleDraft(draft, sprint.todayDate);
	const commitment = computeWeeklyCommitment(draft, validation);

	// Check if switching a remaining day this week to a rest day conflicts with a confirmed booking
	const selectedDaySet = new Set(draft.preferredStudyDays);
	const confirmedBookingConflicts =
		scope === "rest_of_week"
			? sprint.confirmedAppointments.filter(
					(appt) =>
						appt.calendarDate >= sprint.todayDate &&
						appt.calendarDate <= sprint.week.weekEndDate &&
						!selectedDaySet.has(getIsoDayOfWeek(appt.calendarDate)),
				)
			: [];

	const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		if (!validation.valid || updateSchedule.isPending) return;
		setSubmitError(null);

		updateSchedule.mutate(
			{
				enrollmentId: sprint.enrollmentId,
				input: {
					weeklyStudyDays: draft.preferredStudyDays.length,
					preferredStudyDays: draft.preferredStudyDays,
					dailyMinutes: validation.resolvedDailyMinutes,
					dailyMinuteOverrides: validation.resolvedOverrides,
					preferredPace: draft.preferredPace,
					preparationGoal: draft.preparationGoal,
					upcomingInterviewDate:
						draft.preparationGoal === "upcoming_interview" &&
						draft.upcomingInterviewDate.trim()
							? draft.upcomingInterviewDate.trim()
							: null,
					applyToCurrentWeek: scope === "rest_of_week",
					applyToNextWeek: scope === "next_week",
				},
			},
			{
				onSuccess: (result) => {
					if (result.conflicts.length > 0) {
						toast.info(
							result.conflicts[0]?.message ||
								"Schedule updated. Confirmed interview appointments were kept at their original times.",
						);
					} else if (
						result.scopeApplied === "next_week" ||
						scope === "next_week"
					) {
						toast.success(
							"Next week's schedule updated. This week's plan remains unchanged.",
						);
					} else {
						toast.success(
							"Remaining schedule for this week updated while preserving completed work.",
						);
					}
					onOpenChange(false);
				},
				onError: (error) => {
					setSubmitError(getErrorMessage(error));
				},
			},
		);
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-h-[92svh] overflow-y-auto p-6 max-sm:top-auto max-sm:bottom-0 max-sm:left-0 max-sm:max-w-full max-sm:translate-x-0 max-sm:translate-y-0 max-sm:border-t sm:max-w-lg">
				<DialogHeader className="gap-1 pr-6">
					<DialogTitle className="text-xl font-bold tracking-tight text-foreground">
						Edit schedule
					</DialogTitle>
					<DialogDescription className="text-sm text-muted-foreground tabular-nums">
						{sprint.careerTrackName} · {commitment.formattedTotal} per week
					</DialogDescription>
				</DialogHeader>

				<form
					noValidate
					onSubmit={handleSubmit}
					className="flex flex-col gap-5 pt-1"
				>
					{submitError ? <FormErrorAlert message={submitError} /> : null}

					<SprintPreferencesFields
						draft={draft}
						validation={validation}
						todayDate={sprint.todayDate}
						variant="dialog"
						idPrefix="edit-schedule"
						disabled={updateSchedule.isPending}
						onChange={setDraft}
					/>

					<div className="flex flex-col gap-2.5 border-t border-border pt-4">
						<span className="text-sm font-semibold text-foreground">
							Apply changes to
						</span>
						<RadioGroup
							value={scope}
							disabled={updateSchedule.isPending}
							onValueChange={(value) => setScope(value as EffectiveScope)}
							className="flex flex-wrap gap-6"
						>
							<div className="flex items-center gap-2">
								<RadioGroupItem id="edit-scope-rest" value="rest_of_week" />
								<Label
									htmlFor="edit-scope-rest"
									className="cursor-pointer text-sm font-normal text-foreground"
								>
									Rest of this week
								</Label>
							</div>
							<div className="flex items-center gap-2">
								<RadioGroupItem id="edit-scope-next" value="next_week" />
								<Label
									htmlFor="edit-scope-next"
									className="cursor-pointer text-sm font-normal text-foreground"
								>
									Next week
								</Label>
							</div>
						</RadioGroup>
						<p className="text-xs text-muted-foreground">
							Completed activities and saved progress are kept.
						</p>
					</div>

					{confirmedBookingConflicts.length > 0 ? (
						<div
							role="status"
							className="flex items-start gap-2.5 border-l-2 border-warning bg-surface p-3 text-xs/relaxed text-foreground"
						>
							<AlertTriangleIcon
								className="mt-0.5 size-4 shrink-0 text-warning"
								aria-hidden="true"
							/>
							<div className="flex flex-col gap-1">
								<p className="font-semibold">
									Confirmed interview appointment will stay booked
								</p>
								{confirmedBookingConflicts.map((appt) => (
									<p key={appt.id} className="text-muted-foreground">
										{appt.title} on {formatPauseDisplayDate(appt.calendarDate)}{" "}
										({appt.scheduledTimeLabel}) will not be moved automatically.
										Use Interviews to reschedule a confirmed session.
									</p>
								))}
							</div>
						</div>
					) : null}

					<DialogFooter className="gap-2.5 pt-2 sm:flex-row sm:justify-end">
						<Button
							type="button"
							variant="outline"
							size="lg"
							disabled={updateSchedule.isPending}
							onClick={() => onOpenChange(false)}
							className="h-10 sm:px-5"
						>
							Cancel
						</Button>
						<Button
							type="submit"
							size="lg"
							disabled={!validation.valid || updateSchedule.isPending}
							className="h-10 sm:px-6"
						>
							{updateSchedule.isPending ? "Updating…" : "Update Schedule"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
