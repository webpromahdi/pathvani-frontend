"use client";

import { useMutation } from "@tanstack/react-query";
import { CalendarPlusIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { adminClient } from "@/api/clients/admin.client";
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
import {
	Field,
	FieldError,
	FieldGroup,
	FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import {
	useAdminBatchesList,
	useAdminTrackChapters,
	useAdminTracksList,
	useInvalidateAdmin,
} from "@/features/admin/shared/hooks/use-admin-queries";
import { toDhakaDateString } from "@/lib/dhaka-date";

interface SchedulePeerRoomsDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	initialTrackId?: string;
	initialBatchId?: string;
}

const TIME_SLOTS = [
	{ label: "7:00 PM BST", hhmm: "19:00" },
	{ label: "7:30 PM BST", hhmm: "19:30" },
	{ label: "8:00 PM BST", hhmm: "20:00" },
	{ label: "8:30 PM BST", hhmm: "20:30" },
	{ label: "9:00 PM BST", hhmm: "21:00" },
	{ label: "9:30 PM BST", hhmm: "21:30" },
] as const;

export default function SchedulePeerRoomsDialog({
	open,
	onOpenChange,
	initialTrackId,
	initialBatchId,
}: SchedulePeerRoomsDialogProps) {
	const invalidate = useInvalidateAdmin();
	const tracksQuery = useAdminTracksList();
	const batchesQuery = useAdminBatchesList({ limit: 100 });

	const tracks = (tracksQuery.data?.items ?? []).filter((t) => t.isActive);
	const batches = batchesQuery.data?.items ?? [];

	const [trackId, setTrackId] = useState(initialTrackId ?? "");
	const [batchId, setBatchId] = useState(initialBatchId ?? "");
	const [topicSkillNodeId, setTopicSkillNodeId] = useState("");
	const [difficulty, setDifficulty] = useState<
		"beginner" | "intermediate" | "advanced"
	>("intermediate");
	const [scheduledDate, setScheduledDate] = useState(() =>
		toDhakaDateString(new Date()),
	);
	const [startHhmm, setStartHhmm] = useState("20:00");
	const [roomCount, setRoomCount] = useState("3");
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		if (initialTrackId) {
			setTrackId(initialTrackId);
		} else if (!trackId && tracks[0]) {
			setTrackId(tracks[0].id);
		}
	}, [initialTrackId, trackId, tracks]);

	const compatibleBatches = useMemo(
		() =>
			batches.filter(
				(b) =>
					b.careerTrackId === trackId &&
					b.status !== "archived" &&
					b.status !== "completed",
			),
		[batches, trackId],
	);

	useEffect(() => {
		if (initialBatchId) {
			setBatchId(initialBatchId);
		} else if (!compatibleBatches.some((b) => b.id === batchId)) {
			setBatchId(compatibleBatches[0]?.id ?? "");
		}
	}, [batchId, compatibleBatches, initialBatchId]);

	const chaptersQuery = useAdminTrackChapters(trackId);
	const chapters = chaptersQuery.data?.chapters ?? [];

	useEffect(() => {
		if (
			chapters.length > 0 &&
			!chapters.some((c) => c.topicNodeId === topicSkillNodeId)
		) {
			setTopicSkillNodeId(chapters[0]?.topicNodeId ?? "");
		}
	}, [chapters, topicSkillNodeId]);

	const parsedRoomCount = Math.min(20, Math.max(1, Number(roomCount) || 1));
	const batchObj = batches.find((b) => b.id === batchId);

	const previewRooms = useMemo(() => {
		const prefix = batchObj ? `${batchObj.code} Squad Room` : "Squad Room";
		const slotLabel =
			TIME_SLOTS.find((s) => s.hhmm === startHhmm)?.label ?? startHhmm;
		return Array.from({ length: parsedRoomCount }, (_, i) => ({
			name: `${prefix} #${i + 1}`,
			seats: 6,
			slot: `${scheduledDate} · ${slotLabel}`,
		}));
	}, [batchObj, parsedRoomCount, scheduledDate, startHhmm]);

	const scheduleMutation = useMutation({
		mutationFn: () => {
			const startAtIso = `${scheduledDate}T${startHhmm}:00+06:00`;
			const prefix = batchObj ? `${batchObj.code} Squad Room` : "Squad Room";
			return adminClient.bulkSchedulePeerRooms({
				careerTrackId: trackId,
				...(batchId ? { batchId } : {}),
				topicSkillNodeId,
				difficulty,
				startAt: startAtIso,
				roomCount: parsedRoomCount,
				intervalMinutes: 60,
				cutoffLeadMinutes: 2,
				capacity: 6,
				roomLabelPrefix: prefix.slice(0, 60),
			});
		},
		onSuccess: (created) => {
			toast.success(
				`Scheduled ${created.length} six-seat Peer Squad ${created.length === 1 ? "Room" : "Rooms"}.`,
			);
			setError(null);
			invalidate.interviews();
			onOpenChange(false);
		},
		onError: (err) => setError(getErrorMessage(err)),
	});

	const handleSubmit = (event: React.FormEvent) => {
		event.preventDefault();
		if (!trackId || !topicSkillNodeId || !scheduledDate) {
			setError("Select a Career Track, topic chapter, and schedule date.");
			return;
		}
		setError(null);
		scheduleMutation.mutate();
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-xl">
				<DialogHeader>
					<DialogTitle>Schedule Peer Squad Rooms</DialogTitle>
					<DialogDescription>
						Create 6-member organizational rooms for 1-on-1 role-swap Peer Mock
						Interviews. Sessions are live and never recorded.
					</DialogDescription>
				</DialogHeader>

				<form
					onSubmit={handleSubmit}
					noValidate
					className="flex flex-col gap-4"
				>
					<FieldGroup className="gap-3.5">
						<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
							<Field className="gap-1.5">
								<FieldLabel htmlFor="pr-track">Career Track</FieldLabel>
								<Select value={trackId} onValueChange={setTrackId}>
									<SelectTrigger id="pr-track" className="h-9 w-full text-xs">
										<SelectValue placeholder="Select track" />
									</SelectTrigger>
									<SelectContent position="popper">
										{tracks.map((t) => (
											<SelectItem key={t.id} value={t.id}>
												{t.name}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</Field>

							<Field className="gap-1.5">
								<FieldLabel htmlFor="pr-batch">
									Target Batch (Optional)
								</FieldLabel>
								<Select
									value={batchId || "none"}
									onValueChange={(v) => setBatchId(v === "none" ? "" : v)}
								>
									<SelectTrigger id="pr-batch" className="h-9 w-full text-xs">
										<SelectValue placeholder="Any active batch" />
									</SelectTrigger>
									<SelectContent position="popper">
										<SelectItem value="none">Track-wide (Any Batch)</SelectItem>
										{compatibleBatches.map((b) => (
											<SelectItem key={b.id} value={b.id}>
												{b.name} ({b.enrolledCount}/{b.capacity})
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</Field>
						</div>

						<div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
							<Field className="gap-1.5 sm:col-span-2">
								<FieldLabel htmlFor="pr-topic">Interview Topic</FieldLabel>
								<Select
									value={topicSkillNodeId}
									onValueChange={setTopicSkillNodeId}
								>
									<SelectTrigger id="pr-topic" className="h-9 w-full text-xs">
										<SelectValue placeholder="Select topic chapter" />
									</SelectTrigger>
									<SelectContent position="popper">
										{chapters.map((c) => (
											<SelectItem key={c.topicNodeId} value={c.topicNodeId}>
												{c.name}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</Field>

							<Field className="gap-1.5">
								<FieldLabel htmlFor="pr-diff">Difficulty</FieldLabel>
								<Select
									value={difficulty}
									onValueChange={(v) =>
										setDifficulty(v as "beginner" | "intermediate" | "advanced")
									}
								>
									<SelectTrigger id="pr-diff" className="h-9 w-full text-xs">
										<SelectValue />
									</SelectTrigger>
									<SelectContent position="popper">
										<SelectItem value="beginner">Beginner</SelectItem>
										<SelectItem value="intermediate">Intermediate</SelectItem>
										<SelectItem value="advanced">Advanced</SelectItem>
									</SelectContent>
								</Select>
							</Field>
						</div>

						<div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
							<Field className="gap-1.5">
								<FieldLabel htmlFor="pr-date">Date (Asia/Dhaka)</FieldLabel>
								<Input
									id="pr-date"
									type="date"
									value={scheduledDate}
									onChange={(e) => setScheduledDate(e.target.value)}
								/>
							</Field>
							<Field className="gap-1.5">
								<FieldLabel htmlFor="pr-time">Start Time</FieldLabel>
								<Select value={startHhmm} onValueChange={setStartHhmm}>
									<SelectTrigger id="pr-time" className="h-9 w-full text-xs">
										<SelectValue />
									</SelectTrigger>
									<SelectContent position="popper">
										{TIME_SLOTS.map((slot) => (
											<SelectItem key={slot.hhmm} value={slot.hhmm}>
												{slot.label}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</Field>
							<Field className="gap-1.5">
								<FieldLabel htmlFor="pr-count">Rooms (1–20)</FieldLabel>
								<Input
									id="pr-count"
									type="number"
									min={1}
									max={20}
									value={roomCount}
									onChange={(e) => setRoomCount(e.target.value)}
								/>
							</Field>
						</div>
					</FieldGroup>

					{/* Schedule Preview */}
					<div className="border border-border bg-surface/60 p-3.5">
						<div className="mb-2 flex items-center justify-between">
							<span className="font-mono text-[11px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
								Schedule Preview ({previewRooms.length} rooms ·{" "}
								{previewRooms.length * 6} total seats)
							</span>
							<Badge variant="secondary">6 seats / room</Badge>
						</div>
						<ul className="flex max-h-32 flex-col gap-1.5 overflow-y-auto text-xs">
							{previewRooms.map((item) => (
								<li
									key={item.name}
									className="flex items-center justify-between border border-border bg-background px-2.5 py-1.5"
								>
									<span className="font-medium text-foreground">
										{item.name}
									</span>
									<span className="font-mono text-[11px] text-muted-foreground">
										{item.slot}
									</span>
								</li>
							))}
						</ul>
					</div>

					{error ? <FieldError>{error}</FieldError> : null}

					<DialogFooter>
						<Button
							type="button"
							variant="outline"
							onClick={() => onOpenChange(false)}
						>
							Cancel
						</Button>
						<Button type="submit" disabled={scheduleMutation.isPending}>
							<CalendarPlusIcon data-icon="inline-start" />
							{scheduleMutation.isPending
								? "Scheduling..."
								: `Create ${parsedRoomCount} ${parsedRoomCount === 1 ? "Room" : "Rooms"}`}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
