"use client";

import {
	ArrowRightIcon,
	ChevronLeftIcon,
	ChevronRightIcon,
	GlobeIcon,
	LockIcon,
	PlusIcon,
	Trash2Icon,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { getErrorMessage } from "@/api/errors";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { addCalendarDays, toDhakaDateString } from "@/lib/dhaka-date";
import { cn } from "@/lib/utils";
import { resolveMentorOnboardingModel } from "../../lib/onboarding-state";
import {
	formatDhakaFullDayHeading,
	formatDhakaWeekHeaderRange,
	formatIsoSlotRangeDhaka,
	getDhakaWeekDays,
	getDhakaWeekStart,
} from "../../lib/schedule-utils";
import CandidatePreparationSheet from "../../shared/components/CandidatePreparationSheet";
import ScoringGuideSheet from "../../shared/components/ScoringGuideSheet";
import {
	useDeleteAvailabilitySlot,
	useMentorCalibrationAssessments,
	useMentorCapacityAndTracks,
	useMentorProfile,
	useMentorWeeklyCalendar,
} from "../../shared/hooks/use-mentor-queries";
import { useMentorUi } from "../../shared/MentorUiContext";
import AddAvailabilityDialog from "../components/AddAvailabilityDialog";

export default function MentorAvailabilityScreen() {
	const [todayDhaka, setTodayDhaka] = useState<string | null>(null);
	const [selectedDate, setSelectedDate] = useState<string | null>(null);
	const [weekStart, setWeekStart] = useState<string | null>(null);

	useEffect(() => {
		const today = toDhakaDateString();
		setTodayDhaka(today);
		setSelectedDate(today);
		setWeekStart(getDhakaWeekStart(today));
	}, []);

	const [addOpen, setAddOpen] = useState(false);
	const [detailInterviewId, setDetailInterviewId] = useState<string | null>(
		null,
	);
	const [guideInterviewId, setGuideInterviewId] = useState<string | null>(null);

	const { openProfileSheet } = useMentorUi();
	const profileQuery = useMentorProfile();
	const assessmentsQuery = useMentorCalibrationAssessments({ limit: 20 });
	const calendarQuery = useMentorWeeklyCalendar({
		weekStartDate: weekStart ?? undefined,
	});
	const capacityQuery = useMentorCapacityAndTracks(weekStart ?? undefined);
	const deleteSlotMutation = useDeleteAvailabilitySlot();

	const onboardingModel = useMemo(() => {
		if (!profileQuery.data) return null;
		return resolveMentorOnboardingModel({
			profile: profileQuery.data,
			assessments: assessmentsQuery.data?.items ?? [],
		});
	}, [assessmentsQuery.data?.items, profileQuery.data]);

	const canManageAvailability = onboardingModel?.canManageAvailability ?? true;

	const resolvedWeekStart =
		weekStart ?? calendarQuery.data?.weekStartDate ?? null;
	const resolvedSelectedDate =
		selectedDate ?? calendarQuery.data?.days[0]?.dateDhaka ?? resolvedWeekStart;

	const weekDays = useMemo(
		() => (resolvedWeekStart ? getDhakaWeekDays(resolvedWeekStart) : []),
		[resolvedWeekStart],
	);

	const daysByDate = useMemo(() => {
		const map = new Map<
			string,
			NonNullable<typeof calendarQuery.data>["days"][number]
		>();
		for (const day of calendarQuery.data?.days ?? []) {
			map.set(day.dateDhaka, day);
		}
		return map;
	}, [calendarQuery.data?.days]);

	const activeDaySlots = useMemo(() => {
		if (!resolvedSelectedDate) return [];
		const raw = daysByDate.get(resolvedSelectedDate)?.slots ?? [];
		return raw.filter((slot) => slot.status !== "cancelled");
	}, [daysByDate, resolvedSelectedDate]);

	const handlePrevWeek = () => {
		if (!resolvedWeekStart) return;
		const prevStart = addCalendarDays(resolvedWeekStart, -7);
		setWeekStart(prevStart);
		setSelectedDate(prevStart);
	};

	const handleNextWeek = () => {
		if (!resolvedWeekStart) return;
		const nextStart = addCalendarDays(resolvedWeekStart, 7);
		setWeekStart(nextStart);
		setSelectedDate(nextStart);
	};

	const handleToday = () => {
		const today = todayDhaka ?? toDhakaDateString();
		setWeekStart(getDhakaWeekStart(today));
		setSelectedDate(today);
	};

	const handleRemoveSlot = async (slotId: string, timeRange: string) => {
		try {
			await deleteSlotMutation.mutateAsync(slotId);
			toast.success(`Removed ${timeRange} availability slot.`);
		} catch (error) {
			toast.error(getErrorMessage(error));
		}
	};

	const capacity = calendarQuery.data?.capacity;
	const approvedTracks = capacityQuery.data?.approvedCareerTracks ?? [];

	return (
		<div className="flex flex-col gap-6">
			{/* Header Row */}
			<div className="flex flex-wrap items-start justify-between gap-4">
				<div>
					<h1 className="text-page font-bold tracking-tight text-foreground">
						My Availability
					</h1>
					<p className="mt-1 text-sm text-muted-foreground">
						Choose when learners can book interviews with you.
						{capacity
							? ` · Weekly capacity: ${capacity.activeSlotsCount}/${capacity.weeklyCapacity} slots`
							: ""}
					</p>
				</div>
				<Button
					type="button"
					disabled={
						!resolvedWeekStart ||
						!resolvedSelectedDate ||
						!canManageAvailability
					}
					onClick={() => setAddOpen(true)}
					className="h-10 gap-2 px-4 text-sm font-semibold"
				>
					<PlusIcon className="size-4" aria-hidden="true" />
					Add availability
				</Button>
			</div>

			{onboardingModel && !canManageAvailability ? (
				<section
					role="status"
					className="flex flex-wrap items-center justify-between gap-4 border border-border bg-surface p-5"
				>
					<div className="flex items-start gap-3">
						<span
							aria-hidden="true"
							className="flex size-9 shrink-0 items-center justify-center bg-secondary text-primary"
						>
							<LockIcon className="size-4" />
						</span>
						<div className="min-w-0">
							<p className="text-sm font-semibold text-foreground">
								Availability unlocks after verification and calibration
							</p>
							<p className="mt-0.5 text-xs/relaxed text-muted-foreground">
								{onboardingModel.banner.description}
							</p>
						</div>
					</div>
					<Button
						type="button"
						variant="outline"
						size="sm"
						onClick={() =>
							openProfileSheet({
								tab: "verification",
								assessmentId: onboardingModel.actionableAssessment?.id ?? null,
							})
						}
						className="gap-1.5 border-primary/30 text-primary hover:bg-secondary hover:text-primary"
					>
						<span>{onboardingModel.banner.ctaLabel}</span>
						<ArrowRightIcon className="size-3.5" aria-hidden="true" />
					</Button>
				</section>
			) : null}

			{calendarQuery.isPending || !resolvedWeekStart ? (
				<LoadingState label="Loading weekly availability calendar" />
			) : calendarQuery.isError ? (
				<ErrorState
					description={getErrorMessage(calendarQuery.error)}
					onRetry={() => {
						void calendarQuery.refetch();
						void capacityQuery.refetch();
					}}
				/>
			) : (
				<>
					{/* Monday–Sunday Week Calendar Card */}
					<section
						aria-label="Weekly availability calendar"
						className="border bg-card p-5"
					>
						<div className="flex flex-wrap items-center justify-between gap-3">
							<h2 className="text-base font-bold tracking-tight text-foreground sm:text-lg">
								{formatDhakaWeekHeaderRange(resolvedWeekStart)}
							</h2>
							<div className="flex items-center gap-1.5">
								<Button
									type="button"
									variant="outline"
									size="icon-sm"
									onClick={handlePrevWeek}
									aria-label="Previous week"
									className="size-8"
								>
									<ChevronLeftIcon className="size-4" aria-hidden="true" />
								</Button>
								<Button
									type="button"
									variant="outline"
									size="sm"
									onClick={handleToday}
									className="h-8 px-3 text-xs font-medium"
								>
									Today
								</Button>
								<Button
									type="button"
									variant="outline"
									size="icon-sm"
									onClick={handleNextWeek}
									aria-label="Next week"
									className="size-8"
								>
									<ChevronRightIcon className="size-4" aria-hidden="true" />
								</Button>
							</div>
						</div>

						<div className="mt-4 grid grid-cols-2 border-t border-l sm:grid-cols-4 md:grid-cols-7">
							{weekDays.map((day) => {
								const dayData = daysByDate.get(day.date);
								const count =
									(dayData?.openCount ?? 0) + (dayData?.bookedCount ?? 0);
								const isSelected = day.date === resolvedSelectedDate;
								const isToday = day.date === todayDhaka;

								return (
									<button
										key={day.date}
										type="button"
										onClick={() => setSelectedDate(day.date)}
										aria-pressed={isSelected}
										className={cn(
											"flex cursor-pointer flex-col items-center justify-center gap-1 border-r border-b px-3 py-4 text-center transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
											isSelected
												? "bg-primary text-primary-foreground"
												: "bg-card text-foreground hover:bg-surface",
										)}
									>
										<span
											className={cn(
												"text-xs font-medium",
												isSelected
													? "text-primary-foreground/85"
													: "text-muted-foreground",
											)}
										>
											{day.shortDay}
										</span>
										<span className="text-2xl font-bold tracking-tight tabular-nums">
											{day.dayNumberPadded}
										</span>
										<span
											className={cn(
												"text-xs",
												isSelected
													? "text-primary-foreground/90"
													: count > 0
														? "text-foreground/80"
														: "text-muted-foreground",
											)}
										>
											{count === 0
												? "No slots"
												: `${count} ${count === 1 ? "slot" : "slots"}`}
										</span>
										{isToday && !isSelected ? (
											<span className="sr-only">(Today)</span>
										) : null}
									</button>
								);
							})}
						</div>
					</section>

					{/* Selected Day Slots Section */}
					{resolvedSelectedDate ? (
						<section
							aria-label="Selected day slots"
							className="flex flex-col gap-3"
						>
							<div className="flex flex-wrap items-center justify-between gap-2">
								<h2 className="text-lg font-bold tracking-tight text-foreground sm:text-xl">
									{formatDhakaFullDayHeading(resolvedSelectedDate)}
								</h2>
								<span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
									<GlobeIcon
										className="size-4 text-primary"
										aria-hidden="true"
									/>
									Bangladesh time (UTC+6)
								</span>
							</div>

							<div className="border bg-card">
								{activeDaySlots.length === 0 ? (
									<div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
										<p className="text-sm font-medium text-foreground">
											No availability slots on{" "}
											{formatDhakaFullDayHeading(resolvedSelectedDate)}.
										</p>
										<p className="max-w-md text-xs text-muted-foreground">
											Add 10-minute slots for your approved Career Tracks.
											Booked slots are protected from accidental deletion.
										</p>
										{canManageAvailability ? (
											<Button
												type="button"
												variant="outline"
												size="sm"
												onClick={() => setAddOpen(true)}
												className="gap-1.5"
											>
												<PlusIcon className="size-3.5" aria-hidden="true" />
												Add availability for this day
											</Button>
										) : null}
									</div>
								) : (
									<Table>
										<TableHeader>
											<TableRow className="bg-surface/70 hover:bg-surface/70">
												<TableHead className="px-5 py-3 text-xs font-semibold text-foreground">
													Time
												</TableHead>
												<TableHead className="px-5 py-3 text-xs font-semibold text-foreground">
													Career Track
												</TableHead>
												<TableHead className="px-5 py-3 text-xs font-semibold text-foreground">
													Status
												</TableHead>
												<TableHead className="px-5 py-3 text-right text-xs font-semibold text-foreground">
													Action
												</TableHead>
											</TableRow>
										</TableHeader>
										<TableBody>
											{activeDaySlots.map((slot) => {
												const timeRange = formatIsoSlotRangeDhaka(
													slot.slotStartAt,
													slot.slotEndAt,
												);
												const isCompleted =
													slot.status === "booked" &&
													slot.interviewStatus === "completed";
												const isBooked =
													slot.status === "booked" && !isCompleted;
												const isOpen = slot.status === "open";

												return (
													<TableRow key={slot.id}>
														<TableCell className="px-5 py-3.5 text-sm font-medium tabular-nums text-foreground">
															{timeRange}
														</TableCell>
														<TableCell className="px-5 py-3.5 text-sm text-foreground">
															{slot.careerTrackName}
														</TableCell>
														<TableCell className="px-5 py-3.5">
															<Badge
																variant="secondary"
																className={cn(
																	"min-w-20 justify-center text-xs font-medium",
																	isCompleted &&
																		"bg-muted text-muted-foreground",
																	isBooked && "bg-secondary text-primary",
																	isOpen && "bg-success/15 text-success",
																)}
															>
																{isCompleted
																	? "Completed"
																	: isBooked
																		? "Booked"
																		: "Available"}
															</Badge>
														</TableCell>
														<TableCell className="px-5 py-3.5 text-right">
															{isOpen ? (
																<button
																	type="button"
																	disabled={deleteSlotMutation.isPending}
																	onClick={() =>
																		void handleRemoveSlot(slot.id, timeRange)
																	}
																	className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:text-destructive hover:underline disabled:opacity-50"
																>
																	<Trash2Icon
																		className="size-3.5"
																		aria-hidden="true"
																	/>
																	Remove
																</button>
															) : slot.bookedInterviewId ? (
																<button
																	type="button"
																	onClick={() =>
																		setDetailInterviewId(slot.bookedInterviewId)
																	}
																	className="cursor-pointer text-sm font-semibold text-primary underline-offset-4 hover:underline"
																>
																	View details
																</button>
															) : (
																<span className="text-xs text-muted-foreground">
																	Protected
																</span>
															)}
														</TableCell>
													</TableRow>
												);
											})}
										</TableBody>
									</Table>
								)}
							</div>
						</section>
					) : null}

					{resolvedSelectedDate ? (
						<AddAvailabilityDialog
							open={addOpen}
							onOpenChange={setAddOpen}
							weekStartDate={resolvedWeekStart}
							selectedDate={resolvedSelectedDate}
							approvedTracks={approvedTracks}
							weeklyCapacity={capacity?.weeklyCapacity ?? 5}
							remainingCapacity={capacity?.remainingCapacity ?? 0}
						/>
					) : null}
				</>
			)}

			<CandidatePreparationSheet
				interviewId={detailInterviewId}
				open={Boolean(detailInterviewId)}
				onOpenChange={(open) => {
					if (!open) setDetailInterviewId(null);
				}}
				onOpenScoringGuide={(id) => setGuideInterviewId(id)}
			/>

			<ScoringGuideSheet
				interviewId={guideInterviewId}
				open={Boolean(guideInterviewId)}
				onOpenChange={(open) => {
					if (!open) setGuideInterviewId(null);
				}}
			/>
		</div>
	);
}
