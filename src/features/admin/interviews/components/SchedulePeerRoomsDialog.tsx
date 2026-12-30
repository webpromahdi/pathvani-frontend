"use client";

import { CalendarPlusIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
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
import { ADMIN_REFERENCE_TODAY } from "@/features/admin/data/seed";
import { useAdminStore } from "@/features/admin/store/admin-store";

interface SchedulePeerRoomsDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	initialTrackId?: string;
	initialBatchId?: string;
}

export default function SchedulePeerRoomsDialog({
	open,
	onOpenChange,
	initialTrackId,
	initialBatchId,
}: SchedulePeerRoomsDialogProps) {
	const { tracks, batches, scheduleBulkPeerRooms } = useAdminStore();

	const [trackId, setTrackId] = useState(
		initialTrackId || tracks[0]?.id || "trk-frontend",
	);
	const compatibleBatches = useMemo(
		() => batches.filter((b) => b.trackId === trackId && b.status !== "closed"),
		[batches, trackId],
	);
	const [batchId, setBatchId] = useState(
		initialBatchId || compatibleBatches[0]?.id || "",
	);

	const selectedTrack = tracks.find((t) => t.id === trackId);
	const availableTopics = useMemo(() => {
		if (!selectedTrack) return [];
		return selectedTrack.skills.flatMap((s) => s.chapters.map((c) => c.title));
	}, [selectedTrack]);

	const [topic, setTopic] = useState(availableTopics[0] ?? "");
	const [scheduledDate, setScheduledDate] = useState(ADMIN_REFERENCE_TODAY);
	const [startTime, setStartTime] = useState("8:00 PM");
	const [roomCount, setRoomCount] = useState("3");
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		if (initialTrackId) setTrackId(initialTrackId);
	}, [initialTrackId]);

	useEffect(() => {
		if (initialBatchId) {
			setBatchId(initialBatchId);
		} else if (!compatibleBatches.some((b) => b.id === batchId)) {
			setBatchId(compatibleBatches[0]?.id ?? "");
		}
	}, [batchId, compatibleBatches, initialBatchId]);

	useEffect(() => {
		if (!availableTopics.includes(topic)) {
			setTopic(availableTopics[0] ?? "Technical Fundamentals");
		}
	}, [availableTopics, topic]);

	const parsedRoomCount = Math.min(8, Math.max(1, Number(roomCount) || 1));
	const batchObj = batches.find((b) => b.id === batchId);

	const previewRooms = useMemo(() => {
		const prefix = batchObj
			? batchObj.name.replace("Batch ", "").slice(0, 10)
			: "Track";
		return Array.from({ length: parsedRoomCount }, (_, i) => ({
			name: `${prefix} Squad Room ${String.fromCharCode(65 + i)}${i + 1}`,
			seats: 6,
			slot: `${scheduledDate} · ${startTime} (45 min)`,
		}));
	}, [batchObj, parsedRoomCount, scheduledDate, startTime]);

	const handleSubmit = (event: React.FormEvent) => {
		event.preventDefault();
		if (!batchId || !topic.trim() || !scheduledDate) {
			setError("Select a Career Track, Batch, topic, and schedule date.");
			return;
		}
		const created = scheduleBulkPeerRooms({
			trackId,
			batchId,
			topic,
			scheduledDate,
			startTime,
			roomCount: parsedRoomCount,
		});
		toast.success(
			`Scheduled ${created.length} six-seat Peer Squad ${created.length === 1 ? "Room" : "Rooms"} for ${batchObj?.name ?? "batch"}.`,
		);
		setError(null);
		onOpenChange(false);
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
										<SelectValue />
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
								<FieldLabel htmlFor="pr-batch">Target Batch</FieldLabel>
								<Select value={batchId} onValueChange={setBatchId}>
									<SelectTrigger id="pr-batch" className="h-9 w-full text-xs">
										<SelectValue placeholder="Select batch" />
									</SelectTrigger>
									<SelectContent position="popper">
										{compatibleBatches.map((b) => (
											<SelectItem key={b.id} value={b.id}>
												{b.name} ({b.memberCount}/{b.capacity})
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</Field>
						</div>

						<Field className="gap-1.5">
							<FieldLabel htmlFor="pr-topic">Interview Topic</FieldLabel>
							<Select value={topic} onValueChange={setTopic}>
								<SelectTrigger id="pr-topic" className="h-9 w-full text-xs">
									<SelectValue placeholder="Select topic" />
								</SelectTrigger>
								<SelectContent position="popper">
									{availableTopics.map((t) => (
										<SelectItem key={t} value={t}>
											{t}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</Field>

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
								<Select value={startTime} onValueChange={setStartTime}>
									<SelectTrigger id="pr-time" className="h-9 w-full text-xs">
										<SelectValue />
									</SelectTrigger>
									<SelectContent position="popper">
										<SelectItem value="7:00 PM">7:00 PM BST</SelectItem>
										<SelectItem value="7:30 PM">7:30 PM BST</SelectItem>
										<SelectItem value="8:00 PM">8:00 PM BST</SelectItem>
										<SelectItem value="8:30 PM">8:30 PM BST</SelectItem>
										<SelectItem value="9:00 PM">9:00 PM BST</SelectItem>
										<SelectItem value="9:30 PM">9:30 PM BST</SelectItem>
									</SelectContent>
								</Select>
							</Field>
							<Field className="gap-1.5">
								<FieldLabel htmlFor="pr-count">
									Rooms to create (1–8)
								</FieldLabel>
								<Input
									id="pr-count"
									type="number"
									min={1}
									max={8}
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
						<Button type="submit">
							<CalendarPlusIcon data-icon="inline-start" />
							Create {parsedRoomCount}{" "}
							{parsedRoomCount === 1 ? "Room" : "Rooms"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
