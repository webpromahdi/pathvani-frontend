"use client";

import {
	AlertTriangleIcon,
	ArrowRightIcon,
	BookOpenIcon,
	CalendarIcon,
	ClipboardListIcon,
	ClockIcon,
	MessageSquareWarningIcon,
	VideoIcon,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import AppLink from "@/components/shared/AppLink";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { MENTOR_ROUTES } from "@/config/routes";
import { cn } from "@/lib/utils";
import {
	compareInterviewsChronologically,
	formatDhakaShortDayHeading,
	formatRelativeInterviewDateTime,
	formatScorecardDateTime,
	formatSlotTimeRange,
	selectNextAndUpcomingInterviews,
} from "../../lib/schedule-utils";
import CandidatePreparationSheet from "../../shared/components/CandidatePreparationSheet";
import DisputeCorrectionSheet from "../../shared/components/DisputeCorrectionSheet";
import ScoringGuideSheet from "../../shared/components/ScoringGuideSheet";
import { useMentorStore } from "../../store/MentorStoreContext";
import type { MentorInterview, MentorTrackId } from "../../types";

type InterviewsTab = "upcoming" | "pending" | "history";

export default function MentorInterviewsScreen() {
	const {
		todayDhaka,
		profile,
		interviews,
		scorecards,
		disputes,
		corrections,
		setProfileSheetOpen,
	} = useMentorStore();

	const [activeTab, setActiveTab] = useState<InterviewsTab>("upcoming");
	const [prepInterview, setPrepInterview] = useState<MentorInterview | null>(
		null,
	);
	const [guideTrackId, setGuideTrackId] = useState<MentorTrackId | null>(null);
	const [disputeInterview, setDisputeInterview] =
		useState<MentorInterview | null>(null);
	const [disputeSheetMode, setDisputeSheetMode] = useState<
		"overview" | "request_correction"
	>("overview");

	const { nextInterview, upcomingExcludingNext } = useMemo(
		() => selectNextAndUpcomingInterviews(interviews),
		[interviews],
	);

	const pendingScorecards = useMemo(
		() =>
			interviews
				.filter((i) => i.status === "awaiting_scorecard")
				.sort((a, b) => compareInterviewsChronologically(b, a)),
		[interviews],
	);

	const historyInterviews = useMemo(
		() =>
			interviews
				.filter((i) => i.status === "completed")
				.sort((a, b) => compareInterviewsChronologically(b, a)),
		[interviews],
	);

	// Smooth live countdown for the Next Interview banner
	const initialCountdownSec =
		nextInterview?.startsInMinutes !== undefined
			? nextInterview.startsInMinutes * 60
			: null;
	const [countdownSec, setCountdownSec] = useState<number | null>(
		initialCountdownSec,
	);
	const [countdownInterviewId, setCountdownInterviewId] = useState<
		string | undefined
	>(nextInterview?.id);

	if (nextInterview?.id !== countdownInterviewId) {
		setCountdownInterviewId(nextInterview?.id);
		setCountdownSec(initialCountdownSec);
	}

	const hasActiveCountdown = countdownSec !== null && countdownSec > 0;

	useEffect(() => {
		if (!hasActiveCountdown) return;
		const timer = window.setInterval(() => {
			setCountdownSec((prev) => (prev !== null && prev > 0 ? prev - 1 : prev));
		}, 1000);
		return () => window.clearInterval(timer);
	}, [hasActiveCountdown]);

	const countdownLabel = useMemo(() => {
		if (!nextInterview) return null;
		if (nextInterview.status === "in_progress") return "In progress";
		if (countdownSec === null) {
			return formatRelativeInterviewDateTime(
				nextInterview.date,
				nextInterview.startMinute,
				todayDhaka,
			);
		}
		if (countdownSec <= 0) return "Starting now";
		if (countdownSec >= 60) {
			const mins = Math.ceil(countdownSec / 60);
			return `Starts in ${mins} min`;
		}
		return `Starts in ${countdownSec}s`;
	}, [countdownSec, nextInterview, todayDhaka]);

	const openDisputeCount = useMemo(
		() => disputes.filter((d) => d.status === "open").length,
		[disputes],
	);

	const needsRecalibration =
		profile.calibrationStatus === "recalibration_required";
	const calibrationExpiring = profile.calibrationStatus === "expiring_soon";

	return (
		<div className="flex flex-col gap-6">
			{/* Page Heading + Today Date */}
			<div className="flex flex-wrap items-center justify-between gap-3">
				<h1 className="text-page font-bold tracking-tight text-foreground">
					My Interviews
				</h1>
				<div className="inline-flex items-center gap-2 text-sm text-muted-foreground">
					<CalendarIcon className="size-4 text-primary" aria-hidden="true" />
					<span>{formatDhakaShortDayHeading(todayDhaka)}</span>
				</div>
			</div>

			{/* Conditional Alerts */}
			{(needsRecalibration ||
				calibrationExpiring ||
				pendingScorecards.length > 0 ||
				openDisputeCount > 0) && (
				<div className="flex flex-col gap-2.5">
					{needsRecalibration || calibrationExpiring ? (
						<div
							role="alert"
							className={cn(
								"flex flex-wrap items-center justify-between gap-3 border px-4 py-3 text-sm",
								needsRecalibration
									? "border-destructive/35 bg-destructive/10 text-destructive"
									: "border-warning/35 bg-warning/10 text-warning",
							)}
						>
							<div className="flex items-center gap-2.5 font-medium">
								<AlertTriangleIcon
									className="size-4 shrink-0"
									aria-hidden="true"
								/>
								<span>
									{needsRecalibration
										? "Recalibration required before submitting qualifying Scorecards"
										: "Mentor calibration expires soon — complete your assigned sample assessment"}
								</span>
							</div>
							<button
								type="button"
								onClick={() => setProfileSheetOpen(true)}
								className="inline-flex cursor-pointer items-center gap-1.5 font-semibold underline-offset-4 hover:underline"
							>
								Open Profile &amp; Verification
								<ArrowRightIcon className="size-3.5" aria-hidden="true" />
							</button>
						</div>
					) : null}

					{pendingScorecards.length > 0 ? (
						<div
							role="status"
							className="flex flex-wrap items-center justify-between gap-3 border border-primary/20 bg-surface-strong px-4 py-3 text-sm text-primary"
						>
							<div className="flex items-center gap-2.5 font-semibold">
								<ClipboardListIcon
									className="size-4 shrink-0"
									aria-hidden="true"
								/>
								<span>
									{pendingScorecards.length}{" "}
									{pendingScorecards.length === 1
										? "scorecard awaiting submission"
										: "scorecards awaiting submission"}
								</span>
							</div>
							<button
								type="button"
								onClick={() => setActiveTab("pending")}
								className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-primary underline-offset-4 hover:underline"
							>
								Review now
								<ArrowRightIcon className="size-3.5" aria-hidden="true" />
							</button>
						</div>
					) : null}

					{openDisputeCount > 0 ? (
						<div
							role="status"
							className="flex flex-wrap items-center justify-between gap-3 border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-warning"
						>
							<div className="flex items-center gap-2.5 font-medium">
								<MessageSquareWarningIcon
									className="size-4 shrink-0"
									aria-hidden="true"
								/>
								<span>
									{openDisputeCount}{" "}
									{openDisputeCount === 1
										? "scorecard dispute awaits mentor clarification"
										: "scorecard disputes await mentor clarification"}
								</span>
							</div>
							<button
								type="button"
								onClick={() => setActiveTab("history")}
								className="inline-flex cursor-pointer items-center gap-1.5 font-semibold underline-offset-4 hover:underline"
							>
								View in History
								<ArrowRightIcon className="size-3.5" aria-hidden="true" />
							</button>
						</div>
					) : null}
				</div>
			)}

			{/* Next Interview Hero Card */}
			{nextInterview ? (
				<section
					aria-label="Next interview"
					className="relative overflow-hidden border border-brand-purple-strong border-t-2 border-t-highlight bg-brand-purple p-6 text-brand-white sm:p-7"
				>
					{/* Subtle decorative magenta/lavender wave matching reference */}
					<svg
						aria-hidden="true"
						viewBox="0 0 800 220"
						preserveAspectRatio="none"
						className="pointer-events-none absolute inset-0 size-full opacity-35"
					>
						<path
							d="M160 210 C 310 140, 420 220, 560 120 C 660 50, 740 120, 820 90"
							fill="none"
							stroke="var(--brand-magenta)"
							strokeWidth="1.5"
						/>
						<path
							d="M120 220 C 290 155, 430 235, 575 135 C 675 68, 750 132, 820 108"
							fill="none"
							stroke="var(--brand-magenta)"
							strokeWidth="1.1"
							opacity="0.7"
						/>
						<path
							d="M200 225 C 350 170, 460 215, 600 145 C 700 95, 760 145, 820 125"
							fill="none"
							stroke="var(--brand-magenta)"
							strokeWidth="0.9"
							opacity="0.5"
						/>
					</svg>

					<div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-end">
						<div className="flex flex-col gap-3">
							<p className="font-mono text-xs font-medium tracking-[0.14em] text-brand-white/75 uppercase">
								Next Interview
							</p>
							<div className="flex items-center gap-3.5">
								<span className="flex size-12 shrink-0 items-center justify-center bg-brand-white/90 font-mono text-base font-bold text-brand-purple">
									{nextInterview.candidateInitials}
								</span>
								<div className="min-w-0">
									<h2 className="truncate text-2xl font-bold tracking-tight text-brand-white sm:text-[28px]">
										{nextInterview.candidateName}
									</h2>
									<p className="text-sm text-brand-white/85">
										{nextInterview.trackName}
									</p>
								</div>
							</div>
							<p className="mt-1 inline-flex items-center gap-2 text-sm text-brand-white/90">
								<ClockIcon className="size-4 shrink-0" aria-hidden="true" />
								<span>
									{nextInterview.date === todayDhaka
										? "Today"
										: formatDhakaShortDayHeading(nextInterview.date)}
									,{" "}
									{formatSlotTimeRange(
										nextInterview.startMinute,
										nextInterview.endMinute,
									)}
								</span>
							</p>
						</div>

						<div className="flex flex-col items-start gap-4 md:items-end">
							{countdownLabel ? (
								<p
									role="status"
									aria-live="off"
									className="text-base font-semibold tracking-tight text-brand-white sm:text-lg"
								>
									{countdownLabel}
								</p>
							) : null}
							<div className="flex flex-wrap items-center gap-3">
								<Button
									type="button"
									variant="outline"
									onClick={() => setPrepInterview(nextInterview)}
									className="h-10 border-brand-white/55 bg-brand-purple-strong/40 px-4 text-sm font-medium text-brand-white hover:bg-brand-white/15 hover:text-brand-white"
								>
									View preparation
								</Button>
								<Button
									asChild
									className="h-10 gap-2 bg-brand-white px-4 text-sm font-semibold text-brand-purple hover:bg-brand-white/90"
								>
									<AppLink href={MENTOR_ROUTES.interviewRoom(nextInterview.id)}>
										<VideoIcon className="size-4" aria-hidden="true" />
										Join interview
									</AppLink>
								</Button>
							</div>
						</div>
					</div>
				</section>
			) : (
				<section className="flex flex-wrap items-center justify-between gap-4 border bg-surface p-6">
					<div>
						<p className="font-mono text-xs font-medium tracking-[0.12em] text-muted-foreground uppercase">
							Next Interview
						</p>
						<h2 className="mt-1 text-lg font-semibold text-foreground">
							No upcoming booked interviews right now
						</h2>
						<p className="mt-1 text-sm text-muted-foreground">
							Add 10-minute slots in My Availability so eligible learners can
							book a session.
						</p>
					</div>
					<Button asChild>
						<AppLink href={MENTOR_ROUTES.availability}>
							Manage availability
						</AppLink>
					</Button>
				</section>
			)}

			{/* Tabs: Upcoming | Pending Scorecards | History */}
			<div className="flex flex-col gap-4">
				<div
					role="tablist"
					aria-label="Interview views"
					className="flex flex-wrap items-center gap-6 border-b"
				>
					{(
						[
							{ id: "upcoming", label: "Upcoming" },
							{
								id: "pending",
								label: `Pending Scorecards (${pendingScorecards.length})`,
							},
							{ id: "history", label: "History" },
						] as const
					).map((tab) => {
						const active = activeTab === tab.id;
						return (
							<button
								key={tab.id}
								type="button"
								role="tab"
								aria-selected={active}
								onClick={() => setActiveTab(tab.id)}
								className={cn(
									"-mb-px cursor-pointer border-b-2 pb-3 text-sm transition-colors outline-none",
									active
										? "border-primary font-semibold text-primary"
										: "border-transparent font-medium text-muted-foreground hover:text-foreground",
								)}
							>
								{tab.label}
							</button>
						);
					})}
				</div>

				{/* Tab 1: Upcoming (strictly excludes Next Interview to prevent duplicates) */}
				{activeTab === "upcoming" ? (
					<div className="border bg-card">
						{upcomingExcludingNext.length === 0 ? (
							<div className="px-6 py-12 text-center">
								<p className="text-sm font-medium text-foreground">
									{nextInterview
										? "No additional upcoming interviews after your next session."
										: "No upcoming interviews scheduled."}
								</p>
								<p className="mt-1 text-xs text-muted-foreground">
									Only assigned candidates who booked your approved slots appear
									here.
								</p>
							</div>
						) : (
							<Table>
								<TableHeader>
									<TableRow className="bg-surface/70 hover:bg-surface/70">
										<TableHead className="px-5 py-3 text-xs font-semibold text-foreground">
											Candidate
										</TableHead>
										<TableHead className="px-5 py-3 text-xs font-semibold text-foreground">
											Career Track
										</TableHead>
										<TableHead className="px-5 py-3 text-xs font-semibold text-foreground">
											Date &amp; Time
										</TableHead>
										<TableHead className="px-5 py-3 text-right text-xs font-semibold text-foreground">
											Action
										</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{upcomingExcludingNext.map((item) => (
										<TableRow key={item.id}>
											<TableCell className="px-5 py-3.5">
												<div className="flex items-center gap-3">
													<span className="flex size-8 shrink-0 items-center justify-center bg-secondary font-mono text-xs font-semibold text-primary">
														{item.candidateInitials}
													</span>
													<span className="font-semibold text-foreground">
														{item.candidateName}
													</span>
												</div>
											</TableCell>
											<TableCell className="px-5 py-3.5 text-sm text-foreground">
												{item.trackName}
											</TableCell>
											<TableCell className="px-5 py-3.5 text-sm text-muted-foreground">
												{formatRelativeInterviewDateTime(
													item.date,
													item.startMinute,
													todayDhaka,
												)}
											</TableCell>
											<TableCell className="px-5 py-3.5 text-right">
												<Button
													type="button"
													variant="outline"
													size="sm"
													onClick={() => setPrepInterview(item)}
													className="gap-1.5 border-primary/25 text-primary hover:bg-secondary hover:text-primary"
												>
													View details
													<ArrowRightIcon
														className="size-3.5"
														aria-hidden="true"
													/>
												</Button>
											</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
						)}
					</div>
				) : null}

				{/* Tab 2: Pending Scorecards */}
				{activeTab === "pending" ? (
					<div className="border bg-card">
						{pendingScorecards.length === 0 ? (
							<div className="px-6 py-12 text-center">
								<p className="text-sm font-medium text-foreground">
									All scorecards are submitted.
								</p>
								<p className="mt-1 text-xs text-muted-foreground">
									Completed interviews awaiting evaluation will appear here
									immediately after a session ends.
								</p>
							</div>
						) : (
							<Table>
								<TableHeader>
									<TableRow className="bg-surface/70 hover:bg-surface/70">
										<TableHead className="px-5 py-3 text-xs font-semibold text-foreground">
											Candidate
										</TableHead>
										<TableHead className="px-5 py-3 text-xs font-semibold text-foreground">
											Career Track
										</TableHead>
										<TableHead className="px-5 py-3 text-xs font-semibold text-foreground">
											Interviewed
										</TableHead>
										<TableHead className="px-5 py-3 text-xs font-semibold text-foreground">
											Scorecard
										</TableHead>
										<TableHead className="px-5 py-3 text-right text-xs font-semibold text-foreground">
											Action
										</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{pendingScorecards.map((item) => {
										const sc = scorecards[item.id];
										const ratedCount = item.criteriaPrompts.filter((c) =>
											Boolean(sc?.ratings[c.criterionId]),
										).length;
										const hasDraftProgress =
											ratedCount > 0 ||
											Boolean(sc?.strength.trim()) ||
											Boolean(sc?.assessmentNote.trim());

										return (
											<TableRow key={item.id}>
												<TableCell className="px-5 py-3.5">
													<div className="flex items-center gap-3">
														<span className="flex size-8 shrink-0 items-center justify-center bg-secondary font-mono text-xs font-semibold text-primary">
															{item.candidateInitials}
														</span>
														<span className="font-semibold text-foreground">
															{item.candidateName}
														</span>
													</div>
												</TableCell>
												<TableCell className="px-5 py-3.5 text-sm text-foreground">
													{item.trackName}
												</TableCell>
												<TableCell className="px-5 py-3.5 text-sm text-muted-foreground">
													{formatRelativeInterviewDateTime(
														item.date,
														item.startMinute,
														todayDhaka,
													)}
												</TableCell>
												<TableCell className="px-5 py-3.5">
													<Badge
														variant="secondary"
														className={cn(
															"text-xs font-medium",
															hasDraftProgress
																? "bg-secondary text-primary"
																: "bg-warning/15 text-warning",
														)}
													>
														{hasDraftProgress
															? `Draft (${ratedCount}/${item.criteriaPrompts.length})`
															: "Not started"}
													</Badge>
												</TableCell>
												<TableCell className="px-5 py-3.5 text-right">
													<div className="flex flex-wrap items-center justify-end gap-2">
														<Button
															type="button"
															variant="ghost"
															size="sm"
															onClick={() => setGuideTrackId(item.trackId)}
															className="gap-1.5 text-xs text-muted-foreground hover:text-foreground"
														>
															<BookOpenIcon
																className="size-3.5"
																aria-hidden="true"
															/>
															Guide
														</Button>
														<Button asChild size="sm" className="gap-1.5">
															<AppLink href={MENTOR_ROUTES.scorecard(item.id)}>
																Complete scorecard
																<ArrowRightIcon
																	className="size-3.5"
																	aria-hidden="true"
																/>
															</AppLink>
														</Button>
													</div>
												</TableCell>
											</TableRow>
										);
									})}
								</TableBody>
							</Table>
						)}
					</div>
				) : null}

				{/* Tab 3: History */}
				{activeTab === "history" ? (
					<div className="border bg-card">
						{historyInterviews.length === 0 ? (
							<div className="px-6 py-12 text-center">
								<p className="text-sm font-medium text-foreground">
									No completed interview history yet.
								</p>
							</div>
						) : (
							<Table>
								<TableHeader>
									<TableRow className="bg-surface/70 hover:bg-surface/70">
										<TableHead className="px-5 py-3 text-xs font-semibold text-foreground">
											Candidate
										</TableHead>
										<TableHead className="px-5 py-3 text-xs font-semibold text-foreground">
											Career Track
										</TableHead>
										<TableHead className="px-5 py-3 text-xs font-semibold text-foreground">
											Date &amp; Time
										</TableHead>
										<TableHead className="px-5 py-3 text-xs font-semibold text-foreground">
											Status
										</TableHead>
										<TableHead className="px-5 py-3 text-right text-xs font-semibold text-foreground">
											Actions
										</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{historyInterviews.map((item) => {
										const itemDisputes = disputes.filter(
											(d) => d.interviewId === item.id,
										);
										const itemCorrections = corrections.filter(
											(c) => c.interviewId === item.id,
										);
										const hasActiveDispute = itemDisputes.some(
											(d) => d.status !== "resolved",
										);

										return (
											<TableRow key={item.id}>
												<TableCell className="px-5 py-3.5">
													<div className="flex items-center gap-3">
														<span className="flex size-8 shrink-0 items-center justify-center bg-secondary font-mono text-xs font-semibold text-primary">
															{item.candidateInitials}
														</span>
														<span className="font-semibold text-foreground">
															{item.candidateName}
														</span>
													</div>
												</TableCell>
												<TableCell className="px-5 py-3.5 text-sm text-foreground">
													{item.trackName}
												</TableCell>
												<TableCell className="px-5 py-3.5 text-sm text-muted-foreground">
													{formatScorecardDateTime(item.date, item.startMinute)}
												</TableCell>
												<TableCell className="px-5 py-3.5">
													<div className="flex flex-wrap items-center gap-1.5">
														<Badge
															variant="secondary"
															className="bg-success/15 text-xs font-medium text-success"
														>
															Submitted
														</Badge>
														{hasActiveDispute ? (
															<Badge
																variant="secondary"
																className="bg-warning/15 text-xs font-medium text-warning"
															>
																Dispute
															</Badge>
														) : null}
														{itemCorrections.length > 0 ? (
															<Badge
																variant="outline"
																className="text-xs font-normal text-muted-foreground"
															>
																{itemCorrections.length} correction
																{itemCorrections.length === 1 ? "" : "s"}
															</Badge>
														) : null}
													</div>
												</TableCell>
												<TableCell className="px-5 py-3.5 text-right">
													<div className="flex flex-wrap items-center justify-end gap-2">
														<Button
															type="button"
															variant="ghost"
															size="sm"
															onClick={() => {
																setDisputeInterview(item);
																setDisputeSheetMode("overview");
															}}
															className="text-xs text-muted-foreground hover:text-foreground"
														>
															{itemDisputes.length > 0 ||
															itemCorrections.length > 0
																? "Disputes & corrections"
																: "Request correction"}
														</Button>
														<Button
															asChild
															variant="outline"
															size="sm"
															className="gap-1.5 border-primary/25 text-primary hover:bg-secondary hover:text-primary"
														>
															<AppLink href={MENTOR_ROUTES.scorecard(item.id)}>
																View scorecard
																<ArrowRightIcon
																	className="size-3.5"
																	aria-hidden="true"
																/>
															</AppLink>
														</Button>
													</div>
												</TableCell>
											</TableRow>
										);
									})}
								</TableBody>
							</Table>
						)}
					</div>
				) : null}
			</div>

			{/* Preparation, Scoring Guide, and Disputes/Corrections Sheets */}
			<CandidatePreparationSheet
				interview={prepInterview}
				open={Boolean(prepInterview)}
				onOpenChange={(open) => {
					if (!open) setPrepInterview(null);
				}}
				onOpenScoringGuide={(trackId) => {
					setGuideTrackId(trackId);
				}}
			/>

			{guideTrackId ? (
				<ScoringGuideSheet
					trackId={guideTrackId}
					open={Boolean(guideTrackId)}
					onOpenChange={(open) => {
						if (!open) setGuideTrackId(null);
					}}
				/>
			) : null}

			<DisputeCorrectionSheet
				interview={disputeInterview}
				open={Boolean(disputeInterview)}
				onOpenChange={(open) => {
					if (!open) setDisputeInterview(null);
				}}
				initialMode={disputeSheetMode}
			/>
		</div>
	);
}
