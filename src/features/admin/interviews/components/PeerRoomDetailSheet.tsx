"use client";

import {
	CalendarClockIcon,
	CheckCircle2Icon,
	LockIcon,
	XCircleIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import InitialsAvatar from "@/components/shared/InitialsAvatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
} from "@/components/ui/sheet";
import type { AdminPeerRoomRecord } from "@/features/admin/data/types";
import AdminConfirmDialog from "@/features/admin/shared/components/AdminConfirmDialog";
import AdminStatusBadge from "@/features/admin/shared/components/AdminStatusBadge";
import { useAdminStore } from "@/features/admin/store/admin-store";
import { formatDhakaDateDayMonthYear } from "@/lib/dhaka-date";

interface PeerRoomDetailSheetProps {
	room: AdminPeerRoomRecord | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}

export default function PeerRoomDetailSheet({
	room,
	open,
	onOpenChange,
}: PeerRoomDetailSheetProps) {
	const { getBatchName, getTrackName, reschedulePeerRoom, cancelPeerRoom } =
		useAdminStore();

	const [rescheduleMode, setRescheduleMode] = useState(false);
	const [nextDate, setNextDate] = useState(room?.scheduledDate ?? "2026-12-31");
	const [nextTime, setNextTime] = useState(
		room?.scheduledTimeLabel ?? "8:00 PM – 8:45 PM",
	);
	const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);

	if (!room) return null;

	const readyCount = room.participants.filter((p) => p.ready).length;
	const attendedCount = room.participants.filter((p) => p.attended).length;

	return (
		<>
			<Sheet open={open} onOpenChange={onOpenChange}>
				<SheetContent
					side="right"
					className="flex w-full flex-col gap-0 p-0 sm:max-w-xl"
				>
					<SheetHeader className="border-b border-border px-6 py-5 pr-12">
						<div className="flex items-start justify-between gap-3">
							<div className="min-w-0">
								<SheetTitle className="text-base font-bold">
									{room.roomName}
								</SheetTitle>
								<SheetDescription className="mt-0.5 text-xs">
									{getTrackName(room.trackId)} · {getBatchName(room.batchId)}
								</SheetDescription>
							</div>
							<AdminStatusBadge status={room.status} />
						</div>
					</SheetHeader>

					<ScrollArea className="min-h-0 flex-1">
						<div className="flex flex-col gap-6 p-6">
							{/* Operational Summary */}
							<section className="grid grid-cols-2 gap-3 border border-border bg-surface/50 p-4 text-xs sm:grid-cols-4">
								<div>
									<p className="text-muted-foreground">Scheduled</p>
									<p className="mt-0.5 font-medium text-foreground">
										{formatDhakaDateDayMonthYear(room.scheduledDate)}
									</p>
									<p className="font-mono text-[11px] text-muted-foreground">
										{room.scheduledTimeLabel}
									</p>
								</div>
								<div>
									<p className="text-muted-foreground">Reserved</p>
									<p className="mt-0.5 font-mono text-base font-bold text-foreground tabular-nums">
										{room.participants.length} / {room.maxSeats}
									</p>
								</div>
								<div>
									<p className="text-muted-foreground">Ready</p>
									<p className="mt-0.5 font-mono text-base font-bold text-foreground tabular-nums">
										{readyCount}
									</p>
								</div>
								<div>
									<p className="text-muted-foreground">Live Attendance</p>
									<p className="mt-0.5 font-mono text-base font-bold text-foreground tabular-nums">
										{attendedCount}
									</p>
								</div>
							</section>

							<div className="flex items-start gap-2.5 border border-border bg-surface/40 px-3.5 py-2.5 text-xs text-muted-foreground">
								<LockIcon className="mt-0.5 size-3.5 shrink-0 text-primary" />
								<p>
									Sessions are live-only and unrecorded. Private media streams,
									observer notes, and interviewer AI guides are strictly
									isolated and never accessible from admin operations.
								</p>
							</div>

							{/* Participant List */}
							<section className="flex flex-col gap-2.5">
								<h3 className="font-mono text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
									Reserved Participants ({room.participants.length}/6)
								</h3>
								{room.participants.length === 0 ? (
									<p className="border border-border bg-card p-4 text-xs text-muted-foreground">
										No learners have reserved seats in this Squad Room yet.
									</p>
								) : (
									<ul className="divide-y divide-border border border-border bg-card">
										{room.participants.map((p) => (
											<li
												key={p.learnerId}
												className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs"
											>
												<div className="flex items-center gap-2.5">
													<InitialsAvatar name={p.learnerName} size="sm" />
													<div>
														<p className="font-medium text-foreground">
															{p.learnerName}
														</p>
														{p.assignedPair ? (
															<p className="text-[11px] text-muted-foreground">
																1-on-1 Pair #{p.assignedPair}
															</p>
														) : null}
													</div>
												</div>
												<div className="flex items-center gap-1.5">
													<Badge variant={p.ready ? "success" : "outline"}>
														{p.ready ? "Ready" : "Not Ready"}
													</Badge>
													{p.attended ? (
														<Badge variant="secondary">
															<CheckCircle2Icon className="size-3" />
															Present
														</Badge>
													) : null}
												</div>
											</li>
										))}
									</ul>
								)}
							</section>

							{/* Turn Schedule */}
							<section className="flex flex-col gap-2.5">
								<h3 className="font-mono text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
									1-on-1 Interview Turn Schedule
								</h3>
								{room.turns.length === 0 ? (
									<p className="border border-border bg-card p-4 text-xs text-muted-foreground">
										Role-swap pairings generate automatically once lobby
										readiness finalizes.
									</p>
								) : (
									<ul className="divide-y divide-border border border-border bg-card">
										{room.turns.map((turn) => (
											<li
												key={`${turn.pairNumber}-${turn.turnLabel}-${turn.interviewerName}`}
												className="flex flex-col gap-1 px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between"
											>
												<div>
													<p className="font-medium text-foreground">
														Pair #{turn.pairNumber} · {turn.turnLabel}
													</p>
													<p className="text-muted-foreground">
														Interviewer: {turn.interviewerName} → Candidate:{" "}
														{turn.candidateName}
													</p>
												</div>
												<div className="flex items-center gap-2">
													<span className="font-mono text-[11px] text-muted-foreground">
														{turn.timeWindow}
													</span>
													<AdminStatusBadge status={turn.status} />
												</div>
											</li>
										))}
									</ul>
								)}
							</section>

							{room.status !== "completed" && room.status !== "cancelled" ? (
								<>
									<Separator />
									{rescheduleMode ? (
										<div className="flex flex-col gap-3 border border-border bg-surface/50 p-4">
											<p className="text-xs font-semibold text-foreground">
												Reschedule Squad Room
											</p>
											<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
												<Field className="gap-1.5">
													<FieldLabel htmlFor="resched-date">
														New Date
													</FieldLabel>
													<Input
														id="resched-date"
														type="date"
														value={nextDate}
														onChange={(e) => setNextDate(e.target.value)}
													/>
												</Field>
												<Field className="gap-1.5">
													<FieldLabel htmlFor="resched-time">
														Time Slot (BST)
													</FieldLabel>
													<Input
														id="resched-time"
														value={nextTime}
														onChange={(e) => setNextTime(e.target.value)}
													/>
												</Field>
											</div>
											<div className="flex justify-end gap-2">
												<Button
													type="button"
													variant="outline"
													size="sm"
													onClick={() => setRescheduleMode(false)}
												>
													Cancel
												</Button>
												<Button
													type="button"
													size="sm"
													onClick={() => {
														reschedulePeerRoom(room.id, nextDate, nextTime);
														toast.success(`Rescheduled ${room.roomName}.`);
														setRescheduleMode(false);
													}}
												>
													Save New Schedule
												</Button>
											</div>
										</div>
									) : (
										<div className="flex flex-wrap gap-2">
											<Button
												type="button"
												variant="outline"
												onClick={() => {
													setNextDate(room.scheduledDate);
													setNextTime(room.scheduledTimeLabel);
													setRescheduleMode(true);
												}}
											>
												<CalendarClockIcon data-icon="inline-start" />
												Reschedule Room
											</Button>
											<Button
												type="button"
												variant="destructive"
												onClick={() => setConfirmCancelOpen(true)}
											>
												<XCircleIcon data-icon="inline-start" />
												Cancel Room
											</Button>
										</div>
									)}
								</>
							) : null}
						</div>
					</ScrollArea>
				</SheetContent>
			</Sheet>

			<AdminConfirmDialog
				open={confirmCancelOpen}
				onOpenChange={setConfirmCancelOpen}
				destructive
				title={`Cancel ${room.roomName}?`}
				description="Cancelling notifies all reserved learners and preserves their practice credits without penalty."
				confirmLabel="Cancel Room"
				onConfirm={() => {
					cancelPeerRoom(room.id);
					toast.success(`Cancelled ${room.roomName}.`);
					onOpenChange(false);
				}}
			/>
		</>
	);
}
