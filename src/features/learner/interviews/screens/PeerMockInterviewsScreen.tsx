"use client";

import {
	ArrowLeftIcon,
	ArrowRightIcon,
	CheckIcon,
	ChevronDownIcon,
	ChevronUpIcon,
	ClockIcon,
	DoorOpenIcon,
	FlaskConicalIcon,
	HistoryIcon,
	InfoIcon,
	ShieldCheckIcon,
	UsersIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
import {
	DropdownMenu,
	DropdownMenuCheckboxItem,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { env } from "@/config/env";
import { LEARNER_ROUTES } from "@/config/routes";
import { cn } from "@/lib/utils";
import { PeerInterviewHistorySheet } from "../components/InterviewHistorySheet";
import ParticipantAvatar, {
	ParticipantAvatarStack,
} from "../components/ParticipantAvatar";
import PrivatePracticeDialog from "../components/PrivatePracticeDialog";
import TurnScheduleTable from "../components/TurnScheduleTable";
import {
	CURRENT_LEARNER_ID,
	formatParticipantLabel,
	getParticipantById,
} from "../data/participants";
import { getQuestionsForTopic } from "../data/peer-fixtures";
import type {
	ActiveLiveSession,
	PrivatePracticeMatch,
	ScheduledPeerRoom,
	TurnSchedulePlan,
} from "../data/types";
import { useInterviewPrototypeStore } from "../lib/interview-store";
import { buildSharedTurnSchedule, makePartnerKey } from "../lib/turn-scheduler";

function formatClockMmSs(totalSeconds: number): string {
	const safe = Math.max(0, Math.floor(totalSeconds));
	const m = Math.floor(safe / 60);
	const s = safe % 60;
	return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/**
 * Unified Peer Mock Interviews experience covering:
 * - 01: Scheduled Peer Interview Rooms (6-seat rooms in Batch 12)
 * - 02: Pre-Interview Lobby (live readiness roster, "Your turns" preview, countdown, Ready/Undo)
 * - 02b: Expanded Interview Schedule (inline full schedule + post-cutoff finalized roster & Join meeting)
 * - Private 1-on-1 practice dialog, consent admission dialog, and Interview History sheet.
 */
export default function PeerMockInterviewsScreen() {
	const router = useRouter();
	const { state, hydrated, updateState, resetStore } =
		useInterviewPrototypeStore();

	const [confirmRoomId, setConfirmRoomId] = useState<string | null>(null);
	const [consentChecked, setConsentChecked] = useState(false);
	const [scheduleExpanded, setScheduleExpanded] = useState(false);
	const [historyOpen, setHistoryOpen] = useState(false);
	const [privateDialogOpen, setPrivateDialogOpen] = useState(false);
	const [unscoredConsentChecked, setUnscoredConsentChecked] = useState(false);
	const [lateArrivalNotice, setLateArrivalNotice] = useState<string | null>(
		null,
	);

	// Per-room lobby countdown in seconds (re-seeded cleanly when switching rooms)
	const activeRoom: ScheduledPeerRoom | null = useMemo(
		() =>
			state.activeLobbyRoomId
				? (state.rooms.find((r) => r.id === state.activeLobbyRoomId) ?? null)
				: null,
		[state.activeLobbyRoomId, state.rooms],
	);

	const isFinalized = activeRoom
		? Boolean(state.finalizedLobbyByRoomId[activeRoom.id])
		: false;

	const [countdownSeconds, setCountdownSeconds] = useState<number>(84);
	const lastSyncedRoomIdRef = useRef<string | null>(null);
	const joinGuardRef = useRef(false);

	useEffect(() => {
		if (!activeRoom) {
			lastSyncedRoomIdRef.current = null;
			return;
		}
		if (lastSyncedRoomIdRef.current !== activeRoom.id) {
			lastSyncedRoomIdRef.current = activeRoom.id;
			setCountdownSeconds(
				state.finalizedLobbyByRoomId[activeRoom.id]
					? 0
					: activeRoom.defaultCountdownSeconds,
			);
		}
	}, [activeRoom, state.finalizedLobbyByRoomId]);

	// Countdown ticker while inside a pre-cutoff lobby
	useEffect(() => {
		if (!activeRoom || isFinalized) return;
		if (countdownSeconds <= 0) {
			updateState((prev) => ({
				...prev,
				finalizedLobbyByRoomId: {
					...prev.finalizedLobbyByRoomId,
					[activeRoom.id]: true,
				},
			}));
			setScheduleExpanded(true);
			return;
		}
		const timer = window.setInterval(() => {
			setCountdownSeconds((sec) => {
				if (sec <= 1) {
					window.clearInterval(timer);
					return 0;
				}
				return sec - 1;
			});
		}, 1000);
		return () => window.clearInterval(timer);
	}, [activeRoom, countdownSeconds, isFinalized, updateState]);

	// Compute lobby schedule (preview before cutoff, finalized once cutoff passes).
	const lobbySchedule: TurnSchedulePlan | null = useMemo(() => {
		if (!activeRoom) return null;
		const readyIds = activeRoom.members
			.filter((m) => m.status === "ready" && m.consentedToShared)
			.map((m) => m.participantId);
		const questionIds = getQuestionsForTopic(activeRoom.topicId).map(
			(q) => q.id,
		);

		const totalMembers = activeRoom.members.length;
		const readyCount = readyIds.length;

		let announcement: string | null = null;
		if (isFinalized && readyCount >= 2 && readyCount < totalMembers) {
			announcement = `Schedule updated for ${readyCount} participants. Everyone gets both roles.`;
		} else if (isFinalized && readyCount >= 2) {
			announcement = `All ${readyCount} participants are ready. Final schedule locked.`;
		}

		return buildSharedTurnSchedule({
			readyParticipantIds: readyIds,
			questionIds,
			partnerHistory4Weeks: state.partnerHistory4Weeks,
			revision: isFinalized ? 2 : 1,
			turnDurationMinutes: Math.round(activeRoom.turnDurationSeconds / 60),
			announcement,
		});
	}, [activeRoom, isFinalized, state.partnerHistory4Weeks]);

	const confirmRoom = useMemo(
		() =>
			confirmRoomId
				? (state.rooms.find((r) => r.id === confirmRoomId) ?? null)
				: null,
		[confirmRoomId, state.rooms],
	);

	// Open confirmation dialog or re-enter directly if already a member of this room.
	const handleRoomAction = (room: ScheduledPeerRoom) => {
		const isAlreadyMember =
			state.joinedRoomIds.includes(room.id) ||
			room.members.some((m) => m.participantId === CURRENT_LEARNER_ID);

		if (isAlreadyMember) {
			setLateArrivalNotice(null);
			updateState((prev) => ({
				...prev,
				activeLobbyRoomId: room.id,
			}));
			return;
		}

		if (room.members.length >= room.capacity) {
			toast.error(
				"This room is full. Choose another open room or private practice.",
			);
			return;
		}

		setConsentChecked(false);
		setConfirmRoomId(room.id);
	};

	const handleConfirmJoinRoom = () => {
		if (!confirmRoom || !consentChecked || joinGuardRef.current) return;
		joinGuardRef.current = true;

		updateState((prev) => {
			const target = prev.rooms.find((r) => r.id === confirmRoom.id);
			if (!target) return prev;
			const alreadyIn = target.members.some(
				(m) => m.participantId === CURRENT_LEARNER_ID,
			);
			if (alreadyIn) {
				return {
					...prev,
					activeLobbyRoomId: target.id,
				};
			}
			if (target.members.length >= target.capacity) {
				return prev;
			}
			// Mahdi joins as the sixth seat (placed first in lobby roster view matching Screen 02).
			const updatedRooms = prev.rooms.map((r) =>
				r.id === target.id
					? {
							...r,
							members: [
								{
									participantId: CURRENT_LEARNER_ID,
									status: "ready" as const,
									consentedToShared: true,
								},
								...r.members,
							],
						}
					: r,
			);
			return {
				...prev,
				rooms: updatedRooms,
				joinedRoomIds: prev.joinedRoomIds.includes(target.id)
					? prev.joinedRoomIds
					: [...prev.joinedRoomIds, target.id],
				activeLobbyRoomId: target.id,
			};
		});

		setConfirmRoomId(null);
		setConsentChecked(false);
		setScheduleExpanded(false);
		setLateArrivalNotice(null);
		window.setTimeout(() => {
			joinGuardRef.current = false;
		}, 300);
	};

	const handleToggleMyReady = useCallback(() => {
		if (!activeRoom || isFinalized) return;
		updateState((prev) => ({
			...prev,
			rooms: prev.rooms.map((room) => {
				if (room.id !== activeRoom.id) return room;
				return {
					...room,
					members: room.members.map((member) => {
						if (member.participantId !== CURRENT_LEARNER_ID) return member;
						return {
							...member,
							status: member.status === "ready" ? "waiting" : "ready",
						};
					}),
				};
			}),
		}));
	}, [activeRoom, isFinalized, updateState]);

	const handleFinalizeCutoffNow = useCallback(() => {
		if (!activeRoom) return;
		setCountdownSeconds(0);
		updateState((prev) => ({
			...prev,
			finalizedLobbyByRoomId: {
				...prev.finalizedLobbyByRoomId,
				[activeRoom.id]: true,
			},
		}));
		setScheduleExpanded(true);
	}, [activeRoom, updateState]);

	const handleJoinLiveMeeting = () => {
		if (!activeRoom || !lobbySchedule) return;

		// Recheck actual admission before Turn 1: current learner must be in finalized ready roster.
		const myMember = activeRoom.members.find(
			(m) => m.participantId === CURRENT_LEARNER_ID,
		);
		if (
			myMember?.status !== "ready" ||
			!lobbySchedule.attendeeIds.includes(CURRENT_LEARNER_ID)
		) {
			setLateArrivalNotice(
				"You were not checked in before cutoff. To avoid adding unexpected observers, choose the next scheduled room or switch to private practice.",
			);
			return;
		}

		if (lobbySchedule.turns.length === 0) {
			toast.error(
				"At least two ready participants are required to start a call.",
			);
			return;
		}

		if (
			lobbySchedule.status === "unscored_fallback" &&
			!unscoredConsentChecked
		) {
			toast.error("Please confirm unscored practice or choose another slot.");
			return;
		}

		const liveSchedule: TurnSchedulePlan = {
			...lobbySchedule,
			turns: lobbySchedule.turns.map((turn, idx) => ({
				...turn,
				status: idx === 0 ? "active" : "upcoming",
			})),
		};

		const liveStatus: Record<string, "connected"> = {};
		for (const id of liveSchedule.attendeeIds) {
			liveStatus[id] = "connected";
		}

		const session: ActiveLiveSession = {
			sessionId: `peer-session-${activeRoom.id}-rev${liveSchedule.revision}`,
			mode: "peer_shared",
			roomId: activeRoom.id,
			roomLabel: activeRoom.roomLabel,
			topic: activeRoom.topic,
			topicId: activeRoom.topicId,
			turnDurationSeconds: activeRoom.turnDurationSeconds,
			reconnectWindowSeconds: 60,
			schedule: liveSchedule,
			currentTurnIndex: 0,
			turnRemainingSeconds: activeRoom.turnDurationSeconds,
			questionOffsetsByTurnId: {},
			participantLiveStatus: liveStatus,
			reconnectState: null,
			observerNotes: "",
			scorecardDrafts: {},
			submittedScorecards: {},
			endedReason: null,
			statusNotice: null,
		};

		updateState((prev) => ({
			...prev,
			liveSession: session,
		}));

		router.push(LEARNER_ROUTES.interviewRoom(activeRoom.id));
	};

	const handleStartPrivateSession = (match: PrivatePracticeMatch) => {
		const questionIds = getQuestionsForTopic(match.topicId).map((q) => q.id);
		const turns =
			match.format === "role_swap"
				? [
						{
							id: `priv-turn-1-${CURRENT_LEARNER_ID}-${match.partner.id}`,
							turnNumber: 1,
							interviewerId: CURRENT_LEARNER_ID,
							candidateId: match.partner.id,
							questionId: questionIds[0] ?? "me-q1",
							status: "active" as const,
							isScored: true,
							isFinalTurn: false,
						},
						{
							id: `priv-turn-2-${match.partner.id}-${CURRENT_LEARNER_ID}`,
							turnNumber: 2,
							interviewerId: match.partner.id,
							candidateId: CURRENT_LEARNER_ID,
							questionId: questionIds[1] ?? questionIds[0] ?? "me-q2",
							status: "upcoming" as const,
							isScored: true,
							isFinalTurn: true,
						},
					]
				: match.format === "candidate_only"
					? [
							{
								id: `priv-turn-1-${match.partner.id}-${CURRENT_LEARNER_ID}`,
								turnNumber: 1,
								interviewerId: match.partner.id,
								candidateId: CURRENT_LEARNER_ID,
								questionId: questionIds[0] ?? "me-q1",
								status: "active" as const,
								isScored: true,
								isFinalTurn: true,
							},
						]
					: [
							{
								id: `priv-turn-1-${CURRENT_LEARNER_ID}-${match.partner.id}`,
								turnNumber: 1,
								interviewerId: CURRENT_LEARNER_ID,
								candidateId: match.partner.id,
								questionId: questionIds[0] ?? "me-q1",
								status: "active" as const,
								isScored: true,
								isFinalTurn: true,
							},
						];

		const session: ActiveLiveSession = {
			sessionId: `private-${match.id}`,
			mode: "peer_private",
			roomId: "private-1on1",
			roomLabel: "Private 1-on-1",
			topic: match.topic,
			topicId: match.topicId,
			turnDurationSeconds: 600,
			reconnectWindowSeconds: 60,
			schedule: {
				revision: 1,
				status: "ready",
				attendeeIds: [CURRENT_LEARNER_ID, match.partner.id],
				turns,
				speakingMinutes: match.durationMinutes,
				isScored: true,
				announcement: null,
				makeupOffers: [],
			},
			currentTurnIndex: 0,
			turnRemainingSeconds: 600,
			questionOffsetsByTurnId: {},
			participantLiveStatus: {
				[CURRENT_LEARNER_ID]: "connected",
				[match.partner.id]: "connected",
			},
			reconnectState: null,
			observerNotes: "",
			scorecardDrafts: {},
			submittedScorecards: {},
			endedReason: null,
			statusNotice: null,
		};

		updateState((prev) => ({
			...prev,
			liveSession: session,
		}));
		router.push(LEARNER_ROUTES.interviewRoom("private-1on1"));
	};

	const handleDisputePeerScorecard = (
		historyItemId: string,
		reason: string,
	) => {
		updateState((prev) => ({
			...prev,
			peerHistory: prev.peerHistory.map((item) =>
				item.id === historyItemId && item.receivedScorecard
					? {
							...item,
							receivedScorecard: {
								...item.receivedScorecard,
								disputeStatus: "submitted",
								disputeReason: reason,
							},
						}
					: item,
			),
		}));
	};

	// Dev-only scenario helpers (per Turn-Rules check #8: keep scenario selection in dev fixtures only)
	const devToggleMemberReady = (participantId: string) => {
		if (!activeRoom) return;
		updateState((prev) => ({
			...prev,
			rooms: prev.rooms.map((r) => {
				if (r.id !== activeRoom.id) return r;
				return {
					...r,
					members: r.members.map((m) =>
						m.participantId === participantId
							? {
									...m,
									status: m.status === "ready" ? "waiting" : "ready",
								}
							: m,
					),
				};
			}),
		}));
	};

	const devSetReadyCount = (targetCount: number) => {
		if (!activeRoom) return;
		updateState((prev) => ({
			...prev,
			rooms: prev.rooms.map((r) => {
				if (r.id !== activeRoom.id) return r;
				return {
					...r,
					members: r.members.map((m, idx) => ({
						...m,
						status: idx < targetCount ? "ready" : "waiting",
					})),
				};
			}),
		}));
	};

	const devTogglePartnerCap = () => {
		if (!activeRoom) return;
		const ids = activeRoom.members.map((m) => m.participantId);
		const currentlyCapped = Object.keys(state.partnerHistory4Weeks).length > 0;
		if (currentlyCapped) {
			updateState((prev) => ({ ...prev, partnerHistory4Weeks: {} }));
			toast.info("Cleared 4-week partner overlap history.");
			return;
		}
		const cappedMap: Record<string, number> = {};
		for (let i = 0; i < ids.length; i += 1) {
			for (let j = i + 1; j < ids.length; j += 1) {
				cappedMap[makePartnerKey(ids[i], ids[j])] = 2;
			}
		}
		updateState((prev) => ({ ...prev, partnerHistory4Weeks: cappedMap }));
		toast.info(
			"Simulated all partners reaching 2 scored interviews in 4 weeks.",
		);
	};

	const devReopenBeforeCutoff = () => {
		if (!activeRoom) return;
		setCountdownSeconds(activeRoom.defaultCountdownSeconds);
		setLateArrivalNotice(null);
		updateState((prev) => {
			const nextFinalized = { ...prev.finalizedLobbyByRoomId };
			delete nextFinalized[activeRoom.id];
			return {
				...prev,
				finalizedLobbyByRoomId: nextFinalized,
			};
		});
	};

	// Render View B (02 Pre-Interview Lobby / 02b Expanded Interview Schedule)
	if (hydrated && activeRoom && lobbySchedule) {
		const readyCount = activeRoom.members.filter(
			(m) => m.status === "ready" && m.consentedToShared,
		).length;
		const totalMembers = activeRoom.members.length;
		const myMember = activeRoom.members.find(
			(m) => m.participantId === CURRENT_LEARNER_ID,
		);
		const isMyReady = myMember?.status === "ready";
		const myTurns = lobbySchedule.turns.filter(
			(t) =>
				t.interviewerId === CURRENT_LEARNER_ID ||
				t.candidateId === CURRENT_LEARNER_ID,
		);

		return (
			<div className="flex flex-col gap-6">
				{/* Top Page Header matching Screens 02 & 02b */}
				<div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
					<div className="flex flex-col gap-1.5">
						<button
							type="button"
							onClick={() => {
								setLateArrivalNotice(null);
								updateState((prev) => ({ ...prev, activeLobbyRoomId: null }));
							}}
							className="inline-flex w-fit items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
						>
							<ArrowLeftIcon className="size-3.5" aria-hidden="true" />
							Scheduled rooms
						</button>
						<h1 className="text-page font-bold tracking-tight text-foreground">
							Peer Mock Interviews
						</h1>
						<p className="text-sm text-muted-foreground">
							One shared meeting. Everyone can watch and listen during each
							turn.
						</p>
					</div>

					<div className="flex flex-wrap items-center gap-2 sm:pt-5">
						{env.enableDevTools ? (
							<DropdownMenu>
								<DropdownMenuTrigger asChild>
									<Button variant="outline" size="sm" className="gap-1.5">
										<FlaskConicalIcon className="size-3.5 text-primary" />
										Test states
									</Button>
								</DropdownMenuTrigger>
								<DropdownMenuContent align="end" className="w-60">
									<DropdownMenuLabel>Lobby scenario controls</DropdownMenuLabel>
									<DropdownMenuSeparator />
									{!isFinalized ? (
										<DropdownMenuItem onClick={handleFinalizeCutoffNow}>
											Simulate cutoff now (lock schedule)
										</DropdownMenuItem>
									) : (
										<DropdownMenuItem onClick={devReopenBeforeCutoff}>
											Reset before cutoff (01:24)
										</DropdownMenuItem>
									)}
									<DropdownMenuItem
										onClick={() => {
											setLateArrivalNotice(
												"Cutoff already passed for Room 01. Late arrivals are routed to the next open slot or private practice so no unexpected observer enters.",
											);
										}}
									>
										Simulate late arrival after cutoff
									</DropdownMenuItem>
									<DropdownMenuItem onClick={devTogglePartnerCap}>
										{Object.keys(state.partnerHistory4Weeks).length > 0
											? "Clear 4-week partner cap"
											: "Simulate 2-in-4-weeks cap (unscored)"}
									</DropdownMenuItem>
									<DropdownMenuSeparator />
									<DropdownMenuLabel>Set ready count (0–6)</DropdownMenuLabel>
									<div className="grid grid-cols-7 gap-1 px-2 py-1.5">
										{[0, 1, 2, 3, 4, 5, 6].map((n) => (
											<button
												key={n}
												type="button"
												onClick={() => devSetReadyCount(n)}
												className={cn(
													"border px-1.5 py-1 font-mono text-xs transition-colors hover:bg-muted",
													readyCount === n &&
														"border-primary bg-secondary font-semibold text-primary",
												)}
											>
												{n}
											</button>
										))}
									</div>
									<DropdownMenuSeparator />
									<DropdownMenuLabel>Toggle member readiness</DropdownMenuLabel>
									{activeRoom.members.map((member) => {
										const p = getParticipantById(member.participantId);
										return (
											<DropdownMenuCheckboxItem
												key={member.participantId}
												checked={member.status === "ready"}
												onCheckedChange={() =>
													devToggleMemberReady(member.participantId)
												}
											>
												{p.firstName}
												{member.participantId === CURRENT_LEARNER_ID
													? " (You)"
													: ""}
											</DropdownMenuCheckboxItem>
										);
									})}
									<DropdownMenuSeparator />
									<DropdownMenuItem
										onClick={() => {
											resetStore();
											setScheduleExpanded(false);
											setLateArrivalNotice(null);
										}}
									>
										Reset all interview fixtures
									</DropdownMenuItem>
								</DropdownMenuContent>
							</DropdownMenu>
						) : null}

						<Button
							type="button"
							variant="ghost"
							size="sm"
							onClick={() => setHistoryOpen(true)}
							className="gap-1.5 text-sm font-medium text-primary hover:text-primary"
						>
							<HistoryIcon className="size-4" aria-hidden="true" />
							Interview history
						</Button>
					</div>
				</div>

				{/* Late arrival protection notice (never adds unexpected observer) */}
				{lateArrivalNotice ? (
					<div
						role="alert"
						className="flex flex-col gap-3 border border-warning/40 bg-warning/10 p-4 sm:flex-row sm:items-center sm:justify-between"
					>
						<div className="flex items-start gap-2.5 text-sm text-foreground">
							<InfoIcon
								className="mt-0.5 size-4 shrink-0 text-warning"
								aria-hidden="true"
							/>
							<p>{lateArrivalNotice}</p>
						</div>
						<div className="flex shrink-0 gap-2">
							<Button
								variant="outline"
								size="sm"
								onClick={() =>
									updateState((prev) => ({ ...prev, activeLobbyRoomId: null }))
								}
							>
								Next scheduled slot
							</Button>
							<Button size="sm" onClick={() => setPrivateDialogOpen(true)}>
								Private practice
							</Button>
						</div>
					</div>
				) : null}

				{/* Main Lobby / Expanded Schedule Card (Screens 02 & 02b) */}
				<section
					aria-label={`${activeRoom.roomLabel} lobby`}
					className="border bg-card"
				>
					{/* Card Top Bar */}
					<div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4 sm:px-6">
						<div className="flex flex-wrap items-center gap-3">
							<div className="flex items-center gap-2">
								<DoorOpenIcon
									className="size-5 text-primary"
									aria-hidden="true"
								/>
								<h2 className="text-xl font-bold tracking-tight text-foreground">
									{activeRoom.roomLabel}
								</h2>
							</div>
							<span
								className="hidden h-5 w-px bg-border sm:inline-block"
								aria-hidden="true"
							/>
							<p className="text-sm text-muted-foreground">
								{activeRoom.topic} · {activeRoom.dhakaTimeShort}
							</p>
						</div>
						<p className="text-sm font-semibold text-foreground tabular-nums">
							{isFinalized
								? `${readyCount} ready`
								: `${readyCount} of ${totalMembers} ready`}
						</p>
					</div>

					{/* Unscored Fallback Banner if 2-in-4-weeks cap blocks all scored allocations */}
					{lobbySchedule.status === "unscored_fallback" ? (
						<div className="mx-5 mt-5 flex flex-col gap-3 border border-warning/35 bg-warning/10 p-4 text-sm sm:mx-6">
							<p className="font-medium text-foreground">
								Unscored practice only — all remaining pairings in this room
								have reached the limit of 2 scored interviews in 4 weeks.
							</p>
							<div className="flex flex-wrap items-center justify-between gap-3">
								<div className="flex items-center gap-2">
									<Checkbox
										id="unscored-consent"
										checked={unscoredConsentChecked}
										onCheckedChange={(v) =>
											setUnscoredConsentChecked(Boolean(v))
										}
									/>
									<Label htmlFor="unscored-consent" className="text-xs">
										I agree to continue as clearly labeled unscored practice (no
										Readiness Score credit).
									</Label>
								</div>
								<Button
									variant="outline"
									size="sm"
									onClick={() =>
										updateState((prev) => ({
											...prev,
											activeLobbyRoomId: null,
										}))
									}
								>
									Reschedule to another room
								</Button>
							</div>
						</div>
					) : null}

					{/* 0 or 1 ready participants at cutoff -> No Call fallback */}
					{isFinalized &&
					(lobbySchedule.status === "insufficient_participants" ||
						lobbySchedule.status === "closed_unused") ? (
						<div className="flex flex-col items-start gap-4 px-5 py-8 sm:px-6">
							<div className="flex items-start gap-3">
								<InfoIcon
									className="mt-0.5 size-5 shrink-0 text-primary"
									aria-hidden="true"
								/>
								<div className="flex flex-col gap-1">
									<h3 className="text-base font-semibold text-foreground">
										{lobbySchedule.status === "closed_unused"
											? "Unused slot closed"
											: "Not enough ready participants to start"}
									</h3>
									<p className="text-sm text-muted-foreground">
										{lobbySchedule.announcement}
									</p>
								</div>
							</div>
							<div className="flex flex-wrap gap-2.5">
								<Button
									variant="outline"
									onClick={() =>
										updateState((prev) => ({
											...prev,
											activeLobbyRoomId: null,
										}))
									}
								>
									Browse other rooms
								</Button>
								{lobbySchedule.status === "insufficient_participants" ? (
									<Button onClick={() => setPrivateDialogOpen(true)}>
										Try private 1-on-1 matching
										<ArrowRightIcon data-icon="inline-end" />
									</Button>
								) : null}
							</div>
						</div>
					) : scheduleExpanded ? (
						/* 02b: Expanded Full Schedule View */
						<>
							{lobbySchedule.announcement ? (
								<div
									role="status"
									aria-live="polite"
									className="mx-5 mt-5 flex items-center gap-2.5 bg-secondary px-4 py-3 text-sm text-foreground sm:mx-6"
								>
									<InfoIcon
										className="size-4 shrink-0 text-primary"
										aria-hidden="true"
									/>
									<p>
										{lobbySchedule.announcement.includes("both roles") ? (
											<>
												Schedule updated for {lobbySchedule.attendeeIds.length}{" "}
												participants. Everyone gets{" "}
												<strong className="font-semibold">both roles</strong>.
											</>
										) : (
											lobbySchedule.announcement
										)}
									</p>
								</div>
							) : null}

							<div className="px-5 py-5 sm:px-6">
								<div className="mb-4 flex flex-wrap items-center justify-between gap-3">
									<div className="flex items-center gap-2.5">
										<h3 className="text-lg font-bold tracking-tight text-foreground">
											Full schedule
										</h3>
										{!isFinalized ? (
											<Badge
												variant="outline"
												className="text-muted-foreground"
											>
												Preview
											</Badge>
										) : null}
										{!lobbySchedule.isScored ? (
											<Badge
												variant="outline"
												className="border-warning/40 text-warning"
											>
												Unscored
											</Badge>
										) : null}
									</div>
									<div className="flex items-center gap-3">
										<span className="text-sm text-muted-foreground">
											{lobbySchedule.speakingMinutes} min ·{" "}
											{Math.round(activeRoom.turnDurationSeconds / 60)} min per
											turn
										</span>
										<Button
											type="button"
											variant="outline"
											size="sm"
											onClick={() => setScheduleExpanded(false)}
											className="h-9 gap-1.5 px-3 text-xs font-medium"
										>
											Hide schedule
											<ChevronUpIcon className="size-4" aria-hidden="true" />
										</Button>
									</div>
								</div>

								<TurnScheduleTable
									turns={lobbySchedule.turns}
									showStatusColumn={false}
								/>
							</div>

							{/* Bottom Bar matching 02b (or countdown bar if cutoff not yet reached) */}
							{isFinalized ? (
								<div className="flex flex-wrap items-center justify-between gap-4 border-t px-5 py-4 sm:px-6">
									<div className="flex items-center gap-2 text-sm text-muted-foreground">
										<ShieldCheckIcon
											className="size-5 text-primary"
											aria-hidden="true"
										/>
										<span>Shared session · Not recorded</span>
									</div>
									<Button
										type="button"
										size="xl"
										onClick={handleJoinLiveMeeting}
										disabled={
											lobbySchedule.status === "unscored_fallback" &&
											!unscoredConsentChecked
										}
									>
										Join meeting
										<ArrowRightIcon data-icon="inline-end" />
									</Button>
								</div>
							) : (
								<div className="flex flex-wrap items-center justify-between gap-4 border-t bg-secondary/65 px-5 py-4 sm:px-6">
									<div className="flex items-start gap-3">
										<ClockIcon
											className="mt-0.5 size-5 shrink-0 text-primary"
											aria-hidden="true"
										/>
										<div>
											<p className="text-base font-bold text-primary tabular-nums">
												Starts in {formatClockMmSs(countdownSeconds)}
											</p>
											<p className="text-xs text-muted-foreground">
												If someone is absent, we&apos;ll update the turns before
												you join.
											</p>
										</div>
									</div>
									<div className="flex flex-wrap items-center gap-3">
										{isMyReady ? (
											<>
												<span className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground">
													<CheckIcon
														className="size-4 text-success"
														aria-hidden="true"
													/>
													You&apos;re ready
												</span>
												<Button
													type="button"
													variant="outline"
													size="lg"
													onClick={handleToggleMyReady}
													className="bg-background"
												>
													Undo ready
												</Button>
											</>
										) : (
											<Button
												type="button"
												size="lg"
												onClick={handleToggleMyReady}
											>
												Mark ready
											</Button>
										)}
										<Button
											type="button"
											size="lg"
											onClick={handleFinalizeCutoffNow}
										>
											Lock &amp; join now
											<ArrowRightIcon data-icon="inline-end" />
										</Button>
									</div>
								</div>
							)}
						</>
					) : (
						/* 02: Pre-Interview Lobby View */
						<>
							{/* 6-seat Participant Row */}
							<div className="grid grid-cols-2 gap-x-4 gap-y-6 px-5 py-7 sm:grid-cols-3 sm:px-6 lg:grid-cols-6">
								{activeRoom.members.map((member) => {
									const participant = getParticipantById(member.participantId);
									const ready = member.status === "ready";
									return (
										<div
											key={member.participantId}
											className="flex flex-col items-center text-center"
										>
											<ParticipantAvatar
												src={participant.avatarUrl}
												name={participant.fullName}
												initials={participant.initials}
												size="lg"
												grayscale={!ready}
											/>
											<p className="mt-3 text-sm font-semibold text-foreground">
												{formatParticipantLabel(
													member.participantId,
													CURRENT_LEARNER_ID,
													"with-you",
												)}
											</p>
											<span className="mt-1 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
												<span
													aria-hidden="true"
													className={cn(
														"size-2 rounded-full",
														ready ? "bg-success" : "bg-muted-foreground/50",
													)}
												/>
												{ready ? "Ready" : "Waiting"}
											</span>
										</div>
									);
								})}
							</div>

							{/* Your Turns Preview */}
							<div className="border-t px-5 py-5 sm:px-6">
								<div className="mb-3 flex flex-wrap items-center justify-between gap-3">
									<div className="flex items-center gap-2.5">
										<h3 className="text-lg font-bold tracking-tight text-foreground">
											Your turns
										</h3>
										<Badge
											variant="secondary"
											className="bg-muted text-muted-foreground"
										>
											{isFinalized ? "Final" : "Preview"}
										</Badge>
									</div>
									<Button
										type="button"
										variant="outline"
										size="sm"
										onClick={() => setScheduleExpanded(true)}
										className="h-9 gap-1.5 px-3 text-xs font-medium"
									>
										View full schedule
										<ChevronDownIcon className="size-4" aria-hidden="true" />
									</Button>
								</div>

								{myTurns.length > 0 ? (
									<div className="flex flex-col gap-2 text-sm">
										{myTurns.map((turn) => {
											const iAmInterviewer =
												turn.interviewerId === CURRENT_LEARNER_ID;
											const partner = getParticipantById(
												iAmInterviewer ? turn.candidateId : turn.interviewerId,
											);
											return (
												<div key={turn.id} className="flex items-center gap-6">
													<span className="w-16 font-semibold text-foreground tabular-nums">
														Turn {turn.turnNumber}
													</span>
													<span className="text-foreground">
														{iAmInterviewer
															? `You interview ${partner.firstName}`
															: `${partner.firstName} interviews you`}
													</span>
												</div>
											);
										})}
									</div>
								) : (
									<p className="text-sm text-muted-foreground">
										{isMyReady
											? "Waiting for at least one other ready participant to generate turns."
											: "Mark yourself ready before cutoff to be included in the turn schedule."}
									</p>
								)}
							</div>

							{/* Bottom Countdown / Finalized Footer */}
							{isFinalized ? (
								<div className="flex flex-wrap items-center justify-between gap-4 border-t px-5 py-4 sm:px-6">
									<div className="flex items-center gap-2 text-sm text-muted-foreground">
										<ShieldCheckIcon
											className="size-5 text-primary"
											aria-hidden="true"
										/>
										<span>Shared session · Not recorded</span>
									</div>
									<Button
										type="button"
										size="xl"
										onClick={handleJoinLiveMeeting}
										disabled={
											lobbySchedule.status === "unscored_fallback" &&
											!unscoredConsentChecked
										}
									>
										Join meeting
										<ArrowRightIcon data-icon="inline-end" />
									</Button>
								</div>
							) : (
								<div className="flex flex-wrap items-center justify-between gap-4 border-t bg-secondary/65 px-5 py-4 sm:px-6">
									<div className="flex items-start gap-3">
										<ClockIcon
											className="mt-0.5 size-5 shrink-0 text-primary"
											aria-hidden="true"
										/>
										<div>
											<p className="text-base font-bold text-primary tabular-nums">
												Starts in {formatClockMmSs(countdownSeconds)}
											</p>
											<p className="text-xs text-muted-foreground">
												If someone is absent, we&apos;ll update the turns before
												you join.
											</p>
										</div>
									</div>

									<div className="flex flex-wrap items-center gap-3">
										{isMyReady ? (
											<>
												<span className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground">
													<CheckIcon
														className="size-4 text-success"
														aria-hidden="true"
													/>
													You&apos;re ready
												</span>
												<Button
													type="button"
													variant="outline"
													size="lg"
													onClick={handleToggleMyReady}
													className="bg-background"
												>
													Undo ready
												</Button>
											</>
										) : (
											<Button
												type="button"
												size="lg"
												onClick={handleToggleMyReady}
											>
												Mark ready
											</Button>
										)}
									</div>
								</div>
							)}
						</>
					)}
				</section>

				<PeerInterviewHistorySheet
					open={historyOpen}
					onOpenChange={setHistoryOpen}
					items={state.peerHistory}
					onDisputeScorecard={handleDisputePeerScorecard}
				/>

				<PrivatePracticeDialog
					open={privateDialogOpen}
					onOpenChange={setPrivateDialogOpen}
					defaultTopicId={activeRoom.topicId}
					onStartPrivateSession={handleStartPrivateSession}
				/>
			</div>
		);
	}

	// Render View A (01: Scheduled Peer Interview Rooms)
	return (
		<div className="flex flex-col gap-7">
			{/* Page Header matching Screen 01 */}
			<div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
				<div className="flex flex-col gap-1.5">
					<div className="flex flex-wrap items-center gap-x-4 gap-y-1">
						<h1 className="text-page font-bold tracking-tight text-foreground">
							Peer Mock Interviews
						</h1>
						<span
							className="hidden h-6 w-px bg-border sm:inline-block"
							aria-hidden="true"
						/>
						<button
							type="button"
							onClick={() => setPrivateDialogOpen(true)}
							className="text-sm font-medium text-primary underline underline-offset-4 transition-colors hover:text-primary/80"
						>
							Prefer private practice?
						</button>
					</div>
					<p className="text-sm text-muted-foreground">
						Take turns interviewing in one shared meeting. Other room members
						can watch and listen.
					</p>
				</div>

				<Button
					type="button"
					variant="ghost"
					size="sm"
					onClick={() => setHistoryOpen(true)}
					className="w-fit gap-1.5 text-sm font-medium text-primary hover:text-primary"
				>
					<HistoryIcon className="size-4" aria-hidden="true" />
					Interview history
				</Button>
			</div>

			{/* Resume active live session banner if learner refreshed or stepped away */}
			{hydrated &&
			state.liveSession &&
			!state.liveSession.endedReason &&
			state.liveSession.mode !== "professional_mentor" ? (
				<div className="flex flex-wrap items-center justify-between gap-3 border border-primary/25 bg-secondary px-4 py-3">
					<div className="flex items-center gap-2.5 text-sm">
						<span
							className="size-2 rounded-full bg-success"
							aria-hidden="true"
						/>
						<span className="font-medium text-foreground">
							Active session in progress: {state.liveSession.roomLabel} ·{" "}
							{state.liveSession.topic} (Turn{" "}
							{state.liveSession.currentTurnIndex + 1} of{" "}
							{state.liveSession.schedule.turns.length})
						</span>
					</div>
					<Button
						size="sm"
						onClick={() =>
							router.push(
								LEARNER_ROUTES.interviewRoom(
									state.liveSession?.roomId ?? "room-01",
								),
							)
						}
					>
						Rejoin live session
						<ArrowRightIcon data-icon="inline-end" />
					</Button>
				</div>
			) : null}

			{/* Scheduled Rooms Grid */}
			<section aria-label="Scheduled rooms" className="flex flex-col gap-4">
				<div className="flex flex-wrap items-baseline justify-between gap-2">
					<h2 className="text-lg font-bold tracking-tight text-foreground">
						Scheduled rooms
					</h2>
					<p className="text-sm text-muted-foreground">Batch 12 · Dhaka time</p>
				</div>

				<div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
					{state.rooms.map((room) => {
						const memberCount = room.members.length;
						const isFull = memberCount >= room.capacity;
						const isJoined =
							state.joinedRoomIds.includes(room.id) ||
							room.members.some((m) => m.participantId === CURRENT_LEARNER_ID);

						const avatarMembers = room.members.map((m) => {
							const p = getParticipantById(m.participantId);
							return {
								id: p.id,
								name: p.fullName,
								initials: p.initials,
								avatarUrl: p.avatarUrl,
							};
						});

						return (
							<div
								key={room.id}
								className="flex flex-col justify-between gap-5 border bg-card p-5"
							>
								<div className="flex flex-col gap-3">
									<div className="flex items-center justify-between gap-2">
										<div className="flex items-center gap-2">
											<DoorOpenIcon
												className="size-5 text-primary"
												aria-hidden="true"
											/>
											<h3 className="text-lg font-bold tracking-tight text-foreground">
												{room.roomLabel}
											</h3>
										</div>
										<span
											className={cn(
												"inline-flex items-center gap-1.5 text-sm font-medium",
												isJoined
													? "text-primary"
													: isFull
														? "text-muted-foreground"
														: "text-foreground",
											)}
										>
											<span
												aria-hidden="true"
												className={cn(
													"size-2 rounded-full",
													isJoined
														? "bg-primary"
														: isFull
															? "bg-muted-foreground/45"
															: "bg-success",
												)}
											/>
											{isJoined ? "Joined" : isFull ? "Full" : "Open"}
										</span>
									</div>

									<div className="flex items-center gap-2 text-sm text-muted-foreground">
										<ClockIcon className="size-4 shrink-0" aria-hidden="true" />
										<span>{room.timeLabel}</span>
									</div>

									<div className="flex items-center gap-3 pt-1">
										<ParticipantAvatarStack
											members={avatarMembers}
											maxVisible={6}
										/>
										<span className="text-sm text-muted-foreground tabular-nums">
											{memberCount}/{room.capacity} members
										</span>
									</div>
								</div>

								{isJoined ? (
									<Button
										type="button"
										size="xl"
										className="w-full"
										onClick={() => handleRoomAction(room)}
									>
										Return to lobby
										<ArrowRightIcon data-icon="inline-end" />
									</Button>
								) : isFull ? (
									<Button
										type="button"
										size="xl"
										variant="secondary"
										disabled
										className="w-full bg-muted text-muted-foreground"
									>
										Room full
									</Button>
								) : (
									<Button
										type="button"
										size="xl"
										className="w-full"
										onClick={() => handleRoomAction(room)}
									>
										Join room
										<ArrowRightIcon data-icon="inline-end" />
									</Button>
								)}
							</div>
						);
					})}
				</div>
			</section>

			{/* Explicit Shared Observation Confirmation Dialog (per Turn-Rules) */}
			<Dialog
				open={Boolean(confirmRoom)}
				onOpenChange={(next) => {
					if (!next) {
						setConfirmRoomId(null);
						setConsentChecked(false);
					}
				}}
			>
				<DialogContent className="sm:max-w-md">
					{confirmRoom ? (
						<>
							<DialogHeader>
								<DialogTitle className="text-base font-semibold">
									Join {confirmRoom.roomLabel} · Shared session
								</DialogTitle>
								<DialogDescription>
									Confirm the room details before taking seat{" "}
									{confirmRoom.members.length + 1} of {confirmRoom.capacity}. A
									seat does not mark you ready until you confirm in the lobby.
								</DialogDescription>
							</DialogHeader>

							<div className="grid gap-2 border bg-surface p-3.5 text-xs">
								<div className="flex justify-between gap-2">
									<span className="text-muted-foreground">Topic</span>
									<span className="font-medium text-foreground">
										{confirmRoom.topic}
									</span>
								</div>
								<div className="flex justify-between gap-2">
									<span className="text-muted-foreground">Time</span>
									<span className="font-medium text-foreground">
										{confirmRoom.timeLabel} (Dhaka time)
									</span>
								</div>
								<div className="flex justify-between gap-2">
									<span className="text-muted-foreground">
										Expected duration
									</span>
									<span className="font-medium text-foreground">
										Up to{" "}
										{confirmRoom.capacity *
											Math.round(confirmRoom.turnDurationSeconds / 60)}{" "}
										min · {Math.round(confirmRoom.turnDurationSeconds / 60)} min
										per turn
									</span>
								</div>
								<div className="flex justify-between gap-2">
									<span className="text-muted-foreground">Audience</span>
									<span className="inline-flex items-center gap-1 font-medium text-foreground">
										<UsersIcon className="size-3.5" aria-hidden="true" />
										Up to {confirmRoom.capacity} peers can watch &amp; listen
									</span>
								</div>
								<div className="flex justify-between gap-2">
									<span className="text-muted-foreground">Privacy</span>
									<span className="inline-flex items-center gap-1 font-medium text-foreground">
										<ShieldCheckIcon
											className="size-3.5 text-primary"
											aria-hidden="true"
										/>
										Live only · Not recorded
									</span>
								</div>
							</div>

							<div className="flex items-start gap-2.5 pt-1">
								<Checkbox
									id="shared-room-consent"
									checked={consentChecked}
									onCheckedChange={(v) => setConsentChecked(Boolean(v))}
									className="mt-0.5"
								/>
								<Label
									htmlFor="shared-room-consent"
									className="text-xs leading-relaxed text-foreground"
								>
									I agree to participate in a shared observed interview room
									where other confirmed room members can watch and listen.
								</Label>
							</div>

							<DialogFooter className="flex-col gap-2 sm:flex-row sm:justify-between">
								<Button
									type="button"
									variant="outline"
									onClick={() => {
										const topicId = confirmRoom.topicId;
										setConfirmRoomId(null);
										setConsentChecked(false);
										setPrivateDialogOpen(true);
										void topicId;
									}}
								>
									Decline · Use private practice
								</Button>
								<Button
									type="button"
									disabled={!consentChecked}
									onClick={handleConfirmJoinRoom}
								>
									Confirm &amp; enter room
									<ArrowRightIcon data-icon="inline-end" />
								</Button>
							</DialogFooter>
						</>
					) : null}
				</DialogContent>
			</Dialog>

			<PeerInterviewHistorySheet
				open={historyOpen}
				onOpenChange={setHistoryOpen}
				items={state.peerHistory}
				onDisputeScorecard={handleDisputePeerScorecard}
			/>

			<PrivatePracticeDialog
				open={privateDialogOpen}
				onOpenChange={setPrivateDialogOpen}
				onStartPrivateSession={handleStartPrivateSession}
			/>
		</div>
	);
}
