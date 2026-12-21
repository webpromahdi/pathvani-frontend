"use client";

import {
	AlertTriangleIcon,
	CalendarCheckIcon,
	CalendarOffIcon,
	ClockIcon,
	ShieldCheckIcon,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import type {
	ExtendedPauseCategory,
	PauseReasonType,
	SprintWeekResponse,
} from "@/api/contracts/learner/sprint";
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
import { Textarea } from "@/components/ui/textarea";
import {
	useDeclareSelfPause,
	useSubmitExtendedPause,
} from "@/features/learner/sprint/hooks/use-sprint";
import {
	computePausePreview,
	formatPauseDisplayDate,
} from "@/features/learner/sprint/lib/sprint-schedule";
import { addCalendarDays } from "@/lib/dhaka-date";

interface PausePreparationDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	sprint: SprintWeekResponse;
}

const PAUSE_REASON_OPTIONS: Array<{ value: PauseReasonType; label: string }> = [
	{ value: "examination", label: "Examination" },
	{ value: "holiday", label: "Holiday" },
	{ value: "extended", label: "Other / Extended break" },
];

function computeDefaultDates(sprint: SprintWeekResponse): {
	start: string;
	end: string;
} {
	const tomorrow = addCalendarDays(sprint.todayDate, 1);
	const passExpiry = sprint.pauseQuotas.passWindow.passExpiryDate;
	const start =
		passExpiry && tomorrow > passExpiry ? sprint.todayDate : tomorrow;
	const candidateEnd = addCalendarDays(start, 3);
	const end =
		passExpiry && candidateEnd > passExpiry ? passExpiry : candidateEnd;
	return { start, end };
}

/**
 * Pause Preparation dialog closely matching 05-Pause-Preparation.png.
 * Dynamically calculates inclusive calendar days, affected preparation days,
 * automatic resume date, policy impact, booking conflicts, and Confirm Pause vs Request Approval.
 */
export default function PausePreparationDialog({
	open,
	onOpenChange,
	sprint,
}: PausePreparationDialogProps) {
	const declareSelfPause = useDeclareSelfPause();
	const submitExtendedPause = useSubmitExtendedPause();
	const isPending = declareSelfPause.isPending || submitExtendedPause.isPending;

	const [reasonType, setReasonType] = useState<PauseReasonType>("examination");
	const [startDate, setStartDate] = useState<string>("");
	const [endDate, setEndDate] = useState<string>("");
	const [reasonDetails, setReasonDetails] = useState<string>("");
	const [submitError, setSubmitError] = useState<string | null>(null);

	useEffect(() => {
		if (open) {
			const defaults = computeDefaultDates(sprint);
			setReasonType("examination");
			setStartDate(defaults.start);
			setEndDate(defaults.end);
			setReasonDetails("");
			setSubmitError(null);
		}
	}, [open, sprint]);

	const preview = computePausePreview({
		reasonType,
		startDate,
		endDate,
		todayDate: sprint.todayDate,
		preferredStudyDays: sprint.schedulePreferences.preferredStudyDays,
		sprintDays: sprint.days,
		pauseQuotas: sprint.pauseQuotas,
		confirmedAppointments: sprint.confirmedAppointments,
	});

	const trimmedDetails = reasonDetails.trim();
	const detailsInvalid = preview.requiresApproval && trimmedDetails.length < 10;

	const passExpiryDate = sprint.pauseQuotas.passWindow.passExpiryDate;
	const passExpiryLabel = passExpiryDate
		? formatPauseDisplayDate(passExpiryDate)
		: null;

	const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		if (!preview.valid || detailsInvalid || isPending) return;
		setSubmitError(null);

		if (preview.requiresApproval) {
			const pauseCategory: ExtendedPauseCategory =
				reasonType === "examination"
					? "exam"
					: reasonType === "holiday"
						? "holiday"
						: "other";
			submitExtendedPause.mutate(
				{
					enrollmentId: sprint.enrollmentId,
					input: {
						startDate,
						endDate,
						pauseCategory,
						reason: trimmedDetails,
					},
				},
				{
					onSuccess: () => {
						toast.success(
							"Pause approval requested. Regular preparation continues until approved.",
						);
						onOpenChange(false);
					},
					onError: (error) => {
						setSubmitError(getErrorMessage(error));
					},
				},
			);
			return;
		}

		declareSelfPause.mutate(
			{
				enrollmentId: sprint.enrollmentId,
				input: {
					dayType: reasonType === "holiday" ? "holiday_pause" : "exam_pause",
					startDate,
					endDate,
					note: trimmedDetails.length >= 2 ? trimmedDetails : undefined,
				},
			},
			{
				onSuccess: (result) => {
					toast.success(
						`Preparation paused through ${formatPauseDisplayDate(result.endDate)}. Your Sprint resumes on ${formatPauseDisplayDate(result.resumeDate)}.`,
					);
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
						Pause preparation
					</DialogTitle>
					<DialogDescription className="text-sm text-muted-foreground">
						Take a break from your weekly Sprint.
					</DialogDescription>
				</DialogHeader>

				<form
					noValidate
					onSubmit={handleSubmit}
					className="flex flex-col gap-5 pt-1"
				>
					{submitError ? <FormErrorAlert message={submitError} /> : null}

					{/* Reason */}
					<div className="flex flex-col gap-2">
						<Label
							htmlFor="pause-reason-select"
							className="text-sm font-semibold text-foreground"
						>
							Reason
						</Label>
						<Select
							value={reasonType}
							disabled={isPending}
							onValueChange={(value) => setReasonType(value as PauseReasonType)}
						>
							<SelectTrigger
								id="pause-reason-select"
								className="h-11 w-full bg-card text-sm"
							>
								<SelectValue placeholder="Select a reason" />
							</SelectTrigger>
							<SelectContent>
								{PAUSE_REASON_OPTIONS.map((opt) => (
									<SelectItem
										key={opt.value}
										value={opt.value}
										className="text-sm"
									>
										{opt.label}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>

					{/* Start date & End date */}
					<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
						<div className="flex flex-col gap-1.5">
							<Label
								htmlFor="pause-start-date"
								className="text-sm font-semibold text-foreground"
							>
								Start date
							</Label>
							<Input
								id="pause-start-date"
								type="date"
								disabled={isPending}
								min={sprint.todayDate}
								max={passExpiryDate ?? undefined}
								value={startDate}
								aria-invalid={preview.error ? true : undefined}
								onChange={(e) => {
									setStartDate(e.target.value);
									setSubmitError(null);
								}}
								className="h-11 bg-card text-sm"
							/>
						</div>

						<div className="flex flex-col gap-1.5">
							<Label
								htmlFor="pause-end-date"
								className="text-sm font-semibold text-foreground"
							>
								End date
							</Label>
							<Input
								id="pause-end-date"
								type="date"
								disabled={isPending}
								min={startDate || sprint.todayDate}
								max={passExpiryDate ?? undefined}
								value={endDate}
								aria-invalid={preview.error ? true : undefined}
								onChange={(e) => {
									setEndDate(e.target.value);
									setSubmitError(null);
								}}
								className="h-11 bg-card text-sm"
							/>
						</div>
					</div>

					{preview.error ? (
						<FieldError className="text-xs">{preview.error}</FieldError>
					) : null}

					{/* Resume preview highlight box */}
					{preview.valid && preview.resumeDate ? (
						<div className="flex items-start gap-3.5 bg-surface px-4 py-4 dark:bg-surface-strong/75">
							<CalendarCheckIcon
								className="mt-0.5 size-6 shrink-0 stroke-[1.7] text-primary"
								aria-hidden="true"
							/>
							<div className="min-w-0">
								<p className="text-sm font-bold text-foreground sm:text-[15px]">
									Your Sprint resumes on{" "}
									{formatPauseDisplayDate(preview.resumeDate)}
								</p>
								<p className="mt-0.5 text-xs text-muted-foreground tabular-nums sm:text-[13px]">
									{preview.calendarDays}{" "}
									{preview.calendarDays === 1
										? "calendar day"
										: "calendar days"}{" "}
									· {preview.preparationDays}{" "}
									{preview.preparationDays === 1
										? "preparation day"
										: "preparation days"}
								</p>
							</div>
						</div>
					) : null}

					{/* Approval notice & reason field when admin approval is required */}
					{preview.requiresApproval ? (
						<div className="flex flex-col gap-2 border border-border bg-surface p-3.5">
							<p className="text-xs font-medium text-foreground">
								{preview.approvalReason ??
									"This break requires administrator approval before taking effect."}
							</p>
							<Label
								htmlFor="pause-approval-details"
								className="text-xs font-semibold text-foreground"
							>
								Brief explanation for review
							</Label>
							<Textarea
								id="pause-approval-details"
								rows={3}
								disabled={isPending}
								value={reasonDetails}
								placeholder="Share your exam dates or reason for the extended break (at least 10 characters)…"
								aria-invalid={
									reasonDetails.length > 0 && detailsInvalid ? true : undefined
								}
								onChange={(e) => setReasonDetails(e.target.value)}
								className="bg-card text-sm"
							/>
							{reasonDetails.length > 0 && detailsInvalid ? (
								<FieldError className="text-xs">
									Please enter at least 10 characters for review.
								</FieldError>
							) : null}
						</div>
					) : null}

					{/* Confirmed interview booking conflict check */}
					{preview.conflictingAppointments.length > 0 ? (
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
									Booked interview overlaps these dates
								</p>
								{preview.conflictingAppointments.map((appt) => (
									<p key={appt.id} className="text-muted-foreground">
										{appt.title} on {formatPauseDisplayDate(appt.calendarDate)}{" "}
										({appt.scheduledTimeLabel}) will remain scheduled unless you
										reschedule it from Interviews.
									</p>
								))}
							</div>
						</div>
					) : null}

					{/* Policy impact checklist matching 05-Pause-Preparation.png */}
					<ul className="flex flex-col gap-2.5 text-sm text-foreground">
						<li className="flex items-start gap-3">
							<CalendarOffIcon
								className="mt-0.5 size-4 shrink-0 text-primary"
								aria-hidden="true"
							/>
							<span>
								{preview.requiresApproval
									? "Paused days are excluded from consistency once approved."
									: "Paused days won't count toward consistency."}
							</span>
						</li>
						<li className="flex items-start gap-3">
							<ShieldCheckIcon
								className="mt-0.5 size-4 shrink-0 text-primary"
								aria-hidden="true"
							/>
							<span>
								{preview.requiresApproval
									? "Skill freshness protection begins once approved."
									: "Skill freshness is protected during the pause."}
							</span>
						</li>
						<li className="flex items-start gap-3">
							<ClockIcon
								className="mt-0.5 size-4 shrink-0 text-primary"
								aria-hidden="true"
							/>
							<span>
								{passExpiryLabel
									? `Your pass still expires on ${passExpiryLabel}.`
									: "Preparation pauses do not extend subscription expiry."}
							</span>
						</li>
					</ul>

					<DialogFooter className="gap-2.5 pt-2 sm:flex-row sm:justify-end">
						<Button
							type="button"
							variant="outline"
							size="lg"
							disabled={isPending}
							onClick={() => onOpenChange(false)}
							className="h-10 sm:px-5"
						>
							Cancel
						</Button>
						<Button
							type="submit"
							size="lg"
							disabled={!preview.valid || detailsInvalid || isPending}
							className="h-10 sm:px-6"
						>
							{isPending
								? preview.requiresApproval
									? "Submitting…"
									: "Confirming…"
								: preview.requiresApproval
									? "Request Approval"
									: "Confirm Pause"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
