"use client";

import {
	AlertTriangleIcon,
	ArrowLeftIcon,
	ArrowRightIcon,
	BadgeCheckIcon,
	CheckCircle2Icon,
	ChevronDownIcon,
	ClipboardCheckIcon,
	ClockIcon,
	FlagIcon,
	FlaskConicalIcon,
	LockIcon,
	MicIcon,
	MicOffIcon,
	PhoneOffIcon,
	SettingsIcon,
	ShieldCheckIcon,
	SparklesIcon,
	UsersIcon,
	VideoIcon,
	VideoOffIcon,
	WifiOffIcon,
} from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import BrandLogo from "@/components/shared/BrandLogo";
import ModeToggle from "@/components/shared/ModeToggle";
import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from "@/components/ui/accordion";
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
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { env } from "@/config/env";
import { LEARNER_ROUTES } from "@/config/routes";
import { cn } from "@/lib/utils";
import ParticipantAvatar from "../components/ParticipantAvatar";
import PeerScorecardDialog from "../components/PeerScorecardDialog";
import TurnScheduleTable from "../components/TurnScheduleTable";
import {
	CURRENT_LEARNER_ID,
	formatParticipantLabel,
	getParticipantById,
} from "../data/participants";
import { getQuestionsForTopic } from "../data/peer-fixtures";
import { getMentorById } from "../data/professional-fixtures";
import type {
	ActiveLiveSession,
	ParticipantRole,
	PeerInterviewHistoryItem,
	PeerScorecard,
	PeerScorecardDraft,
	ProfessionalInterviewHistoryItem,
	ScheduledTurn,
} from "../data/types";
import { useInterviewPrototypeStore } from "../lib/interview-store";
import {
	buildSharedTurnSchedule,
	rebuildScheduleAfterDeparture,
} from "../lib/turn-scheduler";

function formatClock(seconds: number): string {
	const clamped = Math.max(0, Math.floor(seconds));
	const m = Math.floor(clamped / 60);
	const s = clamped % 60;
	return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function createEmptyScorecardDraft(
	turn: ScheduledTurn,
	topic: string,
): PeerScorecardDraft {
	return {
		turnId: turn.id,
		candidateId: turn.candidateId,
		topic,
		overallLevel: "proficient",
		technicalAccuracy: "proficient",
		conceptualUnderstanding: "proficient",
		logicalReasoning: "proficient",
		communicationClarity: "proficient",
		strength: "",
		improvement: "",
		note: "",
		recommendedConceptsText: "",
	};
}

interface LiveInterviewRoomScreenProps {
	roomId: string;
}

/**
 * Shared Live Interview Room (Screen 05) supporting:
 * - Shared Peer Mock Interviews (2–6 attendees, 2 active focus tiles + dynamic observer row, no empty sixth tile)
 * - Private 1-on-1 Peer Mock Interviews (2 tiles, no observers)
 * - Professional 1-on-1 Mentor Mock Interviews (2 tiles, no observers, no role swap, no peer AI guide)
 */
export default function LiveInterviewRoomScreen({
	roomId,
}: LiveInterviewRoomScreenProps) {
	const router = useRouter();
	const { state, hydrated, updateState } = useInterviewPrototypeStore();

	// Never auto-enable microphone or camera (Turn-Rules check #1).
	const [micEnabled, setMicEnabled] = useState(false);
	const [cameraEnabled, setCameraEnabled] = useState(false);

	const [scheduleSheetOpen, setScheduleSheetOpen] = useState(false);
	const [settingsOpen, setSettingsOpen] = useState(false);
	const [reportOpen, setReportOpen] = useState(false);
	const [leaveDialogOpen, setLeaveDialogOpen] = useState(false);
	const [activeScorecardTurnId, setActiveScorecardTurnId] = useState<
		string | null
	>(null);

	// Device simulation & report issue form local state
	const [selectedMicDevice, setSelectedMicDevice] = useState("default-mic");
	const [selectedCamDevice, setSelectedCamDevice] = useState("default-cam");
	const [reportCategory, setReportCategory] = useState("technical");
	const [reportNote, setReportNote] = useState("");

	// Guard against stale timer callbacks firing across turn transitions
	const activeTurnIdRef = useRef<string | null>(null);

	// Fallback initialization if someone opens `/learner/interviews/room/room-01` directly
	useEffect(() => {
		if (!hydrated) return;
		if (state.liveSession && state.liveSession.roomId === roomId) return;

		const room = state.rooms.find((r) => r.id === roomId) ?? state.rooms[0];
		if (!room) return;

		const memberIds = room.members.some(
			(m) => m.participantId === CURRENT_LEARNER_ID,
		)
			? room.members
					.filter((m) => m.status === "ready")
					.map((m) => m.participantId)
			: [CURRENT_LEARNER_ID, ...room.members.map((m) => m.participantId)].slice(
					0,
					6,
				);

		const questionIds = getQuestionsForTopic(room.topicId).map((q) => q.id);
		const schedule = buildSharedTurnSchedule({
			readyParticipantIds:
				memberIds.length >= 2
					? memberIds
					: [CURRENT_LEARNER_ID, "learner-nadia"],
			questionIds,
			partnerHistory4Weeks: state.partnerHistory4Weeks,
			revision: 1,
		});

		const initialStatus: Record<string, "connected"> = {};
		for (const id of schedule.attendeeIds) {
			initialStatus[id] = "connected";
		}

		const fallbackSession: ActiveLiveSession = {
			sessionId: `peer-session-${room.id}-fallback`,
			mode: "peer_shared",
			roomId: room.id,
			roomLabel: room.roomLabel,
			topic: room.topic,
			topicId: room.topicId,
			turnDurationSeconds: room.turnDurationSeconds,
			reconnectWindowSeconds: 60,
			schedule: {
				...schedule,
				turns: schedule.turns.map((t, idx) => ({
					...t,
					status: idx === 0 ? "active" : "upcoming",
				})),
			},
			currentTurnIndex: 0,
			turnRemainingSeconds: 272, // 04:32 left matching reference screen 05
			questionOffsetsByTurnId: {},
			participantLiveStatus: initialStatus,
			reconnectState: null,
			observerNotes: "",
			scorecardDrafts: {},
			submittedScorecards: {},
			endedReason: null,
			statusNotice: null,
		};

		updateState((prev) => ({
			...prev,
			liveSession: fallbackSession,
		}));
	}, [
		hydrated,
		roomId,
		state.liveSession,
		state.partnerHistory4Weeks,
		state.rooms,
		updateState,
	]);

	const session = state.liveSession;
	const currentTurn: ScheduledTurn | null = useMemo(() => {
		if (!session || session.schedule.turns.length === 0) return null;
		return (
			session.schedule.turns[session.currentTurnIndex] ??
			session.schedule.turns[session.schedule.turns.length - 1] ??
			null
		);
	}, [session]);

	const isMentorMode = session?.mode === "professional_mentor";
	const mentor = useMemo(
		() =>
			isMentorMode && session?.mentorSession
				? (getMentorById(session.mentorSession.mentorId) ?? null)
				: null,
		[isMentorMode, session?.mentorSession],
	);

	// Determine current user's live role for this turn
	const myRole: ParticipantRole = useMemo(() => {
		if (!currentTurn) return "observer";
		if (isMentorMode) return "candidate";
		if (currentTurn.interviewerId === CURRENT_LEARNER_ID) return "interviewer";
		if (currentTurn.candidateId === CURRENT_LEARNER_ID) return "candidate";
		return "observer";
	}, [currentTurn, isMentorMode]);

	// Keep observers muted whenever role rotates to observer
	useEffect(() => {
		if (myRole === "observer" && micEnabled) {
			setMicEnabled(false);
		}
	}, [myRole, micEnabled]);

	// Keep ref synced with current turn ID to ignore stale timer callbacks
	useEffect(() => {
		activeTurnIdRef.current = currentTurn?.id ?? null;
	}, [currentTurn?.id]);

	const topicQuestions = useMemo(
		() => getQuestionsForTopic(session?.topicId ?? "model-evaluation"),
		[session?.topicId],
	);

	const activeQuestion = useMemo(() => {
		if (!currentTurn || topicQuestions.length === 0) return null;
		const baseIdx = Math.max(
			0,
			topicQuestions.findIndex((q) => q.id === currentTurn.questionId),
		);
		const offset = session?.questionOffsetsByTurnId[currentTurn.id] ?? 0;
		return topicQuestions[(baseIdx + offset) % topicQuestions.length] ?? null;
	}, [currentTurn, session?.questionOffsetsByTurnId, topicQuestions]);

	// Complete current turn and advance cleanly without blocking the next pair
	const completeCurrentTurn = useCallback(
		(expectedTurnId?: string) => {
			let openedDraftTurnId: string | null = null;

			updateState((prev) => {
				const live = prev.liveSession;
				if (!live || live.endedReason) return prev;
				const turn = live.schedule.turns[live.currentTurnIndex];
				if (!turn) return prev;
				// Ignore stale timer or duplicate completion triggers
				if (expectedTurnId && turn.id !== expectedTurnId) return prev;
				if (turn.status === "completed") return prev;

				// Mentor mode completion
				if (live.mode === "professional_mentor" && live.mentorSession) {
					const mentorObj = getMentorById(live.mentorSession.mentorId);
					const newHistoryItem: ProfessionalInterviewHistoryItem = {
						id: `pro-hist-${live.mentorSession.bookingId}`,
						mentorName: mentorObj?.name ?? "Mentor",
						mentorTitle: mentorObj?.title ?? "Senior ML Engineer",
						mentorCompany: mentorObj?.company ?? "Pathvani Partner",
						dateDhakaLabel: "26 Dec 2026 · 5:10 PM Dhaka",
						weekLabel: "21–27 Dec",
						durationMinutes: 10,
						status: "Completed",
						scorecard: {
							id: `sc-mentor-${live.mentorSession.bookingId}`,
							interviewId: `pro-hist-${live.mentorSession.bookingId}`,
							mentorName: mentorObj?.name ?? "Mentor",
							mentorTitle: mentorObj?.title ?? "Senior ML Engineer",
							mentorCompany: mentorObj?.company ?? "Pathvani Partner",
							dateDhakaLabel: "26 Dec 2026 · 5:15 PM Dhaka",
							criteria: live.mentorSession.focusCriteria.map((c, idx) => ({
								criterion: c,
								level: idx === 0 ? "strong" : "proficient",
							})),
							strength:
								"Clear, structured answers with strong awareness of evaluation trade-offs.",
							improvement:
								"Call out latency and monitoring guardrails earlier in system trade-off answers.",
							assessmentNote:
								"Completed 10-minute professional assessment with consistent technical clarity.",
							mustHaveFlags: ["Core Role Fundamentals — Verified"],
							recommendedTopics: ["Production drift monitoring"],
							disputeStatus: "none",
						},
					};

					return {
						...prev,
						proBookings: prev.proBookings.map((b) =>
							b.id === live.mentorSession?.bookingId
								? { ...b, status: "completed" }
								: b,
						),
						proHistory: prev.proHistory.some((h) => h.id === newHistoryItem.id)
							? prev.proHistory
							: [newHistoryItem, ...prev.proHistory],
						liveSession: {
							...live,
							turnRemainingSeconds: 0,
							endedReason: "mentor_completed",
							mentorSession: {
								...live.mentorSession,
								completed: true,
							},
						},
					};
				}

				// Peer mode: mark current turn completed, preserve stable ID
				const updatedTurns = live.schedule.turns.map((t, idx) => {
					if (idx === live.currentTurnIndex) {
						return { ...t, status: "completed" as const };
					}
					if (idx === live.currentTurnIndex + 1) {
						return { ...t, status: "active" as const };
					}
					return t;
				});

				// If current user was interviewer for this completed turn, create a draft scorecard
				const nextDrafts = { ...live.scorecardDrafts };
				if (
					turn.interviewerId === CURRENT_LEARNER_ID &&
					!live.submittedScorecards[turn.id] &&
					!nextDrafts[turn.id]
				) {
					nextDrafts[turn.id] = createEmptyScorecardDraft(turn, live.topic);
					openedDraftTurnId = turn.id;
				}

				const hasNextTurn = live.currentTurnIndex + 1 < updatedTurns.length;

				return {
					...prev,
					liveSession: {
						...live,
						schedule: {
							...live.schedule,
							turns: updatedTurns,
						},
						currentTurnIndex: hasNextTurn
							? live.currentTurnIndex + 1
							: live.currentTurnIndex,
						turnRemainingSeconds: hasNextTurn ? live.turnDurationSeconds : 0,
						reconnectState: null,
						scorecardDrafts: nextDrafts,
						endedReason: hasNextTurn ? null : "completed_all_turns",
						statusNotice: hasNextTurn
							? `Turn ${turn.turnNumber} completed. Moving to Turn ${turn.turnNumber + 1}.`
							: "All scheduled turns completed.",
					},
				};
			});

			if (openedDraftTurnId) {
				setActiveScorecardTurnId(openedDraftTurnId);
			}
		},
		[updateState],
	);

	// Handle unrecoverable speaker timeout or deliberate departure via pure rebuild engine
	const handleParticipantUnavailable = useCallback(
		(departedId: string, reason: "timed_out" | "left") => {
			updateState((prev) => {
				const live = prev.liveSession;
				if (!live || live.endedReason) return prev;
				if (live.mode === "professional_mentor") {
					return {
						...prev,
						liveSession: {
							...live,
							endedReason: "left_early",
							statusNotice:
								"Session interrupted. Technical issues qualify for a redo without losing your weekly slot.",
						},
					};
				}

				const nextLiveStatus = {
					...live.participantLiveStatus,
					[departedId]: reason,
				};

				const remainingConnected = live.schedule.attendeeIds.filter(
					(id) =>
						id !== departedId &&
						nextLiveStatus[id] !== "left" &&
						nextLiveStatus[id] !== "timed_out",
				);

				// Ensure active interrupted turn is NEVER marked completed (no partial credit).
				const sanitizedPlan = {
					...live.schedule,
					turns: live.schedule.turns.map((t) =>
						t.status === "active" || t.status === "paused_reconnect"
							? { ...t, status: "upcoming" as const }
							: t,
					),
				};

				const rebuilt = rebuildScheduleAfterDeparture({
					currentPlan: sanitizedPlan,
					departedParticipantId: departedId,
					connectedParticipantIds: remainingConnected,
					questionIds: getQuestionsForTopic(live.topicId).map((q) => q.id),
					partnerHistory4Weeks: prev.partnerHistory4Weeks,
					turnDurationMinutes: Math.round(live.turnDurationSeconds / 60),
				});

				const firstUpcomingIdx = rebuilt.turns.findIndex(
					(t) => t.status !== "completed",
				);

				const endsGracefully =
					rebuilt.attendeeIds.length < 2 || firstUpcomingIdx === -1;

				const turnsWithActive = rebuilt.turns.map((t, idx) =>
					!endsGracefully && idx === firstUpcomingIdx
						? { ...t, status: "active" as const }
						: t,
				);

				const departedName = getParticipantById(departedId).firstName;

				return {
					...prev,
					liveSession: {
						...live,
						schedule: {
							...rebuilt,
							turns: turnsWithActive,
						},
						currentTurnIndex:
							firstUpcomingIdx >= 0
								? firstUpcomingIdx
								: Math.max(0, turnsWithActive.length - 1),
						turnRemainingSeconds: endsGracefully ? 0 : live.turnDurationSeconds,
						participantLiveStatus: nextLiveStatus,
						reconnectState: null,
						endedReason:
							rebuilt.attendeeIds.length < 2
								? "ended_below_two"
								: firstUpcomingIdx === -1
									? "completed_all_turns"
									: null,
						statusNotice: `${departedName} ${reason === "left" ? "left the session" : "did not reconnect within 60s"}. ${rebuilt.announcement ?? ""}`,
					},
				};
			});
		},
		[updateState],
	);

	// Live turn countdown & 60-second speaker reconnect countdown ticker
	useEffect(() => {
		if (!session || session.endedReason) return;

		const interval = window.setInterval(() => {
			if (session.reconnectState) {
				if (session.reconnectState.remainingSeconds <= 1) {
					handleParticipantUnavailable(
						session.reconnectState.participantId,
						"timed_out",
					);
					return;
				}
				updateState((prev) => {
					const live = prev.liveSession;
					if (!live?.reconnectState) return prev;
					return {
						...prev,
						liveSession: {
							...live,
							reconnectState: {
								...live.reconnectState,
								remainingSeconds: Math.max(
									0,
									live.reconnectState.remainingSeconds - 1,
								),
							},
						},
					};
				});
				return;
			}

			// Normal active turn countdown
			if (session.turnRemainingSeconds <= 1) {
				completeCurrentTurn(activeTurnIdRef.current ?? undefined);
				return;
			}
			updateState((prev) => {
				const live = prev.liveSession;
				if (!live || live.endedReason || live.reconnectState) return prev;
				return {
					...prev,
					liveSession: {
						...live,
						turnRemainingSeconds: Math.max(0, live.turnRemainingSeconds - 1),
					},
				};
			});
		}, 1000);

		return () => window.clearInterval(interval);
	}, [session, completeCurrentTurn, handleParticipantUnavailable, updateState]);

	// Actions
	const handleNextQuestion = () => {
		if (!currentTurn || myRole !== "interviewer") return;
		updateState((prev) => {
			const live = prev.liveSession;
			if (!live) return prev;
			const currentOffset = live.questionOffsetsByTurnId[currentTurn.id] ?? 0;
			return {
				...prev,
				liveSession: {
					...live,
					questionOffsetsByTurnId: {
						...live.questionOffsetsByTurnId,
						[currentTurn.id]: currentOffset + 1,
					},
				},
			};
		});
	};

	const handleSaveScorecardDraft = (draft: PeerScorecardDraft) => {
		updateState((prev) => {
			const live = prev.liveSession;
			if (!live) return prev;
			return {
				...prev,
				liveSession: {
					...live,
					scorecardDrafts: {
						...live.scorecardDrafts,
						[draft.turnId]: draft,
					},
				},
			};
		});
	};

	const handleSubmitScorecard = (draft: PeerScorecardDraft) => {
		updateState((prev) => {
			const live = prev.liveSession;
			if (!live) return prev;
			// Ignore duplicate submission
			if (live.submittedScorecards[draft.turnId]) return prev;

			const candidate = getParticipantById(draft.candidateId);
			const scorecard: PeerScorecard = {
				id: `sc-${live.sessionId}-${draft.turnId}`,
				sessionId: live.sessionId,
				turnId: draft.turnId,
				interviewerId: CURRENT_LEARNER_ID,
				candidateId: draft.candidateId,
				topic: draft.topic,
				submittedAtDhaka: "26 Dec 2026 · 8:15 PM Dhaka",
				overallLevel: draft.overallLevel,
				criteria: {
					technicalAccuracy: draft.technicalAccuracy,
					conceptualUnderstanding: draft.conceptualUnderstanding,
					logicalReasoning: draft.logicalReasoning,
					communicationClarity: draft.communicationClarity,
				},
				strength: draft.strength.trim(),
				improvement: draft.improvement.trim(),
				note: draft.note.trim(),
				recommendedConcepts: draft.recommendedConceptsText
					.split(",")
					.map((s) => s.trim())
					.filter(Boolean),
				disputeStatus: "none",
			};

			const historyEntry: PeerInterviewHistoryItem = {
				id: `hist-${live.sessionId}-${draft.turnId}`,
				roomLabel: live.roomLabel,
				mode: live.mode === "peer_private" ? "private" : "shared",
				topic: live.topic,
				dateDhakaLabel: "26 Dec 2026 · 8:00 PM Dhaka",
				partnerName: candidate.fullName,
				yourRole: "Interviewer",
				scored: live.schedule.isScored,
				status: "Completed",
				submittedScorecard: scorecard,
			};

			const nextDrafts = { ...live.scorecardDrafts };
			delete nextDrafts[draft.turnId];

			return {
				...prev,
				peerHistory: prev.peerHistory.some((h) => h.id === historyEntry.id)
					? prev.peerHistory
					: [historyEntry, ...prev.peerHistory],
				liveSession: {
					...live,
					scorecardDrafts: nextDrafts,
					submittedScorecards: {
						...live.submittedScorecards,
						[draft.turnId]: scorecard,
					},
				},
			};
		});

		toast.success("Peer scorecard submitted (read-only).");
	};

	const handleConfirmLeave = () => {
		setLeaveDialogOpen(false);
		const dest = isMentorMode
			? LEARNER_ROUTES.proInterviews
			: LEARNER_ROUTES.peerInterviews;

		updateState((prev) => ({
			...prev,
			liveSession: prev.liveSession
				? {
						...prev.liveSession,
						endedReason: "left_early",
						reconnectState: null,
					}
				: null,
		}));
		router.push(dest);
	};

	const handleSubmitReport = () => {
		if (reportNote.trim().length < 5) {
			toast.error("Please add a brief description of the issue.");
			return;
		}
		setReportOpen(false);
		setReportNote("");
		toast.success(
			"Issue reported. Technical failures never trigger automatic penalties.",
		);
	};

	// Dev-only live recovery simulation actions (Turn-Rules checks #2, #3, #4)
	const devSimulateSpeakerDisconnect = () => {
		if (!session || !currentTurn) return;
		const targetId =
			currentTurn.candidateId !== CURRENT_LEARNER_ID
				? currentTurn.candidateId
				: currentTurn.interviewerId;
		const targetRole =
			targetId === currentTurn.candidateId ? "candidate" : "interviewer";

		updateState((prev) => {
			const live = prev.liveSession;
			if (!live) return prev;
			return {
				...prev,
				liveSession: {
					...live,
					schedule: {
						...live.schedule,
						turns: live.schedule.turns.map((t, idx) =>
							idx === live.currentTurnIndex
								? { ...t, status: "paused_reconnect" }
								: t,
						),
					},
					participantLiveStatus: {
						...live.participantLiveStatus,
						[targetId]: "reconnecting",
					},
					reconnectState: {
						participantId: targetId,
						role: targetRole,
						remainingSeconds: live.reconnectWindowSeconds,
					},
				},
			};
		});
	};

	const devSimulateSpeakerReconnect = () => {
		if (!session?.reconnectState) return;
		const returningId = session.reconnectState.participantId;
		updateState((prev) => {
			const live = prev.liveSession;
			if (!live?.reconnectState) return prev;
			return {
				...prev,
				liveSession: {
					...live,
					schedule: {
						...live.schedule,
						turns: live.schedule.turns.map((t, idx) =>
							idx === live.currentTurnIndex ? { ...t, status: "active" } : t,
						),
					},
					participantLiveStatus: {
						...live.participantLiveStatus,
						[returningId]: "connected",
					},
					reconnectState: null,
					statusNotice: `${getParticipantById(returningId).firstName} reconnected. Resuming remaining turn time.`,
				},
			};
		});
	};

	const devSimulateObserverDisconnect = () => {
		if (!session || !currentTurn) return;
		const obsId = session.schedule.attendeeIds.find(
			(id) =>
				id !== currentTurn.interviewerId &&
				id !== currentTurn.candidateId &&
				id !== CURRENT_LEARNER_ID,
		);
		if (!obsId) {
			toast.info("No observer in this session to disconnect.");
			return;
		}
		updateState((prev) => {
			const live = prev.liveSession;
			if (!live) return prev;
			const currentlyReconnecting =
				live.participantLiveStatus[obsId] === "reconnecting";
			return {
				...prev,
				liveSession: {
					...live,
					participantLiveStatus: {
						...live.participantLiveStatus,
						[obsId]: currentlyReconnecting ? "connected" : "reconnecting",
					},
					statusNotice: currentlyReconnecting
						? `${getParticipantById(obsId).firstName} (observer) reconnected.`
						: `${getParticipantById(obsId).firstName} (observer) disconnected — active pair continues without pause.`,
				},
			};
		});
	};

	const devSimulateStressCaseNadiaLeaves = () => {
		if (!session) return;
		const turn1 = session.schedule.turns[0];
		if (!turn1) return;
		const partnerToLeave =
			turn1.candidateId !== CURRENT_LEARNER_ID
				? turn1.candidateId
				: turn1.interviewerId;

		updateState((prev) => {
			const live = prev.liveSession;
			if (!live) return prev;

			// Mark Turn 1 completed (M -> N finished), then partner leaves immediately.
			const withTurn1Done = {
				...live.schedule,
				turns: live.schedule.turns.map((t, idx) =>
					idx === 0
						? { ...t, status: "completed" as const }
						: { ...t, status: "upcoming" as const },
				),
			};

			const remaining = live.schedule.attendeeIds.filter(
				(id) => id !== partnerToLeave,
			);
			const rebuilt = rebuildScheduleAfterDeparture({
				currentPlan: withTurn1Done,
				departedParticipantId: partnerToLeave,
				connectedParticipantIds: remaining,
				questionIds: getQuestionsForTopic(live.topicId).map((q) => q.id),
				partnerHistory4Weeks: prev.partnerHistory4Weeks,
				turnDurationMinutes: Math.round(live.turnDurationSeconds / 60),
			});

			const nextIdx = rebuilt.turns.findIndex((t) => t.status !== "completed");
			const ends = rebuilt.attendeeIds.length < 2 || nextIdx === -1;

			return {
				...prev,
				liveSession: {
					...live,
					schedule: {
						...rebuilt,
						turns: rebuilt.turns.map((t, idx) =>
							!ends && idx === nextIdx ? { ...t, status: "active" } : t,
						),
					},
					currentTurnIndex: Math.max(nextIdx, 0),
					turnRemainingSeconds: ends ? 0 : live.turnDurationSeconds,
					participantLiveStatus: {
						...live.participantLiveStatus,
						[partnerToLeave]: "left",
					},
					reconnectState: null,
					endedReason:
						rebuilt.attendeeIds.length < 2 ? "ended_below_two" : null,
					statusNotice: `Turn 1 completed, then ${getParticipantById(partnerToLeave).firstName} left. ${rebuilt.announcement ?? ""}`,
				},
			};
		});
	};

	if (!hydrated || !session || !currentTurn) {
		return (
			<div className="flex min-h-svh items-center justify-center bg-background p-6 text-sm text-muted-foreground">
				Preparing interview room…
			</div>
		);
	}

	const connectedAttendeeIds = session.schedule.attendeeIds.filter(
		(id) =>
			session.participantLiveStatus[id] !== "left" &&
			session.participantLiveStatus[id] !== "timed_out",
	);

	const observerIds =
		session.mode === "peer_shared"
			? connectedAttendeeIds.filter(
					(id) =>
						id !== currentTurn.interviewerId && id !== currentTurn.candidateId,
				)
			: [];

	const nextTurn = session.schedule.turns[session.currentTurnIndex + 1] ?? null;

	const pendingDraftTurnIds = Object.keys(session.scorecardDrafts).filter(
		(tid) => !session.submittedScorecards[tid],
	);

	const activeScorecardDraft = activeScorecardTurnId
		? (session.scorecardDrafts[activeScorecardTurnId] ?? null)
		: null;

	const myRoleLabel = isMentorMode
		? "Candidate · 1-on-1"
		: myRole === "interviewer"
			? "Interviewer"
			: myRole === "candidate"
				? "Candidate"
				: "Observer";

	// Graceful Post-Session / Early-End Summary Screen
	if (session.endedReason) {
		const completedCount = session.schedule.turns.filter(
			(t) => t.status === "completed",
		).length;
		const myMakeupOffers = session.schedule.makeupOffers.filter(
			(o) => o.participantId === CURRENT_LEARNER_ID,
		);

		return (
			<div className="flex min-h-svh flex-col bg-background">
				<header className="flex h-14 items-center justify-between border-b px-5">
					<div className="flex items-center gap-3">
						<BrandLogo decorative className="h-6" />
						<span className="h-5 w-px bg-border" aria-hidden="true" />
						<span className="text-sm font-semibold text-foreground">
							{session.topic}
						</span>
					</div>
					<ModeToggle className="size-8" />
				</header>

				<main
					id="main"
					className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-6 px-4 py-10"
				>
					<div className="border bg-card p-6 sm:p-8">
						<div className="flex items-start gap-3">
							<CheckCircle2Icon
								className="mt-0.5 size-6 shrink-0 text-success"
								aria-hidden="true"
							/>
							<div className="flex flex-col gap-1">
								<h1 className="text-xl font-bold tracking-tight text-foreground">
									{session.endedReason === "mentor_completed"
										? "Professional mock interview complete"
										: session.endedReason === "ended_below_two"
											? "Session ended early"
											: "Peer interview session complete"}
								</h1>
								<p className="text-sm text-muted-foreground">
									{session.endedReason === "mentor_completed"
										? `Your 10-minute session with ${mentor?.name ?? "your mentor"} is finished. Your Mentor Scorecard has been added to Interview history.`
										: session.endedReason === "ended_below_two"
											? "Fewer than two connected participants remained. Completed turns and private drafts have been preserved with no automatic penalty."
											: `Completed ${completedCount} scheduled ${completedCount === 1 ? "turn" : "turns"} in ${session.roomLabel}.`}
								</p>
							</div>
						</div>

						{myMakeupOffers.length > 0 ? (
							<div className="mt-5 border border-primary/25 bg-secondary/60 p-4 text-xs">
								<p className="font-semibold text-primary">
									Make-up turn available
								</p>
								{myMakeupOffers.map((offer) => (
									<p
										key={`${offer.participantId}-${offer.missingRole}`}
										className="mt-1 text-foreground"
									>
										Missing role:{" "}
										<strong className="capitalize">{offer.missingRole}</strong>.{" "}
										{offer.reason}
									</p>
								))}
							</div>
						) : null}

						{pendingDraftTurnIds.length > 0 ? (
							<div className="mt-5 flex flex-wrap items-center justify-between gap-3 border bg-surface p-4">
								<div className="text-xs">
									<p className="font-semibold text-foreground">
										Pending interviewer scorecard draft
									</p>
									<p className="text-muted-foreground">
										Finish submitting your private four-level feedback.
									</p>
								</div>
								<Button
									size="sm"
									onClick={() =>
										setActiveScorecardTurnId(pendingDraftTurnIds[0] ?? null)
									}
								>
									<ClipboardCheckIcon data-icon="inline-start" />
									Finish scorecard
								</Button>
							</div>
						) : null}

						<div className="mt-6 flex flex-wrap gap-3">
							<Button
								size="lg"
								onClick={() =>
									router.push(
										isMentorMode
											? LEARNER_ROUTES.proInterviews
											: LEARNER_ROUTES.peerInterviews,
									)
								}
							>
								<ArrowLeftIcon data-icon="inline-start" />
								{isMentorMode
									? "Back to Professional Mock Interviews"
									: "Back to Peer Mock Interviews"}
							</Button>
						</div>
					</div>
				</main>

				{activeScorecardDraft ? (
					<PeerScorecardDialog
						open={Boolean(activeScorecardTurnId)}
						onOpenChange={(open) => {
							if (!open) setActiveScorecardTurnId(null);
						}}
						candidateName={
							getParticipantById(activeScorecardDraft.candidateId).fullName
						}
						topic={activeScorecardDraft.topic}
						draft={activeScorecardDraft}
						onSaveDraft={handleSaveScorecardDraft}
						onSubmit={handleSubmitScorecard}
						alreadySubmitted={Boolean(
							session.submittedScorecards[activeScorecardDraft.turnId],
						)}
					/>
				) : null}
			</div>
		);
	}

	const interviewerInfo =
		isMentorMode && mentor
			? {
					id: mentor.id,
					name: mentor.name,
					initials: mentor.initials,
					avatarUrl: mentor.avatarUrl,
					label: `${mentor.name} · Mentor`,
					isMe: false,
				}
			: {
					id: currentTurn.interviewerId,
					name: getParticipantById(currentTurn.interviewerId).fullName,
					initials: getParticipantById(currentTurn.interviewerId).initials,
					avatarUrl: getParticipantById(currentTurn.interviewerId).avatarUrl,
					label: `${formatParticipantLabel(currentTurn.interviewerId, CURRENT_LEARNER_ID, "you-only")} · Interviewer`,
					isMe: currentTurn.interviewerId === CURRENT_LEARNER_ID,
				};

	const candidateInfo = {
		id: currentTurn.candidateId,
		name: getParticipantById(currentTurn.candidateId).fullName,
		initials: getParticipantById(currentTurn.candidateId).initials,
		avatarUrl: getParticipantById(currentTurn.candidateId).avatarUrl,
		label: `${formatParticipantLabel(currentTurn.candidateId, CURRENT_LEARNER_ID, "you-only")} · Candidate`,
		isMe: currentTurn.candidateId === CURRENT_LEARNER_ID,
	};

	const observerGridCols =
		observerIds.length <= 1
			? "grid-cols-1 max-w-xs"
			: observerIds.length === 2
				? "grid-cols-2"
				: observerIds.length === 3
					? "grid-cols-3"
					: "grid-cols-2 sm:grid-cols-4";

	return (
		<div className="flex min-h-svh flex-col bg-background">
			{/* Top Header Bar matching Screen 05 */}
			<header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b bg-background px-4 sm:px-5">
				<div className="flex min-w-0 items-center gap-3">
					<BrandLogo decorative className="h-6 shrink-0" />
					<span
						className="hidden h-5 w-px bg-border sm:inline-block"
						aria-hidden="true"
					/>
					<h1 className="truncate text-sm font-bold tracking-tight text-foreground sm:text-base">
						{session.topic}
					</h1>
					<Badge
						variant="secondary"
						className="shrink-0 bg-secondary px-2.5 py-0.5 text-xs font-semibold text-primary"
					>
						{myRoleLabel}
					</Badge>
					{!session.schedule.isScored && !isMentorMode ? (
						<Badge
							variant="outline"
							className="hidden border-warning/40 text-warning sm:inline-flex"
						>
							Unscored
						</Badge>
					) : null}
				</div>

				<div className="flex shrink-0 items-center gap-3 text-xs sm:gap-4 sm:text-sm">
					{!isMentorMode ? (
						<>
							<span
								className="inline-flex items-center gap-1.5 font-semibold text-foreground tabular-nums"
								title={`${connectedAttendeeIds.length} attendees`}
							>
								<UsersIcon
									className="size-4 text-muted-foreground"
									aria-hidden="true"
								/>
								<span>{connectedAttendeeIds.length}</span>
								<span className="sr-only">attendees</span>
							</span>
							<span className="h-4 w-px bg-border" aria-hidden="true" />
							<span className="inline-flex items-center gap-1.5 font-semibold text-foreground tabular-nums">
								<span>
									Turn {currentTurn.turnNumber} of{" "}
									{session.schedule.turns.length}
								</span>
								{currentTurn.isFinalTurn ? (
									<Badge
										variant="outline"
										className="hidden border-primary/30 text-primary md:inline-flex"
									>
										Final turn
									</Badge>
								) : null}
							</span>
							<span className="h-4 w-px bg-border" aria-hidden="true" />
						</>
					) : null}

					<span
						className={cn(
							"inline-flex items-center gap-1.5 font-semibold tabular-nums",
							session.reconnectState ? "text-warning" : "text-foreground",
						)}
						role="status"
						aria-live="off"
					>
						<ClockIcon
							className={cn(
								"size-4",
								session.reconnectState ? "text-warning" : "text-primary",
							)}
							aria-hidden="true"
						/>
						{session.reconnectState
							? `Paused · ${formatClock(session.reconnectState.remainingSeconds)}`
							: `${formatClock(session.turnRemainingSeconds)} left`}
					</span>

					{env.enableDevTools ? (
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Button
									type="button"
									variant="outline"
									size="xs"
									className="hidden gap-1 sm:inline-flex"
								>
									<FlaskConicalIcon className="size-3 text-primary" />
									Test
								</Button>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end" className="w-64">
								<DropdownMenuLabel>Live session simulations</DropdownMenuLabel>
								<DropdownMenuSeparator />
								<DropdownMenuItem
									onClick={() => completeCurrentTurn(currentTurn.id)}
								>
									{isMentorMode
										? "Complete 10-min mentor interview"
										: "Complete current turn & rotate roles"}
								</DropdownMenuItem>
								{!isMentorMode ? (
									<>
										{!session.reconnectState ? (
											<DropdownMenuItem onClick={devSimulateSpeakerDisconnect}>
												Disconnect active speaker (60s pause)
											</DropdownMenuItem>
										) : (
											<>
												<DropdownMenuItem onClick={devSimulateSpeakerReconnect}>
													Reconnect speaker (resume time)
												</DropdownMenuItem>
												<DropdownMenuItem
													onClick={() =>
														handleParticipantUnavailable(
															session.reconnectState?.participantId ?? "",
															"timed_out",
														)
													}
												>
													Expire 60s timeout (rebuild turns)
												</DropdownMenuItem>
											</>
										)}
										<DropdownMenuItem
											onClick={() =>
												handleParticipantUnavailable(
													currentTurn.candidateId !== CURRENT_LEARNER_ID
														? currentTurn.candidateId
														: currentTurn.interviewerId,
													"left",
												)
											}
										>
											Deliberate speaker departure (skip wait)
										</DropdownMenuItem>
										<DropdownMenuItem onClick={devSimulateObserverDisconnect}>
											Toggle observer disconnect (no pause)
										</DropdownMenuItem>
										<DropdownMenuSeparator />
										<DropdownMenuItem
											onClick={devSimulateStressCaseNadiaLeaves}
										>
											Stress case: Turn 1 done, then partner leaves
										</DropdownMenuItem>
									</>
								) : null}
							</DropdownMenuContent>
						</DropdownMenu>
					) : null}

					<ModeToggle className="size-8" />
				</div>
			</header>

			{/* Main Two-Column Room Body */}
			<main id="main" className="flex min-h-0 flex-1 flex-col lg:flex-row">
				{/* Left Video Stage */}
				<div className="flex min-w-0 flex-1 flex-col gap-3 bg-surface/40 p-3 sm:p-4">
					{/* Status or Reconnect Countdown Banner */}
					{session.reconnectState ? (
						<div
							role="alert"
							className="flex flex-wrap items-center justify-between gap-3 border border-warning/40 bg-warning/10 px-4 py-2.5 text-xs sm:text-sm"
						>
							<div className="flex items-center gap-2 font-medium text-foreground">
								<WifiOffIcon
									className="size-4 shrink-0 text-warning"
									aria-hidden="true"
								/>
								<span>
									Turn paused — waiting for{" "}
									<strong>
										{
											getParticipantById(session.reconnectState.participantId)
												.firstName
										}
									</strong>{" "}
									to reconnect (
									<span className="font-mono tabular-nums">
										{formatClock(session.reconnectState.remainingSeconds)}
									</span>
									)
								</span>
							</div>
							{env.enableDevTools ? (
								<div className="flex items-center gap-2">
									<Button
										size="xs"
										variant="outline"
										onClick={devSimulateSpeakerReconnect}
										className="bg-background"
									>
										Simulate return
									</Button>
									<Button
										size="xs"
										variant="destructive"
										onClick={() =>
											handleParticipantUnavailable(
												session.reconnectState?.participantId ?? "",
												"timed_out",
											)
										}
									>
										Timeout now
									</Button>
								</div>
							) : null}
						</div>
					) : session.statusNotice ? (
						<div
							role="status"
							aria-live="polite"
							className="flex items-center justify-between gap-2 border bg-secondary/70 px-3.5 py-2 text-xs text-foreground"
						>
							<span>{session.statusNotice}</span>
							<button
								type="button"
								onClick={() =>
									updateState((prev) =>
										prev.liveSession
											? {
													...prev,
													liveSession: {
														...prev.liveSession,
														statusNotice: null,
													},
												}
											: prev,
									)
								}
								className="shrink-0 font-medium text-primary hover:underline"
							>
								Dismiss
							</button>
						</div>
					) : null}

					{/* Active Pair Large Video Tiles */}
					<div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
						{[interviewerInfo, candidateInfo].map((speaker) => {
							const isSpeakerReconnecting =
								session.reconnectState?.participantId === speaker.id;
							const showLocalCamOff = speaker.isMe && !cameraEnabled;
							const isMuted = speaker.isMe ? !micEnabled : false;

							return (
								<div
									key={speaker.id}
									className={cn(
										"relative flex min-h-60 flex-col items-center justify-center overflow-hidden border bg-muted sm:min-h-72 lg:min-h-80",
										isSpeakerReconnecting && "ring-2 ring-warning",
									)}
								>
									{showLocalCamOff ? (
										<div className="flex size-full flex-col items-center justify-center gap-3 bg-surface-strong/80 p-6 text-center">
											<ParticipantAvatar
												src={speaker.avatarUrl}
												name={speaker.name}
												initials={speaker.initials}
												size="lg"
											/>
											<p className="text-xs text-muted-foreground">
												Camera off · Click the camera icon below to preview
											</p>
										</div>
									) : (
										<Image
											src={speaker.avatarUrl}
											alt={speaker.name}
											fill
											sizes="(max-width: 640px) 100vw, 35vw"
											className={cn(
												"object-cover object-top",
												isSpeakerReconnecting && "opacity-45 grayscale",
											)}
											priority
										/>
									)}

									{isSpeakerReconnecting ? (
										<div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50 p-4 text-center text-white">
											<WifiOffIcon className="mb-2 size-7 text-amber-300" />
											<p className="text-sm font-semibold">Reconnecting…</p>
											<p className="mt-0.5 font-mono text-xs tabular-nums">
												{formatClock(
													session.reconnectState?.remainingSeconds ?? 0,
												)}{" "}
												remaining
											</p>
										</div>
									) : null}

									{/* Bottom-left identity pill matching Screen 05 */}
									<div className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 bg-black/65 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-xs">
										{isMuted ? (
											<MicOffIcon
												className="size-3.5 text-white/80"
												aria-label="Muted"
											/>
										) : null}
										<span>{speaker.label}</span>
									</div>
								</div>
							);
						})}
					</div>

					{/* Bottom Observer Strip (only in shared mode with 1..4 observers — never an empty 6th tile!) */}
					{observerIds.length > 0 ? (
						<div className={cn("grid gap-3", observerGridCols)}>
							{observerIds.map((obsId) => {
								const participant = getParticipantById(obsId);
								const isMe = obsId === CURRENT_LEARNER_ID;
								const isReconnecting =
									session.participantLiveStatus[obsId] === "reconnecting";
								const showLocalCamOff = isMe && !cameraEnabled;

								return (
									<div
										key={obsId}
										className="relative aspect-4/3 overflow-hidden border bg-muted"
									>
										{showLocalCamOff ? (
											<div className="flex size-full flex-col items-center justify-center gap-1.5 bg-surface-strong/80 p-2">
												<ParticipantAvatar
													src={participant.avatarUrl}
													name={participant.fullName}
													initials={participant.initials}
													size="md"
												/>
												<span className="text-[11px] text-muted-foreground">
													Camera off
												</span>
											</div>
										) : (
											<Image
												src={participant.avatarUrl}
												alt={participant.fullName}
												fill
												sizes="(max-width: 640px) 50vw, 18vw"
												className={cn(
													"object-cover object-top",
													isReconnecting && "opacity-45 grayscale",
												)}
											/>
										)}

										{isReconnecting ? (
											<div className="absolute inset-0 flex items-center justify-center bg-black/45 text-[11px] font-medium text-white">
												Reconnecting…
											</div>
										) : null}

										<div className="absolute bottom-2 left-2 inline-flex items-center gap-1.5 bg-black/65 px-2 py-0.5 text-xs font-medium text-white backdrop-blur-xs">
											<MicOffIcon
												className="size-3 text-white/85"
												aria-label="Observer muted"
											/>
											<span>
												{formatParticipantLabel(
													obsId,
													CURRENT_LEARNER_ID,
													"you-only",
												)}
											</span>
										</div>
									</div>
								);
							})}
						</div>
					) : null}
				</div>

				{/* Right Side Panel (340–380px on desktop) */}
				<aside
					aria-label={
						isMentorMode ? "Mentor session panel" : "Turn schedule and guide"
					}
					className="flex w-full shrink-0 flex-col border-t bg-background lg:w-[340px] lg:border-t-0 lg:border-l xl:w-[380px]"
				>
					{isMentorMode && mentor ? (
						/* Professional 1-on-1 Mentor Side Panel (No audience, no role swap, no peer guide) */
						<div className="flex flex-1 flex-col gap-5 p-4 sm:p-5">
							<div className="flex items-center gap-3 border bg-secondary/50 p-3.5">
								<ParticipantAvatar
									src={mentor.avatarUrl}
									name={mentor.name}
									initials={mentor.initials}
									size="md"
								/>
								<div className="min-w-0">
									<div className="flex items-center gap-1.5">
										<p className="truncate text-sm font-bold text-foreground">
											{mentor.name}
										</p>
										<BadgeCheckIcon
											className="size-4 shrink-0 fill-primary text-primary-foreground"
											aria-label="Verified mentor"
										/>
									</div>
									<p className="truncate text-xs text-muted-foreground">
										{mentor.title} · {mentor.company}
									</p>
								</div>
							</div>

							<div className="flex flex-col gap-2">
								<p className="text-xs font-semibold text-foreground">
									Evaluation criteria for this session
								</p>
								<div className="flex flex-col gap-1.5">
									{(session.mentorSession?.focusCriteria ?? []).map(
										(criterion) => (
											<div
												key={criterion}
												className="flex items-center gap-2 border bg-surface px-3 py-2 text-xs text-foreground"
											>
												<span
													className="size-1.5 bg-primary"
													aria-hidden="true"
												/>
												{criterion}
											</div>
										),
									)}
								</div>
							</div>

							<div className="flex flex-1 flex-col gap-1.5">
								<div className="flex items-center justify-between">
									<Label htmlFor="mentor-scratchpad" className="text-xs">
										Private scratchpad
									</Label>
									<span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
										<LockIcon className="size-3" aria-hidden="true" />
										Only you
									</span>
								</div>
								<Textarea
									id="mentor-scratchpad"
									value={session.mentorSession?.privateNotes ?? ""}
									onChange={(e) => {
										const val = e.target.value;
										updateState((prev) =>
											prev.liveSession?.mentorSession
												? {
														...prev,
														liveSession: {
															...prev.liveSession,
															mentorSession: {
																...prev.liveSession.mentorSession,
																privateNotes: val,
															},
														},
													}
												: prev,
										);
									}}
									placeholder="Jot down key points or questions while speaking..."
									rows={6}
									className="flex-1 resize-none"
								/>
							</div>

							<Button
								type="button"
								size="xl"
								className="w-full"
								onClick={() => completeCurrentTurn(currentTurn.id)}
							>
								Complete 10-min interview
								<ArrowRightIcon data-icon="inline-end" />
							</Button>
						</div>
					) : (
						/* Peer Shared & Private Side Panel matching Screen 05 */
						<div className="flex flex-1 flex-col justify-between gap-4 p-4">
							<div className="flex flex-col gap-4">
								{/* Turn Schedule Card matching Screen 05 */}
								<div className="flex flex-col gap-2.5 bg-secondary/70 p-4">
									<div className="flex items-center justify-between">
										<span className="text-xs font-semibold text-primary">
											Turn schedule
										</span>
										{currentTurn.isFinalTurn ? (
											<Badge
												variant="outline"
												className="border-primary/30 bg-background text-primary"
											>
												Final turn
											</Badge>
										) : null}
									</div>
									<p className="text-xl font-bold tracking-tight text-foreground">
										{formatParticipantLabel(
											currentTurn.interviewerId,
											CURRENT_LEARNER_ID,
											"you-only",
										)}{" "}
										→{" "}
										{formatParticipantLabel(
											currentTurn.candidateId,
											CURRENT_LEARNER_ID,
											"you-only",
										)}
									</p>
									<p className="text-xs text-muted-foreground">
										{nextTurn
											? `Up next: ${formatParticipantLabel(nextTurn.interviewerId, CURRENT_LEARNER_ID, "you-only")} → ${formatParticipantLabel(nextTurn.candidateId, CURRENT_LEARNER_ID, "you-only")}`
											: "Final turn in this session"}
									</p>
									<Button
										type="button"
										size="lg"
										className="mt-1 w-full"
										onClick={() => setScheduleSheetOpen(true)}
									>
										View full schedule
										<ChevronDownIcon data-icon="inline-end" />
									</Button>
								</div>

								{/* Non-blocking Pending Scorecard Reminder if user closed earlier draft */}
								{pendingDraftTurnIds.length > 0 ? (
									<button
										type="button"
										onClick={() =>
											setActiveScorecardTurnId(pendingDraftTurnIds[0] ?? null)
										}
										className="flex items-center justify-between gap-2 border border-primary/25 bg-surface px-3.5 py-2.5 text-left text-xs transition-colors hover:bg-secondary/50"
									>
										<span className="inline-flex items-center gap-2 font-medium text-foreground">
											<ClipboardCheckIcon
												className="size-4 text-primary"
												aria-hidden="true"
											/>
											Finish saved peer scorecard draft
										</span>
										<ArrowRightIcon
											className="size-3.5 text-primary"
											aria-hidden="true"
										/>
									</button>
								) : null}

								{/* Role-Specific Right Rail Content (Private content strictly cleared when not Interviewer!) */}
								{myRole === "interviewer" && activeQuestion ? (
									<div className="flex flex-col gap-3">
										<div className="flex items-center justify-between gap-2 pt-1">
											<div className="flex items-center gap-2">
												<SparklesIcon
													className="size-4 text-primary"
													aria-hidden="true"
												/>
												<h2 className="text-sm font-bold text-foreground">
													AI interview guide
												</h2>
											</div>
											<span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
												<LockIcon className="size-3.5" aria-hidden="true" />
												Only you
											</span>
										</div>

										<div className="bg-secondary/65 p-4">
											<p className="text-base font-bold leading-snug text-foreground">
												{activeQuestion.prompt}
											</p>
										</div>

										<Accordion type="multiple" className="border bg-card">
											<AccordionItem value="reference" className="px-3.5">
												<AccordionTrigger className="py-3 text-sm font-semibold text-foreground hover:no-underline">
													Reference answer
												</AccordionTrigger>
												<AccordionContent className="text-xs leading-relaxed text-muted-foreground">
													<p className="text-foreground">
														{activeQuestion.referenceAnswer}
													</p>
													<p className="mt-2.5 font-semibold text-foreground">
														Key concepts to listen for:
													</p>
													<ul className="mt-1 list-disc space-y-1 pl-4">
														{activeQuestion.requiredConcepts.map((c) => (
															<li key={c}>{c}</li>
														))}
													</ul>
												</AccordionContent>
											</AccordionItem>

											<AccordionItem value="followups" className="px-3.5">
												<AccordionTrigger className="py-3 text-sm font-semibold text-foreground hover:no-underline">
													Follow-up questions
												</AccordionTrigger>
												<AccordionContent className="text-xs leading-relaxed text-foreground">
													<ul className="list-disc space-y-2 pl-4">
														{activeQuestion.followUpQuestions.map((q) => (
															<li key={q}>{q}</li>
														))}
													</ul>
												</AccordionContent>
											</AccordionItem>

											<AccordionItem value="scoring" className="px-3.5">
												<AccordionTrigger className="py-3 text-sm font-semibold text-foreground hover:no-underline">
													Scoring guide
												</AccordionTrigger>
												<AccordionContent className="flex flex-col gap-2 text-xs">
													{activeQuestion.scoringGuide.map((item) => (
														<div
															key={item.level}
															className="border-b pb-1.5 last:border-b-0 last:pb-0"
														>
															<span className="font-semibold text-foreground">
																{item.label}:{" "}
															</span>
															<span className="text-muted-foreground">
																{item.description}
															</span>
														</div>
													))}
													{activeQuestion.commonMisconceptions.length > 0 ? (
														<div className="mt-1 bg-surface p-2 text-[11px] text-muted-foreground">
															<span className="font-semibold text-foreground">
																Watch out for:{" "}
															</span>
															{activeQuestion.commonMisconceptions.join("; ")}
														</div>
													) : null}
												</AccordionContent>
											</AccordionItem>
										</Accordion>
									</div>
								) : myRole === "candidate" && activeQuestion ? (
									<div className="flex flex-col gap-3">
										<div className="flex items-center justify-between pt-1">
											<h2 className="text-sm font-bold text-foreground">
												Current question
											</h2>
											<Badge variant="outline">Your turn to answer</Badge>
										</div>
										<div className="border bg-secondary/50 p-4">
											<p className="text-base font-bold leading-snug text-foreground">
												{activeQuestion.prompt}
											</p>
										</div>
										<div className="border bg-surface p-3.5 text-xs leading-relaxed text-muted-foreground">
											Walk through your core concept first, then mention
											trade-offs or a concrete example. Your interviewer&apos;s
											scoring guide stays private during the turn.
										</div>
									</div>
								) : activeQuestion ? (
									<div className="flex flex-col gap-3">
										<div className="flex items-center justify-between pt-1">
											<h2 className="text-sm font-bold text-foreground">
												Current question
											</h2>
											<Badge variant="outline">Observing</Badge>
										</div>
										<div className="border bg-secondary/40 p-3.5">
											<p className="text-sm font-semibold leading-snug text-foreground">
												{activeQuestion.prompt}
											</p>
										</div>
										<div className="flex flex-col gap-1.5 pt-1">
											<div className="flex items-center justify-between">
												<Label htmlFor="observer-notes" className="text-xs">
													Private observer notes
												</Label>
												<span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
													<LockIcon className="size-3" aria-hidden="true" />
													Only you
												</span>
											</div>
											<Textarea
												id="observer-notes"
												value={session.observerNotes}
												onChange={(e) => {
													const val = e.target.value;
													updateState((prev) =>
														prev.liveSession
															? {
																	...prev,
																	liveSession: {
																		...prev.liveSession,
																		observerNotes: val,
																	},
																}
															: prev,
													);
												}}
												placeholder="Take private takeaways while watching this pair..."
												rows={6}
											/>
											<p className="text-[11px] text-muted-foreground">
												Observing stays muted and earns no interview credit.
											</p>
										</div>
									</div>
								) : null}
							</div>

							{/* Bottom Right CTA matching Screen 05 */}
							{myRole === "interviewer" ? (
								<div className="flex flex-col gap-2 pt-2">
									<Button
										type="button"
										size="xl"
										className="w-full"
										onClick={handleNextQuestion}
									>
										Next question
										<ArrowRightIcon data-icon="inline-end" />
									</Button>
									<Button
										type="button"
										variant="outline"
										size="sm"
										className="w-full"
										onClick={() => completeCurrentTurn(currentTurn.id)}
									>
										Complete turn &amp; score candidate
									</Button>
								</div>
							) : (
								<Button
									type="button"
									variant="outline"
									size="sm"
									className="w-full"
									onClick={() => completeCurrentTurn(currentTurn.id)}
								>
									Finish current turn
								</Button>
							)}
						</div>
					)}
				</aside>
			</main>

			{/* Bottom Control Bar matching Screen 05 */}
			<footer className="sticky bottom-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-t bg-background px-4 sm:px-5">
				<div className="flex items-center gap-2 text-xs text-muted-foreground sm:text-sm">
					<ShieldCheckIcon
						className="size-4 text-primary sm:size-5"
						aria-hidden="true"
					/>
					<span className="hidden sm:inline">Not recorded</span>
				</div>

				<div className="flex items-center gap-2 sm:gap-2.5">
					<Button
						type="button"
						variant={micEnabled ? "secondary" : "outline"}
						size="lg"
						disabled={myRole === "observer"}
						onClick={() => setMicEnabled((v) => !v)}
						aria-label={
							myRole === "observer"
								? "Observers stay muted"
								: micEnabled
									? "Mute microphone"
									: "Unmute microphone"
						}
						title={
							myRole === "observer"
								? "Observers stay muted"
								: micEnabled
									? "Mute microphone"
									: "Unmute microphone"
						}
						className="h-10 w-12 px-0"
					>
						{micEnabled && myRole !== "observer" ? (
							<MicIcon className="size-4 text-primary" />
						) : (
							<MicOffIcon className="size-4 text-muted-foreground" />
						)}
					</Button>

					<Button
						type="button"
						variant={cameraEnabled ? "secondary" : "outline"}
						size="lg"
						onClick={() => setCameraEnabled((v) => !v)}
						aria-label={cameraEnabled ? "Turn camera off" : "Turn camera on"}
						title={cameraEnabled ? "Turn camera off" : "Turn camera on"}
						className="h-10 w-12 px-0"
					>
						{cameraEnabled ? (
							<VideoIcon className="size-4 text-primary" />
						) : (
							<VideoOffIcon className="size-4 text-muted-foreground" />
						)}
					</Button>

					<Button
						type="button"
						variant="outline"
						size="lg"
						onClick={() => setSettingsOpen(true)}
						aria-label="Audio and video settings"
						title="Settings"
						className="h-10 w-12 px-0"
					>
						<SettingsIcon className="size-4" />
					</Button>

					<Button
						type="button"
						size="lg"
						onClick={() => setLeaveDialogOpen(true)}
						className="h-10 gap-2 bg-destructive px-5 text-sm font-semibold text-destructive-foreground hover:bg-destructive/90"
					>
						<PhoneOffIcon className="size-4" aria-hidden="true" />
						Leave
					</Button>
				</div>

				<Button
					type="button"
					variant="ghost"
					size="sm"
					onClick={() => setReportOpen(true)}
					className="gap-1.5 text-xs text-muted-foreground hover:text-foreground sm:text-sm"
				>
					<FlagIcon className="size-4" aria-hidden="true" />
					<span className="hidden sm:inline">Report issue</span>
				</Button>
			</footer>

			{/* Full Turn Schedule Sheet (during call — no extra pages!) */}
			<Sheet open={scheduleSheetOpen} onOpenChange={setScheduleSheetOpen}>
				<SheetContent
					side="right"
					className="w-full overflow-y-auto sm:max-w-lg"
				>
					<SheetHeader className="border-b pb-4">
						<SheetTitle className="text-base font-semibold">
							Full schedule · {session.roomLabel}
						</SheetTitle>
						<SheetDescription>
							Revision {session.schedule.revision} ·{" "}
							{session.schedule.speakingMinutes} min total ·{" "}
							{Math.round(session.turnDurationSeconds / 60)} min per turn. Your
							turns are highlighted.
						</SheetDescription>
					</SheetHeader>
					<div className="p-4">
						<TurnScheduleTable
							turns={session.schedule.turns}
							currentTurnId={currentTurn.id}
							showStatusColumn
							compact
						/>
						{session.schedule.makeupOffers.length > 0 ? (
							<div className="mt-4 border border-primary/25 bg-secondary/50 p-3 text-xs">
								<p className="font-semibold text-primary">Make-up turns</p>
								{session.schedule.makeupOffers.map((offer) => (
									<p
										key={`${offer.participantId}-${offer.missingRole}`}
										className="mt-1 text-foreground"
									>
										{formatParticipantLabel(
											offer.participantId,
											CURRENT_LEARNER_ID,
											"with-you",
										)}{" "}
										({offer.missingRole}): {offer.reason}
									</p>
								))}
							</div>
						) : null}
					</div>
				</SheetContent>
			</Sheet>

			{/* Private 4-Level Peer Scorecard Dialog */}
			{activeScorecardDraft ? (
				<PeerScorecardDialog
					open={Boolean(activeScorecardTurnId)}
					onOpenChange={(open) => {
						if (!open) setActiveScorecardTurnId(null);
					}}
					candidateName={
						getParticipantById(activeScorecardDraft.candidateId).fullName
					}
					topic={activeScorecardDraft.topic}
					draft={activeScorecardDraft}
					onSaveDraft={handleSaveScorecardDraft}
					onSubmit={handleSubmitScorecard}
					alreadySubmitted={Boolean(
						session.submittedScorecards[activeScorecardDraft.turnId],
					)}
				/>
			) : null}

			{/* Simulated Audio/Video Settings Dialog */}
			<Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
				<DialogContent className="sm:max-w-md">
					<DialogHeader>
						<DialogTitle>Session &amp; device settings</DialogTitle>
						<DialogDescription>
							Simulated controls for this prototype. Microphone and camera are
							never auto-enabled.
						</DialogDescription>
					</DialogHeader>
					<div className="flex flex-col gap-4 py-1">
						<div className="flex flex-col gap-1.5">
							<Label htmlFor="sim-mic">Microphone</Label>
							<Select
								value={selectedMicDevice}
								onValueChange={setSelectedMicDevice}
							>
								<SelectTrigger id="sim-mic">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="default-mic">
										System Default Microphone
									</SelectItem>
									<SelectItem value="headset-mic">
										USB Headset Microphone
									</SelectItem>
								</SelectContent>
							</Select>
						</div>

						<div className="flex flex-col gap-1.5">
							<Label htmlFor="sim-cam">Camera</Label>
							<Select
								value={selectedCamDevice}
								onValueChange={setSelectedCamDevice}
							>
								<SelectTrigger id="sim-cam">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="default-cam">
										Integrated HD Webcam
									</SelectItem>
									<SelectItem value="external-cam">
										External 1080p Camera
									</SelectItem>
								</SelectContent>
							</Select>
						</div>

						<div className="flex items-center gap-2 border bg-surface px-3 py-2 text-xs text-muted-foreground">
							<ShieldCheckIcon
								className="size-4 shrink-0 text-primary"
								aria-hidden="true"
							/>
							<span>Live only · No audio or video recording is saved</span>
						</div>
					</div>
					<DialogFooter>
						<Button onClick={() => setSettingsOpen(false)}>Done</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>

			{/* Report Issue Dialog */}
			<Dialog open={reportOpen} onOpenChange={setReportOpen}>
				<DialogContent className="sm:max-w-md">
					<DialogHeader>
						<DialogTitle>Report an interview issue</DialogTitle>
						<DialogDescription>
							Technical failures are handled separately from absences and never
							apply automatic penalties.
						</DialogDescription>
					</DialogHeader>
					<div className="flex flex-col gap-3 py-1">
						<div className="flex flex-col gap-1.5">
							<Label htmlFor="report-cat">Category</Label>
							<Select value={reportCategory} onValueChange={setReportCategory}>
								<SelectTrigger id="report-cat">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="technical">
										Audio, video, or connection failure
									</SelectItem>
									<SelectItem value="conduct">
										Unprofessional conduct
									</SelectItem>
									<SelectItem value="question">
										Question or rubric issue
									</SelectItem>
								</SelectContent>
							</Select>
						</div>
						<div className="flex flex-col gap-1.5">
							<Label htmlFor="report-desc">Details</Label>
							<Textarea
								id="report-desc"
								value={reportNote}
								onChange={(e) => setReportNote(e.target.value)}
								placeholder="Briefly describe what happened..."
								rows={3}
							/>
						</div>
					</div>
					<DialogFooter>
						<Button variant="outline" onClick={() => setReportOpen(false)}>
							Cancel
						</Button>
						<Button onClick={handleSubmitReport}>Submit report</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>

			{/* Leave Confirmation AlertDialog */}
			<AlertDialog open={leaveDialogOpen} onOpenChange={setLeaveDialogOpen}>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle className="flex items-center gap-2">
							<AlertTriangleIcon
								className="size-4 text-destructive"
								aria-hidden="true"
							/>
							Leave live interview?
						</AlertDialogTitle>
						<AlertDialogDescription>
							{isMentorMode
								? "Leaving early ends your 1-on-1 mentor session. If you are experiencing a technical failure, use Report issue so a redo can be issued."
								: "Deliberate departure skips the 60-second reconnect window. Completed turns and saved scorecard drafts are preserved, while remaining turns are rebuilt for other participants."}
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>Stay in room</AlertDialogCancel>
						<AlertDialogAction
							onClick={handleConfirmLeave}
							className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
						>
							Leave room
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</div>
	);
}
