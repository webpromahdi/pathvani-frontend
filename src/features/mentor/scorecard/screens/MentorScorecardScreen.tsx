"use client";

import {
	AlertTriangleIcon,
	ArrowLeftIcon,
	ArrowRightIcon,
	BookOpenIcon,
	CheckCircle2Icon,
	ChevronDownIcon,
	FileEditIcon,
	Loader2Icon,
	LockIcon,
	PlusIcon,
	SparklesIcon,
	XIcon,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import AppLink from "@/components/shared/AppLink";
import BrandLogo from "@/components/shared/BrandLogo";
import ModeToggle from "@/components/shared/ModeToggle";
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
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { MENTOR_ROUTES } from "@/config/routes";
import { useSession } from "@/features/auth/hooks/use-session";
import { useDebouncedCallback } from "@/hooks/use-debounced-callback";
import {
	formatDhakaDateDayMonthYear,
	formatDhakaTimeShort,
} from "@/lib/dhaka-date";
import { cn } from "@/lib/utils";
import {
	canSubmitQualifyingScorecard,
	formatScorecardDateTime,
	generateSimulatedAiNote,
	isScorecardReadyForSubmission,
	SCORING_LEVEL_LABELS,
} from "../../lib/schedule-utils";
import DisputeCorrectionSheet from "../../shared/components/DisputeCorrectionSheet";
import ProfileVerificationSheet from "../../shared/components/ProfileVerificationSheet";
import ScoringGuideSheet from "../../shared/components/ScoringGuideSheet";
import { useMentorStore } from "../../store/MentorStoreContext";
import {
	type MentorScorecard,
	SCORING_LEVELS,
	type ScoringLevel,
} from "../../types";

interface MentorScorecardScreenProps {
	interviewId: string;
}

export default function MentorScorecardScreen({
	interviewId,
}: MentorScorecardScreenProps) {
	const { user } = useSession();
	const {
		profile,
		interviews,
		scorecards,
		recoveredDraftIds,
		scoringGuides,
		corrections,
		disputes,
		saveScorecardDraft,
		submitScorecard,
		profileSheetOpen,
		setProfileSheetOpen,
	} = useMentorStore();

	const interview = interviews.find((item) => item.id === interviewId) ?? null;
	const storedScorecard = scorecards[interviewId];
	const guide = interview ? scoringGuides[interview.trackId] : null;
	const isSubmitted = storedScorecard?.status === "submitted";

	const [ratings, setRatings] = useState<Record<string, ScoringLevel | null>>(
		() => {
			if (storedScorecard) return storedScorecard.ratings;
			const empty: Record<string, ScoringLevel | null> = {};
			for (const c of interview?.criteriaPrompts ?? []) {
				empty[c.criterionId] = null;
			}
			return empty;
		},
	);
	const [strength, setStrength] = useState(storedScorecard?.strength ?? "");
	const [improvement, setImprovement] = useState(
		storedScorecard?.improvement ?? "",
	);
	const [assessmentNote, setAssessmentNote] = useState(
		storedScorecard?.assessmentNote ?? "",
	);
	const [mustHaveFlags, setMustHaveFlags] = useState<string[]>(
		storedScorecard?.mustHaveFlags ?? [],
	);
	const [recommendedTopics, setRecommendedTopics] = useState<string[]>(
		storedScorecard?.recommendedTopics ?? [],
	);
	const [aiDraftUsed, setAiDraftUsed] = useState(
		storedScorecard?.aiDraftUsed ?? false,
	);
	const [customTopic, setCustomTopic] = useState("");
	const [isDraftingAi, setIsDraftingAi] = useState(false);
	const [lastSavedLabel, setLastSavedLabel] = useState<string | null>(null);

	const [guideOpen, setGuideOpen] = useState(false);
	const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
	const [correctionOpen, setCorrectionOpen] = useState(false);

	// Hydrate state if recovered draft finishes loading on client mount
	const syncedTimestampRef = useRef<string | undefined>(
		storedScorecard?.updatedAtIso,
	);
	useEffect(() => {
		if (!storedScorecard) return;
		if (storedScorecard.updatedAtIso === syncedTimestampRef.current) return;
		syncedTimestampRef.current = storedScorecard.updatedAtIso;
		setRatings(storedScorecard.ratings);
		setStrength(storedScorecard.strength);
		setImprovement(storedScorecard.improvement);
		setAssessmentNote(storedScorecard.assessmentNote);
		setMustHaveFlags(storedScorecard.mustHaveFlags);
		setRecommendedTopics(storedScorecard.recommendedTopics);
		setAiDraftUsed(storedScorecard.aiDraftUsed);
	}, [storedScorecard]);

	const debouncedAutosave = useDebouncedCallback(
		(payload: {
			ratings: Record<string, ScoringLevel | null>;
			strength: string;
			improvement: string;
			assessmentNote: string;
			mustHaveFlags: string[];
			recommendedTopics: string[];
			aiDraftUsed: boolean;
		}) => {
			if (!interview || isSubmitted) return;
			saveScorecardDraft(interview.id, payload);
			setLastSavedLabel(formatDhakaTimeShort(new Date().toISOString()));
		},
		450,
	);

	const scheduleAutosave = (
		overrides?: Partial<{
			ratings: Record<string, ScoringLevel | null>;
			strength: string;
			improvement: string;
			assessmentNote: string;
			mustHaveFlags: string[];
			recommendedTopics: string[];
			aiDraftUsed: boolean;
		}>,
	) => {
		if (isSubmitted) return;
		debouncedAutosave.debounced({
			ratings: overrides?.ratings ?? ratings,
			strength: overrides?.strength ?? strength,
			improvement: overrides?.improvement ?? improvement,
			assessmentNote: overrides?.assessmentNote ?? assessmentNote,
			mustHaveFlags: overrides?.mustHaveFlags ?? mustHaveFlags,
			recommendedTopics: overrides?.recommendedTopics ?? recommendedTopics,
			aiDraftUsed: overrides?.aiDraftUsed ?? aiDraftUsed,
		});
	};

	const submissionGate = useMemo(
		() => canSubmitQualifyingScorecard(profile),
		[profile],
	);

	const currentDraftObj: MentorScorecard | null = interview
		? {
				interviewId: interview.id,
				status: isSubmitted ? "submitted" : "draft",
				ratings,
				strength,
				improvement,
				assessmentNote,
				mustHaveFlags,
				recommendedTopics,
				aiDraftUsed,
				updatedAtIso: storedScorecard?.updatedAtIso ?? new Date().toISOString(),
				submittedAtIso: storedScorecard?.submittedAtIso,
				countedTowardVerification: true,
			}
		: null;

	const readinessCheck = useMemo(() => {
		if (!interview || !currentDraftObj) {
			return { ready: false, missing: [] as string[] };
		}
		return isScorecardReadyForSubmission(interview, currentDraftObj);
	}, [currentDraftObj, interview]);

	if (!interview || !guide) {
		return (
			<div className="mx-auto flex min-h-svh max-w-lg flex-col items-center justify-center gap-4 px-6 text-center">
				<h1 className="text-xl font-bold text-foreground">
					Scorecard not found
				</h1>
				<p className="text-sm text-muted-foreground">
					This interview is not assigned to your mentor workspace.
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

	const interviewCorrections = corrections.filter(
		(c) => c.interviewId === interview.id,
	);
	const interviewDisputes = disputes.filter(
		(d) => d.interviewId === interview.id,
	);
	const availableTopics = guide.recommendedTopicPool.filter(
		(t) => !recommendedTopics.includes(t),
	);

	const handleRateCriterion = (criterionId: string, level: ScoringLevel) => {
		if (isSubmitted) return;
		const nextRatings = { ...ratings, [criterionId]: level };
		setRatings(nextRatings);
		scheduleAutosave({ ratings: nextRatings });
	};

	const handleToggleMustHaveFlag = (skill: string) => {
		if (isSubmitted) return;
		const nextFlags = mustHaveFlags.includes(skill)
			? mustHaveFlags.filter((s) => s !== skill)
			: [...mustHaveFlags, skill];
		setMustHaveFlags(nextFlags);
		scheduleAutosave({ mustHaveFlags: nextFlags });
	};

	const handleAddTopic = (topic: string) => {
		if (isSubmitted) return;
		const trimmed = topic.trim();
		if (!trimmed || recommendedTopics.includes(trimmed)) return;
		const nextTopics = [...recommendedTopics, trimmed];
		setRecommendedTopics(nextTopics);
		setCustomTopic("");
		scheduleAutosave({ recommendedTopics: nextTopics });
	};

	const handleRemoveTopic = (topic: string) => {
		if (isSubmitted) return;
		const nextTopics = recommendedTopics.filter((t) => t !== topic);
		setRecommendedTopics(nextTopics);
		scheduleAutosave({ recommendedTopics: nextTopics });
	};

	const handleDraftWithAi = () => {
		if (isSubmitted || isDraftingAi) return;
		setIsDraftingAi(true);
		window.setTimeout(() => {
			const synthesized = generateSimulatedAiNote({
				candidateName: interview.candidateName,
				criteria: interview.criteriaPrompts.map((p) => ({
					id: p.criterionId,
					name: p.criterionName,
				})),
				ratings,
				strength,
				improvement,
				recommendedTopics,
			});
			setAssessmentNote(synthesized);
			setAiDraftUsed(true);
			setIsDraftingAi(false);
			saveScorecardDraft(interview.id, {
				ratings,
				strength,
				improvement,
				assessmentNote: synthesized,
				mustHaveFlags,
				recommendedTopics,
				aiDraftUsed: true,
			});
			setLastSavedLabel(formatDhakaTimeShort(new Date().toISOString()));
			toast.success(
				"Simulated AI draft generated. Review and approve before submitting.",
			);
		}, 420);
	};

	const handleSaveDraftClick = () => {
		if (isSubmitted) return;
		debouncedAutosave.cancel();
		saveScorecardDraft(interview.id, {
			ratings,
			strength,
			improvement,
			assessmentNote,
			mustHaveFlags,
			recommendedTopics,
			aiDraftUsed,
		});
		setLastSavedLabel(formatDhakaTimeShort(new Date().toISOString()));
		toast.success("Scorecard draft saved locally for recovery.");
	};

	const handleOpenReviewDialog = () => {
		if (!submissionGate.allowed) {
			toast.error(
				submissionGate.reason ??
					"Current verification and calibration are required before submission.",
			);
			return;
		}
		if (!readinessCheck.ready) {
			toast.error(readinessCheck.missing[0] ?? "Complete all required fields.");
			return;
		}
		setConfirmSubmitOpen(true);
	};

	const handleConfirmSubmit = () => {
		debouncedAutosave.cancel();
		const res = submitScorecard(interview.id, {
			ratings,
			strength,
			improvement,
			assessmentNote,
			mustHaveFlags,
			recommendedTopics,
			aiDraftUsed,
		});
		setConfirmSubmitOpen(false);
		if (!res.ok) {
			toast.error(res.error ?? "Unable to submit scorecard.");
			return;
		}
		toast.success(
			"Mentor Scorecard submitted and locked. Candidate mastery and weekly earnings updated.",
		);
	};

	return (
		<div className="flex min-h-svh flex-col bg-background">
			{/* Top Bar */}
			<header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b bg-background px-4 sm:px-6">
				<div className="flex min-w-0 items-center gap-3">
					<BrandLogo decorative className="h-6 shrink-0" />
					<span
						className="hidden h-5 w-px bg-border sm:inline-block"
						aria-hidden="true"
					/>
					<span className="truncate text-sm font-semibold text-foreground sm:text-base">
						Interview scorecard
					</span>
				</div>

				<div className="flex shrink-0 items-center gap-3">
					<AppLink
						href={MENTOR_ROUTES.home}
						className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline"
					>
						<ArrowLeftIcon className="size-4" aria-hidden="true" />
						<span className="hidden sm:inline">Back to My Interviews</span>
						<span className="sm:hidden">Back</span>
					</AppLink>
					<ModeToggle className="size-8" />
				</div>
			</header>

			{/* Main Content */}
			<main
				id="main"
				className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-7 sm:px-6 lg:px-8"
			>
				{/* Heading & Candidate Summary Row */}
				<div className="flex flex-col gap-4">
					<h1 className="text-page font-bold tracking-tight text-foreground">
						Mentor scorecard
					</h1>

					<div className="flex flex-wrap items-center justify-between gap-4">
						<div className="flex items-center gap-3.5">
							<span className="flex size-11 shrink-0 items-center justify-center bg-secondary font-mono text-sm font-bold text-primary">
								{interview.candidateInitials}
							</span>
							<div>
								<p className="text-base font-bold text-foreground">
									{interview.candidateName}
								</p>
								<p className="text-sm text-muted-foreground">
									{interview.trackName} ·{" "}
									{formatScorecardDateTime(
										interview.date,
										interview.startMinute,
									)}
								</p>
							</div>
						</div>

						<div className="flex flex-wrap items-center gap-2">
							<Badge
								variant="secondary"
								className={cn(
									"px-3 py-1 text-xs font-semibold",
									isSubmitted
										? "bg-success/15 text-success"
										: "bg-secondary text-primary",
								)}
							>
								{isSubmitted ? "Submitted" : "Draft"}
							</Badge>
							{isSubmitted ? (
								<Button
									type="button"
									variant="outline"
									size="sm"
									onClick={() => setCorrectionOpen(true)}
									className="gap-1.5 text-xs"
								>
									<FileEditIcon className="size-3.5" aria-hidden="true" />
									{interviewCorrections.length > 0 ||
									interviewDisputes.length > 0
										? "Disputes & corrections"
										: "Request correction"}
								</Button>
							) : null}
						</div>
					</div>
				</div>

				{/* Calibration / Verification Gate Notice */}
				{!isSubmitted && !submissionGate.allowed ? (
					<div
						role="alert"
						className="flex flex-wrap items-center justify-between gap-3 border border-destructive/35 bg-destructive/10 px-4 py-3.5 text-sm text-destructive"
					>
						<div className="flex items-start gap-2.5">
							<AlertTriangleIcon
								className="mt-0.5 size-4 shrink-0"
								aria-hidden="true"
							/>
							<div>
								<p className="font-semibold">
									Current verification &amp; calibration required to submit
								</p>
								<p className="mt-0.5 text-xs text-destructive/90">
									{submissionGate.reason} You can still save your draft now.
								</p>
							</div>
						</div>
						<Button
							type="button"
							size="sm"
							variant="outline"
							onClick={() => setProfileSheetOpen(true)}
							className="border-destructive/40 bg-background text-destructive hover:bg-destructive/10"
						>
							Open Profile &amp; Verification
						</Button>
					</div>
				) : null}

				{/* Draft Recovered Notice */}
				{!isSubmitted && recoveredDraftIds[interview.id] ? (
					<div
						role="status"
						className="flex items-center gap-2 border border-primary/20 bg-surface px-4 py-2.5 text-xs text-foreground"
					>
						<CheckCircle2Icon
							className="size-4 shrink-0 text-primary"
							aria-hidden="true"
						/>
						<span>
							Saved draft recovered automatically. Continue editing and submit
							when ready.
						</span>
					</div>
				) : null}

				{/* Read-Only Submitted Banner */}
				{isSubmitted ? (
					<div
						role="status"
						className="flex flex-wrap items-center justify-between gap-3 border border-success/30 bg-success/10 px-4 py-3 text-xs text-success"
					>
						<div className="flex items-center gap-2 font-medium">
							<LockIcon className="size-4 shrink-0" aria-hidden="true" />
							<span>
								Submitted{" "}
								{storedScorecard?.submittedAtIso
									? `${formatDhakaDateDayMonthYear(storedScorecard.submittedAtIso)} · ${formatDhakaTimeShort(storedScorecard.submittedAtIso)}`
									: ""}{" "}
								— Counted toward professional verification. Read-only.
							</span>
						</div>
						<button
							type="button"
							onClick={() => setCorrectionOpen(true)}
							className="cursor-pointer font-semibold underline-offset-4 hover:underline"
						>
							Request correction →
						</button>
					</div>
				) : null}

				{/* Section 1: Assessment Criteria Matrix (3–4 criteria × 4 levels) */}
				<section
					aria-labelledby="criteria-heading"
					className="flex flex-col gap-3"
				>
					<div className="flex flex-wrap items-center justify-between gap-2">
						<h2
							id="criteria-heading"
							className="text-lg font-bold tracking-tight text-foreground"
						>
							Assessment criteria
						</h2>
						<button
							type="button"
							onClick={() => setGuideOpen(true)}
							className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline"
						>
							<BookOpenIcon className="size-4" aria-hidden="true" />
							Scoring guide
						</button>
					</div>

					<div className="overflow-x-auto border bg-card">
						<table className="w-full min-w-[600px] border-collapse text-left text-sm">
							<thead>
								<tr className="border-b bg-surface">
									<th
										scope="col"
										className="w-[34%] border-r px-4 py-3 text-xs font-semibold text-foreground"
									>
										Criterion
									</th>
									{SCORING_LEVELS.map((lvl, idx) => (
										<th
											key={lvl.value}
											scope="col"
											className={cn(
												"w-[16.5%] px-3 py-3 text-center text-xs font-semibold text-foreground",
												idx < SCORING_LEVELS.length - 1 && "border-r",
											)}
										>
											{lvl.label}
										</th>
									))}
								</tr>
							</thead>
							<tbody className="divide-y">
								{interview.criteriaPrompts.map((criterion) => {
									const selected = ratings[criterion.criterionId] ?? null;
									return (
										<tr key={criterion.criterionId}>
											<th
												scope="row"
												className="border-r px-4 py-3.5 text-sm font-medium text-foreground"
											>
												{criterion.criterionName}
											</th>
											{SCORING_LEVELS.map((lvl, idx) => {
												const isChecked = selected === lvl.value;
												const inputId = `rate-${criterion.criterionId}-${lvl.value}`;
												return (
													<td
														key={lvl.value}
														className={cn(
															"px-3 py-3.5 text-center",
															idx < SCORING_LEVELS.length - 1 && "border-r",
														)}
													>
														<label
															htmlFor={inputId}
															className={cn(
																"inline-flex size-8 items-center justify-center",
																isSubmitted
																	? "cursor-default"
																	: "cursor-pointer",
															)}
														>
															<input
																id={inputId}
																type="radio"
																name={`criterion-${criterion.criterionId}`}
																value={lvl.value}
																checked={isChecked}
																disabled={isSubmitted}
																onChange={() =>
																	handleRateCriterion(
																		criterion.criterionId,
																		lvl.value,
																	)
																}
																aria-label={`${criterion.criterionName}: ${lvl.label}`}
																className="peer sr-only"
															/>
															<span
																aria-hidden="true"
																className={cn(
																	"flex size-5 items-center justify-center rounded-full border-2 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2",
																	isChecked
																		? "border-primary"
																		: "border-input hover:border-primary/60",
																	isSubmitted && "opacity-80",
																)}
															>
																{isChecked ? (
																	<span className="size-2.5 rounded-full bg-primary" />
																) : null}
															</span>
														</label>
													</td>
												);
											})}
										</tr>
									);
								})}
							</tbody>
						</table>
					</div>
				</section>

				{/* Section 2: Professional Feedback */}
				<section
					aria-labelledby="feedback-heading"
					className="flex flex-col gap-5"
				>
					<h2
						id="feedback-heading"
						className="text-lg font-bold tracking-tight text-foreground"
					>
						Professional feedback
					</h2>

					{/* Candidate strength + Improvement point */}
					<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
						<div className="flex flex-col gap-1.5">
							<Label
								htmlFor="sc-strength"
								className="text-sm font-semibold text-foreground"
							>
								Candidate strength
							</Label>
							<Input
								id="sc-strength"
								value={strength}
								disabled={isSubmitted}
								onChange={(e) => {
									setStrength(e.target.value);
									scheduleAutosave({ strength: e.target.value });
								}}
								placeholder="One concrete strength demonstrated during the interview"
								className="h-10 bg-card"
							/>
						</div>

						<div className="flex flex-col gap-1.5">
							<Label
								htmlFor="sc-improvement"
								className="text-sm font-semibold text-foreground"
							>
								Improvement point
							</Label>
							<Input
								id="sc-improvement"
								value={improvement}
								disabled={isSubmitted}
								onChange={(e) => {
									setImprovement(e.target.value);
									scheduleAutosave({ improvement: e.target.value });
								}}
								placeholder="One specific next practice focus for the candidate"
								className="h-10 bg-card"
							/>
						</div>
					</div>

					{/* Assessment note + Simulated Draft with AI */}
					<div className="flex flex-col gap-1.5">
						<div className="flex flex-wrap items-center gap-3">
							<Label
								htmlFor="sc-note"
								className="text-sm font-semibold text-foreground"
							>
								Assessment note
							</Label>
							{!isSubmitted ? (
								<button
									type="button"
									disabled={isDraftingAi}
									onClick={handleDraftWithAi}
									className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-primary underline-offset-4 hover:underline disabled:cursor-wait disabled:opacity-60"
								>
									{isDraftingAi ? (
										<Loader2Icon
											className="size-3.5 animate-spin"
											aria-hidden="true"
										/>
									) : (
										<SparklesIcon className="size-3.5" aria-hidden="true" />
									)}
									{isDraftingAi ? "Drafting note..." : "Draft with AI"}
								</button>
							) : null}
							{aiDraftUsed ? (
								<span className="font-mono text-[11px] text-muted-foreground">
									AI-assisted · Mentor reviewed
								</span>
							) : null}
						</div>
						<Textarea
							id="sc-note"
							rows={3}
							value={assessmentNote}
							disabled={isSubmitted}
							onChange={(e) => {
								setAssessmentNote(e.target.value);
								scheduleAutosave({ assessmentNote: e.target.value });
							}}
							placeholder="Concise professional assessment summarizing key evidence and recommended next steps..."
							className="bg-card"
						/>
					</div>

					{/* Must-have skill flags + Recommended topics */}
					<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
						{/* Must-have skill flags */}
						<div className="flex flex-col gap-1.5">
							<Label className="text-sm font-semibold text-foreground">
								Must-have skill flags
							</Label>
							<DropdownMenu modal={false}>
								<DropdownMenuTrigger asChild disabled={isSubmitted}>
									<button
										type="button"
										disabled={isSubmitted}
										className={cn(
											"flex min-h-10 w-full items-center justify-between gap-2 border border-input bg-card px-3 py-2 text-left text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
											isSubmitted
												? "cursor-default opacity-80"
												: "cursor-pointer hover:bg-surface",
										)}
									>
										<span className="truncate text-foreground">
											{mustHaveFlags.length === 0
												? "None flagged"
												: `${mustHaveFlags.length} skill ${mustHaveFlags.length === 1 ? "flag" : "flags"} selected`}
										</span>
										<ChevronDownIcon
											className="size-4 shrink-0 text-muted-foreground"
											aria-hidden="true"
										/>
									</button>
								</DropdownMenuTrigger>
								<DropdownMenuContent
									align="start"
									className="w-[var(--radix-dropdown-menu-trigger-width)] p-2"
								>
									<p className="px-2 pb-2 text-xs text-muted-foreground">
										Flag critical must-have gaps observed during the session:
									</p>
									<div className="flex flex-col gap-1">
										{guide.mustHaveSkills.map((skill) => {
											const checked = mustHaveFlags.includes(skill);
											return (
												<DropdownMenuItem
													key={skill}
													onSelect={(e) => {
														e.preventDefault();
														handleToggleMustHaveFlag(skill);
													}}
													className="flex cursor-pointer items-center gap-2.5 px-2 py-2 text-xs"
												>
													<Checkbox
														checked={checked}
														aria-hidden="true"
														tabIndex={-1}
													/>
													<span>{skill}</span>
												</DropdownMenuItem>
											);
										})}
									</div>
								</DropdownMenuContent>
							</DropdownMenu>

							{mustHaveFlags.length > 0 ? (
								<div className="mt-1 flex flex-wrap gap-1.5">
									{mustHaveFlags.map((flag) => (
										<span
											key={flag}
											className="inline-flex items-center gap-1.5 bg-warning/15 px-2.5 py-1 text-xs font-medium text-warning"
										>
											{flag}
											{!isSubmitted ? (
												<button
													type="button"
													aria-label={`Remove flag ${flag}`}
													onClick={() => handleToggleMustHaveFlag(flag)}
													className="cursor-pointer hover:text-foreground"
												>
													<XIcon className="size-3" aria-hidden="true" />
												</button>
											) : null}
										</span>
									))}
								</div>
							) : null}
						</div>

						{/* Recommended topics */}
						<div className="flex flex-col gap-1.5">
							<Label className="text-sm font-semibold text-foreground">
								Recommended topics
							</Label>
							<div className="flex min-h-10 flex-wrap items-center gap-1.5 border border-input bg-card px-2.5 py-1.5">
								{recommendedTopics.length === 0 && isSubmitted ? (
									<span className="text-sm text-muted-foreground">
										None selected
									</span>
								) : null}

								{recommendedTopics.map((topic) => (
									<span
										key={topic}
										className="inline-flex items-center gap-1.5 bg-secondary px-2.5 py-1 text-xs font-medium text-primary"
									>
										{topic}
										{!isSubmitted ? (
											<button
												type="button"
												aria-label={`Remove topic ${topic}`}
												onClick={() => handleRemoveTopic(topic)}
												className="cursor-pointer text-primary/75 hover:text-primary"
											>
												<XIcon className="size-3" aria-hidden="true" />
											</button>
										) : null}
									</span>
								))}

								{!isSubmitted ? (
									<DropdownMenu modal={false}>
										<DropdownMenuTrigger asChild>
											<button
												type="button"
												className="inline-flex cursor-pointer items-center gap-1 px-2 py-1 text-xs font-medium text-muted-foreground hover:bg-surface hover:text-foreground"
											>
												<PlusIcon className="size-3.5" aria-hidden="true" />
												Add topic
											</button>
										</DropdownMenuTrigger>
										<DropdownMenuContent align="start" className="w-64 p-2">
											{availableTopics.length > 0 ? (
												<div className="flex flex-col gap-0.5">
													{availableTopics.map((topic) => (
														<DropdownMenuItem
															key={topic}
															onSelect={() => handleAddTopic(topic)}
															className="cursor-pointer text-xs"
														>
															{topic}
														</DropdownMenuItem>
													))}
												</div>
											) : null}
											<div className="mt-2 flex items-center gap-1.5 border-t pt-2">
												<Input
													value={customTopic}
													onChange={(e) => setCustomTopic(e.target.value)}
													onKeyDown={(e) => {
														if (e.key === "Enter") {
															e.preventDefault();
															handleAddTopic(customTopic);
														}
													}}
													placeholder="Custom topic..."
													className="h-8 text-xs"
												/>
												<Button
													type="button"
													size="sm"
													variant="outline"
													className="h-8 px-2.5 text-xs"
													onClick={() => handleAddTopic(customTopic)}
												>
													Add
												</Button>
											</div>
										</DropdownMenuContent>
									</DropdownMenu>
								) : null}
							</div>
						</div>
					</div>
				</section>
			</main>

			{/* Bottom Sticky Action Bar */}
			<footer className="sticky bottom-0 z-20 border-t bg-background/95 backdrop-blur-xs">
				<div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
					<div className="flex items-center gap-2 text-xs text-muted-foreground sm:text-sm">
						<LockIcon className="size-4 shrink-0" aria-hidden="true" />
						<span>
							Submitted scorecards require a correction request to change.
							{!isSubmitted && lastSavedLabel
								? ` · Draft saved ${lastSavedLabel}`
								: ""}
						</span>
					</div>

					<div className="flex flex-wrap items-center gap-3">
						{isSubmitted ? (
							<>
								<Button
									type="button"
									variant="outline"
									onClick={() => setCorrectionOpen(true)}
									className="h-10 gap-1.5 px-4"
								>
									<FileEditIcon className="size-4" aria-hidden="true" />
									Request correction
								</Button>
								<Button asChild className="h-10 px-5">
									<AppLink href={MENTOR_ROUTES.home}>
										Back to My Interviews
									</AppLink>
								</Button>
							</>
						) : (
							<>
								<Button
									type="button"
									variant="outline"
									onClick={handleSaveDraftClick}
									className="h-10 border-primary/35 px-5 font-semibold text-primary hover:bg-secondary hover:text-primary"
								>
									Save draft
								</Button>
								<Button
									type="button"
									disabled={!submissionGate.allowed}
									onClick={handleOpenReviewDialog}
									className="h-10 gap-2 px-5 font-semibold"
								>
									Review &amp; submit
									<ArrowRightIcon className="size-4" aria-hidden="true" />
								</Button>
							</>
						)}
					</div>
				</div>
			</footer>

			{/* Confirm Final Submission Dialog */}
			<AlertDialog open={confirmSubmitOpen} onOpenChange={setConfirmSubmitOpen}>
				<AlertDialogContent className="sm:max-w-lg">
					<AlertDialogHeader>
						<AlertDialogTitle>Confirm Mentor Scorecard</AlertDialogTitle>
						<AlertDialogDescription>
							Once submitted, this Scorecard for{" "}
							<strong className="font-medium text-foreground">
								{interview.candidateName}
							</strong>{" "}
							becomes read-only and counts toward their professional
							verification. Changes afterward require a Scorecard Correction
							request.
						</AlertDialogDescription>
					</AlertDialogHeader>

					<div className="flex flex-col gap-3 border bg-surface p-4 text-xs">
						<div className="grid grid-cols-1 gap-1.5">
							{interview.criteriaPrompts.map((c) => {
								const lvl = ratings[c.criterionId];
								return (
									<div
										key={c.criterionId}
										className="flex items-center justify-between gap-2"
									>
										<span className="text-muted-foreground">
											{c.criterionName}
										</span>
										<span className="font-semibold text-primary">
											{lvl ? SCORING_LEVEL_LABELS[lvl] : "Unrated"}
										</span>
									</div>
								);
							})}
						</div>
						<div className="border-t pt-2.5 text-muted-foreground">
							<p>
								<strong className="font-medium text-foreground">
									Strength:
								</strong>{" "}
								{strength}
							</p>
							<p className="mt-1">
								<strong className="font-medium text-foreground">
									Improvement:
								</strong>{" "}
								{improvement}
							</p>
						</div>
					</div>

					<AlertDialogFooter>
						<AlertDialogCancel>Continue editing</AlertDialogCancel>
						<AlertDialogAction onClick={handleConfirmSubmit}>
							Confirm &amp; submit
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>

			<ScoringGuideSheet
				trackId={interview.trackId}
				open={guideOpen}
				onOpenChange={setGuideOpen}
			/>

			<DisputeCorrectionSheet
				interview={interview}
				open={correctionOpen}
				onOpenChange={setCorrectionOpen}
				initialMode="request_correction"
			/>

			<ProfileVerificationSheet
				open={profileSheetOpen}
				onOpenChange={setProfileSheetOpen}
				accountName={user?.fullName}
			/>
		</div>
	);
}
