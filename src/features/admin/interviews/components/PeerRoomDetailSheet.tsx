"use client";

import { useMutation } from "@tanstack/react-query";
import {
	CalendarClockIcon,
	CheckCircle2Icon,
	LockIcon,
	XCircleIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { adminClient } from "@/api/clients/admin.client";
import type { AdminPeerRoomItem } from "@/api/contracts/admin";
import { getErrorMessage } from "@/api/errors";
import InitialsAvatar from "@/components/shared/InitialsAvatar";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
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
import AdminConfirmDialog from "@/features/admin/shared/components/AdminConfirmDialog";
import AdminStatusBadge from "@/features/admin/shared/components/AdminStatusBadge";
import {
	useAdminPeerRoomParticipants,
	useAdminPeerRoomTurns,
	useInvalidateAdmin,
} from "@/features/admin/shared/hooks/use-admin-queries";
import { formatIsoTimestampInDhaka, toDhakaDateString } from "@/lib/dhaka-date";

interface PeerRoomDetailSheetProps {
	room: AdminPeerRoomItem | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}

export default function PeerRoomDetailSheet({
	room,
	open,
	onOpenChange,
}: PeerRoomDetailSheetProps) {
	const invalidate = useInvalidateAdmin();
	const participantsQuery = useAdminPeerRoomParticipants(
		open && room ? room.id : null,
	);
	const turnsQuery = useAdminPeerRoomTurns(open && room ? room.id : null);

	const [rescheduleMode, setRescheduleMode] = useState(false);
	const [nextDate, setNextDate] = useState(() => toDhakaDateString(new Date()));
	const [nextTime, setNextTime] = useState("20:00");
	const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);

	const rescheduleMutation = useMutation({
		mutationFn: () => {
			if (!room) throw new Error("Missing room.");
			return adminClient.updatePeerRoom(room.id, {
				scheduledStartAt: `${nextDate}T${nextTime}:00+06:00`,
				reason: "Rescheduled by Platform Admin.",
			});
		},
		onSuccess: () => {
			toast.success(`Rescheduled ${room?.roomLabel}.`);
			setRescheduleMode(false);
			invalidate.interviews();
		},
		onError: (err) => toast.error(getErrorMessage(err)),
	});

	const cancelMutation = useMutation({
		mutationFn: () => {
			if (!room) throw new Error("Missing room.");
			return adminClient.updatePeerRoom(room.id, {
				status: "cancelled",
				reason: "Cancelled by Platform Admin.",
			});
		},
		onSuccess: () => {
			toast.success(`Cancelled ${room?.roomLabel}.`);
			invalidate.interviews();
			onOpenChange(false);
		},
		onError: (err) => toast.error(getErrorMessage(err)),
	});

	if (!room) return null;

	const participants = participantsQuery.data?.participants ?? [];
	const attendance = participantsQuery.data?.attendanceSummary;
	const turns = turnsQuery.data?.turns ?? [];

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
									{room.roomLabel}
								</SheetTitle>
								<SheetDescription className="mt-0.5 text-xs">
									{room.careerTrackName} · {room.topicName}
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
									<p className="mt-0.5 font-mono text-[11px] font-medium text-foreground">
										{formatIsoTimestampInDhaka(room.scheduledStartAt)}
									</p>
								</div>
								<div>
									<p className="text-muted-foreground">Reserved</p>
									<p className="mt-0.5 font-mono text-base font-bold text-foreground tabular-nums">
										{attendance?.totalJoined ?? room.joinedCount} /{" "}
										{room.capacity}
									</p>
								</div>
								<div>
									<p className="text-muted-foreground">Ready</p>
									<p className="mt-0.5 font-mono text-base font-bold text-foreground tabular-nums">
										{attendance?.readyCount ?? room.readyCount}
									</p>
								</div>
								<div>
									<p className="text-muted-foreground">Connected</p>
									<p className="mt-0.5 font-mono text-base font-bold text-foreground tabular-nums">
										{attendance?.connectedCount ?? room.connectedCount}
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
									Reserved Participants ({participants.length}/{room.capacity})
								</h3>
								{participantsQuery.isLoading ? (
									<LoadingState
										className="py-4"
										label="Loading participants..."
									/>
								) : participantsQuery.isError ? (
									<ErrorState
										title="Failed to load participants"
										description={getErrorMessage(participantsQuery.error)}
										onRetry={() => void participantsQuery.refetch()}
									/>
								) : participants.length === 0 ? (
									<p className="border border-border bg-card p-4 text-xs text-muted-foreground">
										No learners have reserved seats in this Squad Room yet.
									</p>
								) : (
									<ul className="divide-y divide-border border border-border bg-card">
										{participants.map((p) => (
											<li
												key={p.id}
												className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs"
											>
												<div className="flex items-center gap-2.5">
													<InitialsAvatar name={p.fullName} size="sm" />
													<div>
														<p className="font-medium text-foreground">
															{p.fullName}
														</p>
														<p className="text-[11px] text-muted-foreground">
															Seat #{p.seatNumber} · {p.email ?? "—"}
														</p>
													</div>
												</div>
												<div className="flex items-center gap-1.5">
													<Badge
														variant={
															p.lobbyStatus === "ready" ? "success" : "outline"
														}
													>
														{p.lobbyStatus}
													</Badge>
													{p.liveStatus === "connected" ? (
														<Badge variant="secondary">
															<CheckCircle2Icon className="size-3" />
															Live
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
								{turnsQuery.isLoading ? (
									<LoadingState className="py-4" label="Loading turns..." />
								) : turns.length === 0 ? (
									<p className="border border-border bg-card p-4 text-xs text-muted-foreground">
										Role-swap pairings generate automatically once lobby
										readiness finalizes.
									</p>
								) : (
									<ul className="divide-y divide-border border border-border bg-card">
										{turns.map((turn) => (
											<li
												key={turn.id}
												className="flex flex-col gap-1 px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between"
											>
												<div>
													<p className="font-medium text-foreground">
														Turn #{turn.turnNumber} (Rev {turn.revision})
													</p>
													<p className="text-muted-foreground">
														Interviewer: {turn.interviewerName ?? "—"} →
														Candidate: {turn.candidateName ?? "—"}
													</p>
												</div>
												<div className="flex items-center gap-2">
													{turn.scorecardSubmitted ? (
														<Badge variant="success">Scorecard</Badge>
													) : null}
													<AdminStatusBadge status={turn.status} />
												</div>
											</li>
										))}
									</ul>
								)}
							</section>

							{room.status === "open" || room.status === "lobby_open" ? (
								<>
									<Separator />
									{rescheduleMode ? (
										<div className="flex flex-col gap-3 border border-border bg-surface/50 p-4">
											<p className="text-xs font-semibold text-foreground">
												Reschedule Squad Room (Asia/Dhaka)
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
														Start Time (24h BST)
													</FieldLabel>
													<Input
														id="resched-time"
														type="time"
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
													disabled={rescheduleMutation.isPending}
													onClick={() => rescheduleMutation.mutate()}
												>
													{rescheduleMutation.isPending
														? "Saving..."
														: "Save New Schedule"}
												</Button>
											</div>
										</div>
									) : (
										<div className="flex flex-wrap gap-2">
											<Button
												type="button"
												variant="outline"
												onClick={() => {
													setNextDate(
														toDhakaDateString(new Date(room.scheduledStartAt)),
													);
													setRescheduleMode(true);
												}}
											>
												<CalendarClockIcon data-icon="inline-start" />
												Reschedule Room
											</Button>
											<Button
												type="button"
												variant="destructive"
												disabled={cancelMutation.isPending}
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
				title={`Cancel ${room.roomLabel}?`}
				description="Cancelling notifies all reserved learners and preserves their practice credits without penalty."
				confirmLabel="Cancel Room"
				onConfirm={() => cancelMutation.mutate()}
			/>
		</>
	);
}
