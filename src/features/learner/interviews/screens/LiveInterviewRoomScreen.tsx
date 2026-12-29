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
	InfoIcon,
	Loader2Icon,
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
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { interviewClient } from "@/api/clients/learner/interview.client";
import {
	type BackendMockInterview,
	getFirstName,
	type InterviewIssueCategory,
	type LiveKitJoinInfo,
	type LiveViewerRole,
	type PeerScorecardDraftPayload,
	type PrivateAiInterviewGuideView,
	type SerializedLiveSessionView,
	type SerializedTurnView,
} from "@/api/contracts/learner/interview";
import { getErrorMessage } from "@/api/errors";
import BrandLogo from "@/components/shared/BrandLogo";
import ModeToggle from "@/components/shared/ModeToggle";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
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
import { LEARNER_ROUTES } from "@/config/routes";
import { useSession } from "@/features/auth/hooks/use-session";
import { useLearnerJourney } from "@/features/learner/shared/hooks/use-learner-queries";
import { useDebouncedCallback } from "@/hooks/use-debounced-callback";
import { cn } from "@/lib/utils";
import {
	LiveRemoteAudio,
	LiveVideoElement,
} from "../components/LiveMediaTrack";
import ParticipantAvatar from "../components/ParticipantAvatar";
import PeerScorecardDialog from "../components/PeerScorecardDialog";
import TurnScheduleTable from "../components/TurnScheduleTable";
import {
	useCompleteTurn,
	useLeaveLiveSession,
	useLiveSessionState,
	useNextTurnQuestion,
	usePeerLobby,
	useProfessionalOverview,
	useReportInterviewIssue,
	useSaveObserverNotes,
	useSavePeerScorecardDraft,
	useSubmitPeerScorecard,
} from "../hooks/use-interviews";
import { formatClockMmSs } from "../lib/eligibility";
import { useInterviewSessionSocket } from "../lib/interview-socket";
import { consumeRoomEntryHandoff } from "../lib/livekit-handoff";
import {
	type LiveRemoteMediaState,
	useLiveKitSession,
} from "../lib/livekit-room";

function createDefaultScorecardPayload(): PeerScorecardDraftPayload {
	return {
		overallLevel: "proficient",
		technicalAccuracy: "proficient",
		conceptualUnderstanding: "proficient",
		logicalReasoning: "proficient",
		communicationClarity: "proficient",
		strength: "",
		improvement: "",
		note: "",
		recommendedConcepts: [],
	};
}

interface MakeupOfferNotice {
	userId: string;
	missingRole: "interviewer" | "candidate";
	reason: string;
}

interface LiveInterviewRoomScreenProps {
	roomId: string;
}

/**
 * Backend-driven Live Interview Room (Screen 05) supporting:
 * - Shared Peer Mock Interviews (2–6 attendees, 2 active speaker focus tiles + dynamic observer row)
 * - Private 1-on-1 Peer Mock Interviews (2 tiles, no observers)
 * - Professional 1-on-1 Mentor Mock Interviews (`?type=professional`, 2 tiles, no observers, no role swap)
 */
export default function LiveInterviewRoomScreen({
	roomId,
}: LiveInterviewRoomScreenProps) {
	const searchParams = useSearchParams();
	const isProfessionalMode = searchParams.get("type") === "professional";

	if (isProfessionalMode) {
		return <ProfessionalLiveInterviewRoom interviewId={roomId} />;
	}
	return <PeerLiveInterviewRoom roomId={roomId} />;
}

/* ========================================================================== */
/* Peer Live Interview Room (Shared & Private 1-on-1)                         */
/* ========================================================================== */

function PeerLiveInterviewRoom({ roomId }: { roomId: string }) {
	const router = useRouter();
	const { user } = useSession();
	const currentUserId = user?.id ?? "";
	const journey = useLearnerJourney();
	const enrollmentId =
		journey.data?.enrollment?.id ?? journey.data?.enrollmentId ?? null;

	const initialHandoffRef = useRef<ReturnType<
		typeof consumeRoomEntryHandoff
	> | null>(null);
	if (initialHandoffRef.current === null) {
		initialHandoffRef.current = consumeRoomEntryHandoff(roomId);
	}
	const initialHandoff = initialHandoffRef.current;

	const [session, setSession] = useState<SerializedLiveSessionView | null>(
		() => initialHandoff?.peerSession ?? null,
	);
	const [livekitJoinInfo, setLivekitJoinInfo] =
		useState<LiveKitJoinInfo | null>(() => initialHandoff?.livekit ?? null);
	const [tokenError, setTokenError] = useState<string | null>(null);
	const [statusNotice, setStatusNotice] = useState<string | null>(null);
	const [endedReason, setEndedReason] = useState<string | null>(null);
	const [makeupOffers, setMakeupOffers] = useState<MakeupOfferNotice[]>([]);
	const [observerNotes, setObserverNotes] = useState<string>(
		() => initialHandoff?.peerSession?.myObserverNotes ?? "",
	);
	const [notesSavedState, setNotesSavedState] = useState<"saved" | "saving">(
		"saved",
	);

	const [scheduleSheetOpen, setScheduleSheetOpen] = useState(false);
	const [settingsOpen, setSettingsOpen] = useState(false);
	const [reportOpen, setReportOpen] = useState(false);
	const [leaveDialogOpen, setLeaveDialogOpen] = useState(false);
	const [activeScorecardTurnId, setActiveScorecardTurnId] = useState<
		string | null
	>(null);

	const [reportCategory, setReportCategory] =
		useState<InterviewIssueCategory>("technical");
	const [reportNote, setReportNote] = useState("");
	const [nowMs, setNowMs] = useState(() => Date.now());

	const sessionStateQuery = useLiveSessionState(roomId, true);
	const lobbyQuery = usePeerLobby(enrollmentId, roomId, Boolean(enrollmentId));

	const nextQuestionMutation = useNextTurnQuestion();
	const completeTurnMutation = useCompleteTurn();
	const leaveSessionMutation = useLeaveLiveSession();
	const saveNotesMutation = useSaveObserverNotes();
	const saveDraftMutation = useSavePeerScorecardDraft();
	const submitScorecardMutation = useSubmitPeerScorecard();
	const reportIssueMutation = useReportInterviewIssue();

	const tokenRequestedRef = useRef(false);
	const initializedNotesRef = useRef(false);

	// Sync authoritative HTTP session state when loaded/refetched
	useEffect(() => {
		if (!sessionStateQuery.data) return;
		const fresh = sessionStateQuery.data;
		setSession(fresh);
		if (!initializedNotesRef.current) {
			initializedNotesRef.current = true;
			setObserverNotes(fresh.myObserverNotes);
		}
		if (
			fresh.status === "completed" ||
			fresh.status === "ended_below_two" ||
			fresh.status === "cancelled"
		) {
			setEndedReason(fresh.status);
		}
	}, [sessionStateQuery.data]);

	// Request LiveKit join token on refresh when handoff is absent
	useEffect(() => {
		if (livekitJoinInfo || tokenRequestedRef.current || !session) return;
		if (endedReason) return;
		tokenRequestedRef.current = true;
		void interviewClient
			.issueSessionToken(roomId)
			.then((tokenInfo) => {
				setLivekitJoinInfo(tokenInfo);
				setTokenError(null);
			})
			.catch((err: unknown) => {
				setTokenError(getErrorMessage(err));
			});
	}, [endedReason, livekitJoinInfo, roomId, session]);

	const activeTurn: SerializedTurnView | null = useMemo(() => {
		if (!session || session.turns.length === 0) return null;
		if (session.activeTurnId) {
			const byId = session.turns.find((t) => t.id === session.activeTurnId);
			if (byId) return byId;
		}
		return (
			session.turns.find(
				(t) => t.status === "active" || t.status === "paused_reconnect",
			) ??
			session.turns[session.currentTurnIndex] ??
			session.turns[session.turns.length - 1] ??
			null
		);
	}, [session]);

	const myRole: LiveViewerRole = useMemo(() => {
		if (!activeTurn || !currentUserId) return session?.viewerRole ?? "observer";
		if (activeTurn.interviewerUserId === currentUserId) return "interviewer";
		if (activeTurn.candidateUserId === currentUserId) return "candidate";
		return "observer";
	}, [activeTurn, currentUserId, session?.viewerRole]);

	const serverCanPublishAudio =
		!endedReason && (myRole === "interviewer" || myRole === "candidate");

	// LiveKit SFU / Sandbox media hook (mic & camera start strictly disabled)
	const livekit = useLiveKitSession({
		joinInfo: endedReason ? null : livekitJoinInfo,
		serverCanPublishAudio,
	});

	// Socket.IO realtime subscription + 15s session heartbeat
	const { connectionState: socketState } = useInterviewSessionSocket({
		roomId,
		enabled: Boolean(session) && !endedReason,
		onSnapshot: (snapshot) => {
			setSession(snapshot);
			if (
				snapshot.status === "completed" ||
				snapshot.status === "ended_below_two"
			) {
				setEndedReason(snapshot.status);
			}
		},
		onTurnChanged: (payload) => {
			setSession((prev) => {
				if (!prev) return prev;
				const nextRole: LiveViewerRole =
					payload.interviewerUserId === currentUserId
						? "interviewer"
						: payload.candidateUserId === currentUserId
							? "candidate"
							: "observer";
				return {
					...prev,
					viewerRole: nextRole,
					currentQuestion: payload.currentQuestion,
					aiInterviewGuide: payload.clearPrivateGuide
						? null
						: prev.aiInterviewGuide,
					activeTurnEndsAt:
						payload.activeTurnEndsAt !== undefined
							? payload.activeTurnEndsAt
							: prev.activeTurnEndsAt,
					reconnectState: null,
				};
			});
			setStatusNotice(`Moving to Turn ${payload.turnNumber}.`);
			void sessionStateQuery.refetch();
		},
		onPrivateGuide: (guide: PrivateAiInterviewGuideView) => {
			setSession((prev) => {
				if (!prev) return prev;
				return {
					...prev,
					aiInterviewGuide: guide,
				};
			});
		},
		onQuestionChanged: (payload) => {
			setSession((prev) => {
				if (!prev) return prev;
				return {
					...prev,
					currentQuestion: payload.currentQuestion,
				};
			});
		},
		onPresenceChanged: (payload) => {
			setSession((prev) => {
				if (!prev) return prev;
				return {
					...prev,
					participants: prev.participants.map((p) =>
						p.userId === payload.userId
							? { ...p, liveStatus: payload.liveStatus }
							: p,
					),
				};
			});
		},
		onReconnectPaused: (payload) => {
			setSession((prev) => {
				if (!prev) return prev;
				return {
					...prev,
					activeTurnEndsAt: null,
					reconnectState: {
						participantUserId: payload.participantId,
						role: payload.role,
						remainingSeconds: payload.remainingSeconds,
						deadlineAt: payload.reconnectDeadlineAt,
					},
				};
			});
		},
		onReconnectResumed: (payload) => {
			setSession((prev) => {
				if (!prev) return prev;
				return {
					...prev,
					activeTurnEndsAt: payload.turnEndsAt,
					reconnectState: null,
				};
			});
			setStatusNotice("Participant reconnected. Resuming remaining turn time.");
			void sessionStateQuery.refetch();
		},
		onScheduleRebuilt: (payload) => {
			if (payload.makeupOffers.length > 0) {
				setMakeupOffers(payload.makeupOffers);
			}
			if (payload.announcement) {
				setStatusNotice(payload.announcement);
			}
			void sessionStateQuery.refetch();
		},
		onScorecardDraftOpened: (payload) => {
			setActiveScorecardTurnId(payload.turnId);
			void sessionStateQuery.refetch();
		},
		onSessionEnded: (payload) => {
			setEndedReason(payload.endedReason);
			void livekit.disconnect();
			void sessionStateQuery.refetch();
		},
		onError: (err) => {
			toast.error(err.message);
		},
	});

	// 1-second wall-clock display ticker for server activeTurnEndsAt / reconnectState.deadlineAt
	useEffect(() => {
		if (!session || endedReason) return;
		const timer = window.setInterval(() => {
			setNowMs(Date.now());
		}, 1000);
		return () => window.clearInterval(timer);
	}, [endedReason, session]);

	const displayedTurnSeconds = useMemo(() => {
		if (!session) return 0;
		if (session.reconnectState) {
			const dl = new Date(session.reconnectState.deadlineAt).getTime();
			if (!Number.isNaN(dl)) {
				return Math.max(0, Math.round((dl - nowMs) / 1000));
			}
			return session.reconnectState.remainingSeconds;
		}
		if (session.activeTurnEndsAt) {
			const endsMs = new Date(session.activeTurnEndsAt).getTime();
			if (!Number.isNaN(endsMs)) {
				return Math.max(0, Math.round((endsMs - nowMs) / 1000));
			}
		}
		return session.turnRemainingSeconds;
	}, [nowMs, session]);

	// If server deadline has reached 0, poll session state until timer worker emits transition
	useEffect(() => {
		if (!session || endedReason || displayedTurnSeconds > 0) return;
		const poll = window.setInterval(() => {
			void sessionStateQuery.refetch();
		}, 3000);
		return () => window.clearInterval(poll);
	}, [displayedTurnSeconds, endedReason, session, sessionStateQuery]);

	// Build real participant name map from lobby roster + LiveKit remote names + current user
	const nameByUserId = useMemo(() => {
		const map: Record<string, string> = {};
		for (const m of lobbyQuery.data?.members ?? []) {
			map[m.userId] = m.fullName;
		}
		for (const remote of Object.values(livekit.remoteMediaByIdentity)) {
			if (
				remote.name &&
				remote.name !== remote.identity &&
				!map[remote.identity]
			) {
				map[remote.identity] = remote.name;
			}
		}
		if (currentUserId && user?.fullName) {
			map[currentUserId] = user.fullName;
		}
		return map;
	}, [
		currentUserId,
		livekit.remoteMediaByIdentity,
		lobbyQuery.data?.members,
		user?.fullName,
	]);

	const topicName =
		lobbyQuery.data?.topicName ?? session?.roomLabel ?? "Peer Mock Interview";

	// Debounced server persistence for private observer notes
	const debouncedSaveNotes = useDebouncedCallback((notes: string) => {
		saveNotesMutation.mutate(
			{ roomId, notes },
			{
				onSuccess: () => setNotesSavedState("saved"),
				onError: () => setNotesSavedState("saved"),
			},
		);
	}, 600);

	// Debounced server persistence for private scorecard drafts
	const debouncedSaveDraft = useDebouncedCallback(
		(turnId: string, payload: PeerScorecardDraftPayload) => {
			saveDraftMutation.mutate({ roomId, turnId, payload });
		},
		600,
	);

	const handleObserverNotesChange = (val: string) => {
		setObserverNotes(val);
		setNotesSavedState("saving");
		debouncedSaveNotes.debounced(val);
	};

	const handleNextQuestion = () => {
		if (
			!activeTurn ||
			myRole !== "interviewer" ||
			nextQuestionMutation.isPending
		)
			return;
		nextQuestionMutation.mutate(
			{ roomId, turnId: activeTurn.id },
			{
				onSuccess: (res) => {
					setSession((prev) =>
						prev
							? {
									...prev,
									currentQuestion: res.currentQuestion,
									aiInterviewGuide: res.aiInterviewGuide,
								}
							: prev,
					);
				},
				onError: (err) => toast.error(getErrorMessage(err)),
			},
		);
	};

	const handleCompleteCurrentTurn = () => {
		if (!activeTurn || completeTurnMutation.isPending) return;
		const completedTurnId = activeTurn.id;
		const wasInterviewer = activeTurn.interviewerUserId === currentUserId;
		completeTurnMutation.mutate(
			{ roomId, turnId: completedTurnId },
			{
				onSuccess: (res) => {
					if (wasInterviewer) {
						setActiveScorecardTurnId(completedTurnId);
					}
					if (res.ended) {
						setEndedReason("completed");
						void livekit.disconnect();
					}
					void sessionStateQuery.refetch();
				},
				onError: (err) => toast.error(getErrorMessage(err)),
			},
		);
	};

	const handleSaveDraft = useCallback(
		(turnId: string, payload: PeerScorecardDraftPayload) => {
			setSession((prev) => {
				if (!prev) return prev;
				const exists = prev.myScorecardDrafts.some((d) => d.turnId === turnId);
				if (!exists) return prev;
				return {
					...prev,
					myScorecardDrafts: prev.myScorecardDrafts.map((d) =>
						d.turnId === turnId ? { ...d, payload } : d,
					),
				};
			});
			debouncedSaveDraft.debounced(turnId, payload);
		},
		[debouncedSaveDraft],
	);

	const handleSubmitScorecard = async (
		turnId: string,
		payload: PeerScorecardDraftPayload,
	) => {
		debouncedSaveDraft.cancel();
		try {
			const submitted = await submitScorecardMutation.mutateAsync({
				roomId,
				turnId,
				input: {
					...payload,
					recommendedTopicIds: lobbyQuery.data?.topicSkillNodeId
						? [lobbyQuery.data.topicSkillNodeId]
						: [],
					idempotencyKey: `peer-sc-${roomId}-${turnId}`,
				},
			});
			setSession((prev) => {
				if (!prev) return prev;
				return {
					...prev,
					myScorecardDrafts: prev.myScorecardDrafts.map((d) =>
						d.turnId === turnId
							? { ...d, payload, submittedScorecardId: submitted.id }
							: d,
					),
				};
			});
			setActiveScorecardTurnId(null);
			toast.success("Peer scorecard submitted (read-only).");
		} catch (err) {
			toast.error(getErrorMessage(err));
		}
	};

	const handleConfirmLeave = async () => {
		setLeaveDialogOpen(false);
		debouncedSaveNotes.flush();
		debouncedSaveDraft.flush();
		try {
			await leaveSessionMutation.mutateAsync({ roomId, deliberate: true });
		} catch (err) {
			toast.error(getErrorMessage(err));
		} finally {
			await livekit.disconnect();
			router.push(LEARNER_ROUTES.peerInterviews);
		}
	};

	const handleSubmitReport = () => {
		if (reportNote.trim().length < 5) {
			toast.error("Please add a brief description of the issue.");
			return;
		}
		reportIssueMutation.mutate(
			{
				roomId,
				input: {
					category: reportCategory,
					description: reportNote.trim(),
				},
			},
			{
				onSuccess: () => {
					setReportOpen(false);
					setReportNote("");
					toast.success(
						"Issue reported. Technical failures never trigger automatic penalties.",
					);
				},
				onError: (err) => toast.error(getErrorMessage(err)),
			},
		);
	};

	if (!session && sessionStateQuery.isPending) {
		return (
			<LoadingState label="Joining live interview room" className="min-h-svh" />
		);
	}

	if (!session && sessionStateQuery.isError) {
		return (
			<div className="mx-auto flex min-h-svh max-w-xl flex-col justify-center gap-4 px-6">
				<ErrorState
					description={getErrorMessage(sessionStateQuery.error)}
					onRetry={() => sessionStateQuery.refetch()}
				/>
				<Button
					variant="outline"
					size="lg"
					className="w-fit"
					onClick={() => router.push(LEARNER_ROUTES.peerInterviews)}
				>
					<ArrowLeftIcon data-icon="inline-start" />
					Back to Peer Mock Interviews
				</Button>
			</div>
		);
	}

	if (!session) {
		return null;
	}

	const pendingDrafts = session.myScorecardDrafts.filter(
		(d) => !d.submittedScorecardId,
	);
	const activeDraftRecord = activeScorecardTurnId
		? (session.myScorecardDrafts.find(
				(d) => d.turnId === activeScorecardTurnId,
			) ??
			(() => {
				const turn = session.turns.find((t) => t.id === activeScorecardTurnId);
				if (!turn || turn.interviewerUserId !== currentUserId) return null;
				return {
					id: `pending-${turn.id}`,
					turnId: turn.id,
					candidateUserId: turn.candidateUserId,
					payload: createDefaultScorecardPayload(),
					submittedScorecardId: null,
				};
			})())
		: null;

	// Post-session / Early-end summary screen
	if (endedReason) {
		const completedCount = session.turns.filter(
			(t) => t.status === "completed",
		).length;
		const myMakeupOffers = makeupOffers.filter(
			(o) => o.userId === currentUserId,
		);

		return (
			<div className="flex min-h-svh flex-col bg-background">
				<header className="flex h-14 items-center justify-between border-b px-5">
					<div className="flex items-center gap-3">
						<BrandLogo decorative className="h-6" />
						<span className="h-5 w-px bg-border" aria-hidden="true" />
						<span className="text-sm font-semibold text-foreground">
							{topicName}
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
									{endedReason === "ended_below_two"
										? "Session ended early"
										: "Peer interview session complete"}
								</h1>
								<p className="text-sm text-muted-foreground">
									{endedReason === "ended_below_two"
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
										key={`${offer.userId}-${offer.missingRole}`}
										className="mt-1 text-foreground"
									>
										Missing role:{" "}
										<strong className="capitalize">{offer.missingRole}</strong>.{" "}
										{offer.reason}
									</p>
								))}
							</div>
						) : null}

						{pendingDrafts.length > 0 ? (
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
										setActiveScorecardTurnId(pendingDrafts[0]?.turnId ?? null)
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
								onClick={() => router.push(LEARNER_ROUTES.peerInterviews)}
							>
								<ArrowLeftIcon data-icon="inline-start" />
								Back to Peer Mock Interviews
							</Button>
						</div>
					</div>
				</main>

				{activeDraftRecord ? (
					<PeerScorecardDialog
						open={Boolean(activeScorecardTurnId)}
						onOpenChange={(open) => {
							if (!open) setActiveScorecardTurnId(null);
						}}
						turnId={activeDraftRecord.turnId}
						candidateName={
							nameByUserId[activeDraftRecord.candidateUserId] ?? "Candidate"
						}
						topic={topicName}
						draft={activeDraftRecord.payload}
						onSaveDraft={handleSaveDraft}
						onSubmit={handleSubmitScorecard}
						alreadySubmitted={Boolean(activeDraftRecord.submittedScorecardId)}
						isSubmitting={submitScorecardMutation.isPending}
					/>
				) : null}
			</div>
		);
	}

	const connectedParticipants = session.participants.filter(
		(p) => p.liveStatus !== "left" && p.liveStatus !== "timed_out",
	);

	const observerParticipants =
		session.mode === "peer_shared" && activeTurn
			? connectedParticipants.filter(
					(p) =>
						p.userId !== activeTurn.interviewerUserId &&
						p.userId !== activeTurn.candidateUserId,
				)
			: [];

	const activeTurnList = session.turns.filter(
		(t) => t.status !== "cancelled_departure",
	);
	const currentTurnPos = activeTurn
		? activeTurnList.findIndex((t) => t.id === activeTurn.id)
		: -1;
	const nextTurn =
		currentTurnPos >= 0 ? (activeTurnList[currentTurnPos + 1] ?? null) : null;

	const myRoleLabel =
		myRole === "interviewer"
			? "Interviewer"
			: myRole === "candidate"
				? "Candidate"
				: "Observer";

	const formatYouOrFirst = (uid: string) =>
		uid === currentUserId ? "You" : getFirstName(nameByUserId[uid]);

	const speakerTiles = activeTurn
		? [
				{
					userId: activeTurn.interviewerUserId,
					name: nameByUserId[activeTurn.interviewerUserId] ?? "Interviewer",
					label: `${formatYouOrFirst(activeTurn.interviewerUserId)} · Interviewer`,
					isMe: activeTurn.interviewerUserId === currentUserId,
				},
				{
					userId: activeTurn.candidateUserId,
					name: nameByUserId[activeTurn.candidateUserId] ?? "Candidate",
					label: `${formatYouOrFirst(activeTurn.candidateUserId)} · Candidate`,
					isMe: activeTurn.candidateUserId === currentUserId,
				},
			]
		: [];

	const observerGridCols =
		observerParticipants.length <= 1
			? "grid-cols-1 max-w-xs"
			: observerParticipants.length === 2
				? "grid-cols-2"
				: observerParticipants.length === 3
					? "grid-cols-3"
					: "grid-cols-2 sm:grid-cols-4";

	const remoteAudioTracks = Object.values(livekit.remoteMediaByIdentity)
		.map((r) => r.audioTrack)
		.filter((t): t is NonNullable<typeof t> => Boolean(t));

	const activeGuide =
		myRole === "interviewer" ? session.aiInterviewGuide : null;

	return (
		<div className="flex min-h-svh flex-col bg-background">
			{/* Subscribed Remote Audio Elements */}
			{remoteAudioTracks.map((track) => (
				<LiveRemoteAudio key={track.sid ?? track.mediaStreamID} track={track} />
			))}

			{/* Top Header Bar matching Screen 05 */}
			<header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b bg-background px-4 sm:px-5">
				<div className="flex min-w-0 items-center gap-3">
					<BrandLogo decorative className="h-6 shrink-0" />
					<span
						className="hidden h-5 w-px bg-border sm:inline-block"
						aria-hidden="true"
					/>
					<h1 className="truncate text-sm font-bold tracking-tight text-foreground sm:text-base">
						{topicName}
					</h1>
					<Badge
						variant="secondary"
						className="shrink-0 bg-secondary px-2.5 py-0.5 text-xs font-semibold text-primary"
					>
						{myRoleLabel}
					</Badge>
					{!session.isScored ? (
						<Badge
							variant="outline"
							className="hidden border-warning/40 text-warning sm:inline-flex"
						>
							Unscored
						</Badge>
					) : null}
				</div>

				<div className="flex shrink-0 items-center gap-3 text-xs sm:gap-4 sm:text-sm">
					<span
						className="inline-flex items-center gap-1.5 font-semibold text-foreground tabular-nums"
						title={`${connectedParticipants.length} attendees`}
					>
						<UsersIcon
							className="size-4 text-muted-foreground"
							aria-hidden="true"
						/>
						<span>{connectedParticipants.length}</span>
						<span className="sr-only">attendees</span>
					</span>

					{activeTurn ? (
						<>
							<span className="h-4 w-px bg-border" aria-hidden="true" />
							<span className="inline-flex items-center gap-1.5 font-semibold text-foreground tabular-nums">
								<span>
									Turn {activeTurn.turnNumber} of {activeTurnList.length}
								</span>
								{activeTurn.isFinalTurn ? (
									<Badge
										variant="outline"
										className="hidden border-primary/30 text-primary md:inline-flex"
									>
										Final turn
									</Badge>
								) : null}
							</span>
						</>
					) : null}

					<span className="h-4 w-px bg-border" aria-hidden="true" />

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
							? `Paused · ${formatClockMmSs(displayedTurnSeconds)}`
							: `${formatClockMmSs(displayedTurnSeconds)} left`}
					</span>

					<ModeToggle className="size-8" />
				</div>
			</header>

			{/* Main Two-Column Room Body */}
			<main id="main" className="flex min-h-0 flex-1 flex-col lg:flex-row">
				{/* Left Video Stage */}
				<div className="flex min-w-0 flex-1 flex-col gap-3 bg-surface/40 p-3 sm:p-4">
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
										{getFirstName(
											nameByUserId[session.reconnectState.participantUserId],
										)}
									</strong>{" "}
									to reconnect (
									<span className="font-mono tabular-nums">
										{formatClockMmSs(displayedTurnSeconds)}
									</span>
									)
								</span>
							</div>
						</div>
					) : statusNotice ? (
						<div
							role="status"
							aria-live="polite"
							className="flex items-center justify-between gap-2 border bg-secondary/70 px-3.5 py-2 text-xs text-foreground"
						>
							<span>{statusNotice}</span>
							<button
								type="button"
								onClick={() => setStatusNotice(null)}
								className="shrink-0 font-medium text-primary hover:underline"
							>
								Dismiss
							</button>
						</div>
					) : null}

					{tokenError || livekit.mediaError ? (
						<div
							role="alert"
							className="flex items-center gap-2 border border-destructive/30 bg-destructive/10 px-3.5 py-2 text-xs text-destructive"
						>
							<AlertTriangleIcon
								className="size-4 shrink-0"
								aria-hidden="true"
							/>
							<span>{tokenError ?? livekit.mediaError}</span>
						</div>
					) : livekit.mode === "sandbox" ? (
						<div
							role="status"
							className="flex items-center gap-2 border border-border bg-card px-3.5 py-2 text-xs text-muted-foreground"
						>
							<InfoIcon
								className="size-4 shrink-0 text-primary"
								aria-hidden="true"
							/>
							<span>
								Video sandbox mode active (configure{" "}
								<code className="font-mono">VIDEO_PROVIDER=livekit</code> on the
								backend for multi-user SFU audio/video). Realtime turn sync and
								local camera preview remain active.
							</span>
						</div>
					) : socketState === "reconnecting" ? (
						<div
							role="status"
							className="flex items-center gap-2 border border-warning/35 bg-warning/10 px-3.5 py-2 text-xs text-foreground"
						>
							<Loader2Icon
								className="size-3.5 animate-spin text-warning"
								aria-hidden="true"
							/>
							<span>Reconnecting realtime session sync…</span>
						</div>
					) : null}

					{/* Active Pair Large Video Tiles */}
					<div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
						{speakerTiles.map((speaker) => {
							const isReconnecting =
								session.reconnectState?.participantUserId === speaker.userId;
							const remoteMedia: LiveRemoteMediaState | undefined =
								livekit.remoteMediaByIdentity[speaker.userId];
							const isMuted = speaker.isMe
								? !livekit.micEnabled
								: (remoteMedia?.isAudioMuted ?? true);
							const hasLiveVideo = speaker.isMe
								? Boolean(livekit.localVideoTrack || livekit.localSandboxStream)
								: Boolean(
										remoteMedia?.isVideoEnabled && remoteMedia.videoTrack,
									);

							return (
								<div
									key={speaker.userId}
									className={cn(
										"relative flex min-h-60 flex-col items-center justify-center overflow-hidden border bg-muted sm:min-h-72 lg:min-h-80",
										isReconnecting && "ring-2 ring-warning",
									)}
								>
									{hasLiveVideo ? (
										speaker.isMe ? (
											<LiveVideoElement
												track={livekit.localVideoTrack}
												mediaStream={livekit.localSandboxStream}
												muted
												mirror
											/>
										) : (
											<LiveVideoElement
												track={remoteMedia?.videoTrack ?? null}
											/>
										)
									) : (
										<div className="flex size-full flex-col items-center justify-center gap-3 bg-surface-strong/80 p-6 text-center">
											<ParticipantAvatar name={speaker.name} size="lg" />
											<p className="text-xs text-muted-foreground">
												{speaker.isMe
													? "Camera off · Click the camera icon below to turn on"
													: "Camera off"}
											</p>
										</div>
									)}

									{isReconnecting ? (
										<div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50 p-4 text-center text-white">
											<WifiOffIcon className="mb-2 size-7 text-amber-300" />
											<p className="text-sm font-semibold">Reconnecting…</p>
											<p className="mt-0.5 font-mono text-xs tabular-nums">
												{formatClockMmSs(displayedTurnSeconds)} remaining
											</p>
										</div>
									) : null}

									<div className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 bg-black/65 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-xs">
										{isMuted ? (
											<MicOffIcon
												className="size-3.5 text-white/80"
												aria-label="Muted"
											/>
										) : (
											<MicIcon
												className="size-3.5 text-emerald-300"
												aria-label="Microphone live"
											/>
										)}
										<span>{speaker.label}</span>
									</div>
								</div>
							);
						})}
					</div>

					{/* Bottom Observer Strip (only in shared mode with 1..4 observers) */}
					{observerParticipants.length > 0 ? (
						<div className={cn("grid gap-3", observerGridCols)}>
							{observerParticipants.map((obs) => {
								const isMe = obs.userId === currentUserId;
								const name = nameByUserId[obs.userId] ?? "Observer";
								const isReconnecting = obs.liveStatus === "reconnecting";
								const remoteMedia = livekit.remoteMediaByIdentity[obs.userId];
								const hasLiveVideo = isMe
									? Boolean(
											livekit.localVideoTrack || livekit.localSandboxStream,
										)
									: Boolean(
											remoteMedia?.isVideoEnabled && remoteMedia.videoTrack,
										);

								return (
									<div
										key={obs.userId}
										className="relative aspect-4/3 overflow-hidden border bg-muted"
									>
										{hasLiveVideo ? (
											isMe ? (
												<LiveVideoElement
													track={livekit.localVideoTrack}
													mediaStream={livekit.localSandboxStream}
													muted
													mirror
												/>
											) : (
												<LiveVideoElement
													track={remoteMedia?.videoTrack ?? null}
												/>
											)
										) : (
											<div className="flex size-full flex-col items-center justify-center gap-1.5 bg-surface-strong/80 p-2">
												<ParticipantAvatar name={name} size="md" />
												<span className="text-[11px] text-muted-foreground">
													Camera off
												</span>
											</div>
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
											<span>{formatYouOrFirst(obs.userId)}</span>
										</div>
									</div>
								);
							})}
						</div>
					) : null}
				</div>

				{/* Right Side Panel (340–380px on desktop) */}
				<aside
					aria-label="Turn schedule and guide"
					className="flex w-full shrink-0 flex-col border-t bg-background lg:w-[340px] lg:border-t-0 lg:border-l xl:w-[380px]"
				>
					<div className="flex flex-1 flex-col justify-between gap-4 p-4">
						<div className="flex flex-col gap-4">
							{activeTurn ? (
								<div className="flex flex-col gap-2.5 bg-secondary/70 p-4">
									<div className="flex items-center justify-between">
										<span className="text-xs font-semibold text-primary">
											Turn schedule
										</span>
										{activeTurn.isFinalTurn ? (
											<Badge
												variant="outline"
												className="border-primary/30 bg-background text-primary"
											>
												Final turn
											</Badge>
										) : null}
									</div>
									<p className="text-xl font-bold tracking-tight text-foreground">
										{formatYouOrFirst(activeTurn.interviewerUserId)} →{" "}
										{formatYouOrFirst(activeTurn.candidateUserId)}
									</p>
									<p className="text-xs text-muted-foreground">
										{nextTurn
											? `Up next: ${formatYouOrFirst(nextTurn.interviewerUserId)} → ${formatYouOrFirst(nextTurn.candidateUserId)}`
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
							) : null}

							{pendingDrafts.length > 0 ? (
								<button
									type="button"
									onClick={() =>
										setActiveScorecardTurnId(pendingDrafts[0]?.turnId ?? null)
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

							{/* Role-Specific Right Rail Content */}
							{myRole === "interviewer" && activeGuide ? (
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
											{activeGuide.prompt}
										</p>
									</div>

									<Accordion type="multiple" className="border bg-card">
										<AccordionItem value="reference" className="px-3.5">
											<AccordionTrigger className="py-3 text-sm font-semibold text-foreground hover:no-underline">
												Reference answer
											</AccordionTrigger>
											<AccordionContent className="text-xs leading-relaxed text-muted-foreground">
												<p className="text-foreground">
													{activeGuide.referenceAnswer}
												</p>
												{activeGuide.requiredConcepts.length > 0 ? (
													<>
														<p className="mt-2.5 font-semibold text-foreground">
															Key concepts to listen for:
														</p>
														<ul className="mt-1 list-disc space-y-1 pl-4">
															{activeGuide.requiredConcepts.map((c) => (
																<li key={c}>{c}</li>
															))}
														</ul>
													</>
												) : null}
											</AccordionContent>
										</AccordionItem>

										<AccordionItem value="followups" className="px-3.5">
											<AccordionTrigger className="py-3 text-sm font-semibold text-foreground hover:no-underline">
												Follow-up questions
											</AccordionTrigger>
											<AccordionContent className="text-xs leading-relaxed text-foreground">
												<ul className="list-disc space-y-2 pl-4">
													{activeGuide.followUpQuestions.map((q) => (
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
												{activeGuide.scoringGuide.map((item) => (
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
												{activeGuide.commonMisconceptions.length > 0 ? (
													<div className="mt-1 bg-surface p-2 text-[11px] text-muted-foreground">
														<span className="font-semibold text-foreground">
															Watch out for:{" "}
														</span>
														{activeGuide.commonMisconceptions.join("; ")}
													</div>
												) : null}
											</AccordionContent>
										</AccordionItem>
									</Accordion>
								</div>
							) : myRole === "candidate" && session.currentQuestion ? (
								<div className="flex flex-col gap-3">
									<div className="flex items-center justify-between pt-1">
										<h2 className="text-sm font-bold text-foreground">
											Current question
										</h2>
										<Badge variant="outline">Your turn to answer</Badge>
									</div>
									<div className="border bg-secondary/50 p-4">
										<p className="text-base font-bold leading-snug text-foreground">
											{session.currentQuestion.prompt}
										</p>
									</div>
									<div className="border bg-surface p-3.5 text-xs leading-relaxed text-muted-foreground">
										Walk through your core concept first, then mention
										trade-offs or a concrete example. Your interviewer&apos;s
										scoring guide stays private during the turn.
									</div>
								</div>
							) : (
								<div className="flex flex-col gap-3">
									{session.currentQuestion ? (
										<>
											<div className="flex items-center justify-between pt-1">
												<h2 className="text-sm font-bold text-foreground">
													Current question
												</h2>
												<Badge variant="outline">Observing</Badge>
											</div>
											<div className="border bg-secondary/40 p-3.5">
												<p className="text-sm font-semibold leading-snug text-foreground">
													{session.currentQuestion.prompt}
												</p>
											</div>
										</>
									) : null}
									<div className="flex flex-col gap-1.5 pt-1">
										<div className="flex items-center justify-between">
											<Label htmlFor="observer-notes" className="text-xs">
												Private observer notes
											</Label>
											<span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
												<LockIcon className="size-3" aria-hidden="true" />
												{notesSavedState === "saving" ? "Saving…" : "Only you"}
											</span>
										</div>
										<Textarea
											id="observer-notes"
											value={observerNotes}
											onChange={(e) =>
												handleObserverNotesChange(e.target.value)
											}
											placeholder="Take private takeaways while watching this pair..."
											rows={6}
										/>
										<p className="text-[11px] text-muted-foreground">
											Observing stays muted and earns no interview credit.
										</p>
									</div>
								</div>
							)}
						</div>

						{myRole === "interviewer" && activeTurn ? (
							<div className="flex flex-col gap-2 pt-2">
								<Button
									type="button"
									size="xl"
									className="w-full"
									disabled={nextQuestionMutation.isPending}
									onClick={handleNextQuestion}
								>
									{nextQuestionMutation.isPending ? (
										<>
											<Loader2Icon
												className="size-4 animate-spin"
												data-icon="inline-start"
												aria-hidden="true"
											/>
											Loading question…
										</>
									) : (
										<>
											Next question
											<ArrowRightIcon data-icon="inline-end" />
										</>
									)}
								</Button>
								<Button
									type="button"
									variant="outline"
									size="sm"
									className="w-full"
									disabled={completeTurnMutation.isPending}
									onClick={handleCompleteCurrentTurn}
								>
									{completeTurnMutation.isPending
										? "Completing turn…"
										: "Complete turn & score candidate"}
								</Button>
							</div>
						) : myRole === "candidate" && activeTurn ? (
							<Button
								type="button"
								variant="outline"
								size="sm"
								className="w-full"
								disabled={completeTurnMutation.isPending}
								onClick={handleCompleteCurrentTurn}
							>
								{completeTurnMutation.isPending
									? "Finishing turn…"
									: "Finish current turn"}
							</Button>
						) : null}
					</div>
				</aside>
			</main>

			{/* Bottom Control Bar */}
			<LiveRoomControlBar
				canPublishAudio={livekit.canPublishAudio}
				canPublishVideo={livekit.canPublishVideo}
				micEnabled={livekit.micEnabled}
				cameraEnabled={livekit.cameraEnabled}
				isObserver={myRole === "observer"}
				isTogglingMic={livekit.isTogglingMic}
				isTogglingCamera={livekit.isTogglingCamera}
				onToggleMic={() => {
					void livekit.toggleMic();
				}}
				onToggleCamera={() => {
					void livekit.toggleCamera();
				}}
				onOpenSettings={() => {
					void livekit.refreshDevices();
					setSettingsOpen(true);
				}}
				onOpenLeave={() => setLeaveDialogOpen(true)}
				onOpenReport={() => setReportOpen(true)}
			/>

			{/* Full Turn Schedule Sheet */}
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
							Revision {session.scheduleRevision} ·{" "}
							{activeTurnList.length *
								Math.round(session.turnDurationSeconds / 60)}{" "}
							min total · {Math.round(session.turnDurationSeconds / 60)} min per
							turn. Your turns are highlighted.
						</SheetDescription>
					</SheetHeader>
					<div className="p-4">
						<TurnScheduleTable
							turns={activeTurnList}
							currentTurnId={activeTurn?.id ?? null}
							currentUserId={currentUserId}
							nameByUserId={nameByUserId}
							showStatusColumn
							compact
						/>
						{makeupOffers.length > 0 ? (
							<div className="mt-4 border border-primary/25 bg-secondary/50 p-3 text-xs">
								<p className="font-semibold text-primary">Make-up turns</p>
								{makeupOffers.map((offer) => (
									<p
										key={`${offer.userId}-${offer.missingRole}`}
										className="mt-1 text-foreground"
									>
										{formatYouOrFirst(offer.userId)} ({offer.missingRole}):{" "}
										{offer.reason}
									</p>
								))}
							</div>
						) : null}
					</div>
				</SheetContent>
			</Sheet>

			{/* Private 4-Level Peer Scorecard Dialog */}
			{activeDraftRecord ? (
				<PeerScorecardDialog
					open={Boolean(activeScorecardTurnId)}
					onOpenChange={(open) => {
						if (!open) setActiveScorecardTurnId(null);
					}}
					turnId={activeDraftRecord.turnId}
					candidateName={
						nameByUserId[activeDraftRecord.candidateUserId] ?? "Candidate"
					}
					topic={topicName}
					draft={activeDraftRecord.payload}
					onSaveDraft={handleSaveDraft}
					onSubmit={handleSubmitScorecard}
					alreadySubmitted={Boolean(activeDraftRecord.submittedScorecardId)}
					isSubmitting={submitScorecardMutation.isPending}
				/>
			) : null}

			{/* Real Audio/Video Device Settings Dialog */}
			<MediaDeviceSettingsDialog
				open={settingsOpen}
				onOpenChange={setSettingsOpen}
				audioDevices={livekit.audioDevices}
				videoDevices={livekit.videoDevices}
				selectedAudioDeviceId={livekit.selectedAudioDeviceId}
				selectedVideoDeviceId={livekit.selectedVideoDeviceId}
				onSelectAudio={(id) => {
					void livekit.switchAudioDevice(id);
				}}
				onSelectVideo={(id) => {
					void livekit.switchVideoDevice(id);
				}}
			/>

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
							<Select
								value={reportCategory}
								onValueChange={(val) =>
									setReportCategory(val as InterviewIssueCategory)
								}
							>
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
						<Button
							disabled={reportIssueMutation.isPending}
							onClick={handleSubmitReport}
						>
							{reportIssueMutation.isPending ? "Submitting…" : "Submit report"}
						</Button>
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
							Deliberate departure skips the 60-second reconnect window.
							Completed turns and saved scorecard drafts are preserved, while
							remaining turns are rebuilt for other participants.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>Stay in room</AlertDialogCancel>
						<AlertDialogAction
							onClick={() => {
								void handleConfirmLeave();
							}}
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

/* ========================================================================== */
/* Professional 1-on-1 Mentor Live Interview Room                             */
/* ========================================================================== */

function ProfessionalLiveInterviewRoom({
	interviewId,
}: {
	interviewId: string;
}) {
	const router = useRouter();
	const { user } = useSession();
	const journey = useLearnerJourney();
	const enrollmentId =
		journey.data?.enrollment?.id ?? journey.data?.enrollmentId ?? null;

	const initialHandoffRef = useRef<ReturnType<
		typeof consumeRoomEntryHandoff
	> | null>(null);
	if (initialHandoffRef.current === null) {
		initialHandoffRef.current = consumeRoomEntryHandoff(interviewId);
	}
	const initialHandoff = initialHandoffRef.current;

	const [interview, setInterview] = useState<BackendMockInterview | null>(
		() => initialHandoff?.professionalInterview ?? null,
	);
	const [livekitJoinInfo, setLivekitJoinInfo] =
		useState<LiveKitJoinInfo | null>(() => initialHandoff?.livekit ?? null);
	const [joinError, setJoinError] = useState<string | null>(null);
	const [isJoining, setIsJoining] = useState<boolean>(
		() => !initialHandoff?.livekit,
	);
	const [scratchpad, setScratchpad] = useState("");
	const [settingsOpen, setSettingsOpen] = useState(false);
	const [leaveDialogOpen, setLeaveDialogOpen] = useState(false);
	const [reportOpen, setReportOpen] = useState(false);
	const [nowMs, setNowMs] = useState(() => Date.now());

	const overviewQuery = useProfessionalOverview(
		enrollmentId,
		Boolean(enrollmentId),
	);

	const joinedRef = useRef(false);

	// Rejoin via backend API if page was refreshed directly
	useEffect(() => {
		if (livekitJoinInfo || joinedRef.current || !enrollmentId) return;
		joinedRef.current = true;
		setIsJoining(true);
		void interviewClient
			.joinProfessionalInterview(enrollmentId, interviewId)
			.then((res) => {
				setInterview(res.interview);
				setLivekitJoinInfo(res.livekit);
				setJoinError(null);
			})
			.catch((err: unknown) => {
				setJoinError(getErrorMessage(err));
			})
			.finally(() => {
				setIsJoining(false);
			});
	}, [enrollmentId, interviewId, livekitJoinInfo]);

	const livekit = useLiveKitSession({
		joinInfo: livekitJoinInfo,
		serverCanPublishAudio: true,
	});

	useEffect(() => {
		const timer = window.setInterval(() => {
			setNowMs(Date.now());
		}, 1000);
		return () => window.clearInterval(timer);
	}, []);

	const mentor = useMemo(() => {
		if (!interview) return null;
		return (
			overviewQuery.data?.availableMentors.find(
				(m) => m.userId === interview.interviewerUserId,
			) ?? null
		);
	}, [interview, overviewQuery.data?.availableMentors]);

	const remainingSeconds = useMemo(() => {
		if (!interview) return 600;
		const endMs = new Date(interview.scheduledEndAt).getTime();
		if (!Number.isNaN(endMs) && endMs > nowMs) {
			return Math.max(0, Math.round((endMs - nowMs) / 1000));
		}
		return 0;
	}, [interview, nowMs]);

	const handleConfirmLeave = async () => {
		setLeaveDialogOpen(false);
		await livekit.disconnect();
		router.push(LEARNER_ROUTES.proInterviews);
	};

	if (journey.isPending || (isJoining && !livekitJoinInfo)) {
		return (
			<LoadingState
				label="Joining professional mock interview"
				className="min-h-svh"
			/>
		);
	}

	if (joinError || !interview) {
		return (
			<div className="mx-auto flex min-h-svh max-w-xl flex-col justify-center gap-4 px-6">
				<ErrorState
					description={joinError ?? "Unable to load this interview session."}
					onRetry={() => {
						joinedRef.current = false;
						setJoinError(null);
						setLivekitJoinInfo(null);
					}}
				/>
				<Button
					variant="outline"
					size="lg"
					className="w-fit"
					onClick={() => router.push(LEARNER_ROUTES.proInterviews)}
				>
					<ArrowLeftIcon data-icon="inline-start" />
					Back to Professional Mock Interviews
				</Button>
			</div>
		);
	}

	const mentorName = mentor?.fullName ?? "Verified Mentor";
	const mentorMedia =
		livekit.remoteMediaByIdentity[interview.interviewerUserId];
	const remoteAudioTracks = Object.values(livekit.remoteMediaByIdentity)
		.map((r) => r.audioTrack)
		.filter((t): t is NonNullable<typeof t> => Boolean(t));

	return (
		<div className="flex min-h-svh flex-col bg-background">
			{remoteAudioTracks.map((track) => (
				<LiveRemoteAudio key={track.sid ?? track.mediaStreamID} track={track} />
			))}

			<header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b bg-background px-4 sm:px-5">
				<div className="flex min-w-0 items-center gap-3">
					<BrandLogo decorative className="h-6 shrink-0" />
					<span
						className="hidden h-5 w-px bg-border sm:inline-block"
						aria-hidden="true"
					/>
					<h1 className="truncate text-sm font-bold tracking-tight text-foreground sm:text-base">
						Professional Mock Interview
					</h1>
					<Badge
						variant="secondary"
						className="shrink-0 bg-secondary px-2.5 py-0.5 text-xs font-semibold text-primary"
					>
						Candidate · 1-on-1
					</Badge>
				</div>

				<div className="flex shrink-0 items-center gap-3 text-xs sm:gap-4 sm:text-sm">
					<span
						className="inline-flex items-center gap-1.5 font-semibold text-foreground tabular-nums"
						role="status"
						aria-live="off"
					>
						<ClockIcon className="size-4 text-primary" aria-hidden="true" />
						{remainingSeconds > 0
							? `${formatClockMmSs(remainingSeconds)} left`
							: "Live session"}
					</span>
					<ModeToggle className="size-8" />
				</div>
			</header>

			<main id="main" className="flex min-h-0 flex-1 flex-col lg:flex-row">
				<div className="flex min-w-0 flex-1 flex-col gap-3 bg-surface/40 p-3 sm:p-4">
					{livekit.mediaError ? (
						<div
							role="alert"
							className="flex items-center gap-2 border border-destructive/30 bg-destructive/10 px-3.5 py-2 text-xs text-destructive"
						>
							<AlertTriangleIcon
								className="size-4 shrink-0"
								aria-hidden="true"
							/>
							<span>{livekit.mediaError}</span>
						</div>
					) : livekit.mode === "sandbox" ? (
						<div
							role="status"
							className="flex items-center gap-2 border border-border bg-card px-3.5 py-2 text-xs text-muted-foreground"
						>
							<InfoIcon
								className="size-4 shrink-0 text-primary"
								aria-hidden="true"
							/>
							<span>
								Video sandbox mode active (configure{" "}
								<code className="font-mono">VIDEO_PROVIDER=livekit</code> on the
								backend for live mentor audio/video).
							</span>
						</div>
					) : null}

					<div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
						{/* Mentor Tile */}
						<div className="relative flex min-h-60 flex-col items-center justify-center overflow-hidden border bg-muted sm:min-h-72 lg:min-h-80">
							{mentorMedia?.isVideoEnabled && mentorMedia.videoTrack ? (
								<LiveVideoElement track={mentorMedia.videoTrack} />
							) : (
								<div className="flex size-full flex-col items-center justify-center gap-3 bg-surface-strong/80 p-6 text-center">
									<ParticipantAvatar
										src={mentor?.avatarUrl}
										name={mentorName}
										size="lg"
									/>
									<p className="text-xs text-muted-foreground">
										{mentorMedia
											? "Mentor camera off"
											: "Waiting for mentor to join audio/video"}
									</p>
								</div>
							)}
							<div className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 bg-black/65 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-xs">
								{mentorMedia && !mentorMedia.isAudioMuted ? (
									<MicIcon
										className="size-3.5 text-emerald-300"
										aria-label="Mentor speaking"
									/>
								) : (
									<MicOffIcon
										className="size-3.5 text-white/80"
										aria-label="Muted"
									/>
								)}
								<span>{mentorName} · Mentor</span>
							</div>
						</div>

						{/* Candidate (You) Tile */}
						<div className="relative flex min-h-60 flex-col items-center justify-center overflow-hidden border bg-muted sm:min-h-72 lg:min-h-80">
							{livekit.localVideoTrack || livekit.localSandboxStream ? (
								<LiveVideoElement
									track={livekit.localVideoTrack}
									mediaStream={livekit.localSandboxStream}
									muted
									mirror
								/>
							) : (
								<div className="flex size-full flex-col items-center justify-center gap-3 bg-surface-strong/80 p-6 text-center">
									<ParticipantAvatar name={user?.fullName ?? "You"} size="lg" />
									<p className="text-xs text-muted-foreground">
										Camera off · Click the camera icon below to turn on
									</p>
								</div>
							)}
							<div className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 bg-black/65 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-xs">
								{livekit.micEnabled ? (
									<MicIcon
										className="size-3.5 text-emerald-300"
										aria-label="Microphone live"
									/>
								) : (
									<MicOffIcon
										className="size-3.5 text-white/80"
										aria-label="Muted"
									/>
								)}
								<span>You · Candidate</span>
							</div>
						</div>
					</div>
				</div>

				<aside
					aria-label="Mentor session panel"
					className="flex w-full shrink-0 flex-col border-t bg-background lg:w-[340px] lg:border-t-0 lg:border-l xl:w-[380px]"
				>
					<div className="flex flex-1 flex-col gap-5 p-4 sm:p-5">
						<div className="flex items-center gap-3 border bg-secondary/50 p-3.5">
							<ParticipantAvatar
								src={mentor?.avatarUrl}
								name={mentorName}
								size="md"
							/>
							<div className="min-w-0">
								<div className="flex items-center gap-1.5">
									<p className="truncate text-sm font-bold text-foreground">
										{mentorName}
									</p>
									{mentor?.isCalibrated ? (
										<BadgeCheckIcon
											className="size-4 shrink-0 fill-primary text-primary-foreground"
											aria-label="Verified calibrated mentor"
										/>
									) : null}
								</div>
								{mentor?.title || mentor?.company ? (
									<p className="truncate text-xs text-muted-foreground">
										{[mentor.title, mentor.company].filter(Boolean).join(" · ")}
									</p>
								) : null}
							</div>
						</div>

						{interview.focusCriteria.length > 0 ? (
							<div className="flex flex-col gap-2">
								<p className="text-xs font-semibold text-foreground">
									Evaluation criteria for this session
								</p>
								<div className="flex flex-col gap-1.5">
									{interview.focusCriteria.map((criterion) => (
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
									))}
								</div>
							</div>
						) : null}

						<div className="flex flex-1 flex-col gap-1.5">
							<div className="flex items-center justify-between">
								<Label htmlFor="mentor-scratchpad" className="text-xs">
									Private scratchpad
								</Label>
								<span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
									<LockIcon className="size-3" aria-hidden="true" />
									Only you · Session only
								</span>
							</div>
							<Textarea
								id="mentor-scratchpad"
								value={scratchpad}
								onChange={(e) => setScratchpad(e.target.value)}
								placeholder="Jot down key points or questions while speaking..."
								rows={6}
								className="flex-1 resize-none"
							/>
						</div>

						<div className="border bg-surface p-3 text-xs text-muted-foreground">
							Your verified Mentor Scorecard will appear in{" "}
							<strong className="font-medium text-foreground">
								Interview history
							</strong>{" "}
							once your mentor submits the evaluation after the call.
						</div>
					</div>
				</aside>
			</main>

			<LiveRoomControlBar
				canPublishAudio={livekit.canPublishAudio}
				canPublishVideo={livekit.canPublishVideo}
				micEnabled={livekit.micEnabled}
				cameraEnabled={livekit.cameraEnabled}
				isObserver={false}
				isTogglingMic={livekit.isTogglingMic}
				isTogglingCamera={livekit.isTogglingCamera}
				onToggleMic={() => {
					void livekit.toggleMic();
				}}
				onToggleCamera={() => {
					void livekit.toggleCamera();
				}}
				onOpenSettings={() => {
					void livekit.refreshDevices();
					setSettingsOpen(true);
				}}
				onOpenLeave={() => setLeaveDialogOpen(true)}
				onOpenReport={() => setReportOpen(true)}
			/>

			<MediaDeviceSettingsDialog
				open={settingsOpen}
				onOpenChange={setSettingsOpen}
				audioDevices={livekit.audioDevices}
				videoDevices={livekit.videoDevices}
				selectedAudioDeviceId={livekit.selectedAudioDeviceId}
				selectedVideoDeviceId={livekit.selectedVideoDeviceId}
				onSelectAudio={(id) => {
					void livekit.switchAudioDevice(id);
				}}
				onSelectVideo={(id) => {
					void livekit.switchVideoDevice(id);
				}}
			/>

			<Dialog open={reportOpen} onOpenChange={setReportOpen}>
				<DialogContent className="sm:max-w-md">
					<DialogHeader>
						<DialogTitle>Technical failure &amp; redo policy</DialogTitle>
						<DialogDescription>
							Technical failures during professional interviews never trigger
							automatic penalties. If your call is disrupted, a Platform Admin
							can issue a technical-failure redo without consuming your weekly
							slot.
						</DialogDescription>
					</DialogHeader>
					<p className="border bg-surface p-3 text-xs text-muted-foreground">
						Direct in-room issue reporting for 1-on-1 mentor interviews is not
						yet exposed by the backend API (the current issue-report endpoint is
						scoped to peer rooms). You can request a scorecard review from{" "}
						<strong className="text-foreground">Interview history</strong> once
						your session concludes.
					</p>
					<DialogFooter>
						<Button onClick={() => setReportOpen(false)}>Close</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>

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
							Leave this 1-on-1 mentor room and return to Professional Mock
							Interviews. You can rejoin while the session remains active.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>Stay in room</AlertDialogCancel>
						<AlertDialogAction
							onClick={() => {
								void handleConfirmLeave();
							}}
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

/* ========================================================================== */
/* Shared Live Room Control Bar & Device Settings Dialog                      */
/* ========================================================================== */

function LiveRoomControlBar({
	canPublishAudio,
	canPublishVideo,
	micEnabled,
	cameraEnabled,
	isObserver,
	isTogglingMic,
	isTogglingCamera,
	onToggleMic,
	onToggleCamera,
	onOpenSettings,
	onOpenLeave,
	onOpenReport,
}: {
	canPublishAudio: boolean;
	canPublishVideo: boolean;
	micEnabled: boolean;
	cameraEnabled: boolean;
	isObserver: boolean;
	isTogglingMic: boolean;
	isTogglingCamera: boolean;
	onToggleMic: () => void;
	onToggleCamera: () => void;
	onOpenSettings: () => void;
	onOpenLeave: () => void;
	onOpenReport: () => void;
}) {
	const micDisabled = isObserver || !canPublishAudio || isTogglingMic;
	const micLabel = isObserver
		? "Observers stay muted"
		: !canPublishAudio
			? "Microphone locked by room role"
			: micEnabled
				? "Mute microphone"
				: "Unmute microphone";

	return (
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
					disabled={micDisabled}
					onClick={onToggleMic}
					aria-label={micLabel}
					title={micLabel}
					className="h-10 w-12 px-0"
				>
					{micEnabled && !isObserver ? (
						<MicIcon className="size-4 text-primary" />
					) : (
						<MicOffIcon className="size-4 text-muted-foreground" />
					)}
				</Button>

				<Button
					type="button"
					variant={cameraEnabled ? "secondary" : "outline"}
					size="lg"
					disabled={!canPublishVideo || isTogglingCamera}
					onClick={onToggleCamera}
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
					onClick={onOpenSettings}
					aria-label="Audio and video settings"
					title="Settings"
					className="h-10 w-12 px-0"
				>
					<SettingsIcon className="size-4" />
				</Button>

				<Button
					type="button"
					size="lg"
					onClick={onOpenLeave}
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
				onClick={onOpenReport}
				className="gap-1.5 text-xs text-muted-foreground hover:text-foreground sm:text-sm"
			>
				<FlagIcon className="size-4" aria-hidden="true" />
				<span className="hidden sm:inline">Report issue</span>
			</Button>
		</footer>
	);
}

function MediaDeviceSettingsDialog({
	open,
	onOpenChange,
	audioDevices,
	videoDevices,
	selectedAudioDeviceId,
	selectedVideoDeviceId,
	onSelectAudio,
	onSelectVideo,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	audioDevices: Array<{ deviceId: string; label: string }>;
	videoDevices: Array<{ deviceId: string; label: string }>;
	selectedAudioDeviceId: string;
	selectedVideoDeviceId: string;
	onSelectAudio: (deviceId: string) => void;
	onSelectVideo: (deviceId: string) => void;
}) {
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<DialogTitle>Session &amp; device settings</DialogTitle>
					<DialogDescription>
						Choose your microphone and camera devices. Microphone and camera are
						never auto-enabled when entering a room.
					</DialogDescription>
				</DialogHeader>
				<div className="flex flex-col gap-4 py-1">
					<div className="flex flex-col gap-1.5">
						<Label htmlFor="live-mic-select">Microphone</Label>
						{audioDevices.length > 0 ? (
							<Select
								value={selectedAudioDeviceId || audioDevices[0]?.deviceId}
								onValueChange={onSelectAudio}
							>
								<SelectTrigger id="live-mic-select">
									<SelectValue placeholder="System default microphone" />
								</SelectTrigger>
								<SelectContent>
									{audioDevices.map((d) => (
										<SelectItem key={d.deviceId} value={d.deviceId}>
											{d.label}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						) : (
							<p className="border bg-surface px-3 py-2 text-xs text-muted-foreground">
								Enable microphone permission to list available audio inputs.
							</p>
						)}
					</div>

					<div className="flex flex-col gap-1.5">
						<Label htmlFor="live-cam-select">Camera</Label>
						{videoDevices.length > 0 ? (
							<Select
								value={selectedVideoDeviceId || videoDevices[0]?.deviceId}
								onValueChange={onSelectVideo}
							>
								<SelectTrigger id="live-cam-select">
									<SelectValue placeholder="System default camera" />
								</SelectTrigger>
								<SelectContent>
									{videoDevices.map((d) => (
										<SelectItem key={d.deviceId} value={d.deviceId}>
											{d.label}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						) : (
							<p className="border bg-surface px-3 py-2 text-xs text-muted-foreground">
								Enable camera permission to list available video inputs.
							</p>
						)}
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
					<Button onClick={() => onOpenChange(false)}>Done</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
