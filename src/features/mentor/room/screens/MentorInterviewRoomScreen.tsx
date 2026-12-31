"use client";

import {
	AlertTriangleIcon,
	ArrowLeftIcon,
	ArrowRightIcon,
	BookOpenIcon,
	ClockIcon,
	FlagIcon,
	InfoIcon,
	Loader2Icon,
	LockIcon,
	MicIcon,
	MicOffIcon,
	PhoneOffIcon,
	RefreshCwIcon,
	SettingsIcon,
	ShieldCheckIcon,
	SparklesIcon,
	VideoIcon,
	VideoOffIcon,
	WifiOffIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import type { LiveKitJoinInfo } from "@/api/contracts/learner/interview";
import type {
	MentorGuideQuestion,
	MentorIssueCategory,
	ProInterviewTimerState,
} from "@/api/contracts/mentor";
import { getErrorMessage } from "@/api/errors";
import AppLink from "@/components/shared/AppLink";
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
import { Textarea } from "@/components/ui/textarea";
import { MENTOR_ROUTES } from "@/config/routes";
import { useSession } from "@/features/auth/hooks/use-session";
import {
	LiveRemoteAudio,
	LiveVideoElement,
} from "@/features/learner/interviews/components/LiveMediaTrack";
import ParticipantAvatar from "@/features/learner/interviews/components/ParticipantAvatar";
import { formatClockMmSs } from "@/features/learner/interviews/lib/eligibility";
import { useLiveKitSession } from "@/features/learner/interviews/lib/livekit-room";
import { formatDhakaTimeShort } from "@/lib/dhaka-date";
import { cn } from "@/lib/utils";
import { getInitialsFromName } from "../../lib/schedule-utils";
import ScoringGuideSheet from "../../shared/components/ScoringGuideSheet";
import {
	useCompleteMentorRoom,
	useGenerateMentorRoomQuestions,
	useJoinMentorRoom,
	useMentorInterviewDetail,
	useMentorRoomGuide,
	useMentorRoomState,
	useNextMentorRoomQuestion,
	useReportMentorRoomIssue,
} from "../../shared/hooks/use-mentor-queries";
import { useProInterviewRoomSocket } from "../lib/mentor-room-socket";

interface MentorInterviewRoomScreenProps {
	interviewId: string;
}

export default function MentorInterviewRoomScreen({
	interviewId,
}: MentorInterviewRoomScreenProps) {
	const router = useRouter();
	const { user } = useSession();

	const roomStateQuery = useMentorRoomState(interviewId);
	const detailQuery = useMentorInterviewDetail(interviewId);
	const guideQuery = useMentorRoomGuide(
		interviewId,
		Boolean(roomStateQuery.data),
	);

	const joinMutation = useJoinMentorRoom();
	const nextQuestionMutation = useNextMentorRoomQuestion();
	const generateQuestionsMutation = useGenerateMentorRoomQuestions();
	const completeRoomMutation = useCompleteMentorRoom();
	const reportIssueMutation = useReportMentorRoomIssue();

	const [livekitJoinInfo, setLivekitJoinInfo] =
		useState<LiveKitJoinInfo | null>(null);
	const [joinError, setJoinError] = useState<string | null>(null);
	const [liveTimer, setLiveTimer] = useState<ProInterviewTimerState | null>(
		null,
	);
	const [clockOffsetMs, setClockOffsetMs] = useState(0);
	const [candidateJoined, setCandidateJoined] = useState(false);
	const [sessionCompleted, setSessionCompleted] = useState(false);
	const [activeQuestionOverride, setActiveQuestionOverride] = useState<{
		index: number;
		question: MentorGuideQuestion | null;
	} | null>(null);
	const [nowMs, setNowMs] = useState<number | null>(null);

	const [settingsOpen, setSettingsOpen] = useState(false);
	const [reportOpen, setReportOpen] = useState(false);
	const [endDialogOpen, setEndDialogOpen] = useState(false);
	const [guideSheetOpen, setGuideSheetOpen] = useState(false);

	const [issueCategory, setIssueCategory] =
		useState<MentorIssueCategory>("technical");
	const [issueDescription, setIssueDescription] = useState("");
	const [requestRedo, setRequestRedo] = useState(true);

	const joinedRef = useRef(false);

	const applyTimerSnapshot = useCallback((timer: ProInterviewTimerState) => {
		setLiveTimer(timer);
		const serverMs = new Date(timer.serverTime).getTime();
		if (!Number.isNaN(serverMs)) {
			setClockOffsetMs(serverMs - Date.now());
		}
	}, []);

	// Sync initial state from HTTP query
	useEffect(() => {
		const data = roomStateQuery.data;
		if (!data) return;
		applyTimerSnapshot(data.timer);
		setCandidateJoined(data.participants.candidateJoined);
		if (data.status === "completed") {
			setSessionCompleted(true);
		}
	}, [applyTimerSnapshot, roomStateQuery.data]);

	// Request authoritative LiveKit join token once room is joinable
	const joinMutateAsync = joinMutation.mutateAsync;
	useEffect(() => {
		const state = roomStateQuery.data;
		if (!state || joinedRef.current || sessionCompleted) return;
		if (state.status !== "scheduled" && state.status !== "in_progress") return;
		joinedRef.current = true;

		void joinMutateAsync(interviewId)
			.then((res) => {
				setLivekitJoinInfo(res.livekit);
				setJoinError(null);
				applyTimerSnapshot(res.timer);
				setCandidateJoined(Boolean(res.interview.candidateJoinedAt));
			})
			.catch((err: unknown) => {
				setJoinError(getErrorMessage(err));
			});
	}, [
		applyTimerSnapshot,
		interviewId,
		joinMutateAsync,
		roomStateQuery.data,
		sessionCompleted,
	]);

	// Live 1-second local clock for smooth countdown anchored to server `endsAt`
	useEffect(() => {
		setNowMs(Date.now());
		const interval = window.setInterval(() => setNowMs(Date.now()), 1000);
		return () => window.clearInterval(interval);
	}, []);

	const livekit = useLiveKitSession({
		joinInfo: sessionCompleted ? null : livekitJoinInfo,
		serverCanPublishAudio: !sessionCompleted,
	});

	const { connectionState: socketState } = useProInterviewRoomSocket({
		interviewId,
		enabled: Boolean(roomStateQuery.data) && !sessionCompleted,
		onStateUpdate: (payload) => {
			applyTimerSnapshot(payload.timer);
			setCandidateJoined(payload.candidateJoined);
			if (payload.status === "completed") {
				setSessionCompleted(true);
			}
		},
		onPrivateGuide: (payload) => {
			setActiveQuestionOverride({
				index: payload.currentQuestionIndex,
				question: payload.currentQuestion,
			});
		},
		onSessionEnded: () => {
			setSessionCompleted(true);
			toast.info("Interview session ended. Opening Mentor Scorecard.");
		},
		onError: (payload) => {
			toast.error(payload.message);
		},
	});

	const remainingSeconds = useMemo(() => {
		if (!liveTimer) return 600;
		if (!liveTimer.isTimerRunning || !liveTimer.endsAt || nowMs === null) {
			return liveTimer.remainingSeconds;
		}
		const endsMs = new Date(liveTimer.endsAt).getTime();
		if (Number.isNaN(endsMs)) return liveTimer.remainingSeconds;
		const adjustedNow = nowMs + clockOffsetMs;
		return Math.max(
			0,
			Math.min(
				liveTimer.maxDurationSeconds,
				Math.round((endsMs - adjustedNow) / 1000),
			),
		);
	}, [clockOffsetMs, liveTimer, nowMs]);

	const handleCompleteInterview = async () => {
		setEndDialogOpen(false);
		try {
			await completeRoomMutation.mutateAsync({ interviewId });
			await livekit.disconnect();
			setSessionCompleted(true);
			toast.success("Interview completed. Opening Mentor Scorecard.");
			router.push(MENTOR_ROUTES.scorecard(interviewId));
		} catch (error) {
			toast.error(getErrorMessage(error));
		}
	};

	const handleNextQuestion = async () => {
		try {
			const res = await nextQuestionMutation.mutateAsync(interviewId);
			setActiveQuestionOverride({
				index: res.currentQuestionIndex,
				question: res.mentorQuestion,
			});
		} catch (error) {
			toast.error(getErrorMessage(error));
		}
	};

	const handleRegenerateQuestions = async () => {
		try {
			const res = await generateQuestionsMutation.mutateAsync({
				interviewId,
				regenerate: true,
			});
			setActiveQuestionOverride({
				index: res.currentQuestionIndex,
				question: res.currentQuestion,
			});
			toast.success("Generated fresh role-specific interview questions.");
		} catch (error) {
			toast.error(getErrorMessage(error));
		}
	};

	const handleSubmitIssue = async (e: React.FormEvent) => {
		e.preventDefault();
		if (issueDescription.trim().length < 5) {
			toast.error("Please describe the issue (at least 5 characters).");
			return;
		}
		try {
			await reportIssueMutation.mutateAsync({
				interviewId,
				category: issueCategory,
				description: issueDescription.trim(),
				requestRedo,
			});
			setIssueDescription("");
			setReportOpen(false);
			toast.success(
				"Issue report submitted for Platform Admin review. Technical failures qualify for a redo without candidate penalty.",
			);
		} catch (error) {
			toast.error(getErrorMessage(error));
		}
	};

	if (roomStateQuery.isPending || detailQuery.isPending) {
		return (
			<LoadingState
				label="Opening professional interview room"
				className="min-h-svh"
			/>
		);
	}

	if (roomStateQuery.isError || detailQuery.isError || !detailQuery.data) {
		return (
			<div className="mx-auto flex min-h-svh max-w-xl flex-col justify-center gap-4 px-6">
				<ErrorState
					description={getErrorMessage(
						roomStateQuery.error ?? detailQuery.error,
					)}
					onRetry={() => {
						void roomStateQuery.refetch();
						void detailQuery.refetch();
					}}
				/>
				<Button asChild variant="outline" className="w-fit">
					<AppLink href={MENTOR_ROUTES.home}>
						<ArrowLeftIcon className="mr-1.5 size-4" aria-hidden="true" />
						Back to My Interviews
					</AppLink>
				</Button>
			</div>
		);
	}

	const detail = detailQuery.data;
	const roomState = roomStateQuery.data;
	const candidateName = detail.candidate?.fullName ?? "Assigned Candidate";
	const candidateUserId = detail.candidate?.userId ?? "";
	const candidateMedia = candidateUserId
		? livekit.remoteMediaByIdentity[candidateUserId]
		: Object.values(livekit.remoteMediaByIdentity)[0];

	const remoteAudioTracks = Object.values(livekit.remoteMediaByIdentity)
		.map((r) => r.audioTrack)
		.filter((t): t is NonNullable<typeof t> => Boolean(t));

	const guide = guideQuery.data;
	const currentQuestionIndex =
		activeQuestionOverride?.index ?? guide?.currentQuestionIndex ?? 0;
	const activeQuestion =
		activeQuestionOverride?.question ?? guide?.currentQuestion ?? null;
	const totalQuestions = guide?.totalQuestions ?? 0;
	const isLowTime = remainingSeconds <= 60;
	const mentorName = user?.fullName ?? "Mentor";

	return (
		<div className="flex min-h-svh flex-col bg-background">
			{remoteAudioTracks.map((track) => (
				<LiveRemoteAudio key={track.sid ?? track.mediaStreamID} track={track} />
			))}

			{/* Top Header Bar */}
			<header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b bg-background px-4 sm:px-6">
				<div className="flex min-w-0 items-center gap-3">
					<BrandLogo decorative className="h-6 shrink-0" />
					<span
						className="hidden h-5 w-px bg-border sm:inline-block"
						aria-hidden="true"
					/>
					<h1 className="truncate text-sm font-bold tracking-tight text-foreground sm:text-base">
						{detail.interview.careerTrack.name}
					</h1>
					<Badge
						variant="secondary"
						className="shrink-0 bg-secondary px-2.5 py-0.5 text-xs font-semibold text-primary"
					>
						Mentor
					</Badge>
				</div>

				<div className="flex shrink-0 items-center gap-3 text-xs sm:gap-5 sm:text-sm">
					<span className="hidden items-center gap-1.5 text-muted-foreground md:inline-flex">
						<LockIcon
							className="size-3.5 text-foreground/75"
							aria-hidden="true"
						/>
						<span>Private interview</span>
					</span>
					<span
						role="status"
						aria-live="off"
						className={cn(
							"inline-flex items-center gap-1.5 font-semibold tabular-nums",
							isLowTime ? "text-destructive" : "text-foreground",
						)}
					>
						<ClockIcon
							className={cn(
								"size-4",
								isLowTime ? "text-destructive" : "text-primary",
							)}
							aria-hidden="true"
						/>
						{formatClockMmSs(remainingSeconds)} left
					</span>
					<ModeToggle className="size-8" />
				</div>
			</header>

			{/* Main 2-Column Stage */}
			<main id="main" className="flex min-h-0 flex-1 flex-col lg:flex-row">
				{/* Left: 1-on-1 LiveKit Video Stage */}
				<div className="flex min-w-0 flex-1 flex-col gap-3 bg-surface/50 p-3 sm:p-5">
					{/* Live Status & Error Notices */}
					{socketState === "reconnecting" || socketState === "disconnected" ? (
						<div
							role="status"
							className="flex items-center gap-2 border border-warning/35 bg-warning/10 px-3.5 py-2 text-xs text-warning"
						>
							<WifiOffIcon className="size-4 shrink-0" aria-hidden="true" />
							<span>
								Realtime connection interrupted — reconnecting automatically.
								Server timer continues from session start.
							</span>
						</div>
					) : null}

					{joinError || livekit.mediaError ? (
						<div
							role="alert"
							className="flex flex-wrap items-center justify-between gap-2 border border-destructive/30 bg-destructive/10 px-3.5 py-2 text-xs text-destructive"
						>
							<span className="flex items-center gap-2">
								<AlertTriangleIcon
									className="size-4 shrink-0"
									aria-hidden="true"
								/>
								{joinError ?? livekit.mediaError}
							</span>
							{joinError ? (
								<Button
									type="button"
									size="sm"
									variant="outline"
									onClick={() => {
										joinedRef.current = false;
										setJoinError(null);
										void roomStateQuery.refetch();
									}}
									className="h-7 text-xs"
								>
									Retry join
								</Button>
							) : null}
						</div>
					) : livekit.mode === "sandbox" ? (
						<div
							role="status"
							className="flex items-center gap-2 border bg-card px-3.5 py-2 text-xs text-muted-foreground"
						>
							<InfoIcon
								className="size-4 shrink-0 text-primary"
								aria-hidden="true"
							/>
							<span>
								Video sandbox mode active (configure{" "}
								<code className="font-mono">VIDEO_PROVIDER=livekit</code> on the
								backend for live remote media).
							</span>
						</div>
					) : null}

					{roomState && !roomState.eligibleToJoin && !sessionCompleted ? (
						<div
							role="status"
							className="flex items-center gap-2 border border-primary/20 bg-surface-strong px-3.5 py-2 text-xs text-primary"
						>
							<ClockIcon className="size-4 shrink-0" aria-hidden="true" />
							<span>
								Scheduled join window opens at{" "}
								{formatDhakaTimeShort(roomState.joinWindowOpensAt)}{" "}
								(Asia/Dhaka).
							</span>
						</div>
					) : null}

					{sessionCompleted ? (
						<div
							role="status"
							className="flex flex-wrap items-center justify-between gap-3 border border-success/30 bg-success/10 px-4 py-3 text-xs text-success"
						>
							<span>
								This interview is completed. Proceed to the Mentor Scorecard to
								submit your evaluation.
							</span>
							<Button asChild size="sm">
								<AppLink href={MENTOR_ROUTES.scorecard(interviewId)}>
									Open Mentor Scorecard
									<ArrowRightIcon
										className="ml-1.5 size-3.5"
										aria-hidden="true"
									/>
								</AppLink>
							</Button>
						</div>
					) : null}

					<div className="relative flex min-h-80 flex-1 flex-col items-center justify-center overflow-hidden border bg-surface-strong sm:min-h-[440px]">
						{candidateMedia?.isVideoEnabled && candidateMedia.videoTrack ? (
							<LiveVideoElement track={candidateMedia.videoTrack} />
						) : (
							<div className="relative flex flex-col items-center justify-center gap-3 px-6 text-center">
								<ParticipantAvatar
									name={candidateName}
									initials={getInitialsFromName(candidateName)}
									size="xl"
									className="ring-4 ring-primary/20"
								/>
								<div>
									<p className="text-base font-semibold text-foreground">
										{candidateName}
									</p>
									<p className="mt-0.5 text-xs text-muted-foreground">
										{candidateMedia
											? "Candidate camera off"
											: candidateJoined
												? "Candidate connected · Waiting for video"
												: "Waiting for candidate to join the 1-on-1 room"}
									</p>
								</div>
							</div>
						)}

						{/* Candidate Nameplate */}
						<div className="absolute bottom-3 left-3 inline-flex items-center gap-2 bg-black/70 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-xs">
							{candidateMedia && !candidateMedia.isAudioMuted ? (
								<MicIcon
									className="size-3.5 text-emerald-300"
									aria-hidden="true"
								/>
							) : (
								<MicOffIcon
									className="size-3.5 text-white/75"
									aria-hidden="true"
								/>
							)}
							<span>{candidateName} · Candidate</span>
						</div>

						{/* Mentor PiP Self-View Tile */}
						<div className="absolute right-3 bottom-3 flex aspect-4/3 w-36 flex-col items-center justify-center overflow-hidden border-2 border-background bg-card shadow-lg sm:w-52">
							{livekit.localVideoTrack || livekit.localSandboxStream ? (
								<LiveVideoElement
									track={livekit.localVideoTrack}
									mediaStream={livekit.localSandboxStream}
									muted
									mirror
								/>
							) : (
								<div className="flex size-full flex-col items-center justify-center gap-1.5 bg-muted p-3 text-center">
									<ParticipantAvatar name={mentorName} size="sm" />
									<span className="text-[11px] text-muted-foreground">
										Camera off
									</span>
								</div>
							)}
							<div className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 bg-black/70 px-2 py-0.5 text-[11px] font-medium text-white">
								{livekit.micEnabled ? (
									<MicIcon
										className="size-3 text-emerald-300"
										aria-hidden="true"
									/>
								) : (
									<MicOffIcon
										className="size-3 text-white/75"
										aria-hidden="true"
									/>
								)}
								<span>You · Mentor</span>
							</div>
						</div>
					</div>
				</div>

				{/* Right: Mentor-Only AI Interview Guide */}
				<aside
					aria-label="Mentor interview guide"
					className="flex w-full shrink-0 flex-col border-t bg-background lg:w-[360px] lg:border-t-0 lg:border-l xl:w-[400px]"
				>
					<div className="flex items-center justify-between gap-2 border-b px-5 py-4">
						<div className="flex items-center gap-2">
							<SparklesIcon
								className="size-4 text-primary"
								aria-hidden="true"
							/>
							<h2 className="text-base font-bold tracking-tight text-foreground">
								Interview guide
							</h2>
						</div>
						<div className="flex items-center gap-2">
							<Button
								type="button"
								variant="ghost"
								size="icon-sm"
								disabled={
									generateQuestionsMutation.isPending || sessionCompleted
								}
								onClick={() => void handleRegenerateQuestions()}
								aria-label="Regenerate AI questions"
								title="Regenerate role-specific questions"
								className="size-7 text-muted-foreground hover:text-primary"
							>
								<RefreshCwIcon
									className={cn(
										"size-3.5",
										generateQuestionsMutation.isPending && "animate-spin",
									)}
									aria-hidden="true"
								/>
							</Button>
							<span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
								<LockIcon className="size-3.5" aria-hidden="true" />
								Only you
							</span>
						</div>
					</div>

					<ScrollArea className="min-h-0 flex-1">
						<div className="flex flex-col gap-4 p-5">
							{guideQuery.isPending ? (
								<LoadingState label="Preparing mentor interview guide" />
							) : guideQuery.isError ? (
								<ErrorState
									description={getErrorMessage(guideQuery.error)}
									onRetry={() => void guideQuery.refetch()}
								/>
							) : activeQuestion ? (
								<>
									<div className="border border-primary/15 bg-secondary/75 p-4">
										<p className="font-mono text-[11px] font-semibold tracking-[0.1em] text-primary uppercase">
											Question {currentQuestionIndex + 1} of{" "}
											{Math.max(1, totalQuestions)}
											{guide?.topicFocus ? ` · ${guide.topicFocus}` : ""}
										</p>
										<p className="mt-2 text-sm font-medium leading-relaxed text-foreground">
											{activeQuestion.question}
										</p>
									</div>

									<Accordion
										type="multiple"
										defaultValue={["reference"]}
										className="flex flex-col gap-2.5"
									>
										<AccordionItem
											value="reference"
											className="border bg-card px-4"
										>
											<AccordionTrigger className="py-3 text-sm font-semibold hover:no-underline">
												Reference answer
											</AccordionTrigger>
											<AccordionContent className="pb-3.5 text-sm leading-relaxed text-muted-foreground">
												{activeQuestion.referenceAnswer}
												{activeQuestion.requiredElements.length > 0 ? (
													<div className="mt-3">
														<p className="text-xs font-semibold text-foreground">
															Key concepts to look for
														</p>
														<ul className="mt-1 list-disc space-y-1 pl-4 text-xs">
															{activeQuestion.requiredElements.map((el) => (
																<li key={el}>{el}</li>
															))}
														</ul>
													</div>
												) : null}
											</AccordionContent>
										</AccordionItem>

										<AccordionItem
											value="followups"
											className="border bg-card px-4"
										>
											<AccordionTrigger className="py-3 text-sm font-semibold hover:no-underline">
												Follow-up questions
											</AccordionTrigger>
											<AccordionContent className="pb-3.5">
												{activeQuestion.followUps.length === 0 ? (
													<p className="text-xs text-muted-foreground">
														No follow-up prompts listed for this question.
													</p>
												) : (
													<ul className="list-disc space-y-2 pl-4 text-sm text-muted-foreground">
														{activeQuestion.followUps.map((q) => (
															<li key={q}>{q}</li>
														))}
													</ul>
												)}
											</AccordionContent>
										</AccordionItem>

										<AccordionItem
											value="rubric"
											className="border bg-card px-4"
										>
											<AccordionTrigger className="py-3 text-sm font-semibold hover:no-underline">
												Scoring guide
											</AccordionTrigger>
											<AccordionContent className="pb-3.5">
												<div className="flex flex-col gap-2.5 text-xs text-muted-foreground">
													{guide?.scoringInstructions ? (
														<p className="leading-relaxed">
															{guide.scoringInstructions}
														</p>
													) : null}
													{activeQuestion.commonMisconceptions.length > 0 ? (
														<div className="border bg-surface p-2.5">
															<p className="font-semibold text-foreground">
																Common misconceptions
															</p>
															<ul className="mt-1 list-disc space-y-1 pl-4">
																{activeQuestion.commonMisconceptions.map(
																	(m) => (
																		<li key={m}>{m}</li>
																	),
																)}
															</ul>
														</div>
													) : null}
													<Button
														type="button"
														variant="outline"
														size="sm"
														onClick={() => setGuideSheetOpen(true)}
														className="mt-1 w-full gap-1.5 text-xs"
													>
														<BookOpenIcon
															className="size-3.5"
															aria-hidden="true"
														/>
														Open approved Scoring Guide
													</Button>
												</div>
											</AccordionContent>
										</AccordionItem>
									</Accordion>
								</>
							) : (
								<div className="flex flex-col items-center gap-3 border bg-surface p-6 text-center text-xs text-muted-foreground">
									<p>No question bank generated for this interview yet.</p>
									<Button
										type="button"
										size="sm"
										disabled={generateQuestionsMutation.isPending}
										onClick={() => void handleRegenerateQuestions()}
									>
										Generate interview guide
									</Button>
								</div>
							)}
						</div>
					</ScrollArea>

					{/* Next Question Footer */}
					<div className="flex flex-col gap-2 border-t p-5">
						<Button
							type="button"
							size="lg"
							disabled={
								sessionCompleted ||
								nextQuestionMutation.isPending ||
								totalQuestions === 0
							}
							onClick={() => void handleNextQuestion()}
							className="h-11 w-full gap-2 text-sm font-semibold"
						>
							{nextQuestionMutation.isPending ? (
								<Loader2Icon
									className="size-4 animate-spin"
									aria-hidden="true"
								/>
							) : null}
							Next question
							<ArrowRightIcon className="size-4" aria-hidden="true" />
						</Button>
					</div>
				</aside>
			</main>

			{/* Bottom Control Bar */}
			<footer className="sticky bottom-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-t bg-background px-4 sm:px-6">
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
						variant={livekit.micEnabled ? "secondary" : "outline"}
						size="lg"
						disabled={
							!livekit.canPublishAudio ||
							livekit.isTogglingMic ||
							sessionCompleted
						}
						onClick={() => void livekit.toggleMic()}
						aria-label={
							livekit.micEnabled ? "Mute microphone" : "Unmute microphone"
						}
						title={livekit.micEnabled ? "Mute microphone" : "Unmute microphone"}
						className="h-10 w-12 px-0"
					>
						{livekit.micEnabled ? (
							<MicIcon className="size-4 text-primary" />
						) : (
							<MicOffIcon className="size-4 text-muted-foreground" />
						)}
					</Button>

					<Button
						type="button"
						variant={livekit.cameraEnabled ? "secondary" : "outline"}
						size="lg"
						disabled={
							!livekit.canPublishVideo ||
							livekit.isTogglingCamera ||
							sessionCompleted
						}
						onClick={() => void livekit.toggleCamera()}
						aria-label={
							livekit.cameraEnabled ? "Turn camera off" : "Turn camera on"
						}
						title={livekit.cameraEnabled ? "Turn camera off" : "Turn camera on"}
						className="h-10 w-12 px-0"
					>
						{livekit.cameraEnabled ? (
							<VideoIcon className="size-4 text-primary" />
						) : (
							<VideoOffIcon className="size-4 text-muted-foreground" />
						)}
					</Button>

					<Button
						type="button"
						variant="outline"
						size="lg"
						onClick={() => {
							void livekit.refreshDevices();
							setSettingsOpen(true);
						}}
						aria-label="Audio and video settings"
						title="Device settings"
						className="h-10 w-12 px-0"
					>
						<SettingsIcon className="size-4" />
					</Button>

					<Button
						type="button"
						size="lg"
						disabled={completeRoomMutation.isPending}
						onClick={() =>
							sessionCompleted
								? router.push(MENTOR_ROUTES.scorecard(interviewId))
								: setEndDialogOpen(true)
						}
						className="h-10 gap-2 bg-destructive px-5 text-sm font-semibold text-destructive-foreground hover:bg-destructive/90"
					>
						<PhoneOffIcon className="size-4" aria-hidden="true" />
						{sessionCompleted ? "Open scorecard" : "End interview"}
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

			{/* Device Settings Dialog */}
			<Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
				<DialogContent className="sm:max-w-md">
					<DialogHeader>
						<DialogTitle>Session &amp; device settings</DialogTitle>
						<DialogDescription>
							Select your microphone and camera inputs. Microphone and camera
							are never auto-enabled when entering a live room.
						</DialogDescription>
					</DialogHeader>
					<div className="flex flex-col gap-4 py-1">
						<div className="flex flex-col gap-1.5">
							<Label htmlFor="mentor-live-mic">Microphone</Label>
							{livekit.audioDevices.length > 0 ? (
								<Select
									value={
										livekit.selectedAudioDeviceId ||
										livekit.audioDevices[0]?.deviceId
									}
									onValueChange={(id) => void livekit.switchAudioDevice(id)}
								>
									<SelectTrigger id="mentor-live-mic">
										<SelectValue placeholder="System default microphone" />
									</SelectTrigger>
									<SelectContent>
										{livekit.audioDevices.map((d) => (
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
							<Label htmlFor="mentor-live-cam">Camera</Label>
							{livekit.videoDevices.length > 0 ? (
								<Select
									value={
										livekit.selectedVideoDeviceId ||
										livekit.videoDevices[0]?.deviceId
									}
									onValueChange={(id) => void livekit.switchVideoDevice(id)}
								>
									<SelectTrigger id="mentor-live-cam">
										<SelectValue placeholder="System default camera" />
									</SelectTrigger>
									<SelectContent>
										{livekit.videoDevices.map((d) => (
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
							<span>
								Live 1-on-1 only · No observers and no audio/video recording
							</span>
						</div>
					</div>
					<DialogFooter>
						<Button type="button" onClick={() => setSettingsOpen(false)}>
							Done
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>

			{/* Report Issue Dialog */}
			<Dialog open={reportOpen} onOpenChange={setReportOpen}>
				<DialogContent className="sm:max-w-md">
					<DialogHeader>
						<DialogTitle>Report interview issue</DialogTitle>
						<DialogDescription>
							Technical failures qualify the candidate for an appropriate redo
							without penalty. Reports are routed to Platform Admin review.
						</DialogDescription>
					</DialogHeader>
					<form
						onSubmit={(e) => void handleSubmitIssue(e)}
						className="flex flex-col gap-4 py-1"
						noValidate
					>
						<div className="flex flex-col gap-1.5">
							<Label htmlFor="issue-category">Issue category</Label>
							<Select
								value={issueCategory}
								onValueChange={(val) =>
									setIssueCategory(val as MentorIssueCategory)
								}
							>
								<SelectTrigger id="issue-category">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="technical">
										Technical / audio-video failure
									</SelectItem>
									<SelectItem value="question">
										Question or scoring guide issue
									</SelectItem>
									<SelectItem value="conduct">
										Conduct or policy concern
									</SelectItem>
								</SelectContent>
							</Select>
						</div>

						<div className="flex flex-col gap-1.5">
							<Label htmlFor="issue-description">Details</Label>
							<Textarea
								id="issue-description"
								rows={3}
								value={issueDescription}
								onChange={(e) => setIssueDescription(e.target.value)}
								placeholder="Summarize what occurred and how much time remained..."
							/>
						</div>

						<label
							htmlFor="issue-redo"
							className="flex cursor-pointer items-center gap-2 text-xs text-foreground"
						>
							<Checkbox
								id="issue-redo"
								checked={requestRedo}
								onCheckedChange={(v) => setRequestRedo(Boolean(v))}
							/>
							Recommend a technical-failure redo for the candidate
						</label>

						<DialogFooter>
							<Button
								type="button"
								variant="outline"
								onClick={() => setReportOpen(false)}
							>
								Cancel
							</Button>
							<Button type="submit" disabled={reportIssueMutation.isPending}>
								{reportIssueMutation.isPending
									? "Submitting..."
									: "Submit report"}
							</Button>
						</DialogFooter>
					</form>
				</DialogContent>
			</Dialog>

			{/* End Interview Confirmation */}
			<AlertDialog open={endDialogOpen} onOpenChange={setEndDialogOpen}>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle className="flex items-center gap-2">
							<AlertTriangleIcon
								className="size-4 text-primary"
								aria-hidden="true"
							/>
							End interview and open scorecard?
						</AlertDialogTitle>
						<AlertDialogDescription>
							This closes the live 1-on-1 room with{" "}
							<strong className="font-medium text-foreground">
								{candidateName}
							</strong>
							, marks the interview completed, and opens the Mentor Scorecard.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>Continue session</AlertDialogCancel>
						<AlertDialogAction
							disabled={completeRoomMutation.isPending}
							onClick={() => void handleCompleteInterview()}
						>
							{completeRoomMutation.isPending
								? "Ending..."
								: "End & open scorecard"}
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>

			<ScoringGuideSheet
				interviewId={interviewId}
				open={guideSheetOpen}
				onOpenChange={setGuideSheetOpen}
			/>
		</div>
	);
}
