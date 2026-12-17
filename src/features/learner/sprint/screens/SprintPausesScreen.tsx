"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
	ArrowLeftIcon,
	CalendarClockIcon,
	CheckCircle2Icon,
	ClockIcon,
	InfoIcon,
	LockIcon,
	PauseCircleIcon,
	Trash2Icon,
	XCircleIcon,
} from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import type {
	ExtendedPauseRequestView,
	PauseQuotaSummary,
} from "@/api/contracts/learner/sprint";
import { getErrorMessage } from "@/api/errors";
import AppLink from "@/components/shared/AppLink";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import SubmitButton from "@/components/shared/SubmitButton";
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
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { LEARNER_ROUTES } from "@/config/routes";
import { useLearnerJourney } from "@/features/learner/shared/hooks/use-learner-queries";
import {
	useCancelSelfPause,
	useDeclareSelfPause,
	useExtendedPauseRequests,
	usePauseSummary,
	useSubmitExtendedPause,
} from "@/features/learner/sprint/hooks/use-sprint";
import {
	EXTENDED_PAUSE_CATEGORY_OPTIONS,
	getDayTypeLabel,
	getExtendedCategoryLabel,
	getPauseRequestStatusLabel,
	SELF_PAUSE_TYPE_OPTIONS,
} from "@/features/learner/sprint/lib/sprint-labels";
import {
	type DeclareSelfPauseFormValues,
	declareSelfPauseFormSchema,
	type ExtendedPauseFormValues,
	extendedPauseFormSchema,
} from "@/features/learner/sprint/schemas";
import {
	addCalendarDays,
	formatCalendarDate,
	formatIsoTimestampInDhaka,
} from "@/lib/dhaka-date";
import { cn } from "@/lib/utils";

function ExtendedRequestStatusBadge({
	status,
}: {
	status: ExtendedPauseRequestView["status"];
}) {
	const label = getPauseRequestStatusLabel(status);
	if (status === "approved") {
		return (
			<span className="inline-flex items-center gap-1 border border-success/35 bg-success/5 px-2 py-0.5 font-mono text-[11px] font-medium text-success">
				<CheckCircle2Icon className="size-3" aria-hidden="true" />
				{label}
			</span>
		);
	}
	if (status === "rejected") {
		return (
			<span className="inline-flex items-center gap-1 border border-destructive/35 bg-destructive/5 px-2 py-0.5 font-mono text-[11px] font-medium text-destructive">
				<XCircleIcon className="size-3" aria-hidden="true" />
				{label}
			</span>
		);
	}
	return (
		<span className="inline-flex items-center gap-1 border border-warning/40 bg-warning/5 px-2 py-0.5 font-mono text-[11px] font-medium text-warning">
			<ClockIcon className="size-3" aria-hidden="true" />
			{label}
		</span>
	);
}

function SelfPauseForm({ summary }: { summary: PauseQuotaSummary }) {
	const declarePause = useDeclareSelfPause();
	const todayDhaka = summary.todayDate;
	const defaultDate = addCalendarDays(todayDhaka, 1);

	const form = useForm<DeclareSelfPauseFormValues>({
		resolver: zodResolver(declareSelfPauseFormSchema),
		defaultValues: {
			dayType: "rest",
			startDate: defaultDate,
			endDate: "",
			note: "",
		},
	});

	const { errors } = form.formState;

	const onSubmit = form.handleSubmit((values) => {
		declarePause.mutate(
			{
				dayType: values.dayType,
				startDate: values.startDate,
				endDate: values.endDate?.trim() || undefined,
				note: values.note?.trim() || undefined,
			},
			{
				onSuccess: (result) => {
					toast.success(
						`Scheduled ${result.affectedDates.length} day${result.affectedDates.length === 1 ? "" : "s"} as ${getDayTypeLabel(result.dayType, result.pauseStatus).toLowerCase()}. Pass expiry remains unchanged.`,
					);
					form.reset({
						dayType: values.dayType,
						startDate: addCalendarDays(result.endDate, 1),
						endDate: "",
						note: "",
					});
				},
				onError: (error) => {
					toast.error(getErrorMessage(error));
				},
			},
		);
	});

	return (
		<form
			noValidate
			onSubmit={onSubmit}
			className="flex flex-col gap-6 border bg-background p-6"
		>
			<div className="flex flex-col gap-1">
				<h3 className="text-base font-semibold text-foreground">
					Declare a rest day, exam pause, or holiday pause
				</h3>
				<p className="text-xs/relaxed text-muted-foreground">
					Self-declared pauses apply immediately within your configured
					allowances (up to{" "}
					{summary.config.limits.requireAdminApprovalAboveDays} consecutive
					break days without review).
				</p>
			</div>

			<Controller
				control={form.control}
				name="dayType"
				render={({ field }) => (
					<Field className="gap-2">
						<p className="text-sm font-medium text-foreground">Pause type</p>
						<RadioGroup
							value={field.value}
							onValueChange={field.onChange}
							className="flex flex-col gap-2.5"
						>
							{SELF_PAUSE_TYPE_OPTIONS.map((opt) => {
								const selected = field.value === opt.value;
								return (
									<Label
										key={opt.value}
										htmlFor={`self-pause-${opt.value}`}
										className={cn(
											"flex cursor-pointer items-start gap-3 border p-3.5 font-normal transition-colors",
											selected
												? "border-primary bg-surface ring-1 ring-primary"
												: "border-border bg-background hover:border-primary/40",
										)}
									>
										<RadioGroupItem
											id={`self-pause-${opt.value}`}
											value={opt.value}
											className="mt-0.5"
										/>
										<div>
											<p className="text-sm font-semibold text-foreground">
												{opt.label}
											</p>
											<p className="mt-0.5 text-xs/relaxed text-muted-foreground">
												{opt.description}
											</p>
										</div>
									</Label>
								);
							})}
						</RadioGroup>
					</Field>
				)}
			/>

			<div className="grid gap-4 sm:grid-cols-2">
				<Field
					data-invalid={errors.startDate ? true : undefined}
					className="gap-1.5"
				>
					<FieldLabel htmlFor="self-pause-start">Start date</FieldLabel>
					<Input
						id="self-pause-start"
						type="date"
						min={todayDhaka}
						max={summary.passWindow.passExpiryDate ?? undefined}
						aria-invalid={errors.startDate ? true : undefined}
						{...form.register("startDate")}
					/>
					{errors.startDate ? (
						<FieldError className="text-xs">
							{errors.startDate.message}
						</FieldError>
					) : null}
				</Field>

				<Field
					data-invalid={errors.endDate ? true : undefined}
					className="gap-1.5"
				>
					<FieldLabel htmlFor="self-pause-end">
						End date{" "}
						<span className="font-normal text-muted-foreground">
							(optional)
						</span>
					</FieldLabel>
					<Input
						id="self-pause-end"
						type="date"
						min={todayDhaka}
						max={summary.passWindow.passExpiryDate ?? undefined}
						aria-invalid={errors.endDate ? true : undefined}
						{...form.register("endDate")}
					/>
					{errors.endDate ? (
						<FieldError className="text-xs">
							{errors.endDate.message}
						</FieldError>
					) : null}
				</Field>
			</div>

			<Field data-invalid={errors.note ? true : undefined} className="gap-1.5">
				<FieldLabel htmlFor="self-pause-note">
					Reason or note{" "}
					<span className="font-normal text-muted-foreground">(optional)</span>
				</FieldLabel>
				<Input
					id="self-pause-note"
					placeholder="e.g., University midterm exam or family holiday"
					{...form.register("note")}
				/>
				{errors.note ? (
					<FieldError className="text-xs">{errors.note.message}</FieldError>
				) : null}
			</Field>

			<SubmitButton
				pending={declarePause.isPending}
				pendingLabel="Saving pause…"
				className="w-full sm:w-fit"
			>
				Save Pause
			</SubmitButton>
		</form>
	);
}

function ExtendedPauseForm({ summary }: { summary: PauseQuotaSummary }) {
	const submitExtended = useSubmitExtendedPause();
	const todayDhaka = summary.todayDate;
	const defaultStart = addCalendarDays(todayDhaka, 7);
	const defaultEnd = addCalendarDays(todayDhaka, 14);

	const form = useForm<ExtendedPauseFormValues>({
		resolver: zodResolver(extendedPauseFormSchema),
		defaultValues: {
			pauseCategory: "exam",
			startDate: defaultStart,
			endDate: defaultEnd,
			reason: "",
		},
	});

	const { errors } = form.formState;

	const onSubmit = form.handleSubmit((values) => {
		submitExtended.mutate(values, {
			onSuccess: () => {
				toast.success(
					"Extended pause request submitted for Platform Admin review.",
				);
				form.reset({
					pauseCategory: values.pauseCategory,
					startDate: defaultStart,
					endDate: defaultEnd,
					reason: "",
				});
			},
			onError: (error) => {
				toast.error(getErrorMessage(error));
			},
		});
	});

	return (
		<form
			noValidate
			onSubmit={onSubmit}
			className="flex flex-col gap-5 border bg-background p-6"
		>
			<div className="flex flex-col gap-1">
				<h3 className="text-base font-semibold text-foreground">
					Request an extended or exceptional pause
				</h3>
				<p className="text-xs/relaxed text-muted-foreground">
					Use this form when you need more than{" "}
					{summary.config.limits.requireAdminApprovalAboveDays} consecutive
					pause days or have exceeded self-declared allowances due to exams,
					health, or emergencies.
				</p>
			</div>

			<Controller
				control={form.control}
				name="pauseCategory"
				render={({ field }) => (
					<Field className="gap-1.5">
						<FieldLabel htmlFor="ext-pause-category">Category</FieldLabel>
						<Select value={field.value} onValueChange={field.onChange}>
							<SelectTrigger id="ext-pause-category" className="w-full">
								<SelectValue placeholder="Select a category" />
							</SelectTrigger>
							<SelectContent>
								{EXTENDED_PAUSE_CATEGORY_OPTIONS.map((opt) => (
									<SelectItem key={opt.value} value={opt.value}>
										{opt.label}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</Field>
				)}
			/>

			<div className="grid gap-4 sm:grid-cols-2">
				<Field
					data-invalid={errors.startDate ? true : undefined}
					className="gap-1.5"
				>
					<FieldLabel htmlFor="ext-pause-start">Start date</FieldLabel>
					<Input
						id="ext-pause-start"
						type="date"
						min={summary.passWindow.passStartDate ?? undefined}
						max={summary.passWindow.passExpiryDate ?? undefined}
						aria-invalid={errors.startDate ? true : undefined}
						{...form.register("startDate")}
					/>
					{errors.startDate ? (
						<FieldError className="text-xs">
							{errors.startDate.message}
						</FieldError>
					) : null}
				</Field>

				<Field
					data-invalid={errors.endDate ? true : undefined}
					className="gap-1.5"
				>
					<FieldLabel htmlFor="ext-pause-end">End date</FieldLabel>
					<Input
						id="ext-pause-end"
						type="date"
						min={summary.passWindow.passStartDate ?? undefined}
						max={summary.passWindow.passExpiryDate ?? undefined}
						aria-invalid={errors.endDate ? true : undefined}
						{...form.register("endDate")}
					/>
					{errors.endDate ? (
						<FieldError className="text-xs">
							{errors.endDate.message}
						</FieldError>
					) : null}
				</Field>
			</div>

			<Field
				data-invalid={errors.reason ? true : undefined}
				className="gap-1.5"
			>
				<FieldLabel htmlFor="ext-pause-reason">Reason for request</FieldLabel>
				<Textarea
					id="ext-pause-reason"
					rows={4}
					placeholder="Describe your exam schedule, medical recovery, or exceptional circumstance (at least 10 characters)…"
					aria-invalid={errors.reason ? true : undefined}
					{...form.register("reason")}
				/>
				{errors.reason ? (
					<FieldError className="text-xs">{errors.reason.message}</FieldError>
				) : null}
			</Field>

			<div className="flex gap-2.5 border-l-2 border-primary bg-surface px-4 py-3 text-xs/relaxed text-muted-foreground">
				<InfoIcon
					className="mt-0.5 size-4 shrink-0 text-primary"
					aria-hidden="true"
				/>
				<p>
					Extended pause requests are reviewed by Platform Admin and are never
					auto-approved. Pending or rejected requests do not receive Consistency
					exclusion or freshness-decay suspension. Approved pauses never extend
					the 3-Month Pass expiry date.
				</p>
			</div>

			<SubmitButton
				pending={submitExtended.isPending}
				pendingLabel="Submitting request…"
				className="w-full sm:w-fit"
			>
				Submit Extended Pause Request
			</SubmitButton>
		</form>
	);
}

export default function SprintPausesView() {
	const journey = useLearnerJourney();
	const hasEnrollment = Boolean(journey.data?.enrollment);
	const pauseSummary = usePauseSummary(hasEnrollment);
	const extendedRequests = useExtendedPauseRequests(hasEnrollment);
	const cancelPause = useCancelSelfPause();
	const [cancelDate, setCancelDate] = useState<string | null>(null);

	if (
		journey.isPending ||
		(hasEnrollment && (pauseSummary.isPending || extendedRequests.isPending))
	) {
		return <LoadingState label="Loading pause settings" />;
	}
	if (journey.isError) return <ErrorState onRetry={() => journey.refetch()} />;
	if (!hasEnrollment || pauseSummary.isError || !pauseSummary.data) {
		return (
			<ErrorState
				title="Pause management unavailable"
				description="Select a Career Track first to view rest day and pause rules."
				onRetry={() => pauseSummary.refetch()}
			/>
		);
	}

	const summary = pauseSummary.data;
	const requests = extendedRequests.data ?? [];
	const isActivePaid = summary.passWindow.hasActivePaidPass;

	const confirmCancel = () => {
		if (!cancelDate) return;
		cancelPause.mutate(cancelDate, {
			onSuccess: () => {
				toast.success(`Pause on ${cancelDate} cancelled.`);
				setCancelDate(null);
			},
			onError: (error) => {
				toast.error(getErrorMessage(error));
				setCancelDate(null);
			},
		});
	};

	return (
		<div className="flex flex-col gap-10">
			<WorkspacePageHeader
				eyebrow="Sprint · Rest & Pauses"
				title="Rest Days and Pause Management"
				description="Plan recovery days, university exams, or holidays openly so your preparation remains sustainable without unfair penalties."
				actions={
					<Button asChild variant="outline" size="lg">
						<AppLink href={LEARNER_ROUTES.sprint}>
							<ArrowLeftIcon data-icon="inline-start" />
							Back to Weekly Sprint
						</AppLink>
					</Button>
				}
			/>

			{/* Configured pause allowances strip */}
			<section
				aria-labelledby="allowances-title"
				className="flex flex-col gap-4"
			>
				<h2 id="allowances-title" className="text-base font-semibold">
					Configured pause allowances
				</h2>
				<dl className="grid gap-px border bg-border sm:grid-cols-2 lg:grid-cols-4">
					<div className="flex flex-col gap-1 bg-background p-4">
						<dt className="text-xs text-muted-foreground">
							Self-declared rest days (this week)
						</dt>
						<dd className="font-mono text-lg font-semibold text-foreground">
							{summary.currentWeek.selfDeclaredRestDaysRemaining} /{" "}
							{summary.config.limits.maxSelfDeclaredRestDaysPerWeek}{" "}
							<span className="text-xs font-normal text-muted-foreground">
								remaining
							</span>
						</dd>
					</div>
					<div className="flex flex-col gap-1 bg-background p-4">
						<dt className="text-xs text-muted-foreground">
							Examination pause (this pass)
						</dt>
						<dd className="font-mono text-lg font-semibold text-foreground">
							{summary.currentPass.selfDeclaredExamPauseDaysRemaining} /{" "}
							{summary.config.limits.maxSelfDeclaredExamPauseDaysPerPass}{" "}
							<span className="text-xs font-normal text-muted-foreground">
								days left
							</span>
						</dd>
					</div>
					<div className="flex flex-col gap-1 bg-background p-4">
						<dt className="text-xs text-muted-foreground">
							Holiday pause (this pass)
						</dt>
						<dd className="font-mono text-lg font-semibold text-foreground">
							{summary.currentPass.selfDeclaredHolidayPauseDaysRemaining} /{" "}
							{summary.config.limits.maxSelfDeclaredHolidayPauseDaysPerPass}{" "}
							<span className="text-xs font-normal text-muted-foreground">
								days left
							</span>
						</dd>
					</div>
					<div className="flex flex-col gap-1 bg-background p-4">
						<dt className="text-xs text-muted-foreground">
							Extended pauses (this pass)
						</dt>
						<dd className="font-mono text-lg font-semibold text-foreground">
							{summary.currentPass.approvedExtendedPauseDaysUsed} approved
							{summary.currentPass.pendingExtendedPauseDaysCount > 0 ? (
								<span className="block text-xs font-normal text-warning">
									{summary.currentPass.pendingExtendedPauseDaysCount} days
									pending review
								</span>
							) : null}
						</dd>
					</div>
				</dl>

				<div className="flex gap-2.5 border-l-2 border-primary bg-surface px-4 py-3 text-xs/relaxed text-foreground">
					<InfoIcon
						className="mt-0.5 size-4 shrink-0 text-primary"
						aria-hidden="true"
					/>
					<p>
						Approved pauses exclude paused days from Consistency, suspend Skill
						Freshness decay (for exam, holiday, and approved extended pauses),
						and preserve your previous history.{" "}
						<strong>
							Pauses never automatically extend your 3-Month Pass expiry date
							{summary.passWindow.passExpiresAt
								? ` (${formatIsoTimestampInDhaka(summary.passWindow.passExpiresAt)})`
								: ""}
							.
						</strong>
					</p>
				</div>
			</section>

			<div className="grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
				{/* Left: Create pause / Extended pause forms */}
				<div className="flex flex-col gap-6 lg:col-span-7">
					{isActivePaid ? (
						<Tabs defaultValue="self" className="gap-5">
							<TabsList
								variant="line"
								className="h-auto w-full justify-start gap-6 border-b p-0"
							>
								<TabsTrigger
									value="self"
									className="h-11 flex-none px-0 text-sm after:bg-primary data-active:text-primary"
								>
									Rest, Exam &amp; Holiday
								</TabsTrigger>
								<TabsTrigger
									value="extended"
									className="h-11 flex-none px-0 text-sm after:bg-primary data-active:text-primary"
								>
									Extended Pause Request
								</TabsTrigger>
							</TabsList>
							<TabsContent value="self">
								<SelfPauseForm summary={summary} />
							</TabsContent>
							<TabsContent value="extended">
								<ExtendedPauseForm summary={summary} />
							</TabsContent>
						</Tabs>
					) : (
						<div className="flex flex-col gap-4 border bg-surface p-6">
							<div className="flex items-start gap-3">
								<LockIcon
									className="mt-0.5 size-5 shrink-0 text-muted-foreground"
									aria-hidden="true"
								/>
								<div className="flex flex-col gap-1">
									<h3 className="text-base font-semibold">
										Active 3-Month Pass required to schedule pauses
									</h3>
									<p className="text-sm/relaxed text-muted-foreground">
										Existing pause history remains visible below. Activate or
										renew your 3-Month Pass to declare new pauses or submit an
										extended pause request.
									</p>
								</div>
							</div>
							<Button asChild size="lg" className="w-fit">
								<AppLink href={LEARNER_ROUTES.checkout}>
									Go to 3-Month Pass Checkout
								</AppLink>
							</Button>
						</div>
					)}

					{/* Extended pause requests status list */}
					<section
						aria-labelledby="ext-requests-title"
						className="flex flex-col gap-4 pt-2"
					>
						<h2 id="ext-requests-title" className="text-base font-semibold">
							Extended pause requests
						</h2>
						{requests.length === 0 ? (
							<p className="border-y py-5 text-sm text-muted-foreground">
								You have not submitted any extended pause requests for this
								enrollment.
							</p>
						) : (
							<ul className="divide-y border-y">
								{requests.map((req) => (
									<li key={req.id} className="flex flex-col gap-2.5 py-4">
										<div className="flex flex-wrap items-center justify-between gap-2">
											<div className="flex flex-wrap items-center gap-2">
												<span className="text-sm font-semibold text-foreground">
													{getExtendedCategoryLabel(req.pauseCategory)}
												</span>
												<span className="font-mono text-xs text-muted-foreground">
													{formatCalendarDate(req.startDate, {
														month: "short",
														day: "numeric",
													})}{" "}
													– {formatCalendarDate(req.endDate)} (
													{req.requestedDays}d)
												</span>
											</div>
											<ExtendedRequestStatusBadge status={req.status} />
										</div>
										<p className="text-sm/relaxed text-muted-foreground">
											{req.reason}
										</p>
										<p className="font-mono text-[11px] text-muted-foreground">
											{req.status === "approved"
												? "Benefits active: excluded from Consistency & freshness decay suspended. Pass expiry unchanged."
												: req.status === "rejected"
													? "Benefits not applied: rejected requests do not exclude days from Consistency or suspend decay."
													: "Awaiting Platform Admin review: approved-pause benefits do not apply while pending."}
										</p>
										{req.resolutionNote ? (
											<p className="border-l-2 border-border pl-3 text-xs text-foreground">
												Review note: {req.resolutionNote}
											</p>
										) : null}
									</li>
								))}
							</ul>
						)}
					</section>
				</div>

				{/* Right: Upcoming pauses & Pause history */}
				<div className="flex flex-col gap-8 lg:col-span-5">
					<section
						aria-labelledby="upcoming-pauses-title"
						className="flex flex-col gap-4"
					>
						<h2 id="upcoming-pauses-title" className="text-base font-semibold">
							Upcoming &amp; active pauses
						</h2>
						{summary.upcomingAndActivePauses.length === 0 ? (
							<div className="flex items-start gap-3 border-y py-5 text-sm text-muted-foreground">
								<CalendarClockIcon
									className="mt-0.5 size-4 shrink-0"
									aria-hidden="true"
								/>
								<p>No upcoming rest days or pauses declared.</p>
							</div>
						) : (
							<ul className="divide-y border-y">
								{summary.upcomingAndActivePauses.map((item) => {
									const canCancel =
										isActivePaid &&
										item.pauseStatus === "self_declared" &&
										item.dayType !== "extended_pause";
									return (
										<li
											key={item.calendarDate}
											className="flex items-start justify-between gap-3 py-3.5"
										>
											<div className="min-w-0 flex-1">
												<p className="font-mono text-xs font-medium text-foreground">
													{formatCalendarDate(item.calendarDate)}
												</p>
												<p className="mt-0.5 text-sm font-medium text-foreground">
													{getDayTypeLabel(item.dayType, item.pauseStatus)}
												</p>
												<p className="mt-0.5 text-xs text-muted-foreground">
													{item.excludedFromConsistency
														? item.suspendsFreshnessDecay
															? "Excluded from Consistency · Decay suspended"
															: "Excluded from Consistency"
														: "Pending review · Protection not yet active"}
												</p>
												{item.note ? (
													<p className="mt-0.5 text-xs text-muted-foreground">
														{item.note}
													</p>
												) : null}
											</div>
											{canCancel ? (
												<Button
													type="button"
													variant="ghost"
													size="sm"
													onClick={() => setCancelDate(item.calendarDate)}
													className="shrink-0 text-xs text-muted-foreground hover:text-destructive"
												>
													<Trash2Icon data-icon="inline-start" />
													Cancel
												</Button>
											) : null}
										</li>
									);
								})}
							</ul>
						)}
					</section>

					<section
						aria-labelledby="pause-history-title"
						className="flex flex-col gap-4"
					>
						<h2 id="pause-history-title" className="text-base font-semibold">
							Pause history
						</h2>
						{summary.pauseHistory.length === 0 ? (
							<p className="border-y py-5 text-sm text-muted-foreground">
								No past pause days recorded yet.
							</p>
						) : (
							<ul className="divide-y border-y">
								{summary.pauseHistory.map((item) => (
									<li
										key={item.calendarDate}
										className="flex items-start justify-between gap-3 py-3"
									>
										<div className="flex items-start gap-2.5">
											<PauseCircleIcon
												className="mt-0.5 size-4 shrink-0 text-muted-foreground"
												aria-hidden="true"
											/>
											<div>
												<p className="text-sm font-medium text-foreground">
													{getDayTypeLabel(item.dayType, item.pauseStatus)}
												</p>
												<p className="text-xs text-muted-foreground">
													{item.excludedFromConsistency
														? item.suspendsFreshnessDecay
															? "Excluded from Consistency · Decay suspended"
															: "Excluded from Consistency"
														: "Not excluded"}
												</p>
											</div>
										</div>
										<span className="shrink-0 font-mono text-xs text-muted-foreground">
											{formatCalendarDate(item.calendarDate, {
												month: "short",
												day: "numeric",
											})}
										</span>
									</li>
								))}
							</ul>
						)}
					</section>
				</div>
			</div>

			<AlertDialog
				open={Boolean(cancelDate)}
				onOpenChange={(open) => {
					if (!open) setCancelDate(null);
				}}
			>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>Cancel scheduled pause?</AlertDialogTitle>
						<AlertDialogDescription>
							Cancelling your self-declared pause on{" "}
							<strong>
								{cancelDate ? formatCalendarDate(cancelDate) : ""}
							</strong>{" "}
							will return that date to a planned preparation day.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel disabled={cancelPause.isPending}>
							Keep Pause
						</AlertDialogCancel>
						<AlertDialogAction
							disabled={cancelPause.isPending}
							onClick={confirmCancel}
						>
							{cancelPause.isPending ? "Cancelling…" : "Cancel Pause"}
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</div>
	);
}
