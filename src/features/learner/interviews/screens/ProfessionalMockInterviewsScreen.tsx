"use client";

import {
	ArrowRightIcon,
	BadgeCheckIcon,
	CalendarCheck2Icon,
	CalendarIcon,
	CheckCircle2Icon,
	CircleIcon,
	ClockIcon,
	FlaskConicalIcon,
	LockIcon,
	ShieldCheckIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import AppLink from "@/components/shared/AppLink";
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
import { Progress } from "@/components/ui/progress";
import { env } from "@/config/env";
import { LEARNER_ROUTES } from "@/config/routes";
import { cn } from "@/lib/utils";
import { ProfessionalInterviewHistorySheet } from "../components/InterviewHistorySheet";
import ParticipantAvatar from "../components/ParticipantAvatar";
import { CURRENT_LEARNER_ID } from "../data/participants";
import {
	getMentorById,
	PRO_ELIGIBILITY_PRESETS,
	PRO_REFERENCE_DHAKA_DATE,
	PROFESSIONAL_MENTORS,
	type ProScenarioKey,
	SAMPLE_BOOKED_SESSION,
} from "../data/professional-fixtures";
import type {
	ActiveLiveSession,
	ProfessionalBooking,
	ProfessionalMentor,
} from "../data/types";
import {
	evaluateProfessionalEligibility,
	evaluateWeeklyMentorAllowance,
} from "../lib/eligibility";
import { useInterviewPrototypeStore } from "../lib/interview-store";

/**
 * Professional Mock Interviews experience covering:
 * - 03: Locked (3-step readiness gate) & Permission-Lost state
 * - 04: Eligible Available Mentors, Slot Booking Dialog, Booked State,
 *       Completed This Week (Dhaka Monday weekly boundary), and Interview History Sheet.
 */
export default function ProfessionalMockInterviewsScreen() {
	const router = useRouter();
	const { state, hydrated, updateState } = useInterviewPrototypeStore();

	const [historyOpen, setHistoryOpen] = useState(false);
	const [bookingMentor, setBookingMentor] = useState<ProfessionalMentor | null>(
		null,
	);
	const [selectedSlotId, setSelectedSlotId] = useState<string>("");

	const eligibility = useMemo(
		() => evaluateProfessionalEligibility(state.proEligibility),
		[state.proEligibility],
	);

	const weeklyAllowance = useMemo(
		() =>
			evaluateWeeklyMentorAllowance(
				state.proBookings,
				state.proReferenceDhakaDate,
			),
		[state.proBookings, state.proReferenceDhakaDate],
	);

	const activeBookedMentor = useMemo(() => {
		if (!weeklyAllowance.activeBookingThisWeek) return null;
		return (
			getMentorById(weeklyAllowance.activeBookingThisWeek.mentorId) ?? null
		);
	}, [weeklyAllowance.activeBookingThisWeek]);

	const completedMentorThisWeek = useMemo(() => {
		if (!weeklyAllowance.completedBookingThisWeek) return null;
		return (
			getMentorById(weeklyAllowance.completedBookingThisWeek.mentorId) ?? null
		);
	}, [weeklyAllowance.completedBookingThisWeek]);

	const openBookingDialog = (mentor: ProfessionalMentor) => {
		if (!eligibility.isUnlocked) return;
		if (!weeklyAllowance.canBookThisWeek) {
			toast.error(
				`Weekly limit reached. Next booking opens ${weeklyAllowance.nextMondayLabel}.`,
			);
			return;
		}
		setBookingMentor(mentor);
		setSelectedSlotId(mentor.slots[0]?.id ?? "");
	};

	const handleConfirmBooking = () => {
		if (!bookingMentor || !selectedSlotId) return;
		const slot = bookingMentor.slots.find((s) => s.id === selectedSlotId);
		if (!slot) return;

		const newBooking: ProfessionalBooking = {
			id: `pro-booking-${weeklyAllowance.currentWeekStart}-${bookingMentor.id}`,
			mentorId: bookingMentor.id,
			slotId: slot.id,
			weekStartDate: weeklyAllowance.currentWeekStart,
			dhakaDate: slot.dhakaDate,
			timeLabel: slot.fullLabel,
			focusCriteria: bookingMentor.focusCriteria,
			status: "booked",
		};

		updateState((prev) => ({
			...prev,
			proBookings: [
				...prev.proBookings.filter(
					(b) =>
						!(
							b.weekStartDate === weeklyAllowance.currentWeekStart &&
							b.status === "booked"
						),
				),
				newBooking,
			],
		}));

		setBookingMentor(null);
		toast.success(
			`Interview booked with ${bookingMentor.name} for ${slot.fullLabel} Dhaka time.`,
		);
	};

	const handleCancelBooking = (bookingId: string) => {
		updateState((prev) => ({
			...prev,
			proBookings: prev.proBookings.map((b) =>
				b.id === bookingId ? { ...b, status: "cancelled" } : b,
			),
		}));
		toast.info("Booking cancelled. Your weekly slot is open again.");
	};

	const handleJoinMentorSession = (booking: ProfessionalBooking) => {
		const mentor = getMentorById(booking.mentorId);
		if (!mentor) return;

		const session: ActiveLiveSession = {
			sessionId: `mentor-session-${booking.id}`,
			mode: "professional_mentor",
			roomId: `mentor-${booking.id}`,
			roomLabel: `Mentor · ${mentor.name}`,
			topic: "Professional Mock Interview",
			topicId: "model-evaluation",
			turnDurationSeconds: 600, // 10-minute professional mentor interview
			reconnectWindowSeconds: 60,
			schedule: {
				revision: 1,
				status: "ready",
				attendeeIds: [mentor.id, CURRENT_LEARNER_ID],
				turns: [
					{
						id: `mentor-turn-${booking.id}`,
						turnNumber: 1,
						interviewerId: mentor.id,
						candidateId: CURRENT_LEARNER_ID,
						questionId: "me-q1",
						status: "active",
						isScored: true,
						isFinalTurn: true,
					},
				],
				speakingMinutes: 10,
				isScored: true,
				announcement: null,
				makeupOffers: [],
			},
			currentTurnIndex: 0,
			turnRemainingSeconds: 600,
			questionOffsetsByTurnId: {},
			participantLiveStatus: {
				[mentor.id]: "connected",
				[CURRENT_LEARNER_ID]: "connected",
			},
			reconnectState: null,
			observerNotes: "",
			scorecardDrafts: {},
			submittedScorecards: {},
			mentorSession: {
				bookingId: booking.id,
				mentorId: mentor.id,
				focusCriteria: booking.focusCriteria,
				completed: false,
				privateNotes: "",
			},
			endedReason: null,
			statusNotice: null,
		};

		updateState((prev) => ({
			...prev,
			liveSession: session,
		}));

		router.push(LEARNER_ROUTES.interviewRoom(`mentor-${booking.id}`));
	};

	const handleDisputeMentorScorecard = (
		historyItemId: string,
		reason: string,
	) => {
		updateState((prev) => ({
			...prev,
			proHistory: prev.proHistory.map((item) =>
				item.id === historyItemId && item.scorecard
					? {
							...item,
							scorecard: {
								...item.scorecard,
								disputeStatus: "submitted",
								disputeReason: reason,
							},
						}
					: item,
			),
		}));
	};

	// Dev-only scenario switcher for verifying every state in Turn-Rules check #7
	const applyDevScenario = (scenario: ProScenarioKey) => {
		const preset = { ...PRO_ELIGIBILITY_PRESETS[scenario] };
		updateState((prev) => {
			if (scenario === "booked") {
				return {
					...prev,
					proReferenceDhakaDate: PRO_REFERENCE_DHAKA_DATE,
					proEligibility: preset,
					proBookings: [{ ...SAMPLE_BOOKED_SESSION, status: "booked" }],
				};
			}
			if (scenario === "completed") {
				return {
					...prev,
					proReferenceDhakaDate: PRO_REFERENCE_DHAKA_DATE,
					proEligibility: preset,
					proBookings: [{ ...SAMPLE_BOOKED_SESSION, status: "completed" }],
				};
			}
			return {
				...prev,
				proReferenceDhakaDate: PRO_REFERENCE_DHAKA_DATE,
				proEligibility: preset,
				proBookings: [],
			};
		});
	};

	const advanceToNextDhakaMonday = () => {
		updateState((prev) => ({
			...prev,
			proReferenceDhakaDate: weeklyAllowance.nextMondayDate,
		}));
		toast.success(
			`Simulated Dhaka Monday boundary (${weeklyAllowance.nextMondayDate}). New weekly slot opened.`,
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
							Choose a mentor for this week&apos;s 10-minute interview.
						</p>
					) : null}
				</div>

				<div className="flex flex-wrap items-center gap-2">
					{env.enableDevTools ? (
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Button variant="outline" size="sm" className="gap-1.5">
									<FlaskConicalIcon className="size-3.5 text-primary" />
									Test states
								</Button>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end" className="w-64">
								<DropdownMenuLabel>
									Professional interview states
								</DropdownMenuLabel>
								<DropdownMenuSeparator />
								<DropdownMenuItem onClick={() => applyDevScenario("locked")}>
									Locked (46/60 · Screen 03)
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => applyDevScenario("eligible")}>
									Eligible (Available mentors · Screen 04)
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => applyDevScenario("booked")}>
									Booked (Active this week)
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => applyDevScenario("completed")}>
									Completed (Weekly limit used)
								</DropdownMenuItem>
								<DropdownMenuItem
									onClick={() => applyDevScenario("permission_lost")}
								>
									Permission lost (49.2/60)
								</DropdownMenuItem>
								<DropdownMenuItem
									onClick={() => applyDevScenario("unrounded_borderline")}
								>
									Unrounded borderline (50.96/60 · locked)
								</DropdownMenuItem>
								<DropdownMenuSeparator />
								<DropdownMenuItem onClick={advanceToNextDhakaMonday}>
									Cross Dhaka Monday boundary ({weeklyAllowance.nextMondayDate})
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
						<CalendarCheck2Icon className="size-4" aria-hidden="true" />
						Interview history
					</Button>
				</div>
			</div>

			{/* Screen 03: Locked or Permission-Lost Gate */}
			{!hydrated || !eligibility.isUnlocked ? (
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
									? "Restore your Pre-Mentor Score to 51 to book a new mentor session. Your past results remain in Interview history."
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
									{eligibility.displayScore} /{" "}
									{state.proEligibility.preMentorMax}
								</span>
							</div>
							<div className="pl-8">
								<Progress
									value={eligibility.progressPercent}
									className="h-2 bg-secondary"
								/>
								<p className="mt-2 text-xs text-muted-foreground">
									{eligibility.scoreMet
										? `Threshold reached (${state.proEligibility.unlockThreshold} / ${state.proEligibility.preMentorMax}).`
										: `${eligibility.pointsNeeded} more ${eligibility.pointsNeeded === 1 ? "point" : "points"} to reach ${state.proEligibility.unlockThreshold}.`}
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
								{state.proEligibility.checkpointsPassed} /{" "}
								{state.proEligibility.checkpointsRequired} passed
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
								{state.proEligibility.passLabel}
							</span>
						</div>
					</div>

					<Button asChild size="xl" className="mt-8 w-full">
						<AppLink href={LEARNER_ROUTES.careerQuest}>
							Continue preparation
							<ArrowRightIcon data-icon="inline-end" />
						</AppLink>
					</Button>
				</section>
			) : (
				/* Screen 04: Eligible Mentors + Booked / Completed Weekly States */
				<>
					{/* Active booking banner for this week */}
					{weeklyAllowance.activeBookingThisWeek && activeBookedMentor ? (
						<section
							aria-label="Upcoming mentor interview"
							className="flex flex-col gap-4 border border-primary/25 bg-secondary/50 p-5 sm:flex-row sm:items-center sm:justify-between"
						>
							<div className="flex items-center gap-4">
								<ParticipantAvatar
									src={activeBookedMentor.avatarUrl}
									name={activeBookedMentor.name}
									initials={activeBookedMentor.initials}
									size="md"
								/>
								<div className="flex flex-col gap-0.5">
									<div className="flex flex-wrap items-center gap-2">
										<Badge variant="default">Booked for this week</Badge>
										<span className="text-xs text-muted-foreground">
											10-minute 1-on-1 · Not recorded
										</span>
									</div>
									<p className="text-base font-bold text-foreground">
										{activeBookedMentor.name} ·{" "}
										{weeklyAllowance.activeBookingThisWeek.timeLabel} Dhaka time
									</p>
									<p className="text-xs text-muted-foreground">
										{activeBookedMentor.title}, {activeBookedMentor.company}
									</p>
								</div>
							</div>

							<div className="flex flex-wrap items-center gap-2">
								<Button
									type="button"
									variant="outline"
									size="lg"
									onClick={() =>
										handleCancelBooking(
											weeklyAllowance.activeBookingThisWeek?.id ?? "",
										)
									}
									className="bg-background"
								>
									Cancel
								</Button>
								<Button
									type="button"
									size="lg"
									onClick={() => {
										if (weeklyAllowance.activeBookingThisWeek) {
											handleJoinMentorSession(
												weeklyAllowance.activeBookingThisWeek,
											);
										}
									}}
								>
									Join live interview
									<ArrowRightIcon data-icon="inline-end" />
								</Button>
							</div>
						</section>
					) : null}

					{/* Completed weekly session banner */}
					{weeklyAllowance.completedBookingThisWeek &&
					completedMentorThisWeek ? (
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
										This week&apos;s professional mock interview with{" "}
										{completedMentorThisWeek.name} is complete.
									</p>
									<p className="text-xs text-muted-foreground">
										Maximum 1 professional interview per Dhaka Monday–Sunday
										week. Next booking opens{" "}
										<strong className="font-medium text-foreground">
											{weeklyAllowance.nextMondayLabel}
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
								<span>{weeklyAllowance.weekRangeLabel}</span>
							</div>
						</div>

						<div className="grid grid-cols-1 gap-5 md:grid-cols-3">
							{PROFESSIONAL_MENTORS.map((mentor) => {
								const isBookedWithThisMentor =
									weeklyAllowance.activeBookingThisWeek?.mentorId === mentor.id;
								const disabled = !weeklyAllowance.canBookThisWeek;

								return (
									<article
										key={mentor.id}
										className="flex flex-col items-center border bg-card p-6 text-center"
									>
										<ParticipantAvatar
											src={mentor.avatarUrl}
											name={mentor.name}
											initials={mentor.initials}
											size="xl"
										/>

										<div className="mt-4 flex items-center justify-center gap-1.5">
											<h3 className="text-lg font-bold tracking-tight text-foreground">
												{mentor.name}
											</h3>
											{mentor.verified ? (
												<BadgeCheckIcon
													className="size-5 shrink-0 fill-primary text-primary-foreground"
													aria-label="Verified mentor"
												/>
											) : null}
										</div>
										<p className="mt-1 text-sm text-muted-foreground">
											{mentor.title}
										</p>
										<p className="text-sm text-muted-foreground">
											{mentor.company}
										</p>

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
													{mentor.nextAvailableLabel}
												</p>
											</div>
										</div>

										<Button
											type="button"
											size="xl"
											disabled={disabled}
											variant={isBookedWithThisMentor ? "secondary" : "default"}
											className="mt-5 w-full"
											onClick={() => openBookingDialog(mentor)}
										>
											{isBookedWithThisMentor ? (
												"Booked this week"
											) : disabled ? (
												"Weekly limit used"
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
									Book 10-minute interview
								</DialogTitle>
								<DialogDescription>
									Private 1-on-1 assessment with {bookingMentor.name} (
									{bookingMentor.title}, {bookingMentor.company}).
								</DialogDescription>
							</DialogHeader>

							<div className="flex flex-col gap-4 py-1">
								<div className="flex items-center gap-3 border bg-surface p-3">
									<ParticipantAvatar
										src={bookingMentor.avatarUrl}
										name={bookingMentor.name}
										initials={bookingMentor.initials}
										size="md"
									/>
									<div className="min-w-0">
										<p className="text-sm font-semibold text-foreground">
											{bookingMentor.name}
										</p>
										<p className="text-xs text-muted-foreground">
											{bookingMentor.bio}
										</p>
									</div>
								</div>

								<div className="flex flex-col gap-2">
									<p className="text-xs font-medium text-foreground">
										Select a Dhaka time slot ({weeklyAllowance.weekRangeLabel})
									</p>
									<div className="grid gap-2">
										{bookingMentor.slots.map((slot) => {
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
														{slot.fullLabel}
													</span>
													<span className="text-[11px] text-muted-foreground">
														10 min
													</span>
												</button>
											);
										})}
									</div>
								</div>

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
									disabled={!selectedSlotId}
									onClick={handleConfirmBooking}
								>
									Confirm booking
									<ArrowRightIcon data-icon="inline-end" />
								</Button>
							</DialogFooter>
						</>
					) : null}
				</DialogContent>
			</Dialog>

			<ProfessionalInterviewHistorySheet
				open={historyOpen}
				onOpenChange={setHistoryOpen}
				items={state.proHistory}
				onDisputeScorecard={handleDisputeMentorScorecard}
			/>
		</div>
	);
}
