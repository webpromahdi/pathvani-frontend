"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
	ArrowLeftIcon,
	ArrowRightIcon,
	CheckIcon,
	ChevronDownIcon,
	ChevronUpIcon,
	ClockIcon,
	DoorOpenIcon,
	HistoryIcon,
	InfoIcon,
	Loader2Icon,
	ShieldCheckIcon,
	UsersIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
	getFirstName,
	type PeerRoomSummaryView,
	type RoomLobbyStateView,
} from "@/api/contracts/learner/interview";
import { getErrorCode, getErrorMessage } from "@/api/errors";
import AppLink from "@/components/shared/AppLink";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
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
import { LEARNER_ROUTES } from "@/config/routes";
import { useSession } from "@/features/auth/hooks/use-session";
import {
	ExpiredPassBanner,
	FreeQuestGate,
} from "@/features/learner/career-quest/components/QuestAccessGate";
import { useSkillMap } from "@/features/learner/scoring/hooks/use-scoring";
import {
	learnerKeys,
	useLearnerId,
	useLearnerJourney,
} from "@/features/learner/shared/hooks/use-learner-queries";
import { useMyBatch } from "@/features/learner/subscription/hooks/use-subscription";
import { cn } from "@/lib/utils";
import { PeerInterviewHistorySheet } from "../components/InterviewHistorySheet";
import ParticipantAvatar, {
	RoomSeatStack,
} from "../components/ParticipantAvatar";
import PrivatePracticeDialog, {
	type PrivatePracticeTopicOption,
} from "../components/PrivatePracticeDialog";
import TurnScheduleTable from "../components/TurnScheduleTable";
import {
	useEnterPeerRoom,
	useJoinPeerRoom,
	useLeavePeerRoom,
	usePeerLobby,
	usePeerRooms,
	useUpdatePeerReadiness,
} from "../hooks/use-interviews";
import {
	formatClockMmSs,
	formatDhakaDateTimeLabel,
	formatDhakaTimeShort,
} from "../lib/eligibility";
import { useInterviewLobbySocket } from "../lib/interview-socket";
import { setRoomEntryHandoff } from "../lib/livekit-handoff";

/**
 * Live Backend-Integrated Peer Mock Interviews experience covering:
 * - 01: Scheduled Peer Interview Rooms (6-seat shared rooms)
 * - 02: Pre-Interview Lobby (realtime Socket.IO readiness roster, "Your turns", countdown, Ready/Undo)
 * - 02b: Expanded Full Schedule + post-cutoff finalized roster & Join meeting
 * - Private 1-on-1 matching dialog, explicit shared consent dialog, and Interview History sheet.
 */
export default function PeerMockInterviewsScreen() {
	const router = useRouter();
	const queryClient = useQueryClient();
	const { user } = useSession();
	const learnerId = useLearnerId();
	const currentUserId = user?.id ?? "";

	const journey = useLearnerJourney();
	const enrollment = journey.data?.enrollment ?? null;
	const enrollmentId = enrollment?.id ?? journey.data?.enrollmentId ?? null;
	const isFreeTier = enrollment?.accessTier === "free";
	const isPassExpired =
		enrollment?.status === "expired" || journey.data?.stage === "paid_expired";
	const canUsePeerRooms =
		Boolean(enrollmentId) && !isFreeTier && !isPassExpired;

	const roomsQuery = usePeerRooms(enrollmentId, canUsePeerRooms);
	const batchQuery = useMyBatch(
		enrollmentId,
		Boolean(enrollmentId) && !isFreeTier,
	);
	const skillMapQuery = useSkillMap(enrollmentId, {}, Boolean(enrollmentId));

	const [activeLobbyRoomId, setActiveLobbyRoomId] = useState<string | null>(
		null,
	);
	const [confirmRoom, setConfirmRoom] = useState<PeerRoomSummaryView | null>(
		null,
	);
	const [consentChecked, setConsentChecked] = useState(false);
	const [scheduleExpanded, setScheduleExpanded] = useState(false);
	const [historyOpen, setHistoryOpen] = useState(false);
	const [privateDialogOpen, setPrivateDialogOpen] = useState(false);
	const [unscoredConsentChecked, setUnscoredConsentChecked] = useState(false);
	const [lateArrivalNotice, setLateArrivalNotice] = useState<string | null>(
		null,
	);
	const [nowMs, setNowMs] = useState<number>(() => Date.now());

	const lobbyQuery = usePeerLobby(
		enrollmentId,
		activeLobbyRoomId,
		canUsePeerRooms && Boolean(activeLobbyRoomId),
	);

	const joinRoomMutation = useJoinPeerRoom();
	const leaveRoomMutation = useLeavePeerRoom();
	const readinessMutation = useUpdatePeerReadiness();
	const enterRoomMutation = useEnterPeerRoom();

	const lobby = lobbyQuery.data ?? null;

	// Realtime Socket.IO subscription while viewing a room lobby
	useInterviewLobbySocket({
		roomId: activeLobbyRoomId,
		enabled: canUsePeerRooms && Boolean(activeLobbyRoomId),
		onSnapshot: (snapshot) => {
			if (!enrollmentId || !activeLobbyRoomId) return;
			queryClient.setQueryData(
				learnerKeys.peerLobby(learnerId, enrollmentId, activeLobbyRoomId),
				snapshot,
			);
		},
		onUpdated: (payload) => {
			if (!enrollmentId || !activeLobbyRoomId) return;
			if ("members" in payload && Array.isArray(payload.members)) {
				queryClient.setQueryData(
					learnerKeys.peerLobby(learnerId, enrollmentId, activeLobbyRoomId),
					payload,
				);
			} else {
				void queryClient.invalidateQueries({
					queryKey: learnerKeys.peerLobby(
						learnerId,
						enrollmentId,
						activeLobbyRoomId,
					),
				});
			}
			void queryClient.invalidateQueries({
				queryKey: learnerKeys.peerRooms(learnerId, enrollmentId),
			});
		},
		onFinalized: () => {
			if (!enrollmentId || !activeLobbyRoomId) return;
			setScheduleExpanded(true);
			void queryClient.invalidateQueries({
				queryKey: learnerKeys.peerLobby(
					learnerId,
					enrollmentId,
					activeLobbyRoomId,
				),
			});
			void queryClient.invalidateQueries({
				queryKey: learnerKeys.peerRooms(learnerId, enrollmentId),
			});
		},
		onError: (err) => {
			toast.error(err.message);
		},
	});

	// Real wall-clock 1s ticker derived from server cutoffAt (never a simulated timer)
	useEffect(() => {
		if (!lobby || lobby.isFinalized) return;
		const timer = window.setInterval(() => {
			setNowMs(Date.now());
		}, 1000);
		return () => window.clearInterval(timer);
	}, [lobby]);

	const countdownSeconds = useMemo(() => {
		if (!lobby || lobby.isFinalized) return 0;
		const cutoffMs = new Date(lobby.cutoffAt).getTime();
		if (Number.isNaN(cutoffMs)) return lobby.remainingSeconds;
		return Math.max(0, Math.round((cutoffMs - nowMs) / 1000));
	}, [lobby, nowMs]);

	// Once server cutoffAt passes, poll lobby until backend catch-up finalizes it
	useEffect(() => {
		if (!lobby || lobby.isFinalized || countdownSeconds > 0) return;
		const pollTimer = window.setInterval(() => {
			void lobbyQuery.refetch();
		}, 3000);
		return () => window.clearInterval(pollTimer);
	}, [countdownSeconds, lobby, lobbyQuery]);

	const privateTopics: PrivatePracticeTopicOption[] = useMemo(() => {
		const skills = skillMapQuery.data?.skills ?? [];
		const list: PrivatePracticeTopicOption[] = [];
		const seen = new Set<string>();
		for (const skill of skills) {
			for (const chapter of skill.chapters) {
				if (seen.has(chapter.chapterNodeId)) continue;
				seen.add(chapter.chapterNodeId);
				list.push({ id: chapter.chapterNodeId, name: chapter.name });
			}
		}
		return list;
	}, [skillMapQuery.data]);

	const topicNameById = useMemo(() => {
		const map: Record<string, string> = {};
		for (const t of privateTopics) {
			map[t.id] = t.name;
		}
		return map;
	}, [privateTopics]);

	const batchName = batchQuery.data?.name ?? null;

	const enterRoomAndNavigate = (
		targetRoomId: string,
		consentedToUnscored?: boolean,
	) => {
		if (!enrollmentId) return;
		enterRoomMutation.mutate(
			{
				enrollmentId,
				roomId: targetRoomId,
				consentedToUnscored,
			},
			{
				onSuccess: (res) => {
					setRoomEntryHandoff(targetRoomId, {
						livekit: res.livekit,
						peerSession: res.session,
					});
					router.push(LEARNER_ROUTES.interviewRoom(targetRoomId));
				},
				onError: (err) => {
					const code = getErrorCode(err);
					if (code === "LATE_ARRIVAL_NOT_ADMITTED") {
						setLateArrivalNotice(
							"You were not checked in before cutoff. To avoid adding unexpected observers, choose the next scheduled room or switch to private practice.",
						);
						return;
					}
					toast.error(getErrorMessage(err));
				},
			},
		);
	};

	if (journey.isPending || (canUsePeerRooms && roomsQuery.isPending)) {
		return <LoadingState label="Loading Peer Mock Interviews" />;
	}

	if (journey.isError) {
		return <ErrorState onRetry={() => journey.refetch()} />;
	}

	if (!enrollment || !enrollmentId) {
		return (
			<div className="flex max-w-xl flex-col gap-5 py-4">
				<h1 className="text-page font-bold tracking-tight text-foreground">
					Peer Mock Interviews
				</h1>
				<p className="text-sm text-muted-foreground">
					Select a Career Track and activate your 3-Month Pass to join scheduled
					peer rooms and private 1-on-1 practice sessions.
				</p>
				<Button asChild size="xl" className="w-fit">
					<AppLink href={LEARNER_ROUTES.onboardingTrack}>
						Select Career Track
						<ArrowRightIcon data-icon="inline-end" />
					</AppLink>
				</Button>
			</div>
		);
	}

	const trackName = journey.data?.careerTrack?.title ?? "your Career Track";

	if (
		isFreeTier ||
		(roomsQuery.isError &&
			getErrorCode(roomsQuery.error) === "PAID_PASS_REQUIRED")
	) {
		const pending = journey.data?.subscription?.pendingPayment ?? null;
		return (
			<div className="mx-auto max-w-4xl py-2">
				<FreeQuestGate
					trackName={trackName}
					moduleTitle="Peer Mock Interviews"
					pendingPaymentId={pending?.id}
					pendingPaymentRef={pending?.providerRef}
				/>
			</div>
		);
	}

	if (
		isPassExpired ||
		(roomsQuery.isError && getErrorCode(roomsQuery.error) === "PASS_EXPIRED")
	) {
		return (
			<div className="flex flex-col gap-6">
				<div className="flex flex-wrap items-start justify-between gap-3">
					<div>
						<h1 className="text-page font-bold tracking-tight text-foreground">
							Peer Mock Interviews
						</h1>
						<p className="mt-1 text-sm text-muted-foreground">
							Your past peer interview scorecards remain accessible in read-only
							history.
						</p>
					</div>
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

				<ExpiredPassBanner
					passExpiresAt={enrollment.passExpiresAt}
					contextNote="Renew your 3-Month Pass to join new scheduled peer rooms or private 1-on-1 practice sessions. Past scorecards remain preserved."
				/>

				<PeerInterviewHistorySheet
					open={historyOpen}
					onOpenChange={setHistoryOpen}
					enrollmentId={enrollmentId}
					currentUserId={currentUserId}
					topicNameById={topicNameById}
				/>
			</div>
		);
	}

	if (roomsQuery.isError) {
		return (
			<ErrorState
				description={getErrorMessage(roomsQuery.error)}
				onRetry={() => roomsQuery.refetch()}
			/>
		);
	}

	const roomsData = roomsQuery.data;
	const rooms = roomsData?.rooms ?? [];

	const handleRoomAction = (room: PeerRoomSummaryView) => {
		if (room.isJoinedByMe) {
			if (room.status === "in_progress") {
				enterRoomAndNavigate(room.id);
				return;
			}
			setLateArrivalNotice(null);
			setUnscoredConsentChecked(false);
			setScheduleExpanded(room.status === "finalized");
			setActiveLobbyRoomId(room.id);
			return;
		}

		if (room.isFull) {
			toast.error(
				"This room is full. Choose another open room or private practice.",
			);
			return;
		}

		setConsentChecked(false);
		setConfirmRoom(room);
	};

	const handleConfirmJoinRoom = () => {
		if (!confirmRoom || !consentChecked || joinRoomMutation.isPending) return;
		joinRoomMutation.mutate(
			{ enrollmentId, roomId: confirmRoom.id },
			{
				onSuccess: () => {
					const joinedId = confirmRoom.id;
					setConfirmRoom(null);
					setConsentChecked(false);
					setScheduleExpanded(false);
					setLateArrivalNotice(null);
					setUnscoredConsentChecked(false);
					setActiveLobbyRoomId(joinedId);
				},
				onError: (err) => {
					const code = getErrorCode(err);
					if (code === "LOBBY_CUTOFF_PASSED") {
						setConfirmRoom(null);
						setLateArrivalNotice(
							"Lobby cutoff has passed for that room. Choose another open room or start a private 1-on-1 practice session.",
						);
						return;
					}
					toast.error(getErrorMessage(err));
				},
			},
		);
	};

	const handleToggleMyReady = (currentLobby: RoomLobbyStateView) => {
		if (currentLobby.isFinalized || readinessMutation.isPending) return;
		const nextStatus =
			currentLobby.myLobbyStatus === "ready" ? "waiting" : "ready";
		readinessMutation.mutate(
			{ enrollmentId, roomId: currentLobby.roomId, status: nextStatus },
			{
				onError: (err) => toast.error(getErrorMessage(err)),
			},
		);
	};

	const handleLeaveLobby = (currentLobby: RoomLobbyStateView) => {
		if (leaveRoomMutation.isPending) return;
		leaveRoomMutation.mutate(
			{ enrollmentId, roomId: currentLobby.roomId },
			{
				onSuccess: () => {
					setActiveLobbyRoomId(null);
					toast.info("Left the room lobby.");
				},
				onError: (err) => toast.error(getErrorMessage(err)),
			},
		);
	};

	// View B: Pre-Interview Lobby / Expanded Schedule (Screens 02 & 02b)
	if (activeLobbyRoomId) {
		if (lobbyQuery.isPending && !lobby) {
			return <LoadingState label="Loading room lobby" />;
		}
		if (lobbyQuery.isError || !lobby) {
			return (
				<div className="flex flex-col gap-4">
					<button
						type="button"
						onClick={() => setActiveLobbyRoomId(null)}
						className="inline-flex w-fit items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
					>
						<ArrowLeftIcon className="size-3.5" aria-hidden="true" />
						Scheduled rooms
					</button>
					<ErrorState
						description={
							lobbyQuery.isError
								? getErrorMessage(lobbyQuery.error)
								: "Unable to load lobby details."
						}
						onRetry={() => lobbyQuery.refetch()}
					/>
				</div>
			);
		}

		const nameByUserId: Record<string, string> = {};
		for (const member of lobby.members) {
			nameByUserId[member.userId] = member.fullName;
		}
		const isMyReady = lobby.myLobbyStatus === "ready";
		const cutoffElapsed = lobby.isFinalized || countdownSeconds === 0;
		const canJoinMeeting =
			cutoffElapsed &&
			lobby.scheduleStatus !== "insufficient_participants" &&
			lobby.scheduleStatus !== "closed_unused" &&
			(lobby.scheduleStatus !== "unscored_fallback" ||
				unscoredConsentChecked ||
				lobby.myConsentedToUnscored);

		return (
			<div className="flex flex-col gap-6">
				<div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
					<div className="flex flex-col gap-1.5">
						<button
							type="button"
							onClick={() => {
								setLateArrivalNotice(null);
								setActiveLobbyRoomId(null);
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
						{!cutoffElapsed ? (
							<Button
								type="button"
								variant="outline"
								size="sm"
								disabled={leaveRoomMutation.isPending}
								onClick={() => handleLeaveLobby(lobby)}
							>
								Leave seat
							</Button>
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
								onClick={() => setActiveLobbyRoomId(null)}
							>
								Next scheduled slot
							</Button>
							<Button size="sm" onClick={() => setPrivateDialogOpen(true)}>
								Private practice
							</Button>
						</div>
					</div>
				) : null}

				<section
					aria-label={`${lobby.roomLabel} lobby`}
					className="border bg-card"
				>
					<div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4 sm:px-6">
						<div className="flex flex-wrap items-center gap-3">
							<div className="flex items-center gap-2">
								<DoorOpenIcon
									className="size-5 text-primary"
									aria-hidden="true"
								/>
								<h2 className="text-xl font-bold tracking-tight text-foreground">
									{lobby.roomLabel}
								</h2>
							</div>
							<span
								className="hidden h-5 w-px bg-border sm:inline-block"
								aria-hidden="true"
							/>
							<p className="text-sm text-muted-foreground">
								{lobby.topicName} ·{" "}
								{formatDhakaTimeShort(lobby.scheduledStartAt)} Dhaka
							</p>
						</div>
						<p className="text-sm font-semibold text-foreground tabular-nums">
							{lobby.isFinalized
								? `${lobby.readyCount} ready`
								: `${lobby.readyCount} of ${lobby.members.length} ready`}
						</p>
					</div>

					{lobby.scheduleStatus === "unscored_fallback" ? (
						<div className="mx-5 mt-5 flex flex-col gap-3 border border-warning/35 bg-warning/10 p-4 text-sm sm:mx-6">
							<p className="font-medium text-foreground">
								Unscored practice only — all remaining pairings in this room
								have reached the limit of 2 scored interviews in 4 weeks.
							</p>
							<div className="flex flex-wrap items-center justify-between gap-3">
								<div className="flex items-center gap-2">
									<Checkbox
										id="unscored-consent"
										checked={
											unscoredConsentChecked || lobby.myConsentedToUnscored
										}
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
									onClick={() => setActiveLobbyRoomId(null)}
								>
									Reschedule to another room
								</Button>
							</div>
						</div>
					) : null}

					{lobby.isFinalized &&
					(lobby.scheduleStatus === "insufficient_participants" ||
						lobby.scheduleStatus === "closed_unused") ? (
						<div className="flex flex-col items-start gap-4 px-5 py-8 sm:px-6">
							<div className="flex items-start gap-3">
								<InfoIcon
									className="mt-0.5 size-5 shrink-0 text-primary"
									aria-hidden="true"
								/>
								<div className="flex flex-col gap-1">
									<h3 className="text-base font-semibold text-foreground">
										{lobby.scheduleStatus === "closed_unused"
											? "Unused slot closed"
											: "Not enough ready participants to start"}
									</h3>
									<p className="text-sm text-muted-foreground">
										{lobby.announcement ??
											"At least two ready participants are required at cutoff to start a shared session."}
									</p>
								</div>
							</div>
							<div className="flex flex-wrap gap-2.5">
								<Button
									variant="outline"
									onClick={() => setActiveLobbyRoomId(null)}
								>
									Browse other rooms
								</Button>
								{lobby.scheduleStatus === "insufficient_participants" ? (
									<Button onClick={() => setPrivateDialogOpen(true)}>
										Try private 1-on-1 matching
										<ArrowRightIcon data-icon="inline-end" />
									</Button>
								) : null}
							</div>
						</div>
					) : scheduleExpanded ? (
						<>
							{lobby.announcement ? (
								<div
									role="status"
									aria-live="polite"
									className="mx-5 mt-5 flex items-center gap-2.5 bg-secondary px-4 py-3 text-sm text-foreground sm:mx-6"
								>
									<InfoIcon
										className="size-4 shrink-0 text-primary"
										aria-hidden="true"
									/>
									<p>{lobby.announcement}</p>
								</div>
							) : null}

							<div className="px-5 py-5 sm:px-6">
								<div className="mb-4 flex flex-wrap items-center justify-between gap-3">
									<div className="flex items-center gap-2.5">
										<h3 className="text-lg font-bold tracking-tight text-foreground">
											Full schedule
										</h3>
										{!lobby.isFinalized ? (
											<Badge
												variant="outline"
												className="text-muted-foreground"
											>
												Preview
											</Badge>
										) : null}
										{!lobby.isScored ? (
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
											{lobby.speakingMinutes} min ·{" "}
											{Math.round(lobby.turnDurationSeconds / 60)} min per turn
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
									turns={lobby.schedule}
									currentUserId={currentUserId}
									nameByUserId={nameByUserId}
									showStatusColumn={false}
								/>
							</div>

							{cutoffElapsed ? (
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
										disabled={!canJoinMeeting || enterRoomMutation.isPending}
										onClick={() =>
											enterRoomAndNavigate(
												lobby.roomId,
												lobby.scheduleStatus === "unscored_fallback"
													? true
													: undefined,
											)
										}
									>
										{enterRoomMutation.isPending ? (
											<>
												<Loader2Icon
													className="size-4 animate-spin"
													data-icon="inline-start"
													aria-hidden="true"
												/>
												Entering room…
											</>
										) : (
											<>
												Join meeting
												<ArrowRightIcon data-icon="inline-end" />
											</>
										)}
									</Button>
								</div>
							) : (
								<LobbyCountdownFooter
									countdownSeconds={countdownSeconds}
									isMyReady={isMyReady}
									isUpdating={readinessMutation.isPending}
									onToggleReady={() => handleToggleMyReady(lobby)}
								/>
							)}
						</>
					) : (
						<>
							<div className="grid grid-cols-2 gap-x-4 gap-y-6 px-5 py-7 sm:grid-cols-3 sm:px-6 lg:grid-cols-6">
								{lobby.members.map((member) => {
									const ready = member.lobbyStatus === "ready";
									const firstName = getFirstName(member.fullName);
									const label =
										member.userId === currentUserId
											? `${firstName} (You)`
											: firstName;
									return (
										<div
											key={member.userId}
											className="flex flex-col items-center text-center"
										>
											<ParticipantAvatar
												name={member.fullName}
												size="lg"
												grayscale={!ready}
											/>
											<p className="mt-3 text-sm font-semibold text-foreground">
												{label}
											</p>
											<span className="mt-1 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
												<span
													aria-hidden="true"
													className={cn(
														"size-2 rounded-full",
														ready ? "bg-success" : "bg-muted-foreground/50",
													)}
												/>
												{member.lobbyStatus === "absent"
													? "Absent"
													: ready
														? "Ready"
														: "Waiting"}
											</span>
										</div>
									);
								})}
							</div>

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
											{lobby.isFinalized ? "Final" : "Preview"}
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

								{lobby.myTurns.length > 0 ? (
									<div className="flex flex-col gap-2 text-sm">
										{lobby.myTurns.map((turn) => {
											const iAmInterviewer =
												turn.interviewerUserId === currentUserId;
											const partnerId = iAmInterviewer
												? turn.candidateUserId
												: turn.interviewerUserId;
											const partnerFirst = getFirstName(
												nameByUserId[partnerId],
											);
											return (
												<div key={turn.id} className="flex items-center gap-6">
													<span className="w-16 font-semibold text-foreground tabular-nums">
														Turn {turn.turnNumber}
													</span>
													<span className="text-foreground">
														{iAmInterviewer
															? `You interview ${partnerFirst}`
															: `${partnerFirst} interviews you`}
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

							{cutoffElapsed ? (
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
										disabled={!canJoinMeeting || enterRoomMutation.isPending}
										onClick={() =>
											enterRoomAndNavigate(
												lobby.roomId,
												lobby.scheduleStatus === "unscored_fallback"
													? true
													: undefined,
											)
										}
									>
										{enterRoomMutation.isPending ? (
											<>
												<Loader2Icon
													className="size-4 animate-spin"
													data-icon="inline-start"
													aria-hidden="true"
												/>
												Entering room…
											</>
										) : (
											<>
												Join meeting
												<ArrowRightIcon data-icon="inline-end" />
											</>
										)}
									</Button>
								</div>
							) : (
								<LobbyCountdownFooter
									countdownSeconds={countdownSeconds}
									isMyReady={isMyReady}
									isUpdating={readinessMutation.isPending}
									onToggleReady={() => handleToggleMyReady(lobby)}
								/>
							)}
						</>
					)}
				</section>

				<PeerInterviewHistorySheet
					open={historyOpen}
					onOpenChange={setHistoryOpen}
					enrollmentId={enrollmentId}
					currentUserId={currentUserId}
					topicNameById={topicNameById}
				/>

				<PrivatePracticeDialog
					open={privateDialogOpen}
					onOpenChange={setPrivateDialogOpen}
					enrollmentId={enrollmentId}
					topics={privateTopics}
					defaultTopicId={lobby.topicSkillNodeId}
					batchLabel={batchName}
					onEnterMatchedRoom={(roomId) => enterRoomAndNavigate(roomId)}
				/>
			</div>
		);
	}

	// View A: Scheduled Peer Interview Rooms (Screen 01)
	const activeSessionRoom = roomsData?.activeSessionRoomId
		? (rooms.find((r) => r.id === roomsData.activeSessionRoomId) ?? null)
		: null;

	return (
		<div className="flex flex-col gap-7">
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
					<Button
						size="sm"
						onClick={() => {
							setLateArrivalNotice(null);
							setPrivateDialogOpen(true);
						}}
					>
						Private practice
					</Button>
				</div>
			) : null}

			{roomsData?.activeSessionRoomId ? (
				<div className="flex flex-wrap items-center justify-between gap-3 border border-primary/25 bg-secondary px-4 py-3">
					<div className="flex items-center gap-2.5 text-sm">
						<span
							className="size-2 rounded-full bg-success"
							aria-hidden="true"
						/>
						<span className="font-medium text-foreground">
							Active session ready
							{activeSessionRoom
								? `: ${activeSessionRoom.roomLabel} · ${activeSessionRoom.topicName}`
								: ""}
						</span>
					</div>
					<Button
						size="sm"
						disabled={enterRoomMutation.isPending}
						onClick={() =>
							enterRoomAndNavigate(roomsData.activeSessionRoomId as string)
						}
					>
						{enterRoomMutation.isPending ? "Joining…" : "Rejoin live session"}
						<ArrowRightIcon data-icon="inline-end" />
					</Button>
				</div>
			) : null}

			{roomsData && roomsData.makeupOffers.length > 0 ? (
				<div
					role="status"
					className="flex flex-col gap-2 border border-primary/25 bg-surface px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between"
				>
					<div>
						<p className="font-semibold text-primary">
							Make-up turn available ({roomsData.makeupOffers.length})
						</p>
						<p className="mt-0.5 text-muted-foreground">
							{roomsData.makeupOffers[0]?.reason}
						</p>
					</div>
					<Button
						type="button"
						variant="outline"
						size="sm"
						onClick={() => setPrivateDialogOpen(true)}
					>
						Book private make-up
					</Button>
				</div>
			) : null}

			<section aria-label="Scheduled rooms" className="flex flex-col gap-4">
				<div className="flex flex-wrap items-baseline justify-between gap-2">
					<h2 className="text-lg font-bold tracking-tight text-foreground">
						Scheduled rooms
					</h2>
					<p className="text-sm text-muted-foreground">
						{batchName ? `${batchName} · Dhaka time` : "Dhaka time"}
					</p>
				</div>

				{rooms.length === 0 ? (
					<div className="flex flex-col items-start gap-4 border border-dashed bg-card p-6 sm:flex-row sm:items-center sm:justify-between">
						<div className="flex flex-col gap-1">
							<p className="text-sm font-semibold text-foreground">
								No open scheduled rooms right now
							</p>
							<p className="text-xs text-muted-foreground">
								Request a private 1-on-1 match with a compatible learner from
								your track while new scheduled slots open.
							</p>
						</div>
						<Button
							type="button"
							size="lg"
							onClick={() => setPrivateDialogOpen(true)}
						>
							Try private 1-on-1 practice
							<ArrowRightIcon data-icon="inline-end" />
						</Button>
					</div>
				) : (
					<div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
						{rooms.map((room) => {
							const statusLabel = room.isJoinedByMe
								? room.status === "in_progress"
									? "In progress"
									: "Joined"
								: room.isFull
									? "Full"
									: "Open";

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
													room.isJoinedByMe
														? "text-primary"
														: room.isFull
															? "text-muted-foreground"
															: "text-foreground",
												)}
											>
												<span
													aria-hidden="true"
													className={cn(
														"size-2 rounded-full",
														room.isJoinedByMe
															? "bg-primary"
															: room.isFull
																? "bg-muted-foreground/45"
																: "bg-success",
													)}
												/>
												{statusLabel}
											</span>
										</div>

										<p className="text-xs font-medium text-foreground">
											{room.topicName}
										</p>

										<div className="flex items-center gap-2 text-sm text-muted-foreground">
											<ClockIcon
												className="size-4 shrink-0"
												aria-hidden="true"
											/>
											<span>
												{formatDhakaDateTimeLabel(room.scheduledStartAt)}
											</span>
										</div>

										<div className="flex items-center gap-3 pt-1">
											<RoomSeatStack
												memberCount={room.memberCount}
												capacity={room.capacity}
											/>
											<span className="text-sm text-muted-foreground tabular-nums">
												{room.memberCount}/{room.capacity} members
											</span>
										</div>
									</div>

									{room.isJoinedByMe ? (
										<Button
											type="button"
											size="xl"
											className="w-full"
											disabled={enterRoomMutation.isPending}
											onClick={() => handleRoomAction(room)}
										>
											{room.status === "in_progress"
												? "Rejoin live room"
												: "Return to lobby"}
											<ArrowRightIcon data-icon="inline-end" />
										</Button>
									) : room.isFull ? (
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
				)}
			</section>

			<Dialog
				open={Boolean(confirmRoom)}
				onOpenChange={(next) => {
					if (!next) {
						setConfirmRoom(null);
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
									{confirmRoom.memberCount + 1} of {confirmRoom.capacity}. A
									seat does not mark you ready until you confirm in the lobby.
								</DialogDescription>
							</DialogHeader>

							<div className="grid gap-2 border bg-surface p-3.5 text-xs">
								<div className="flex justify-between gap-2">
									<span className="text-muted-foreground">Topic</span>
									<span className="font-medium text-foreground">
										{confirmRoom.topicName}
									</span>
								</div>
								<div className="flex justify-between gap-2">
									<span className="text-muted-foreground">Time</span>
									<span className="font-medium text-foreground">
										{formatDhakaDateTimeLabel(confirmRoom.scheduledStartAt)}{" "}
										Dhaka time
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
										setConfirmRoom(null);
										setConsentChecked(false);
										setPrivateDialogOpen(true);
									}}
								>
									Decline · Use private practice
								</Button>
								<Button
									type="button"
									disabled={!consentChecked || joinRoomMutation.isPending}
									onClick={handleConfirmJoinRoom}
								>
									{joinRoomMutation.isPending ? (
										<>
											<Loader2Icon
												className="size-4 animate-spin"
												data-icon="inline-start"
												aria-hidden="true"
											/>
											Joining…
										</>
									) : (
										<>
											Confirm &amp; enter room
											<ArrowRightIcon data-icon="inline-end" />
										</>
									)}
								</Button>
							</DialogFooter>
						</>
					) : null}
				</DialogContent>
			</Dialog>

			<PeerInterviewHistorySheet
				open={historyOpen}
				onOpenChange={setHistoryOpen}
				enrollmentId={enrollmentId}
				currentUserId={currentUserId}
				topicNameById={topicNameById}
			/>

			<PrivatePracticeDialog
				open={privateDialogOpen}
				onOpenChange={setPrivateDialogOpen}
				enrollmentId={enrollmentId}
				topics={privateTopics}
				batchLabel={batchName}
				onEnterMatchedRoom={(roomId) => enterRoomAndNavigate(roomId)}
			/>
		</div>
	);
}

function LobbyCountdownFooter({
	countdownSeconds,
	isMyReady,
	isUpdating,
	onToggleReady,
}: {
	countdownSeconds: number;
	isMyReady: boolean;
	isUpdating: boolean;
	onToggleReady: () => void;
}) {
	return (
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
						If someone is absent, we&apos;ll update the turns before you join.
					</p>
				</div>
			</div>

			<div className="flex flex-wrap items-center gap-3">
				{isMyReady ? (
					<>
						<span className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground">
							<CheckIcon className="size-4 text-success" aria-hidden="true" />
							You&apos;re ready
						</span>
						<Button
							type="button"
							variant="outline"
							size="lg"
							disabled={isUpdating}
							onClick={onToggleReady}
							className="bg-background"
						>
							Undo ready
						</Button>
					</>
				) : (
					<Button
						type="button"
						size="lg"
						disabled={isUpdating}
						onClick={onToggleReady}
					>
						Mark ready
					</Button>
				)}
			</div>
		</div>
	);
}
