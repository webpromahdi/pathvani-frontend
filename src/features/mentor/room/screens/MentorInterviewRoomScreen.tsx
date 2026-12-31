"use client";

import {
	AlertTriangleIcon,
	ArrowLeftIcon,
	ArrowRightIcon,
	BookOpenIcon,
	ClockIcon,
	FlagIcon,
	LockIcon,
	MicIcon,
	MicOffIcon,
	PhoneOffIcon,
	SettingsIcon,
	ShieldCheckIcon,
	SparklesIcon,
	VideoIcon,
	VideoOffIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import AppLink from "@/components/shared/AppLink";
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
import ParticipantAvatar from "@/features/learner/interviews/components/ParticipantAvatar";
import { formatClockMmSs } from "@/features/learner/interviews/lib/eligibility";
import { cn } from "@/lib/utils";
import ScoringGuideSheet from "../../shared/components/ScoringGuideSheet";
import { useMentorStore } from "../../store/MentorStoreContext";
import { type MentorIssueCategory, SCORING_LEVELS } from "../../types";

const TOTAL_DURATION_SECONDS = 10 * 60;

const SIMULATED_MICS = [
	{ id: "mic-default", label: "Built-in Studio Microphone (Simulated)" },
	{ id: "mic-headset", label: "USB Headset Microphone (Simulated)" },
];

const SIMULATED_CAMERAS = [
	{ id: "cam-default", label: "HD Webcam 1080p (Simulated)" },
	{ id: "cam-external", label: "External USB Camera (Simulated)" },
];

interface MentorInterviewRoomScreenProps {
	interviewId: string;
}

export default function MentorInterviewRoomScreen({
	interviewId,
}: MentorInterviewRoomScreenProps) {
	const router = useRouter();
	const { user } = useSession();
	const {
		interviews,
		profile,
		markInterviewInProgress,
		completeInterview,
		reportInterviewIssue,
	} = useMentorStore();

	const interview = interviews.find((item) => item.id === interviewId) ?? null;

	const [remainingSeconds, setRemainingSeconds] = useState(
		TOTAL_DURATION_SECONDS,
	);
	const [micEnabled, setMicEnabled] = useState(true);
	const [cameraEnabled, setCameraEnabled] = useState(true);
	const [selectedMic, setSelectedMic] = useState(SIMULATED_MICS[0].id);
	const [selectedCam, setSelectedCam] = useState(SIMULATED_CAMERAS[0].id);

	const [criterionIndex, setCriterionIndex] = useState(0);
	const [settingsOpen, setSettingsOpen] = useState(false);
	const [reportOpen, setReportOpen] = useState(false);
	const [endDialogOpen, setEndDialogOpen] = useState(false);
	const [guideSheetOpen, setGuideSheetOpen] = useState(false);

	const [issueCategory, setIssueCategory] =
		useState<MentorIssueCategory>("technical_failure");
	const [issueNote, setIssueNote] = useState("");
	const [timerCompleted, setTimerCompleted] = useState(false);

	useEffect(() => {
		if (!interview) return;
		if (interview.status === "upcoming") {
			markInterviewInProgress(interview.id);
		}
	}, [interview, markInterviewInProgress]);

	const handleCompleteAndOpenScorecard = useCallback(() => {
		if (!interview) return;
		completeInterview(interview.id);
		router.push(MENTOR_ROUTES.scorecard(interview.id));
	}, [completeInterview, interview, router]);

	// 10-minute live countdown timer
	useEffect(() => {
		if (!interview || timerCompleted) return;
		const interval = window.setInterval(() => {
			setRemainingSeconds((prev) => {
				if (prev <= 1) {
					setTimerCompleted(true);
					return 0;
				}
				return prev - 1;
			});
		}, 1000);
		return () => window.clearInterval(interval);
	}, [interview, timerCompleted]);

	useEffect(() => {
		if (!timerCompleted || !interview) return;
		toast.info("10-minute interview complete. Opening Mentor Scorecard.");
		handleCompleteAndOpenScorecard();
	}, [handleCompleteAndOpenScorecard, interview, timerCompleted]);

	if (!interview) {
		return (
			<div className="mx-auto flex min-h-svh max-w-lg flex-col items-center justify-center gap-4 px-6 text-center">
				<h1 className="text-xl font-bold text-foreground">
					Interview not found
				</h1>
				<p className="text-sm text-muted-foreground">
					This interview is not assigned to your mentor schedule.
				</p>
				<Button asChild variant="outline">
					<AppLink href={MENTOR_ROUTES.home}>
						<ArrowLeftIcon className="mr-1.5 size-4" aria-hidden="true" />
						Back to My Interviews
					</AppLink>
				</Button>
			</div>
		);
	}

	const prompts = interview.criteriaPrompts;
	const safeIndex = Math.min(criterionIndex, Math.max(0, prompts.length - 1));
	const activePrompt = prompts[safeIndex];
	const isLastQuestion = safeIndex >= prompts.length - 1;
	const mentorName = user?.fullName ?? profile.displayName;
	const isLowTime = remainingSeconds <= 60;

	const handleSubmitIssue = (e: React.FormEvent) => {
		e.preventDefault();
		if (issueNote.trim().length < 5) {
			toast.error("Please add a brief note describing the issue.");
			return;
		}
		reportInterviewIssue({
			interviewId: interview.id,
			category: issueCategory,
			note: issueNote,
		});
		setIssueNote("");
		setReportOpen(false);
		toast.success(
			issueCategory === "technical_failure" ||
				issueCategory === "audio_video_disruption"
				? "Issue recorded. Technical failures qualify for a redo without candidate penalty."
				: "Issue report recorded for Platform Admin review.",
		);
	};

	return (
		<div className="flex min-h-svh flex-col bg-background">
			{/* Top Header Bar */}
			<header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b bg-background px-4 sm:px-6">
				<div className="flex min-w-0 items-center gap-3">
					<BrandLogo decorative className="h-6 shrink-0" />
					<span
						className="hidden h-5 w-px bg-border sm:inline-block"
						aria-hidden="true"
					/>
					<h1 className="truncate text-sm font-bold tracking-tight text-foreground sm:text-base">
						{interview.trackName}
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

			{/* Main 2-Column Stage: Simulated 1-on-1 Video + Mentor-Only Interview Guide */}
			<main id="main" className="flex min-h-0 flex-1 flex-col lg:flex-row">
				{/* Left: 1-on-1 Video Stage (Zero observers, zero recording) */}
				<div className="flex min-w-0 flex-1 flex-col bg-surface/50 p-3 sm:p-5">
					<div className="relative flex min-h-80 flex-1 flex-col items-center justify-center overflow-hidden border bg-surface-strong sm:min-h-[440px]">
						{/* Subtle simulated room lighting gradient using semantic tokens */}
						<div
							aria-hidden="true"
							className="pointer-events-none absolute inset-0 bg-radial from-primary/10 via-transparent to-transparent"
						/>

						{/* Simulated Candidate Camera Feed */}
						<div className="relative flex flex-col items-center justify-center gap-3 px-6 text-center">
							<div className="relative">
								<ParticipantAvatar
									name={interview.candidateName}
									initials={interview.candidateInitials}
									size="xl"
									className="ring-4 ring-primary/20"
								/>
								<span
									aria-hidden="true"
									className="absolute right-1 bottom-1 flex size-4 items-center justify-center rounded-full bg-success ring-2 ring-background"
								/>
							</div>
							<div>
								<p className="text-base font-semibold text-foreground">
									{interview.candidateName}
								</p>
								<p className="mt-0.5 text-xs text-muted-foreground">
									Simulated 1-on-1 live feed · {interview.trackName}
								</p>
							</div>
						</div>

						{/* Candidate Nameplate (Bottom-Left) */}
						<div className="absolute bottom-3 left-3 inline-flex items-center gap-2 bg-black/70 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-xs">
							<MicIcon
								className="size-3.5 text-emerald-300"
								aria-hidden="true"
							/>
							<span>{interview.candidateName} · Candidate</span>
						</div>

						{/* Mentor PiP Self-View Tile (Bottom-Right) */}
						<div className="absolute right-3 bottom-3 flex aspect-4/3 w-36 flex-col items-center justify-center overflow-hidden border-2 border-background bg-card shadow-lg sm:w-52">
							{cameraEnabled ? (
								<div className="flex size-full flex-col items-center justify-center gap-1.5 bg-secondary/45 p-3 text-center">
									<ParticipantAvatar
										name={mentorName}
										size="md"
										className="ring-2 ring-primary/25"
									/>
									<span className="text-[11px] text-muted-foreground">
										Camera preview on
									</span>
								</div>
							) : (
								<div className="flex size-full flex-col items-center justify-center gap-1.5 bg-muted p-3 text-center">
									<VideoOffIcon
										className="size-5 text-muted-foreground"
										aria-hidden="true"
									/>
									<span className="text-[11px] text-muted-foreground">
										Camera off
									</span>
								</div>
							)}
							<div className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 bg-black/70 px-2 py-0.5 text-[11px] font-medium text-white">
								{micEnabled ? (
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

				{/* Right: Mentor-Only Interview Guide */}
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
						<span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
							<LockIcon className="size-3.5" aria-hidden="true" />
							Only you
						</span>
					</div>

					<ScrollArea className="min-h-0 flex-1">
						<div className="flex flex-col gap-4 p-5">
							{activePrompt ? (
								<>
									{/* Active Criterion Card */}
									<div className="border border-primary/15 bg-secondary/75 p-4">
										<p className="font-mono text-[11px] font-semibold tracking-[0.1em] text-primary uppercase">
											Criterion {safeIndex + 1} of {prompts.length}
										</p>
										<h3 className="mt-1 text-lg font-bold tracking-tight text-foreground">
											{activePrompt.criterionName}
										</h3>
										<p className="mt-2 text-sm leading-relaxed text-foreground/90">
											{activePrompt.question}
										</p>
									</div>

									{/* Collapsible Reference Answer, Follow-up Questions, Scoring Guide */}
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
												{activePrompt.referenceAnswer}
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
												<ul className="list-disc space-y-2 pl-4 text-sm text-muted-foreground">
													{activePrompt.followUpQuestions.map((q) => (
														<li key={q}>{q}</li>
													))}
												</ul>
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
												<div className="flex flex-col gap-2.5">
													{SCORING_LEVELS.map((lvl) => (
														<div
															key={lvl.value}
															className="border bg-surface p-2.5 text-xs"
														>
															<p className="font-semibold text-primary">
																{lvl.label}
															</p>
															<p className="mt-0.5 leading-relaxed text-muted-foreground">
																{activePrompt.scoringNotes[lvl.value]}
															</p>
														</div>
													))}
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
														Open full track Scoring Guide
													</Button>
												</div>
											</AccordionContent>
										</AccordionItem>
									</Accordion>
								</>
							) : null}
						</div>
					</ScrollArea>

					{/* Next Question / Criterion Navigation Footer */}
					<div className="flex flex-col gap-2 border-t p-5">
						<div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
							<div className="flex items-center gap-1.5">
								{prompts.map((p, idx) => (
									<button
										key={p.criterionId}
										type="button"
										onClick={() => setCriterionIndex(idx)}
										aria-label={`Jump to criterion ${idx + 1}: ${p.criterionName}`}
										className={cn(
											"h-1.5 cursor-pointer transition-all",
											idx === safeIndex
												? "w-6 bg-primary"
												: "w-3 bg-border hover:bg-primary/50",
										)}
									/>
								))}
							</div>
							{safeIndex > 0 ? (
								<button
									type="button"
									onClick={() => setCriterionIndex((i) => Math.max(0, i - 1))}
									className="cursor-pointer font-medium text-primary underline-offset-4 hover:underline"
								>
									Previous
								</button>
							) : null}
						</div>

						{isLastQuestion ? (
							<Button
								type="button"
								size="lg"
								onClick={() => setEndDialogOpen(true)}
								className="h-11 w-full gap-2 text-sm font-semibold"
							>
								Complete &amp; open scorecard
								<ArrowRightIcon className="size-4" aria-hidden="true" />
							</Button>
						) : (
							<Button
								type="button"
								size="lg"
								onClick={() =>
									setCriterionIndex((i) => Math.min(prompts.length - 1, i + 1))
								}
								className="h-11 w-full gap-2 text-sm font-semibold"
							>
								Next question
								<ArrowRightIcon className="size-4" aria-hidden="true" />
							</Button>
						)}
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
						variant={micEnabled ? "outline" : "secondary"}
						size="lg"
						onClick={() => {
							setMicEnabled((prev) => !prev);
							toast.info(
								micEnabled
									? "Microphone muted (simulated)."
									: "Microphone active (simulated).",
							);
						}}
						aria-label={micEnabled ? "Mute microphone" : "Unmute microphone"}
						title={micEnabled ? "Mute microphone" : "Unmute microphone"}
						className="h-10 w-12 px-0"
					>
						{micEnabled ? (
							<MicIcon className="size-4 text-foreground" />
						) : (
							<MicOffIcon className="size-4 text-destructive" />
						)}
					</Button>

					<Button
						type="button"
						variant={cameraEnabled ? "outline" : "secondary"}
						size="lg"
						onClick={() => {
							setCameraEnabled((prev) => !prev);
							toast.info(
								cameraEnabled
									? "Camera turned off (simulated)."
									: "Camera turned on (simulated).",
							);
						}}
						aria-label={cameraEnabled ? "Turn camera off" : "Turn camera on"}
						title={cameraEnabled ? "Turn camera off" : "Turn camera on"}
						className="h-10 w-12 px-0"
					>
						{cameraEnabled ? (
							<VideoIcon className="size-4 text-foreground" />
						) : (
							<VideoOffIcon className="size-4 text-destructive" />
						)}
					</Button>

					<Button
						type="button"
						variant="outline"
						size="lg"
						onClick={() => setSettingsOpen(true)}
						aria-label="Audio and video settings"
						title="Device settings"
						className="h-10 w-12 px-0"
					>
						<SettingsIcon className="size-4" />
					</Button>

					<Button
						type="button"
						size="lg"
						onClick={() => setEndDialogOpen(true)}
						className="h-10 gap-2 bg-destructive px-5 text-sm font-semibold text-destructive-foreground hover:bg-destructive/90"
					>
						<PhoneOffIcon className="size-4" aria-hidden="true" />
						End interview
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

			{/* Simulated Device Settings Dialog */}
			<Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
				<DialogContent className="sm:max-w-md">
					<DialogHeader>
						<DialogTitle>Session &amp; device settings</DialogTitle>
						<DialogDescription>
							Simulated local media controls for prototype preview. No real
							audio or video stream is captured.
						</DialogDescription>
					</DialogHeader>
					<div className="flex flex-col gap-4 py-1">
						<div className="flex flex-col gap-1.5">
							<Label htmlFor="mentor-mic-select">Microphone</Label>
							<Select value={selectedMic} onValueChange={setSelectedMic}>
								<SelectTrigger id="mentor-mic-select">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{SIMULATED_MICS.map((m) => (
										<SelectItem key={m.id} value={m.id}>
											{m.label}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>

						<div className="flex flex-col gap-1.5">
							<Label htmlFor="mentor-cam-select">Camera</Label>
							<Select value={selectedCam} onValueChange={setSelectedCam}>
								<SelectTrigger id="mentor-cam-select">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{SIMULATED_CAMERAS.map((c) => (
										<SelectItem key={c.id} value={c.id}>
											{c.label}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>

						<div className="flex items-center gap-2 border bg-surface px-3 py-2 text-xs text-muted-foreground">
							<ShieldCheckIcon
								className="size-4 shrink-0 text-primary"
								aria-hidden="true"
							/>
							<span>
								Live 1-on-1 only · No observers and no recording saved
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
							without penalty. Reports are logged for Platform Admin review.
						</DialogDescription>
					</DialogHeader>
					<form
						onSubmit={handleSubmitIssue}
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
									<SelectItem value="technical_failure">
										Technical failure (qualifies for redo)
									</SelectItem>
									<SelectItem value="audio_video_disruption">
										Audio / video disruption (qualifies for redo)
									</SelectItem>
									<SelectItem value="candidate_no_show">
										Candidate no-show
									</SelectItem>
									<SelectItem value="policy_concern">
										Conduct or policy concern
									</SelectItem>
								</SelectContent>
							</Select>
						</div>

						<div className="flex flex-col gap-1.5">
							<Label htmlFor="issue-note">Details</Label>
							<Textarea
								id="issue-note"
								rows={3}
								value={issueNote}
								onChange={(e) => setIssueNote(e.target.value)}
								placeholder="Summarize what happened and how much time remained..."
							/>
						</div>

						<DialogFooter>
							<Button
								type="button"
								variant="outline"
								onClick={() => setReportOpen(false)}
							>
								Cancel
							</Button>
							<Button type="submit">Submit report</Button>
						</DialogFooter>
					</form>
				</DialogContent>
			</Dialog>

			{/* End Interview Confirmation -> Opens 05 Scorecard */}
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
							This marks the 1-on-1 session with{" "}
							<strong className="font-medium text-foreground">
								{interview.candidateName}
							</strong>{" "}
							as completed and opens the Mentor Scorecard so you can record your
							ratings while details are fresh.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>Continue session</AlertDialogCancel>
						<AlertDialogAction onClick={handleCompleteAndOpenScorecard}>
							End &amp; open scorecard
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>

			<ScoringGuideSheet
				trackId={interview.trackId}
				open={guideSheetOpen}
				onOpenChange={setGuideSheetOpen}
			/>
		</div>
	);
}
