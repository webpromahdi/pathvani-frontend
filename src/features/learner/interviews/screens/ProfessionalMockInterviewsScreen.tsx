"use client";

import {
	ArrowRightIcon,
	BadgeCheckIcon,
	CalendarCheck2Icon,
	CalendarIcon,
	CheckCircle2Icon,
	CircleIcon,
	ClockIcon,
	Loader2Icon,
	LockIcon,
	ShieldCheckIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import type {
	AvailableMentorView,
	BackendMockInterview,
} from "@/api/contracts/learner/interview";
import { getErrorMessage } from "@/api/errors";
import AppLink from "@/components/shared/AppLink";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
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
import { Progress } from "@/components/ui/progress";
import { LEARNER_ROUTES } from "@/config/routes";
import {
	useReadinessSummary,
	useSkillMap,
} from "@/features/learner/scoring/hooks/use-scoring";
import { useLearnerJourney } from "@/features/learner/shared/hooks/use-learner-queries";
import { cn } from "@/lib/utils";
import { ProfessionalInterviewHistorySheet } from "../components/InterviewHistorySheet";
import ParticipantAvatar from "../components/ParticipantAvatar";
import {
	useBookProfessionalInterview,
	useCancelProfessionalBooking,
	useJoinProfessionalInterview,
	useProfessionalOverview,
} from "../hooks/use-interviews";
import {
	evaluateProfessionalEligibility,
	formatDhakaDateTimeLabel,
	formatDhakaWeekRangeLabel,
	formatNextMondayLabel,
} from "../lib/eligibility";
import { setRoomEntryHandoff } from "../lib/livekit-handoff";

/**
 * Live Backend-Integrated Professional Mock Interviews experience covering:
 * - 03: Locked (3-step readiness gate evaluated strictly on unrounded Pre-Mentor Score) & Permission-Lost state
 * - 04: Eligible Available Calibrated Mentors, Slot Booking Dialog, Booked State,
 *       Completed This Week (Dhaka Monday boundary), and Interview History Sheet.
 */
export default function ProfessionalMockInterviewsScreen() {
	const router = useRouter();
	const journey = useLearnerJourney();
	const enrollment = journey.data?.enrollment ?? null;
	const enrollmentId = enrollment?.id ?? journey.data?.enrollmentId ?? null;
	const hasEnrollment = Boolean(enrollmentId);

	const overviewQuery = useProfessionalOverview(enrollmentId, hasEnrollment);
	const readinessQuery = useReadinessSummary(enrollmentId, 5, hasEnrollment);
	const skillMapQuery = useSkillMap(enrollmentId, {}, hasEnrollment);

	const bookMutation = useBookProfessionalInterview();
	const cancelMutation = useCancelProfessionalBooking();
	const joinMutation = useJoinProfessionalInterview();

	const [historyOpen, setHistoryOpen] = useState(false);
	const [bookingMentor, setBookingMentor] =
		useState<AvailableMentorView | null>(null);
	const [selectedSlotId, setSelectedSlotId] = useState<string>("");

	const overview = overviewQuery.data ?? null;

	const mentorByUserId = useMemo(() => {
		const map: Record<string, AvailableMentorView> = {};
		for (const mentor of overview?.availableMentors ?? []) {
			map[mentor.userId] = mentor;
		}
		return map;
	}, [overview?.availableMentors]);

	const topicNameById = useMemo(() => {
		const map: Record<string, string> = {};
		for (const skill of skillMapQuery.data?.skills ?? []) {
			for (const ch of skill.chapters) {
				map[ch.chapterNodeId] = ch.name;
			}
		}
		return map;
	}, [skillMapQuery.data]);

	if (journey.isPending || (hasEnrollment && overviewQuery.isPending)) {
		return <LoadingState label="Loading Professional Mock Interviews" />;
	}

	if (journey.isError) {
		return <ErrorState onRetry={() => journey.refetch()} />;
	}

	if (!enrollment || !enrollmentId) {
		return (
			<div className="flex max-w-xl flex-col gap-5 py-4">
				<h1 className="text-page font-bold tracking-tight text-foreground">
					Professional Mock Interviews
				</h1>
				<p className="text-sm text-muted-foreground">
					Select a Career Track and complete your preparation milestones to
					unlock 1-on-1 interviews with verified industry mentors.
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

	if (overviewQuery.isError) {
		return (
			<ErrorState
				description={getErrorMessage(overviewQuery.error)}
				onRetry={() => overviewQuery.refetch()}
			/>
		);
	}

	if (!overview) return null;

	const preMentorMax = readinessQuery.data?.scores.preMentorMaxPoints ?? 60;
	const checkpointsPassed =
		readinessQuery.data?.mastery.requiredCheckpointsPassed ??
		overview.eligibility.checkpointsPassed;
	const checkpointsRequired =
		readinessQuery.data?.mastery.requiredCheckpointsTotal ??
		overview.eligibility.checkpointsRequired;

	const eligibility = evaluateProfessionalEligibility({
		preMentorScoreUnrounded: overview.eligibility.preMentorScoreUnrounded,
		preMentorMax,
		unlockThreshold: overview.eligibility.unlockThreshold,
		checkpointsPassed,
		checkpointsRequired,
		passActive: overview.eligibility.passActive,
		permissionLost: overview.eligibility.permissionLost,
		backendUnlocked: overview.eligibility.unlocked,
	});

	const { weeklyAllowance, availableMentors } = overview;
	const weekRangeLabel = formatDhakaWeekRangeLabel(
		weeklyAllowance.currentWeekStart,
		weeklyAllowance.currentWeekEnd,
	);
	const nextMondayLabel = formatNextMondayLabel(weeklyAllowance.nextMondayDate);
	const activeBookedMentor = weeklyAllowance.activeBookingThisWeek
		? (mentorByUserId[
				weeklyAllowance.activeBookingThisWeek.interviewerUserId
			] ?? null)
		: null;
	const completedMentorThisWeek = weeklyAllowance.completedBookingThisWeek
		? (mentorByUserId[
				weeklyAllowance.completedBookingThisWeek.interviewerUserId
			] ?? null)
		: null;
	const passQuotaExhausted =
		weeklyAllowance.completedInPassCount >=
		weeklyAllowance.maxProInterviewsTotal;

	const passLabel = overview.eligibility.passActive
		? "Active"
		: enrollment.status === "expired"
			? "Expired"
			: "Not active";

	const openBookingDialog = (mentor: AvailableMentorView) => {
		if (!eligibility.isUnlocked) return;
		if (!weeklyAllowance.canBookThisWeek) {
			toast.error(
				passQuotaExhausted
					? `You have used all ${weeklyAllowance.maxProInterviewsTotal} professional interviews in this 3-Month Pass.`
					: `Weekly limit reached. Next booking opens ${nextMondayLabel}.`,
			);
			return;
		}
		if (mentor.openSlots.length === 0) {
			toast.info("This mentor has no open slots remaining this week.");
			return;
		}
		setBookingMentor(mentor);
		setSelectedSlotId(mentor.openSlots[0]?.id ?? "");
	};

	const handleConfirmBooking = () => {
		if (!bookingMentor || !selectedSlotId || bookMutation.isPending) return;
		const slot = bookingMentor.openSlots.find((s) => s.id === selectedSlotId);
		bookMutation.mutate(
			{
				enrollmentId,
				input: {
					slotId: selectedSlotId,
					...(bookingMentor.focusCriteria.length > 0
						? { focusCriteria: bookingMentor.focusCriteria }
						: {}),
				},
			},
			{
				onSuccess: () => {
					setBookingMentor(null);
					toast.success(
						`Interview booked with ${bookingMentor.fullName}${slot ? ` for ${formatDhakaDateTimeLabel(slot.slotStartAt)} Dhaka time` : ""}.`,
					);
				},
				onError: (err) => {
					toast.error(getErrorMessage(err));
				},
			},
		);
	};

	const handleCancelBooking = (interviewId: string) => {
		if (cancelMutation.isPending) return;
		cancelMutation.mutate(
			{ enrollmentId, interviewId },
			{
				onSuccess: () => {
					toast.info("Booking cancelled. Your weekly slot is open again.");
				},
				onError: (err) => {
					toast.error(getErrorMessage(err));
				},
			},
		);
	};

	const handleJoinMentorSession = (booking: BackendMockInterview) => {
		if (joinMutation.isPending) return;
		joinMutation.mutate(
			{ enrollmentId, interviewId: booking.id },
			{
				onSuccess: (res) => {
					setRoomEntryHandoff(booking.id, {
						livekit: res.livekit,
						professionalInterview: res.interview,
					});
					router.push(
						`${LEARNER_ROUTES.interviewRoom(booking.id)}?type=professional`,
					);
				},
				onError: (err) => {
					toast.error(getErrorMessage(err));
				},
			},
		);
	};

	return (
		<div className="flex flex-col gap-7">
			{/* Page Header matching Screens 03 & 04 */}
			<div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
				<div className="flex flex-col gap-1.5">
					<h1 className="text-page font-bold tracking-tight text-foreground">
						Professional Mock Interviews
					</h1>
					{eligibility.isUnlocked ? (
						<p className="text-sm text-muted-foreground">
							Choose a mentor for this week&apos;s{" "}
							{weeklyAllowance.interviewDurationMinutes}-minute interview.
						</p>
					) : null}
				</div>

				<Button
					type="button"
					variant="ghost"
					size="sm"
					onClick={() => setHistoryOpen(true)}
					className="w-fit gap-1.5 text-sm font-medium text-primary hover:text-primary"
				>
					<CalendarCheck2Icon className="size-4" aria-hidden="true" />
					Interview history
				</Button>
			</div>

			{/* Screen 03: Locked or Permission-Lost Gate */}
			{!eligibility.isUnlocked ? (
				<section
					aria-label="Unlock professional interviews"
					className="mx-auto mt-2 w-full max-w-xl border bg-card p-6 sm:p-8"
				>
					<div className="flex items-start gap-4">
						<div className="flex size-12 shrink-0 items-center justify-center bg-secondary text-primary">
							<LockIcon className="size-5" aria-hidden="true" />
						</div>
						<div className="flex flex-col gap-1">
							<h2 className="text-xl font-bold tracking-tight text-foreground">
								{eligibility.isPermissionLost
									? "Professional interviews paused"
									: "Unlock professional interviews"}
							</h2>
							<p className="text-sm text-muted-foreground">
								{eligibility.isPermissionLost
									? `Restore your Pre-Mentor Score to ${overview.eligibility.unlockThreshold} to book a new mentor session. Your past results remain in Interview history.`
									: "Complete these three steps to book a session with a mentor."}
							</p>
						</div>
					</div>

					<div className="mt-7 flex flex-col gap-6">
						{/* Step 1: Pre-mentor score */}
						<div className="flex flex-col gap-2">
							<div className="flex items-center justify-between gap-3">
								<div className="flex items-center gap-3">
									{eligibility.scoreMet ? (
										<CheckCircle2Icon
											className="size-5 shrink-0 text-success"
											aria-hidden="true"
										/>
									) : (
										<CircleIcon
											className="size-5 shrink-0 text-muted-foreground/50"
											aria-hidden="true"
										/>
									)}
									<span className="text-sm font-semibold text-foreground">
										Pre-mentor score
									</span>
								</div>
								<span className="text-sm font-bold tabular-nums text-foreground">
									{eligibility.displayScore} / {preMentorMax}
								</span>
							</div>
							<div className="pl-8">
								<Progress
									value={eligibility.progressPercent}
									className="h-2 bg-secondary"
								/>
								<p className="mt-2 text-xs text-muted-foreground">
									{eligibility.scoreMet
										? `Threshold reached (${overview.eligibility.unlockThreshold} / ${preMentorMax}).`
										: `${eligibility.pointsNeeded} more ${eligibility.pointsNeeded === 1 ? "point" : "points"} to reach ${overview.eligibility.unlockThreshold}.`}
								</p>
							</div>
						</div>

						{/* Step 2: Required chapter checkpoints */}
						<div className="flex items-center justify-between gap-3">
							<div className="flex items-center gap-3">
								{eligibility.checkpointsMet ? (
									<CheckCircle2Icon
										className="size-5 shrink-0 text-success"
										aria-hidden="true"
									/>
								) : (
									<CircleIcon
										className="size-5 shrink-0 text-muted-foreground/50"
										aria-hidden="true"
									/>
								)}
								<span className="text-sm font-semibold text-foreground">
									Required chapter checkpoints
								</span>
							</div>
							<span className="text-sm font-semibold tabular-nums text-foreground">
								{checkpointsPassed} / {checkpointsRequired} passed
							</span>
						</div>

						{/* Step 3: 3-Month Pass */}
						<div className="flex items-center justify-between gap-3">
							<div className="flex items-center gap-3">
								{eligibility.passMet ? (
									<CheckCircle2Icon
										className="size-5 shrink-0 text-success"
										aria-hidden="true"
									/>
								) : (
									<CircleIcon
										className="size-5 shrink-0 text-muted-foreground/50"
										aria-hidden="true"
									/>
								)}
								<span className="text-sm font-semibold text-foreground">
									3-Month Pass
								</span>
							</div>
							<span
								className={cn(
									"text-sm font-semibold",
									eligibility.passMet
										? "text-success"
										: "text-muted-foreground",
								)}
							>
								{passLabel}
							</span>
						</div>
					</div>

					<Button asChild size="xl" className="mt-8 w-full">
						<AppLink
							href={
								eligibility.passMet
									? LEARNER_ROUTES.careerQuest
									: LEARNER_ROUTES.subscription
							}
						>
							{eligibility.passMet
								? "Continue preparation"
								: "Activate 3-Month Pass"}
							<ArrowRightIcon data-icon="inline-end" />
						</AppLink>
					</Button>
				</section>
			) : (
				/* Screen 04: Eligible Mentors + Booked / Completed Weekly States */
				<>
					{weeklyAllowance.activeBookingThisWeek ? (
						<section
							aria-label="Upcoming mentor interview"
							className="flex flex-col gap-4 border border-primary/25 bg-secondary/50 p-5 sm:flex-row sm:items-center sm:justify-between"
						>
							<div className="flex items-center gap-4">
								<ParticipantAvatar
									src={activeBookedMentor?.avatarUrl}
									name={activeBookedMentor?.fullName ?? "Verified Mentor"}
									size="md"
								/>
								<div className="flex flex-col gap-0.5">
									<div className="flex flex-wrap items-center gap-2">
										<Badge variant="default">Booked for this week</Badge>
										<span className="text-xs text-muted-foreground">
											{weeklyAllowance.interviewDurationMinutes}-minute 1-on-1 ·
											Not recorded
										</span>
									</div>
									<p className="text-base font-bold text-foreground">
										{activeBookedMentor?.fullName ?? "Verified Mentor"} ·{" "}
										{formatDhakaDateTimeLabel(
											weeklyAllowance.activeBookingThisWeek.scheduledStartAt,
										)}{" "}
										Dhaka time
									</p>
									{activeBookedMentor?.title || activeBookedMentor?.company ? (
										<p className="text-xs text-muted-foreground">
											{[activeBookedMentor.title, activeBookedMentor.company]
												.filter(Boolean)
												.join(", ")}
										</p>
									) : null}
								</div>
							</div>

							<div className="flex flex-wrap items-center gap-2">
								{weeklyAllowance.activeBookingThisWeek.status ===
								"scheduled" ? (
									<Button
										type="button"
										variant="outline"
										size="lg"
										disabled={cancelMutation.isPending}
										onClick={() => {
											if (weeklyAllowance.activeBookingThisWeek) {
												handleCancelBooking(
													weeklyAllowance.activeBookingThisWeek.id,
												);
											}
										}}
										className="bg-background"
									>
										{cancelMutation.isPending ? "Cancelling…" : "Cancel"}
									</Button>
								) : null}
								<Button
									type="button"
									size="lg"
									disabled={joinMutation.isPending}
									onClick={() => {
										if (weeklyAllowance.activeBookingThisWeek) {
											handleJoinMentorSession(
												weeklyAllowance.activeBookingThisWeek,
											);
										}
									}}
								>
									{joinMutation.isPending ? (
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
											Join live interview
											<ArrowRightIcon data-icon="inline-end" />
										</>
									)}
								</Button>
							</div>
						</section>
					) : null}

					{weeklyAllowance.completedBookingThisWeek ? (
						<section
							aria-label="Weekly interview completed"
							className="flex flex-col gap-3 border border-success/35 bg-success/10 p-5 sm:flex-row sm:items-center sm:justify-between"
						>
							<div className="flex items-start gap-3">
								<CheckCircle2Icon
									className="mt-0.5 size-5 shrink-0 text-success"
									aria-hidden="true"
								/>
								<div className="flex flex-col gap-1">
									<p className="text-sm font-semibold text-foreground">
										This week&apos;s professional mock interview
										{completedMentorThisWeek
											? ` with ${completedMentorThisWeek.fullName}`
											: ""}{" "}
										is complete.
									</p>
									<p className="text-xs text-muted-foreground">
										Maximum {weeklyAllowance.maxProInterviewsPerWeek}{" "}
										professional interview per Dhaka Monday–Sunday week (
										{weeklyAllowance.completedInPassCount}/
										{weeklyAllowance.maxProInterviewsTotal} used in pass). Next
										booking opens{" "}
										<strong className="font-medium text-foreground">
											{nextMondayLabel}
										</strong>
										.
									</p>
								</div>
							</div>
							<Button
								type="button"
								variant="outline"
								size="sm"
								onClick={() => setHistoryOpen(true)}
								className="shrink-0 bg-background"
							>
								View scorecard
							</Button>
						</section>
					) : passQuotaExhausted ? (
						<section
							role="status"
							className="border border-border bg-surface p-5 text-sm text-muted-foreground"
						>
							You have completed all {weeklyAllowance.maxProInterviewsTotal}{" "}
							professional mock interviews included in this 3-Month Pass. Review
							your Mentor Scorecards anytime in Interview history.
						</section>
					) : null}

					{/* Available Mentors Section matching Screen 04 */}
					<section
						aria-label="Available mentors"
						className="flex flex-col gap-5"
					>
						<div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
							<h2 className="text-lg font-bold tracking-tight text-foreground">
								Available mentors
							</h2>
							<div className="inline-flex items-center gap-2 text-sm text-muted-foreground">
								<CalendarIcon
									className="size-4 text-primary"
									aria-hidden="true"
								/>
								<span>{weekRangeLabel}</span>
							</div>
						</div>

						{availableMentors.length === 0 ? (
							<div className="border border-dashed bg-card p-8 text-center">
								<p className="text-sm font-semibold text-foreground">
									No calibrated mentors available for this track right now
								</p>
								<p className="mt-1 text-xs text-muted-foreground">
									New weekly availability slots appear as mentors publish times
									for {weekRangeLabel}.
								</p>
							</div>
						) : (
							<div className="grid grid-cols-1 gap-5 md:grid-cols-3">
								{availableMentors.map((mentor) => {
									const isBookedWithThisMentor =
										weeklyAllowance.activeBookingThisWeek?.interviewerUserId ===
										mentor.userId;
									const nextSlot = mentor.openSlots[0] ?? null;
									const noOpenSlots = !nextSlot;
									const disabled =
										!weeklyAllowance.canBookThisWeek || noOpenSlots;

									return (
										<article
											key={mentor.userId}
											className="flex flex-col items-center border bg-card p-6 text-center"
										>
											<ParticipantAvatar
												src={mentor.avatarUrl}
												name={mentor.fullName}
												size="xl"
											/>

											<div className="mt-4 flex items-center justify-center gap-1.5">
												<h3 className="text-lg font-bold tracking-tight text-foreground">
													{mentor.fullName}
												</h3>
												{mentor.isCalibrated ? (
													<BadgeCheckIcon
														className="size-5 shrink-0 fill-primary text-primary-foreground"
														aria-label="Verified calibrated mentor"
													/>
												) : null}
											</div>
											{mentor.title ? (
												<p className="mt-1 text-sm text-muted-foreground">
													{mentor.title}
												</p>
											) : null}
											{mentor.company ? (
												<p className="text-sm text-muted-foreground">
													{mentor.company}
												</p>
											) : null}

											<div className="my-5 h-px w-full bg-border" />

											<div className="flex w-full items-center gap-3 text-left">
												<CalendarIcon
													className="size-5 shrink-0 text-muted-foreground"
													aria-hidden="true"
												/>
												<div className="min-w-0">
													<p className="text-xs text-muted-foreground">
														Next available
													</p>
													<p className="truncate text-sm font-semibold text-foreground">
														{nextSlot
															? formatDhakaDateTimeLabel(nextSlot.slotStartAt)
															: "No open slots this week"}
													</p>
												</div>
											</div>

											<Button
												type="button"
												size="xl"
												disabled={disabled}
												variant={
													isBookedWithThisMentor ? "secondary" : "default"
												}
												className="mt-5 w-full"
												onClick={() => openBookingDialog(mentor)}
											>
												{isBookedWithThisMentor ? (
													"Booked this week"
												) : passQuotaExhausted ? (
													"Pass quota used"
												) : !weeklyAllowance.canBookThisWeek ? (
													"Weekly limit used"
												) : noOpenSlots ? (
													"No slots open"
												) : (
													<>
														Book interview
														<ArrowRightIcon data-icon="inline-end" />
													</>
												)}
											</Button>
										</article>
									);
								})}
							</div>
						)}
					</section>
				</>
			)}

			{/* Mentor Slot Selection Dialog */}
			<Dialog
				open={Boolean(bookingMentor)}
				onOpenChange={(next) => {
					if (!next) setBookingMentor(null);
				}}
			>
				<DialogContent className="sm:max-w-md">
					{bookingMentor ? (
						<>
							<DialogHeader>
								<DialogTitle className="text-base font-semibold">
									Book {weeklyAllowance.interviewDurationMinutes}-minute
									interview
								</DialogTitle>
								<DialogDescription>
									Private 1-on-1 assessment with {bookingMentor.fullName}
									{bookingMentor.title || bookingMentor.company
										? ` (${[bookingMentor.title, bookingMentor.company].filter(Boolean).join(", ")})`
										: ""}
									.
								</DialogDescription>
							</DialogHeader>

							<div className="flex flex-col gap-4 py-1">
								<div className="flex items-center gap-3 border bg-surface p-3">
									<ParticipantAvatar
										src={bookingMentor.avatarUrl}
										name={bookingMentor.fullName}
										size="md"
									/>
									<div className="min-w-0">
										<p className="text-sm font-semibold text-foreground">
											{bookingMentor.fullName}
										</p>
										{bookingMentor.bio || bookingMentor.headline ? (
											<p className="text-xs text-muted-foreground">
												{bookingMentor.bio || bookingMentor.headline}
											</p>
										) : null}
									</div>
								</div>

								<div className="flex flex-col gap-2">
									<p className="text-xs font-medium text-foreground">
										Select a Dhaka time slot ({weekRangeLabel})
									</p>
									<div className="grid gap-2">
										{bookingMentor.openSlots.map((slot) => {
											const selected = selectedSlotId === slot.id;
											return (
												<button
													key={slot.id}
													type="button"
													onClick={() => setSelectedSlotId(slot.id)}
													className={cn(
														"flex items-center justify-between border px-3.5 py-2.5 text-left text-xs transition-colors",
														selected
															? "border-primary bg-secondary text-primary"
															: "bg-card text-foreground hover:bg-muted",
													)}
												>
													<span className="inline-flex items-center gap-2 font-medium">
														<ClockIcon
															className="size-3.5"
															aria-hidden="true"
														/>
														{formatDhakaDateTimeLabel(slot.slotStartAt)}
													</span>
													<span className="text-[11px] text-muted-foreground">
														{weeklyAllowance.interviewDurationMinutes} min
													</span>
												</button>
											);
										})}
									</div>
								</div>

								{bookingMentor.focusCriteria.length > 0 ? (
									<div className="flex flex-col gap-1.5 border p-3 text-xs">
										<p className="font-medium text-foreground">
											Evaluation criteria
										</p>
										<div className="flex flex-wrap gap-1.5">
											{bookingMentor.focusCriteria.map((criterion) => (
												<Badge
													key={criterion}
													variant="outline"
													className="text-[11px]"
												>
													{criterion}
												</Badge>
											))}
										</div>
									</div>
								) : null}

								<div className="flex items-center gap-2 border bg-surface px-3 py-2 text-xs text-muted-foreground">
									<ShieldCheckIcon
										className="size-4 shrink-0 text-primary"
										aria-hidden="true"
									/>
									<span>
										Private 1-on-1 · No audience · Not recorded · 1 interview
										per Dhaka week
									</span>
								</div>
							</div>

							<DialogFooter>
								<Button
									variant="outline"
									onClick={() => setBookingMentor(null)}
								>
									Cancel
								</Button>
								<Button
									disabled={!selectedSlotId || bookMutation.isPending}
									onClick={handleConfirmBooking}
								>
									{bookMutation.isPending ? (
										<>
											<Loader2Icon
												className="size-4 animate-spin"
												data-icon="inline-start"
												aria-hidden="true"
											/>
											Booking…
										</>
									) : (
										"Confirm booking"
									)}
								</Button>
							</DialogFooter>
						</>
					) : null}
				</DialogContent>
			</Dialog>

			<ProfessionalInterviewHistorySheet
				open={historyOpen}
				onOpenChange={setHistoryOpen}
				enrollmentId={enrollmentId}
				mentorByUserId={mentorByUserId}
				topicNameById={topicNameById}
			/>
		</div>
	);
}
