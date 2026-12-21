"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import type {
	IntakeProfile,
	StudySchedule,
	WeeklyHours,
} from "@/api/contracts/learner/enrollment";
import { getErrorMessage } from "@/api/errors";
import SubmitButton from "@/components/shared/SubmitButton";
import ToggleTagGroup from "@/components/shared/ToggleTagGroup";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import {
	preparationPreferenceOptions,
	studyScheduleOptions,
} from "@/config/options";
import WeeklyHoursField from "@/features/learner/onboarding/components/WeeklyHoursField";
import {
	type PreferencesValues,
	preferencesSchema,
} from "@/features/learner/onboarding/schemas";
import { useUpdatePreferences } from "@/features/learner/shared/hooks/use-learner-mutations";

export default function PreferencesSettingsForm({
	enrollmentId,
	profile,
}: {
	enrollmentId: string;
	profile: IntakeProfile;
}) {
	const update = useUpdatePreferences();
	const form = useForm<PreferencesValues>({
		resolver: zodResolver(preferencesSchema),
		defaultValues: {
			weeklyHours: profile.weeklyHours,
			preferredSchedule: profile.preferredSchedule,
			preparationPreferences: profile.preparationPreferences,
		},
	});
	const { errors, isDirty } = form.formState;

	const onSubmit = form.handleSubmit((values) =>
		update.mutate(
			{
				enrollmentId,
				preferences: {
					weeklyHours: values.weeklyHours as WeeklyHours,
					preferredSchedule: values.preferredSchedule as StudySchedule,
					preparationPreferences: values.preparationPreferences,
				},
			},
			{
				onSuccess: () => {
					form.reset(values);
					toast.success("Preparation preferences saved.");
				},
				onError: (error) => toast.error(getErrorMessage(error)),
			},
		),
	);

	return (
		<form
			noValidate
			onSubmit={onSubmit}
			className="flex max-w-xl flex-col gap-8"
		>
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
							<FieldError className="text-[13px]">
								{errors.weeklyHours.message}
							</FieldError>
						) : null}
					</Field>
				)}
			/>
			<Controller
				control={form.control}
				name="preferredSchedule"
				render={({ field }) => (
					<Field
						data-invalid={errors.preferredSchedule ? true : undefined}
						className="gap-2"
					>
						<FieldLabel
							htmlFor="settings-schedule"
							className="text-sm font-medium text-foreground"
						>
							Preferred study schedule
						</FieldLabel>
						<Select value={field.value} onValueChange={field.onChange}>
							<SelectTrigger
								id="settings-schedule"
								ref={field.ref}
								className="w-full"
							>
								<SelectValue placeholder="Select an option" />
							</SelectTrigger>
							<SelectContent>
								{studyScheduleOptions.map((option) => (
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
						{errors.preferredSchedule ? (
							<FieldError className="text-[13px]">
								{errors.preferredSchedule.message}
							</FieldError>
						) : null}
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
			<p className="text-[13px]/relaxed text-muted-foreground">
				These preferences shape your personalized weekly Sprint plan. Active
				3-Month Pass learners can also fine-tune study days and pace under
				Sprint Schedule.
			</p>
			<SubmitButton
				pending={update.isPending}
				pendingLabel="Saving…"
				disabled={!isDirty}
				className="w-full sm:w-fit sm:px-6"
			>
				Save Preferences
			</SubmitButton>
		</form>
	);
}
