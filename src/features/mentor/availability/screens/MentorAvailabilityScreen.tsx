"use client";

import {
	ChevronLeftIcon,
	ChevronRightIcon,
	GlobeIcon,
	PlusIcon,
	Trash2Icon,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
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
import { addCalendarDays } from "@/lib/dhaka-date";
import { cn } from "@/lib/utils";
import {
	canRemoveSlot,
	formatDhakaFullDayHeading,
	formatDhakaWeekHeaderRange,
	formatSlotTimeRange,
	getDhakaWeekDays,
	getDhakaWeekStart,
} from "../../lib/schedule-utils";
import CandidatePreparationSheet from "../../shared/components/CandidatePreparationSheet";
import ScoringGuideSheet from "../../shared/components/ScoringGuideSheet";
import { useMentorStore } from "../../store/MentorStoreContext";
import type { MentorInterview, MentorTrackId } from "../../types";
import AddAvailabilityDialog from "../components/AddAvailabilityDialog";

export default function MentorAvailabilityScreen() {
	const { todayDhaka, slots, interviews, removeAvailabilitySlot } =
		useMentorStore();

	const [selectedDate, setSelectedDate] = useState(todayDhaka);
	const [weekStart, setWeekStart] = useState(() =>
		getDhakaWeekStart(todayDhaka),
	);
	const [addOpen, setAddOpen] = useState(false);
	const [detailInterview, setDetailInterview] =
		useState<MentorInterview | null>(null);
	const [guideTrackId, setGuideTrackId] = useState<MentorTrackId | null>(null);

	const weekDays = useMemo(() => getDhakaWeekDays(weekStart), [weekStart]);

	const slotCountsByDate = useMemo(() => {
		const map = new Map<string, number>();
		for (const slot of slots) {
			map.set(slot.date, (map.get(slot.date) ?? 0) + 1);
		}
		return map;
	}, [slots]);

	const daySlots = useMemo(
		() =>
			slots
				.filter((s) => s.date === selectedDate)
				.sort((a, b) => a.startMinute - b.startMinute),
		[selectedDate, slots],
	);

	const handlePrevWeek = () => {
		const prevStart = addCalendarDays(weekStart, -7);
		setWeekStart(prevStart);
		setSelectedDate(prevStart);
	};

	const handleNextWeek = () => {
		const nextStart = addCalendarDays(weekStart, 7);
		setWeekStart(nextStart);
		setSelectedDate(nextStart);
	};

	const handleToday = () => {
		setWeekStart(getDhakaWeekStart(todayDhaka));
		setSelectedDate(todayDhaka);
	};

	const handleRemoveSlot = (slotId: string, timeRange: string) => {
		const result = removeAvailabilitySlot(slotId);
		if (result.removed) {
			toast.success(`Removed ${timeRange} availability slot.`);
		} else if (result.reason) {
			toast.error(result.reason);
		}
	};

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
					</p>
				</div>
				<Button
					type="button"
					onClick={() => setAddOpen(true)}
					className="h-10 gap-2 px-4 text-sm font-semibold"
				>
					<PlusIcon className="size-4" aria-hidden="true" />
					Add availability
				</Button>
			</div>

			{/* Monday–Sunday Week Calendar Card */}
			<section
				aria-label="Weekly availability calendar"
				className="border bg-card p-5"
			>
				<div className="flex flex-wrap items-center justify-between gap-3">
					<h2 className="text-base font-bold tracking-tight text-foreground sm:text-lg">
						{formatDhakaWeekHeaderRange(weekStart)}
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
						const count = slotCountsByDate.get(day.date) ?? 0;
						const isSelected = day.date === selectedDate;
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
			<section aria-label="Selected day slots" className="flex flex-col gap-3">
				<div className="flex flex-wrap items-center justify-between gap-2">
					<h2 className="text-lg font-bold tracking-tight text-foreground sm:text-xl">
						{formatDhakaFullDayHeading(selectedDate)}
					</h2>
					<span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
						<GlobeIcon className="size-4 text-primary" aria-hidden="true" />
						Bangladesh time (UTC+6)
					</span>
				</div>

				<div className="border bg-card">
					{daySlots.length === 0 ? (
						<div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
							<p className="text-sm font-medium text-foreground">
								No availability slots on{" "}
								{formatDhakaFullDayHeading(selectedDate)}.
							</p>
							<p className="max-w-md text-xs text-muted-foreground">
								Add 10-minute slots for your approved Career Tracks. Booked
								slots are automatically protected from accidental removal.
							</p>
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
								{daySlots.map((slot) => {
									const timeRange = formatSlotTimeRange(
										slot.startMinute,
										slot.endMinute,
									);
									const linkedInterview = slot.interviewId
										? (interviews.find((i) => i.id === slot.interviewId) ??
											null)
										: null;
									const removable = canRemoveSlot(slot);

									return (
										<TableRow key={slot.id}>
											<TableCell className="px-5 py-3.5 text-sm font-medium tabular-nums text-foreground">
												{timeRange}
											</TableCell>
											<TableCell className="px-5 py-3.5 text-sm text-foreground">
												{slot.trackName}
											</TableCell>
											<TableCell className="px-5 py-3.5">
												<Badge
													variant="secondary"
													className={cn(
														"min-w-20 justify-center text-xs font-medium",
														slot.status === "completed" &&
															"bg-muted text-muted-foreground",
														slot.status === "booked" &&
															"bg-secondary text-primary",
														slot.status === "available" &&
															"bg-success/15 text-success",
													)}
												>
													{slot.status === "completed"
														? "Completed"
														: slot.status === "booked"
															? "Booked"
															: "Available"}
												</Badge>
											</TableCell>
											<TableCell className="px-5 py-3.5 text-right">
												{removable ? (
													<button
														type="button"
														onClick={() => handleRemoveSlot(slot.id, timeRange)}
														className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:text-destructive hover:underline"
													>
														<Trash2Icon
															className="size-3.5"
															aria-hidden="true"
														/>
														Remove
													</button>
												) : linkedInterview ? (
													<button
														type="button"
														onClick={() => setDetailInterview(linkedInterview)}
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

			<AddAvailabilityDialog
				open={addOpen}
				onOpenChange={setAddOpen}
				selectedDate={selectedDate}
			/>

			<CandidatePreparationSheet
				interview={detailInterview}
				open={Boolean(detailInterview)}
				onOpenChange={(open) => {
					if (!open) setDetailInterview(null);
				}}
				onOpenScoringGuide={(trackId) => setGuideTrackId(trackId)}
			/>

			{guideTrackId ? (
				<ScoringGuideSheet
					trackId={guideTrackId}
					open={Boolean(guideTrackId)}
					onOpenChange={(open) => {
						if (!open) setGuideTrackId(null);
					}}
				/>
			) : null}
		</div>
	);
}
