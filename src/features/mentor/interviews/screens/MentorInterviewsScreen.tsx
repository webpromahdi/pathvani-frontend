"use client";

import {
	AlertTriangleIcon,
	ArrowRightIcon,
	BookOpenIcon,
	CalendarIcon,
	ChevronLeftIcon,
	ChevronRightIcon,
	ClipboardListIcon,
	ClockIcon,
	MessageSquareWarningIcon,
	VideoIcon,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { getErrorMessage } from "@/api/errors";
import AppLink from "@/components/shared/AppLink";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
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
import { toDhakaDateString } from "@/lib/dhaka-date";
import { cn } from "@/lib/utils";
import { resolveMentorOnboardingModel } from "../../lib/onboarding-state";
import {
	excludeNextInterviewFromUpcoming,
	formatCountdownToInterview,
	formatDhakaShortDayHeading,
	formatIsoSlotRangeDhaka,
	formatRelativeIsoDhaka,
	formatScorecardIsoDhaka,
	getInitialsFromName,
} from "../../lib/schedule-utils";
import CandidatePreparationSheet from "../../shared/components/CandidatePreparationSheet";
import DisputeCorrectionSheet from "../../shared/components/DisputeCorrectionSheet";
import ScoringGuideSheet from "../../shared/components/ScoringGuideSheet";
import {
	useMentorActionRequired,
	useMentorCalibrationAssessments,
	useMentorDashboardSummary,
	useMentorDisputesList,
	useMentorInterviewsList,
	useMentorNextInterview,
	useMentorProfile,
} from "../../shared/hooks/use-mentor-queries";
import { useMentorUi } from "../../shared/MentorUiContext";
import MentorOnboardingView from "../components/MentorOnboardingView";

const HISTORY_STATUS_LABEL: Record<string, string> = {
	completed: "Awaiting scorecard",
	cancelled: "Cancelled",
	no_show_candidate: "Candidate no-show",
	no_show_interviewer: "Interviewer no-show",
	tech_failure_redo: "Technical redo",
};

type InterviewsTab = "upcoming" | "pending" | "history";
const HISTORY_PAGE_SIZE = 10;

export default function MentorInterviewsScreen() {
	const { openProfileSheet } = useMentorUi();

	const [activeTab, setActiveTab] = useState<InterviewsTab>("upcoming");
	const [historyPage, setHistoryPage] = useState(1);
	const [prepInterviewId, setPrepInterviewId] = useState<string | null>(null);
	const [guideInterviewId, setGuideInterviewId] = useState<string | null>(null);
	const [disputeSheetState, setDisputeSheetState] = useState<{
		scorecardId: string;
		candidateName?: string;
		trackName?: string;
		mode: "overview" | "request_correction";
	} | null>(null);

	// Client-live clock (never evaluated directly during static prerender)
	const [nowMs, setNowMs] = useState<number | null>(null);
	useEffect(() => {
		setNowMs(Date.now());
		const timer = window.setInterval(() => setNowMs(Date.now()), 15_000);
		return () => window.clearInterval(timer);
	}, []);

	const profileQuery = useMentorProfile();
	const calibrationAssessmentsQuery = useMentorCalibrationAssessments({
		limit: 20,
	});
	const summaryQuery = useMentorDashboardSummary();
	const nextInterviewQuery = useMentorNextInterview();
	const actionRequiredQuery = useMentorActionRequired();
	const upcomingQuery = useMentorInterviewsList({
		scope: "upcoming",
		sortBy: "scheduledStartAt",
		sortOrder: "asc",
		page: 1,
		limit: 25,
	});
	const pendingQuery = useMentorInterviewsList({
		scope: "pending_scorecard",
		sortBy: "scheduledStartAt",
		sortOrder: "asc",
		page: 1,
		limit: 25,
	});
	const historyQuery = useMentorInterviewsList({
		scope: "history",
		sortBy: "scheduledStartAt",
		sortOrder: "desc",
		page: historyPage,
		limit: HISTORY_PAGE_SIZE,
	});
	const disputesQuery = useMentorDisputesList({ limit: 50 });

	const todayDhaka = useMemo(() => {
		if (summaryQuery.data?.asOfDate) {
			return toDhakaDateString(summaryQuery.data.asOfDate);
		}
		if (nowMs !== null) {
			return toDhakaDateString(new Date(nowMs));
		}
		return null;
	}, [nowMs, summaryQuery.data?.asOfDate]);

	const nextInterview = nextInterviewQuery.data ?? null;
	const upcomingExcludingNext = useMemo(
		() =>
			excludeNextInterviewFromUpcoming(
				upcomingQuery.data?.items ?? [],
				nextInterview,
			),
		[nextInterview, upcomingQuery.data?.items],
	);

	const pendingScorecards = pendingQuery.data?.items ?? [];
	const pendingCount =
		summaryQuery.data?.kpis.pendingScorecardsCount ?? pendingScorecards.length;

	const historyItems = historyQuery.data?.items ?? [];
	const historyMeta = historyQuery.data?.meta;
	const historyTotalPages = historyMeta
		? Math.max(1, Math.ceil(historyMeta.total / historyMeta.limit))
		: 1;

	const disputesByScorecardId = useMemo(() => {
		const map = new Map<
			string,
			{ disputes: number; openDisputes: number; corrections: number }
		>();
		for (const item of disputesQuery.data?.items ?? []) {
			const bucket = map.get(item.targetId) ?? {
				disputes: 0,
				openDisputes: 0,
				corrections: 0,
			};
			if (item.requestType === "score_dispute") {
				bucket.disputes += 1;
				if (item.status === "open" || item.status === "in_review") {
					bucket.openDisputes += 1;
				}
			} else if (item.requestType === "scorecard_correction") {
				bucket.corrections += 1;
			}
			map.set(item.targetId, bucket);
		}
		return map;
	}, [disputesQuery.data?.items]);

	const actionItems = actionRequiredQuery.data?.items ?? [];
	const calibrationAlert = actionItems.find(
		(a) =>
			a.type === "calibration_required" ||
			a.type === "calibration_expiring_soon",
	);
	const disputeAlertsCount = actionItems.filter(
		(a) => a.type === "dispute_response_needed",
	).length;

	const countdownLabel = useMemo(() => {
		if (!nextInterview) return null;
		if (nowMs === null) {
			if (nextInterview.status === "in_progress") return "In progress";
			if (nextInterview.minutesUntilStart <= 0) return "Starting now";
			return `Starts in ${nextInterview.minutesUntilStart} min`;
		}
		return formatCountdownToInterview(
			nextInterview.scheduledStartAt,
			nextInterview.status,
			nowMs,
		);
	}, [nextInterview, nowMs]);

	const onboardingModel = useMemo(() => {
		if (!profileQuery.data) return null;
		return resolveMentorOnboardingModel({
			profile: profileQuery.data,
			assessments: calibrationAssessmentsQuery.data?.items ?? [],
			nowMs: nowMs ?? undefined,
		});
	}, [calibrationAssessmentsQuery.data?.items, nowMs, profileQuery.data]);

	const hasExistingWork =
		pendingCount > 0 ||
		(upcomingQuery.data?.items.length ?? 0) > 0 ||
		(historyMeta?.total ?? historyItems.length) > 0 ||
		disputeAlertsCount > 0;

	const isInitialLoading =
		profileQuery.isPending ||
		(summaryQuery.isPending && nextInterviewQuery.isPending);

	if (isInitialLoading) {
		return <LoadingState label="Loading your interviews" />;
	}

	if (profileQuery.isError && summaryQuery.isError) {
		return (
			<ErrorState
				description={getErrorMessage(profileQuery.error ?? summaryQuery.error)}
				onRetry={() => {
					void profileQuery.refetch();
					void calibrationAssessmentsQuery.refetch();
					void summaryQuery.refetch();
					void nextInterviewQuery.refetch();
					void upcomingQuery.refetch();
					void pendingQuery.refetch();
				}}
			/>
		);
	}

	const isOnboardingMode = Boolean(
		onboardingModel?.isOnboardingMode && profileQuery.data,
	);

	return (
		<div className="flex flex-col gap-6">
			{isOnboardingMode && profileQuery.data && onboardingModel ? (
				<MentorOnboardingView
					profile={profileQuery.data}
					model={onboardingModel}
					todayDhaka={todayDhaka}
				/>
			) : (
				<>
					{/* Page Heading + Asia/Dhaka Date */}
					<div className="flex flex-wrap items-center justify-between gap-3">
						<h1 className="text-page font-bold tracking-tight text-foreground">
							My Interviews
						</h1>
						{todayDhaka ? (
							<div className="inline-flex items-center gap-2 text-sm text-muted-foreground">
								<CalendarIcon
									className="size-4 text-primary"
									aria-hidden="true"
								/>
								<span>{formatDhakaShortDayHeading(todayDhaka)}</span>
							</div>
						) : null}
					</div>
				</>
			)}

			{/* Conditional Alerts */}
			{((!isOnboardingMode && calibrationAlert) ||
				pendingCount > 0 ||
				disputeAlertsCount > 0) && (
				<div className="flex flex-col gap-2.5">
					{!isOnboardingMode && calibrationAlert ? (
						<div
							role="alert"
							className={cn(
								"flex flex-wrap items-center justify-between gap-3 border px-4 py-3 text-sm",
								calibrationAlert.severity === "critical"
									? "border-destructive/35 bg-destructive/10 text-destructive"
									: "border-warning/35 bg-warning/10 text-warning",
							)}
						>
							<div className="flex items-center gap-2.5 font-medium">
								<AlertTriangleIcon
									className="size-4 shrink-0"
									aria-hidden="true"
								/>
								<span>{calibrationAlert.message}</span>
							</div>
							<button
								type="button"
								onClick={() => openProfileSheet({ tab: "verification" })}
								className="inline-flex cursor-pointer items-center gap-1.5 font-semibold underline-offset-4 hover:underline"
							>
								View verification details
								<ArrowRightIcon className="size-3.5" aria-hidden="true" />
							</button>
						</div>
					) : null}

					{pendingCount > 0 ? (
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
									{pendingCount}{" "}
									{pendingCount === 1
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

					{disputeAlertsCount > 0 ? (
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
									{disputeAlertsCount}{" "}
									{disputeAlertsCount === 1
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

			{/* Next Interview Hero Card (shown only for active calibrated mentors) */}
			{!isOnboardingMode ? (
				nextInterview ? (
					<section
						aria-label="Next interview"
						className="relative overflow-hidden border border-brand-purple-strong border-t-2 border-t-highlight bg-brand-purple p-6 text-brand-white sm:p-7"
					>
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
										{getInitialsFromName(
											nextInterview.candidate?.fullName ?? "Candidate",
										)}
									</span>
									<div className="min-w-0">
										<h2 className="truncate text-2xl font-bold tracking-tight text-brand-white sm:text-[28px]">
											{nextInterview.candidate?.fullName ??
												"Assigned Candidate"}
										</h2>
										<p className="text-sm text-brand-white/85">
											{nextInterview.careerTrackName}
										</p>
									</div>
								</div>
								<p className="mt-1 inline-flex items-center gap-2 text-sm text-brand-white/90">
									<ClockIcon className="size-4 shrink-0" aria-hidden="true" />
									<span>
										{todayDhaka &&
										toDhakaDateString(nextInterview.scheduledStartAt) ===
											todayDhaka
											? "Today"
											: formatDhakaShortDayHeading(
													toDhakaDateString(nextInterview.scheduledStartAt),
												)}
										,{" "}
										{formatIsoSlotRangeDhaka(
											nextInterview.scheduledStartAt,
											nextInterview.scheduledEndAt,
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
										onClick={() =>
											setPrepInterviewId(nextInterview.interviewId)
										}
										className="h-10 border-brand-white/55 bg-brand-purple-strong/40 px-4 text-sm font-medium text-brand-white hover:bg-brand-white/15 hover:text-brand-white"
									>
										View preparation
									</Button>
									<Button
										asChild
										className="h-10 gap-2 bg-brand-white px-4 text-sm font-semibold text-brand-purple hover:bg-brand-white/90"
									>
										<AppLink
											href={MENTOR_ROUTES.interviewRoom(
												nextInterview.interviewId,
											)}
										>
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
								Publish 10-minute slots in My Availability so eligible learners
								can book a session with you.
							</p>
						</div>
						<Button asChild>
							<AppLink href={MENTOR_ROUTES.availability}>
								Manage availability
							</AppLink>
						</Button>
					</section>
				)
			) : null}

			{/* Tabs: Upcoming | Pending Scorecards | History (always shown when active, or in onboarding only when existing work/history is present) */}
			{!isOnboardingMode || hasExistingWork ? (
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
									label: `Pending Scorecards (${pendingCount})`,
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

					{/* Tab 1: Upcoming (excludes Next Interview hero to prevent duplicates) */}
					{activeTab === "upcoming" ? (
						<div className="border bg-card">
							{upcomingQuery.isPending ? (
								<div className="p-6">
									<LoadingState label="Loading upcoming interviews" />
								</div>
							) : upcomingQuery.isError ? (
								<div className="p-6">
									<ErrorState
										description={getErrorMessage(upcomingQuery.error)}
										onRetry={() => void upcomingQuery.refetch()}
									/>
								</div>
							) : upcomingExcludingNext.length === 0 ? (
								<div className="px-6 py-12 text-center">
									<p className="text-sm font-medium text-foreground">
										{nextInterview
											? "No additional upcoming interviews after your next session."
											: "No upcoming interviews scheduled."}
									</p>
									<p className="mt-1 text-xs text-muted-foreground">
										Only assigned candidates who booked your approved slots
										appear here.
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
										{upcomingExcludingNext.map((item) => {
											const name = item.candidate?.fullName ?? "Candidate";
											return (
												<TableRow key={item.interviewId}>
													<TableCell className="px-5 py-3.5">
														<div className="flex items-center gap-3">
															<span className="flex size-8 shrink-0 items-center justify-center bg-secondary font-mono text-xs font-semibold text-primary">
																{getInitialsFromName(name)}
															</span>
															<span className="font-semibold text-foreground">
																{name}
															</span>
														</div>
													</TableCell>
													<TableCell className="px-5 py-3.5 text-sm text-foreground">
														{item.careerTrackName}
													</TableCell>
													<TableCell className="px-5 py-3.5 text-sm text-muted-foreground">
														{formatRelativeIsoDhaka(
															item.scheduledStartAt,
															todayDhaka ?? undefined,
														)}
													</TableCell>
													<TableCell className="px-5 py-3.5 text-right">
														<Button
															type="button"
															variant="outline"
															size="sm"
															onClick={() =>
																setPrepInterviewId(item.interviewId)
															}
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
											);
										})}
									</TableBody>
								</Table>
							)}
						</div>
					) : null}

					{/* Tab 2: Pending Scorecards */}
					{activeTab === "pending" ? (
						<div className="border bg-card">
							{pendingQuery.isPending ? (
								<div className="p-6">
									<LoadingState label="Loading pending scorecards" />
								</div>
							) : pendingQuery.isError ? (
								<div className="p-6">
									<ErrorState
										description={getErrorMessage(pendingQuery.error)}
										onRetry={() => void pendingQuery.refetch()}
									/>
								</div>
							) : pendingScorecards.length === 0 ? (
								<div className="px-6 py-12 text-center">
									<p className="text-sm font-medium text-foreground">
										All scorecards are submitted.
									</p>
									<p className="mt-1 text-xs text-muted-foreground">
										Completed interviews awaiting evaluation appear here
										immediately after a session finishes.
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
											const name = item.candidate?.fullName ?? "Candidate";
											return (
												<TableRow key={item.interviewId}>
													<TableCell className="px-5 py-3.5">
														<div className="flex items-center gap-3">
															<span className="flex size-8 shrink-0 items-center justify-center bg-secondary font-mono text-xs font-semibold text-primary">
																{getInitialsFromName(name)}
															</span>
															<span className="font-semibold text-foreground">
																{name}
															</span>
														</div>
													</TableCell>
													<TableCell className="px-5 py-3.5 text-sm text-foreground">
														{item.careerTrackName}
													</TableCell>
													<TableCell className="px-5 py-3.5 text-sm text-muted-foreground">
														{formatRelativeIsoDhaka(
															item.scheduledStartAt,
															todayDhaka ?? undefined,
														)}
													</TableCell>
													<TableCell className="px-5 py-3.5">
														<Badge
															variant="secondary"
															className="bg-warning/15 text-xs font-medium text-warning"
														>
															Pending submission
														</Badge>
													</TableCell>
													<TableCell className="px-5 py-3.5 text-right">
														<div className="flex flex-wrap items-center justify-end gap-2">
															<Button
																type="button"
																variant="ghost"
																size="sm"
																onClick={() =>
																	setGuideInterviewId(item.interviewId)
																}
																className="gap-1.5 text-xs text-muted-foreground hover:text-foreground"
															>
																<BookOpenIcon
																	className="size-3.5"
																	aria-hidden="true"
																/>
																Guide
															</Button>
															<Button asChild size="sm" className="gap-1.5">
																<AppLink
																	href={MENTOR_ROUTES.scorecard(
																		item.interviewId,
																	)}
																>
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
							{historyQuery.isPending ? (
								<div className="p-6">
									<LoadingState label="Loading interview history" />
								</div>
							) : historyQuery.isError ? (
								<div className="p-6">
									<ErrorState
										description={getErrorMessage(historyQuery.error)}
										onRetry={() => void historyQuery.refetch()}
									/>
								</div>
							) : historyItems.length === 0 ? (
								<div className="px-6 py-12 text-center">
									<p className="text-sm font-medium text-foreground">
										No completed interview history yet.
									</p>
								</div>
							) : (
								<>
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
											{historyItems.map((item) => {
												const name = item.candidate?.fullName ?? "Candidate";
												const reviewStats = item.scorecardId
													? disputesByScorecardId.get(item.scorecardId)
													: undefined;

												return (
													<TableRow key={item.interviewId}>
														<TableCell className="px-5 py-3.5">
															<div className="flex items-center gap-3">
																<span className="flex size-8 shrink-0 items-center justify-center bg-secondary font-mono text-xs font-semibold text-primary">
																	{getInitialsFromName(name)}
																</span>
																<span className="font-semibold text-foreground">
																	{name}
																</span>
															</div>
														</TableCell>
														<TableCell className="px-5 py-3.5 text-sm text-foreground">
															{item.careerTrackName}
														</TableCell>
														<TableCell className="px-5 py-3.5 text-sm text-muted-foreground">
															{formatScorecardIsoDhaka(item.scheduledStartAt)}
														</TableCell>
														<TableCell className="px-5 py-3.5">
															<div className="flex flex-wrap items-center gap-1.5">
																<Badge
																	variant="secondary"
																	className={cn(
																		"text-xs font-medium",
																		item.scorecardStatus === "submitted"
																			? "bg-success/15 text-success"
																			: item.status === "completed"
																				? "bg-warning/15 text-warning"
																				: "bg-muted text-muted-foreground",
																	)}
																>
																	{item.scorecardStatus === "submitted"
																		? "Submitted"
																		: (HISTORY_STATUS_LABEL[item.status] ??
																			item.status.replaceAll("_", " "))}
																</Badge>
																{(reviewStats?.openDisputes ?? 0) > 0 ? (
																	<Badge
																		variant="secondary"
																		className="bg-warning/15 text-xs font-medium text-warning"
																	>
																		Dispute
																	</Badge>
																) : null}
																{(reviewStats?.corrections ?? 0) > 0 ? (
																	<Badge
																		variant="outline"
																		className="text-xs font-normal text-muted-foreground"
																	>
																		{reviewStats?.corrections} correction
																		{reviewStats?.corrections === 1 ? "" : "s"}
																	</Badge>
																) : null}
															</div>
														</TableCell>
														<TableCell className="px-5 py-3.5 text-right">
															<div className="flex flex-wrap items-center justify-end gap-2">
																{item.scorecardId ? (
																	<Button
																		type="button"
																		variant="ghost"
																		size="sm"
																		onClick={() =>
																			setDisputeSheetState({
																				scorecardId: item.scorecardId as string,
																				candidateName: name,
																				trackName: item.careerTrackName,
																				mode:
																					(reviewStats?.disputes ?? 0) > 0 ||
																					(reviewStats?.corrections ?? 0) > 0
																						? "overview"
																						: "request_correction",
																			})
																		}
																		className="text-xs text-muted-foreground hover:text-foreground"
																	>
																		{(reviewStats?.disputes ?? 0) > 0 ||
																		(reviewStats?.corrections ?? 0) > 0
																			? "Disputes & corrections"
																			: "Request correction"}
																	</Button>
																) : null}
																{item.status === "completed" ? (
																	<Button
																		asChild
																		variant="outline"
																		size="sm"
																		className="gap-1.5 border-primary/25 text-primary hover:bg-secondary hover:text-primary"
																	>
																		<AppLink
																			href={MENTOR_ROUTES.scorecard(
																				item.interviewId,
																			)}
																		>
																			{item.scorecardStatus === "submitted"
																				? "View scorecard"
																				: "Complete scorecard"}
																			<ArrowRightIcon
																				className="size-3.5"
																				aria-hidden="true"
																			/>
																		</AppLink>
																	</Button>
																) : (
																	<Button
																		type="button"
																		variant="outline"
																		size="sm"
																		onClick={() =>
																			setPrepInterviewId(item.interviewId)
																		}
																	>
																		Details
																	</Button>
																)}
															</div>
														</TableCell>
													</TableRow>
												);
											})}
										</TableBody>
									</Table>

									{historyTotalPages > 1 ? (
										<div className="flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3 text-xs text-muted-foreground">
											<p className="tabular-nums">
												Total {historyMeta?.total ?? historyItems.length}{" "}
												interviews
											</p>
											<div className="flex items-center gap-2">
												<Button
													type="button"
													variant="outline"
													size="sm"
													disabled={historyPage <= 1}
													onClick={() =>
														setHistoryPage((p) => Math.max(1, p - 1))
													}
													className="h-8 gap-1 px-2.5 text-xs"
												>
													<ChevronLeftIcon
														className="size-3.5"
														aria-hidden="true"
													/>
													Previous
												</Button>
												<span className="px-2 font-medium tabular-nums text-foreground">
													{historyPage} / {historyTotalPages}
												</span>
												<Button
													type="button"
													variant="outline"
													size="sm"
													disabled={historyPage >= historyTotalPages}
													onClick={() =>
														setHistoryPage((p) =>
															Math.min(historyTotalPages, p + 1),
														)
													}
													className="h-8 gap-1 px-2.5 text-xs"
												>
													Next
													<ChevronRightIcon
														className="size-3.5"
														aria-hidden="true"
													/>
												</Button>
											</div>
										</div>
									) : null}
								</>
							)}
						</div>
					) : null}
				</div>
			) : null}

			{/* Preparation, Scoring Guide, and Disputes/Corrections Sheets */}
			<CandidatePreparationSheet
				interviewId={prepInterviewId}
				open={Boolean(prepInterviewId)}
				onOpenChange={(open) => {
					if (!open) setPrepInterviewId(null);
				}}
				onOpenScoringGuide={(id) => {
					setGuideInterviewId(id);
				}}
			/>

			<ScoringGuideSheet
				interviewId={guideInterviewId}
				open={Boolean(guideInterviewId)}
				onOpenChange={(open) => {
					if (!open) setGuideInterviewId(null);
				}}
			/>

			<DisputeCorrectionSheet
				scorecardId={disputeSheetState?.scorecardId ?? null}
				candidateName={disputeSheetState?.candidateName}
				trackName={disputeSheetState?.trackName}
				open={Boolean(disputeSheetState)}
				onOpenChange={(open) => {
					if (!open) setDisputeSheetState(null);
				}}
				initialMode={disputeSheetState?.mode ?? "overview"}
			/>
		</div>
	);
}
