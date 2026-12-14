"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { TimerIcon } from "lucide-react";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import SubmitButton from "@/features/auth/components/SubmitButton";
import { getErrorMessage } from "@/features/auth/lib/errors";
import { useRecordPreparationActivity } from "@/features/sprint/hooks/use-sprint";
import {
	type FocusedStudyLogValues,
	focusedStudyLogSchema,
} from "@/features/sprint/schemas";

type FocusedStudyLogDialogProps = {
	todayDate: string;
	activeDayMinMinutes: number;
};

/**
 * Exercises the reusable preparation-activity service for today's Asia/Dhaka date.
 * Tracks focused preparation duration toward active-day qualification and Streak
 * without awarding Mastery, XP, or Readiness Score points.
 */
function createStudySessionKey() {
	return `study_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export default function FocusedStudyLogDialog({
	todayDate,
	activeDayMinMinutes,
}: FocusedStudyLogDialogProps) {
	const [open, setOpen] = useState(false);
	const sessionKeyRef = useRef<string | null>(null);
	const recordActivity = useRecordPreparationActivity();

	const form = useForm<FocusedStudyLogValues>({
		resolver: zodResolver(focusedStudyLogSchema),
		defaultValues: {
			focusedMinutesDelta: 20,
			summary: "",
		},
	});

	const { errors } = form.formState;

	const handleValidSubmit = (values: FocusedStudyLogValues) => {
		if (!sessionKeyRef.current) {
			sessionKeyRef.current = createStudySessionKey();
		}
		recordActivity.mutate(
			{
				idempotencyKey: sessionKeyRef.current,
				calendarDate: todayDate,
				focusedMinutesDelta: values.focusedMinutesDelta,
				source: "self_study",
				summary: values.summary,
			},
			{
				onSuccess: (result) => {
					toast.success(
						result.newlyQualifiedActiveDay
							? `Logged ${result.addedFocusedMinutes} min. Today now qualifies as an active preparation day.`
							: `Logged ${result.addedFocusedMinutes} focused preparation minutes.`,
					);
					form.reset({ focusedMinutesDelta: 20, summary: "" });
					sessionKeyRef.current = null;
					setOpen(false);
				},
				onError: (error) => {
					toast.error(getErrorMessage(error));
				},
			},
		);
	};

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger asChild>
				<Button type="button" variant="outline" size="lg">
					<TimerIcon data-icon="inline-start" />
					Log Focused Study
				</Button>
			</DialogTrigger>
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<DialogTitle>Log focused study session</DialogTitle>
					<DialogDescription>
						Records focused preparation time for today ({todayDate},
						Asia/Dhaka). Reaches active-day status at {activeDayMinMinutes}+
						minutes.
					</DialogDescription>
				</DialogHeader>

				<form
					noValidate
					onSubmit={(event) => void form.handleSubmit(handleValidSubmit)(event)}
					className="flex flex-col gap-4"
				>
					<Field
						data-invalid={errors.focusedMinutesDelta ? true : undefined}
						className="gap-1.5"
					>
						<FieldLabel htmlFor="focused-minutes">
							Focused duration (minutes)
						</FieldLabel>
						<Input
							id="focused-minutes"
							type="number"
							min={5}
							max={240}
							step={5}
							aria-invalid={errors.focusedMinutesDelta ? true : undefined}
							{...form.register("focusedMinutesDelta", { valueAsNumber: true })}
						/>
						{errors.focusedMinutesDelta ? (
							<FieldError className="text-xs">
								{errors.focusedMinutesDelta.message}
							</FieldError>
						) : null}
					</Field>

					<Field
						data-invalid={errors.summary ? true : undefined}
						className="gap-1.5"
					>
						<FieldLabel htmlFor="focused-summary">
							What did you focus on?
						</FieldLabel>
						<Textarea
							id="focused-summary"
							rows={3}
							placeholder="e.g., Reviewed async promises and event loop examples from my Skill-Gap Report"
							aria-invalid={errors.summary ? true : undefined}
							{...form.register("summary")}
						/>
						{errors.summary ? (
							<FieldError className="text-xs">
								{errors.summary.message}
							</FieldError>
						) : null}
					</Field>

					<p className="border-l-2 border-primary bg-surface px-3 py-2 text-xs/relaxed text-muted-foreground">
						Self-study time contributes only to focused duration, active days,
						and Streak. Mastery, XP, and Readiness Score require eligible
						assessments.
					</p>

					<div className="flex justify-end gap-2 pt-1">
						<Button
							type="button"
							variant="ghost"
							size="lg"
							onClick={() => setOpen(false)}
						>
							Cancel
						</Button>
						<SubmitButton
							pending={recordActivity.isPending}
							pendingLabel="Saving…"
							size="lg"
						>
							Save Activity
						</SubmitButton>
					</div>
				</form>
			</DialogContent>
		</Dialog>
	);
}
