"use client";

import {
	AlertCircleIcon,
	CheckIcon,
	ClockIcon,
	GlobeIcon,
	Loader2Icon,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import type {
	MentorCapacityTrack,
	SlotPreviewCandidate,
} from "@/api/contracts/mentor";
import { getErrorMessage } from "@/api/errors";
import { Badge } from "@/components/ui/badge";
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
import { ScrollArea } from "@/components/ui/scroll-area";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { getIsoDayOfWeek } from "@/lib/dhaka-date";
import { cn } from "@/lib/utils";
import {
	formatDhakaFullDayHeading,
	formatHhmmTo12Hour,
	formatIsoSlotRangeDhaka,
} from "../../lib/schedule-utils";
import {
	useBulkCreateSlots,
	usePreviewBulkSlots,
} from "../../shared/hooks/use-mentor-queries";

interface AddAvailabilityDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	weekStartDate: string;
	selectedDate: string;
	approvedTracks: MentorCapacityTrack[];
	weeklyCapacity: number;
	remainingCapacity: number;
}

const TIME_OPTIONS = Array.from({ length: 64 }, (_, index) => {
	// 08:00 to 23:45 in 15-minute increments
	const totalMinutes = 8 * 60 + index * 15;
	const hh = String(Math.floor(totalMinutes / 60)).padStart(2, "0");
	const mm = String(totalMinutes % 60).padStart(2, "0");
	const value = `${hh}:${mm}`;
	return {
		value,
		label: formatHhmmTo12Hour(value),
	};
});

const INTERVAL_OPTIONS = [
	{ value: "10", label: "No gap (every 10 min)" },
	{ value: "15", label: "5 min break (every 15 min)" },
	{ value: "20", label: "10 min break (every 20 min)" },
	{ value: "25", label: "15 min break (every 25 min)" },
	{ value: "30", label: "20 min break (every 30 min)" },
];

const WEEKDAY_PILLS = [
	{ dow: 1, label: "Mon" },
	{ dow: 2, label: "Tue" },
	{ dow: 3, label: "Wed" },
	{ dow: 4, label: "Thu" },
	{ dow: 5, label: "Fri" },
	{ dow: 6, label: "Sat" },
	{ dow: 7, label: "Sun" },
] as const;

function conflictLabel(reason: SlotPreviewCandidate["conflictReason"]): string {
	switch (reason) {
		case "past_time":
			return "In the past";
		case "overlaps_existing_slot":
			return "Overlaps existing slot";
		case "overlaps_generated_slot":
			return "Duplicate slot";
		case "exceeds_weekly_capacity":
			return "Exceeds weekly capacity";
		default:
			return "Unavailable";
	}
}

export default function AddAvailabilityDialog({
	open,
	onOpenChange,
	weekStartDate,
	selectedDate,
	approvedTracks,
	weeklyCapacity,
	remainingCapacity,
}: AddAvailabilityDialogProps) {
	const previewMutation = usePreviewBulkSlots();
	const bulkCreateMutation = useBulkCreateSlots();

	const [trackId, setTrackId] = useState<string>(approvedTracks[0]?.id ?? "");
	const [daysOfWeek, setDaysOfWeek] = useState<number[]>(() => [
		getIsoDayOfWeek(selectedDate),
	]);
	const [startTimeDhaka, setStartTimeDhaka] = useState("19:00");
	const [endTimeDhaka, setEndTimeDhaka] = useState("21:00");
	const [intervalStr, setIntervalStr] = useState("15");

	// Sync defaults whenever dialog opens for a selected day or approved tracks load
	useEffect(() => {
		if (!open) return;
		setDaysOfWeek([getIsoDayOfWeek(selectedDate)]);
		if (!trackId && approvedTracks[0]?.id) {
			setTrackId(approvedTracks[0].id);
		}
	}, [approvedTracks, open, selectedDate, trackId]);

	const resolvedTrackId = trackId || approvedTracks[0]?.id || "";
	const intervalMinutes = Number(intervalStr);
	const isWindowValid =
		Boolean(resolvedTrackId) &&
		daysOfWeek.length > 0 &&
		endTimeDhaka > startTimeDhaka;

	// Fetch live server-authoritative preview whenever inputs change while open
	const previewMutate = previewMutation.mutate;
	useEffect(() => {
		if (!open || !isWindowValid) return;
		const timer = window.setTimeout(() => {
			previewMutate({
				careerTrackId: resolvedTrackId,
				weekStartDate,
				daysOfWeek,
				startTimeDhaka,
				endTimeDhaka,
				slotDurationMinutes: 10,
				intervalMinutes,
			});
		}, 200);
		return () => window.clearTimeout(timer);
	}, [
		daysOfWeek,
		endTimeDhaka,
		intervalMinutes,
		isWindowValid,
		open,
		previewMutate,
		resolvedTrackId,
		startTimeDhaka,
		weekStartDate,
	]);

	const preview = previewMutation.data;

	const toggleDay = (dow: number) => {
		setDaysOfWeek((prev) => {
			if (prev.includes(dow)) {
				return prev.length > 1 ? prev.filter((d) => d !== dow) : prev;
			}
			return [...prev, dow].sort((a, b) => a - b);
		});
	};

	const handleSubmit = async () => {
		if (!isWindowValid) return;
		const validCount = preview?.validCount ?? 0;
		if (validCount === 0) {
			toast.error("No valid 10-minute slots available to add.");
			return;
		}
		try {
			const result = await bulkCreateMutation.mutateAsync({
				careerTrackId: resolvedTrackId,
				weekStartDate,
				daysOfWeek,
				startTimeDhaka,
				endTimeDhaka,
				slotDurationMinutes: 10,
				intervalMinutes,
				skipConflicts: (preview?.conflictCount ?? 0) > 0,
			});
			toast.success(
				`Added ${result.createdCount} ${result.createdCount === 1 ? "slot" : "slots"}${result.skippedCount > 0 ? ` (${result.skippedCount} conflicts skipped)` : ""}.`,
			);
			onOpenChange(false);
		} catch (error) {
			toast.error(getErrorMessage(error));
		}
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-lg">
				<DialogHeader>
					<DialogTitle className="text-lg font-bold tracking-tight">
						Add availability
					</DialogTitle>
					<DialogDescription>
						Generate 10-minute slots starting from{" "}
						<strong className="font-medium text-foreground">
							{formatDhakaFullDayHeading(selectedDate)}
						</strong>{" "}
						in Bangladesh time (UTC+6). Remaining weekly capacity:{" "}
						<strong className="font-medium text-foreground">
							{remainingCapacity} / {weeklyCapacity}
						</strong>
						.
					</DialogDescription>
				</DialogHeader>

				{approvedTracks.length === 0 ? (
					<div className="border bg-surface p-4 text-xs text-muted-foreground">
						No approved Career Tracks are assigned to your mentor profile yet.
						Contact Platform Admin to activate your approved specializations.
					</div>
				) : (
					<div className="flex flex-col gap-4 py-1">
						{/* Approved Track Selector */}
						<div className="flex flex-col gap-1.5">
							<Label htmlFor="avail-track">Approved Career Track</Label>
							<Select value={resolvedTrackId} onValueChange={setTrackId}>
								<SelectTrigger id="avail-track">
									<SelectValue placeholder="Select an approved track" />
								</SelectTrigger>
								<SelectContent>
									{approvedTracks.map((track) => (
										<SelectItem key={track.id} value={track.id}>
											{track.name}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>

						{/* Days of Week (Mon–Sun) */}
						<div className="flex flex-col gap-1.5">
							<Label>Days in this week</Label>
							<div className="grid grid-cols-7 gap-1">
								{WEEKDAY_PILLS.map((day) => {
									const active = daysOfWeek.includes(day.dow);
									return (
										<button
											key={day.dow}
											type="button"
											onClick={() => toggleDay(day.dow)}
											aria-pressed={active}
											className={cn(
												"cursor-pointer border py-2 text-xs font-medium transition-colors",
												active
													? "border-primary bg-primary text-primary-foreground"
													: "border-border bg-card text-foreground hover:bg-surface",
											)}
										>
											{day.label}
										</button>
									);
								})}
							</div>
						</div>

						{/* Time Window */}
						<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
							<div className="flex flex-col gap-1.5">
								<Label htmlFor="avail-start">Start time</Label>
								<Select
									value={startTimeDhaka}
									onValueChange={setStartTimeDhaka}
								>
									<SelectTrigger id="avail-start">
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										{TIME_OPTIONS.slice(0, -1).map((opt) => (
											<SelectItem key={opt.value} value={opt.value}>
												{opt.label}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>

							<div className="flex flex-col gap-1.5">
								<Label htmlFor="avail-end">End time</Label>
								<Select value={endTimeDhaka} onValueChange={setEndTimeDhaka}>
									<SelectTrigger id="avail-end">
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										{TIME_OPTIONS.filter(
											(opt) => opt.value > startTimeDhaka,
										).map((opt) => (
											<SelectItem key={opt.value} value={opt.value}>
												{opt.label}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>
						</div>

						{/* Slot Spacing */}
						<div className="flex flex-col gap-1.5">
							<Label htmlFor="avail-gap">Slot spacing</Label>
							<Select value={intervalStr} onValueChange={setIntervalStr}>
								<SelectTrigger id="avail-gap">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{INTERVAL_OPTIONS.map((opt) => (
										<SelectItem key={opt.value} value={opt.value}>
											{opt.label}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>

						{/* Live Backend Preview */}
						<div className="flex flex-col gap-2">
							<div className="flex flex-wrap items-center justify-between gap-2">
								<p className="text-xs font-semibold text-foreground">
									Preview 10-minute slots{" "}
									{preview
										? `(${preview.validCount} valid${preview.conflictCount > 0 ? `, ${preview.conflictCount} blocked` : ""})`
										: ""}
								</p>
								<span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
									<GlobeIcon className="size-3" aria-hidden="true" />
									Asia/Dhaka
								</span>
							</div>

							{endTimeDhaka <= startTimeDhaka ? (
								<div className="flex items-center gap-2 border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-xs text-destructive">
									<AlertCircleIcon
										className="size-4 shrink-0"
										aria-hidden="true"
									/>
									<span>End time must be after start time.</span>
								</div>
							) : previewMutation.isPending ? (
								<div className="flex items-center justify-center gap-2 border bg-surface px-4 py-6 text-xs text-muted-foreground">
									<Loader2Icon
										className="size-4 animate-spin text-primary"
										aria-hidden="true"
									/>
									<span>Validating schedule conflicts...</span>
								</div>
							) : previewMutation.isError ? (
								<div className="flex items-center gap-2 border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-xs text-destructive">
									<AlertCircleIcon
										className="size-4 shrink-0"
										aria-hidden="true"
									/>
									<span>{getErrorMessage(previewMutation.error)}</span>
								</div>
							) : !preview || preview.candidates.length === 0 ? (
								<div className="border bg-surface px-3 py-4 text-center text-xs text-muted-foreground">
									No 10-minute slots fit within this window.
								</div>
							) : (
								<ScrollArea className="max-h-52 border bg-surface/60">
									<ul className="divide-y">
										{preview.candidates.map((item) => (
											<li
												key={item.slotStartAt}
												className={cn(
													"flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs",
													!item.isValid && "bg-muted/50 opacity-75",
												)}
											>
												<div className="flex items-center gap-2">
													<ClockIcon
														className="size-3.5 text-muted-foreground"
														aria-hidden="true"
													/>
													<span className="font-mono text-[11px] text-muted-foreground">
														{item.dateDhaka.slice(5)}
													</span>
													<span className="font-medium tabular-nums text-foreground">
														{formatIsoSlotRangeDhaka(
															item.slotStartAt,
															item.slotEndAt,
														)}
													</span>
												</div>
												{item.isValid ? (
													<Badge
														variant="secondary"
														className="gap-1 bg-success/15 text-[11px] font-medium text-success"
													>
														<CheckIcon className="size-3" aria-hidden="true" />
														Available
													</Badge>
												) : (
													<Badge
														variant="secondary"
														className="bg-destructive/10 text-[11px] font-normal text-destructive"
													>
														{conflictLabel(item.conflictReason)}
													</Badge>
												)}
											</li>
										))}
									</ul>
								</ScrollArea>
							)}
						</div>
					</div>
				)}

				<DialogFooter>
					<Button
						type="button"
						variant="outline"
						onClick={() => onOpenChange(false)}
					>
						Cancel
					</Button>
					<Button
						type="button"
						disabled={
							approvedTracks.length === 0 ||
							!preview ||
							preview.validCount === 0 ||
							bulkCreateMutation.isPending
						}
						onClick={() => void handleSubmit()}
					>
						{bulkCreateMutation.isPending
							? "Creating..."
							: `Add ${preview?.validCount ?? 0} ${(preview?.validCount ?? 0) === 1 ? "slot" : "slots"}`}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
