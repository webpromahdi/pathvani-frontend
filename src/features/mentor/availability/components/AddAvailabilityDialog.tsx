"use client";

import { AlertCircleIcon, CheckIcon, ClockIcon, GlobeIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { cn } from "@/lib/utils";
import {
	formatDhakaFullDayHeading,
	formatMinuteTo12Hour,
	formatSlotTimeRange,
	previewBulkSlots,
} from "../../lib/schedule-utils";
import { useMentorStore } from "../../store/MentorStoreContext";
import type { MentorTrackId } from "../../types";

interface AddAvailabilityDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	selectedDate: string;
}

const TIME_OPTIONS = Array.from({ length: 65 }, (_, index) => {
	// 8:00 AM (480) to 12:00 AM (1440) in 15-minute steps
	const minute = 8 * 60 + index * 15;
	return {
		value: String(minute),
		label: formatMinuteTo12Hour(minute),
		minute,
	};
});

const GAP_OPTIONS = [
	{ value: "0", label: "No gap (back-to-back)" },
	{ value: "5", label: "5 min break between slots" },
	{ value: "10", label: "10 min break between slots" },
	{ value: "15", label: "15 min break between slots" },
	{ value: "20", label: "20 min break between slots" },
];

export default function AddAvailabilityDialog({
	open,
	onOpenChange,
	selectedDate,
}: AddAvailabilityDialogProps) {
	const { profile, slots, addAvailabilitySlots } = useMentorStore();

	const defaultTrack = profile.approvedTracks[0];
	const [trackId, setTrackId] = useState<MentorTrackId>(
		defaultTrack?.id ?? "ml-engineer",
	);
	const [startMinuteStr, setStartMinuteStr] = useState(String(20 * 60)); // 8:00 PM
	const [endMinuteStr, setEndMinuteStr] = useState(String(21 * 60 + 30)); // 9:30 PM
	const [gapMinuteStr, setGapMinuteStr] = useState("5");
	const [excludedKeys, setExcludedKeys] = useState<Set<number>>(new Set());
	const [lastFilterSignature, setLastFilterSignature] = useState(
		`${selectedDate}|${trackId}|${startMinuteStr}|${endMinuteStr}|${gapMinuteStr}`,
	);

	const filterSignature = `${selectedDate}|${trackId}|${startMinuteStr}|${endMinuteStr}|${gapMinuteStr}`;
	if (filterSignature !== lastFilterSignature) {
		setLastFilterSignature(filterSignature);
		if (excludedKeys.size > 0) {
			setExcludedKeys(new Set());
		}
	}

	const activeTrack =
		profile.approvedTracks.find((t) => t.id === trackId) ?? defaultTrack;

	const startMinute = Number(startMinuteStr);
	const endMinute = Number(endMinuteStr);
	const gapMinutes = Number(gapMinuteStr);

	const previewItems = useMemo(
		() =>
			previewBulkSlots({
				date: selectedDate,
				rangeStartMinute: startMinute,
				rangeEndMinute: endMinute,
				gapMinutes,
				trackId: activeTrack?.id ?? "ml-engineer",
				trackName: activeTrack?.name ?? "Machine Learning Engineer",
				existingSlots: slots,
			}),
		[activeTrack, endMinute, gapMinutes, selectedDate, slots, startMinute],
	);

	const selectedValidSlots = useMemo(
		() =>
			previewItems.filter(
				(item) => !item.hasOverlap && !excludedKeys.has(item.startMinute),
			),
		[excludedKeys, previewItems],
	);

	const overlapCount = previewItems.filter((item) => item.hasOverlap).length;

	const toggleSlot = (slotStart: number) => {
		setExcludedKeys((prev) => {
			const next = new Set(prev);
			if (next.has(slotStart)) next.delete(slotStart);
			else next.add(slotStart);
			return next;
		});
	};

	const handleSubmit = () => {
		if (selectedValidSlots.length === 0) {
			toast.error("Select at least one non-overlapping 10-minute slot to add.");
			return;
		}
		const result = addAvailabilitySlots(
			selectedValidSlots.map((item) => ({
				date: item.date,
				startMinute: item.startMinute,
				endMinute: item.endMinute,
				trackId: item.trackId,
				trackName: item.trackName,
			})),
		);
		if (result.addedCount > 0) {
			toast.success(
				`Added ${result.addedCount} ${result.addedCount === 1 ? "slot" : "slots"} for ${formatDhakaFullDayHeading(selectedDate)}.`,
			);
			onOpenChange(false);
		} else {
			toast.error("No slots were added because all selected times overlapped.");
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
						Generate 10-minute interview slots for{" "}
						<strong className="font-medium text-foreground">
							{formatDhakaFullDayHeading(selectedDate)}
						</strong>{" "}
						in Bangladesh time (UTC+6).
					</DialogDescription>
				</DialogHeader>

				<div className="flex flex-col gap-4 py-1">
					{/* Approved Track Selector */}
					<div className="flex flex-col gap-1.5">
						<Label htmlFor="avail-track">Approved Career Track</Label>
						<Select
							value={trackId}
							onValueChange={(value) => setTrackId(value as MentorTrackId)}
						>
							<SelectTrigger id="avail-track">
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								{profile.approvedTracks.map((track) => (
									<SelectItem key={track.id} value={track.id}>
										{track.name}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>

					{/* Time Window */}
					<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
						<div className="flex flex-col gap-1.5">
							<Label htmlFor="avail-start">Start time</Label>
							<Select value={startMinuteStr} onValueChange={setStartMinuteStr}>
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
							<Select value={endMinuteStr} onValueChange={setEndMinuteStr}>
								<SelectTrigger id="avail-end">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{TIME_OPTIONS.filter((opt) => opt.minute > startMinute).map(
										(opt) => (
											<SelectItem key={opt.value} value={opt.value}>
												{opt.label}
											</SelectItem>
										),
									)}
								</SelectContent>
							</Select>
						</div>
					</div>

					{/* Gap between 10-minute slots */}
					<div className="flex flex-col gap-1.5">
						<Label htmlFor="avail-gap">Break between 10-minute slots</Label>
						<Select value={gapMinuteStr} onValueChange={setGapMinuteStr}>
							<SelectTrigger id="avail-gap">
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								{GAP_OPTIONS.map((opt) => (
									<SelectItem key={opt.value} value={opt.value}>
										{opt.label}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>

					{/* Live 10-minute Slot Preview */}
					<div className="flex flex-col gap-2">
						<div className="flex flex-wrap items-center justify-between gap-2">
							<p className="text-xs font-semibold text-foreground">
								Preview 10-minute slots ({selectedValidSlots.length} ready
								{overlapCount > 0 ? `, ${overlapCount} blocked by overlap` : ""}
								)
							</p>
							<span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
								<GlobeIcon className="size-3" aria-hidden="true" />
								Asia/Dhaka
							</span>
						</div>

						{endMinute <= startMinute ? (
							<div className="flex items-center gap-2 border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-xs text-destructive">
								<AlertCircleIcon
									className="size-4 shrink-0"
									aria-hidden="true"
								/>
								<span>End time must be after start time.</span>
							</div>
						) : previewItems.length === 0 ? (
							<div className="border bg-surface px-3 py-4 text-center text-xs text-muted-foreground">
								Window is too short for a 10-minute slot.
							</div>
						) : (
							<ScrollArea className="max-h-52 border bg-surface/60">
								<ul className="divide-y">
									{previewItems.map((item) => {
										const checked =
											!item.hasOverlap && !excludedKeys.has(item.startMinute);
										const rowId = `preview-slot-${item.startMinute}`;
										return (
											<li
												key={item.startMinute}
												className={cn(
													"flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs",
													item.hasOverlap && "bg-muted/50 opacity-75",
												)}
											>
												<label
													htmlFor={rowId}
													className={cn(
														"flex flex-1 items-center gap-2.5",
														item.hasOverlap
															? "cursor-not-allowed"
															: "cursor-pointer",
													)}
												>
													<Checkbox
														id={rowId}
														checked={checked}
														disabled={item.hasOverlap}
														onCheckedChange={() => toggleSlot(item.startMinute)}
													/>
													<ClockIcon
														className="size-3.5 text-muted-foreground"
														aria-hidden="true"
													/>
													<span className="font-medium tabular-nums text-foreground">
														{formatSlotTimeRange(
															item.startMinute,
															item.endMinute,
														)}
													</span>
												</label>
												{item.hasOverlap ? (
													<Badge
														variant="secondary"
														className="bg-destructive/10 text-[11px] font-normal text-destructive"
													>
														{item.overlapReason}
													</Badge>
												) : (
													<Badge
														variant="secondary"
														className="gap-1 bg-success/15 text-[11px] font-medium text-success"
													>
														<CheckIcon className="size-3" aria-hidden="true" />
														Available
													</Badge>
												)}
											</li>
										);
									})}
								</ul>
							</ScrollArea>
						)}
					</div>
				</div>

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
						disabled={selectedValidSlots.length === 0}
						onClick={handleSubmit}
					>
						Add {selectedValidSlots.length}{" "}
						{selectedValidSlots.length === 1 ? "slot" : "slots"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
