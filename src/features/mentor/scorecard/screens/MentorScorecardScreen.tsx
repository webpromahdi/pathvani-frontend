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
import {
	MENTOR_SCORING_LEVEL_LABEL,
	MENTOR_SCORING_LEVELS,
	type MentorScorecardCriterionInput,
	type MentorScorecardMustHaveFlag,
	type MentorScorecardValidationResponse,
	type MentorScoringLevelInt,
} from "@/api/contracts/mentor";
import { getErrorMessage } from "@/api/errors";
import AppLink from "@/components/shared/AppLink";
import BrandLogo from "@/components/shared/BrandLogo";
import ModeToggle from "@/components/shared/ModeToggle";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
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
import { useDebouncedCallback } from "@/hooks/use-debounced-callback";
import {
	formatDhakaDateDayMonthYear,
	formatDhakaTimeShort,
} from "@/lib/dhaka-date";
import { cn } from "@/lib/utils";
import {
	formatScorecardIsoDhaka,
	getInitialsFromName,
} from "../../lib/schedule-utils";
import DisputeCorrectionSheet from "../../shared/components/DisputeCorrectionSheet";
import ProfileVerificationSheet from "../../shared/components/ProfileVerificationSheet";
import ScoringGuideSheet from "../../shared/components/ScoringGuideSheet";
import {
	useGenerateAiScorecardNote,
	useMentorInterviewDetail,
	useMentorScorecardInit,
	useSaveMentorScorecardDraft,
	useSubmitMentorScorecard,
	useValidateMentorScorecard,
} from "../../shared/hooks/use-mentor-queries";
import { useMentorUi } from "../../shared/MentorUiContext";

interface MentorScorecardScreenProps {
	interviewId: string;
}

export default function MentorScorecardScreen({
	interviewId,
}: MentorScorecardScreenProps) {
	const { profileSheetOpen, setProfileSheetOpen } = useMentorUi();

	const initQuery = useMentorScorecardInit(interviewId);
	const detailQuery = useMentorInterviewDetail(interviewId);

	const saveDraftMutation = useSaveMentorScorecardDraft();
	const aiDraftMutation = useGenerateAiScorecardNote();
	const validateMutation = useValidateMentorScorecard();
	const submitMutation = useSubmitMentorScorecard();

	const [ratings, setRatings] = useState<
		Record<string, MentorScoringLevelInt | undefined>
	>({});
	const [strength, setStrength] = useState("");
	const [improvementPoint, setImprovementPoint] = useState("");
	const [assessmentNote, setAssessmentNote] = useState("");
	const [mustHaveFlags, setMustHaveFlags] = useState<
		MentorScorecardMustHaveFlag[]
	>([]);
	const [recommendedTopicIds, setRecommendedTopicIds] = useState<string[]>([]);
	const [aiDraftUsed, setAiDraftUsed] = useState(false);
	const [lastSavedLabel, setLastSavedLabel] = useState<string | null>(null);
	const [recoveredDraftAt, setRecoveredDraftAt] = useState<string | null>(null);

	const [guideOpen, setGuideOpen] = useState(false);
	const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
	const [validationPreview, setValidationPreview] =
		useState<MentorScorecardValidationResponse | null>(null);
	const [correctionOpen, setCorrectionOpen] = useState(false);

	const hydratedKeyRef = useRef<string | null>(null);
	const initData = initQuery.data;
	const detailData = detailQuery.data;
	const submittedCard = initData?.submittedScorecard ?? null;
	const isSubmitted = Boolean(submittedCard);

	const criteria = useMemo(
		() => (initData?.scoringGuide?.criteria ?? []).slice(0, 4),
		[initData?.scoringGuide?.criteria],
	);

	// Hydrate form cleanly from submitted scorecard OR recovered backend draft
	useEffect(() => {
		if (!initData) return;
		const hydrateKey = `${initData.interviewId}:${initData.submittedScorecard?.id ?? "draft"}:${initData.draft?.updatedAt ?? "new"}`;
		if (hydratedKeyRef.current === hydrateKey) return;
		hydratedKeyRef.current = hydrateKey;

		if (initData.submittedScorecard) {
			const sc = initData.submittedScorecard;
			const map: Record<string, MentorScoringLevelInt | undefined> = {};
			for (const c of sc.criteriaScores) {
				map[c.criterionKey] = c.level;
			}
			setRatings(map);
			setStrength(sc.strength);
			setImprovementPoint(sc.improvementPoint);
			setAssessmentNote(sc.assessmentNote);
			setMustHaveFlags(sc.mustHaveFlags ?? []);
			setRecommendedTopicIds(sc.recommendedTopicIds ?? []);
			setRecoveredDraftAt(null);
			return;
		}

		if (initData.draft) {
			const p = initData.draft.payload;
			const map: Record<string, MentorScoringLevelInt | undefined> = {};
			for (const c of p.criteriaScores ?? []) {
				map[c.criterionKey] = c.level;
			}
			setRatings(map);
			setStrength(p.strength ?? "");
			setImprovementPoint(p.improvementPoint ?? "");
			setAssessmentNote(p.assessmentNote || p.aiDraftNote || "");
			setMustHaveFlags(p.mustHaveFlags ?? []);
			setRecommendedTopicIds(p.recommendedTopicIds ?? []);
			setAiDraftUsed(Boolean(p.aiDraftNote));
			setRecoveredDraftAt(initData.draft.updatedAt);
		}
	}, [initData]);

	const buildCriteriaScores = (
		ratingMap: Record<string, MentorScoringLevelInt | undefined>,
	): MentorScorecardCriterionInput[] => {
		const list: MentorScorecardCriterionInput[] = [];
		for (const c of criteria) {
			const lvl = ratingMap[c.key];
			if (!lvl) continue;
			list.push({
				criterionKey: c.key,
				criterionName: c.name,
				level: lvl,
				weight: c.weight,
			});
		}
		return list;
	};

	const saveDraftMutate = saveDraftMutation.mutate;
	const debouncedAutosave = useDebouncedCallback(
		(payload: {
			criteriaScores: MentorScorecardCriterionInput[];
			strength: string;
			improvementPoint: string;
			assessmentNote: string;
			mustHaveFlags: MentorScorecardMustHaveFlag[];
			recommendedTopicIds: string[];
		}) => {
			if (isSubmitted) return;
			saveDraftMutate(
				{ interviewId, body: payload },
				{
					onSuccess: (saved) => {
						setLastSavedLabel(formatDhakaTimeShort(saved.updatedAt));
					},
				},
			);
		},
		650,
	);

	const scheduleAutosave = (
		overrides?: Partial<{
			ratings: Record<string, MentorScoringLevelInt | undefined>;
			strength: string;
			improvementPoint: string;
			assessmentNote: string;
			mustHaveFlags: MentorScorecardMustHaveFlag[];
			recommendedTopicIds: string[];
		}>,
	) => {
		if (isSubmitted) return;
		const nextRatings = overrides?.ratings ?? ratings;
		debouncedAutosave.debounced({
			criteriaScores: buildCriteriaScores(nextRatings),
			strength: overrides?.strength ?? strength,
			improvementPoint: overrides?.improvementPoint ?? improvementPoint,
			assessmentNote: overrides?.assessmentNote ?? assessmentNote,
			mustHaveFlags: overrides?.mustHaveFlags ?? mustHaveFlags,
			recommendedTopicIds:
				overrides?.recommendedTopicIds ?? recommendedTopicIds,
		});
	};

	if (initQuery.isPending || detailQuery.isPending) {
		return (
			<LoadingState label="Loading mentor scorecard" className="min-h-svh" />
		);
	}

	if (initQuery.isError || !initData) {
		return (
			<div className="mx-auto flex min-h-svh max-w-xl flex-col justify-center gap-4 px-6">
				<ErrorState
					description={getErrorMessage(initQuery.error)}
					onRetry={() => {
						void initQuery.refetch();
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

	const candidateName = detailData?.candidate?.fullName ?? "Assigned Candidate";
	const scheduledStartIso = detailData?.interview.scheduledStartAt ?? null;
	const topicMap = new Map(
		initData.recommendedTopics.map((t) => [t.id, t.name]),
	);
	const availableTopics = initData.recommendedTopics.filter(
		(t) => !recommendedTopicIds.includes(t.id),
	);

	const canSubmitByEligibility =
		initData.mentorEligibility.canSubmitQualifyingScorecard;
	const isCalibrationBlocked =
		!isSubmitted && !initData.mentorEligibility.isCalibrationActive;

	const handleRateCriterion = (
		criterionKey: string,
		level: MentorScoringLevelInt,
	) => {
		if (isSubmitted) return;
		const nextRatings = { ...ratings, [criterionKey]: level };
		setRatings(nextRatings);
		scheduleAutosave({ ratings: nextRatings });
	};

	const handleToggleMustHaveFlag = (skill: {
		skillNodeId: string;
		skillName: string;
	}) => {
		if (isSubmitted) return;
		const exists = mustHaveFlags.some(
			(f) => f.skillNodeId === skill.skillNodeId,
		);
		const nextFlags: MentorScorecardMustHaveFlag[] = exists
			? mustHaveFlags.filter((f) => f.skillNodeId !== skill.skillNodeId)
			: [
					...mustHaveFlags,
					{
						skillNodeId: skill.skillNodeId,
						skillName: skill.skillName,
						level: 1,
					},
				];
		setMustHaveFlags(nextFlags);
		scheduleAutosave({ mustHaveFlags: nextFlags });
	};

	const handleAddTopic = (topicId: string) => {
		if (isSubmitted || recommendedTopicIds.includes(topicId)) return;
		const nextIds = [...recommendedTopicIds, topicId];
		setRecommendedTopicIds(nextIds);
		scheduleAutosave({ recommendedTopicIds: nextIds });
	};

	const handleRemoveTopic = (topicId: string) => {
		if (isSubmitted) return;
		const nextIds = recommendedTopicIds.filter((id) => id !== topicId);
		setRecommendedTopicIds(nextIds);
		scheduleAutosave({ recommendedTopicIds: nextIds });
	};

	const handleSaveDraftClick = async () => {
		if (isSubmitted) return;
		debouncedAutosave.cancel();
		try {
			const saved = await saveDraftMutation.mutateAsync({
				interviewId,
				body: {
					criteriaScores: buildCriteriaScores(ratings),
					strength,
					improvementPoint,
					assessmentNote,
					mustHaveFlags,
					recommendedTopicIds,
				},
			});
			setLastSavedLabel(formatDhakaTimeShort(saved.updatedAt));
			toast.success("Scorecard draft saved.");
		} catch (error) {
			toast.error(getErrorMessage(error));
		}
	};

	const handleDraftWithAi = async () => {
		if (isSubmitted) return;
		const scored = buildCriteriaScores(ratings);
		if (scored.length < 3) {
			toast.error(
				"Rate at least 3 assessment criteria before generating an AI draft note.",
			);
			return;
		}
		try {
			const res = await aiDraftMutation.mutateAsync({
				interviewId,
				criteriaScores: scored,
				strength,
				improvementPoint,
				mustHaveFlags,
			});
			setAssessmentNote(res.draftAssessmentNote);
			setAiDraftUsed(true);
			scheduleAutosave({ assessmentNote: res.draftAssessmentNote });
			toast.success(
				"AI assessment note draft ready. Review and edit before submitting.",
			);
		} catch (error) {
			toast.error(getErrorMessage(error));
		}
	};

	const handleReviewAndSubmit = async () => {
		const scored = buildCriteriaScores(ratings);
		if (scored.length < 3 || scored.length < Math.min(3, criteria.length)) {
			toast.error(`Rate all ${criteria.length} assessment criteria first.`);
			return;
		}
		if (strength.trim().length < 5) {
			toast.error("Candidate strength must be at least 5 characters.");
			return;
		}
		if (improvementPoint.trim().length < 5) {
			toast.error("Improvement point must be at least 5 characters.");
			return;
		}
		if (assessmentNote.trim().length < 5) {
			toast.error("Assessment note must be at least 5 characters.");
			return;
		}

		try {
			const validation = await validateMutation.mutateAsync({
				interviewId,
				body: {
					criteriaScores: scored,
					strength: strength.trim(),
					improvementPoint: improvementPoint.trim(),
					assessmentNote: assessmentNote.trim(),
					mustHaveFlags,
					recommendedTopicIds,
				},
			});
			setValidationPreview(validation);
			setConfirmSubmitOpen(true);
		} catch (error) {
			toast.error(getErrorMessage(error));
		}
	};

	const handleConfirmSubmit = async () => {
		debouncedAutosave.cancel();
		const scored = buildCriteriaScores(ratings);
		try {
			await submitMutation.mutateAsync({
				interviewId,
				body: {
					criteriaScores: scored,
					strength: strength.trim(),
					improvementPoint: improvementPoint.trim(),
					assessmentNote: assessmentNote.trim(),
					mustHaveFlags,
					recommendedTopicIds,
				},
			});
			setConfirmSubmitOpen(false);
			toast.success(
				"Mentor Scorecard submitted and locked. Candidate Readiness Score updated.",
			);
			await initQuery.refetch();
		} catch (error) {
			toast.error(getErrorMessage(error));
		}
	};

	const displayedCriteria = isSubmitted
		? (submittedCard?.criteriaScores ?? []).map((c) => ({
				key: c.criterionKey,
				name: c.criterionName,
				weight: c.weight,
			}))
		: criteria;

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
								{getInitialsFromName(candidateName)}
							</span>
							<div>
								<p className="text-base font-bold text-foreground">
									{candidateName}
								</p>
								<p className="text-sm text-muted-foreground">
									{initData.careerTrack.name}
									{scheduledStartIso
										? ` · ${formatScorecardIsoDhaka(scheduledStartIso)}`
										: ""}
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
							{submittedCard ? (
								<Button
									type="button"
									variant="outline"
									size="sm"
									onClick={() => setCorrectionOpen(true)}
									className="gap-1.5 text-xs"
								>
									<FileEditIcon className="size-3.5" aria-hidden="true" />
									Request correction
								</Button>
							) : null}
						</div>
					</div>
				</div>

				{/* Calibration / Verification Gate Notice */}
				{isCalibrationBlocked ? (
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
									Only mentors with active verification and calibration can
									submit qualifying Scorecards. You can save your draft now.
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

				{/* Server Draft Recovered Notice */}
				{!isSubmitted && recoveredDraftAt ? (
					<div
						role="status"
						className="flex items-center gap-2 border border-primary/20 bg-surface px-4 py-2.5 text-xs text-foreground"
					>
						<CheckCircle2Icon
							className="size-4 shrink-0 text-primary"
							aria-hidden="true"
						/>
						<span>
							Saved draft recovered from{" "}
							{formatDhakaDateDayMonthYear(recoveredDraftAt)} ·{" "}
							{formatDhakaTimeShort(recoveredDraftAt)}.
						</span>
					</div>
				) : null}

				{/* Read-Only Submitted Banner */}
				{submittedCard ? (
					<div
						role="status"
						className="flex flex-wrap items-center justify-between gap-3 border border-success/30 bg-success/10 px-4 py-3 text-xs text-success"
					>
						<div className="flex items-center gap-2 font-medium">
							<LockIcon className="size-4 shrink-0" aria-hidden="true" />
							<span>
								Submitted{" "}
								{formatDhakaDateDayMonthYear(submittedCard.submittedAt)} ·{" "}
								{formatDhakaTimeShort(submittedCard.submittedAt)} — Normalized{" "}
								{Number(submittedCard.overallNormalized).toFixed(1)}/100 ·
								Read-only.
							</span>
						</div>
						<button
							type="button"
							onClick={() => setCorrectionOpen(true)}
							className="cursor-pointer font-semibold underline-offset-4 hover:underline"
						>
							Disputes &amp; corrections →
						</button>
					</div>
				) : null}

				{/* Section 1: Assessment Criteria Matrix */}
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

					{displayedCriteria.length === 0 ? (
						<div className="border bg-surface p-5 text-xs text-muted-foreground">
							No scoring criteria are configured on the active Role Knowledge
							Pack for this Career Track.
						</div>
					) : (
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
										{MENTOR_SCORING_LEVELS.map((lvl, idx) => (
											<th
												key={lvl.level}
												scope="col"
												className={cn(
													"w-[16.5%] px-3 py-3 text-center text-xs font-semibold text-foreground",
													idx < MENTOR_SCORING_LEVELS.length - 1 && "border-r",
												)}
											>
												{lvl.label}
											</th>
										))}
									</tr>
								</thead>
								<tbody className="divide-y">
									{displayedCriteria.map((criterion) => {
										const selected = ratings[criterion.key];
										return (
											<tr key={criterion.key}>
												<th
													scope="row"
													className="border-r px-4 py-3.5 text-sm font-medium text-foreground"
												>
													{criterion.name}
												</th>
												{MENTOR_SCORING_LEVELS.map((lvl, idx) => {
													const isChecked = selected === lvl.level;
													const inputId = `rate-${criterion.key}-${lvl.level}`;
													return (
														<td
															key={lvl.level}
															className={cn(
																"px-3 py-3.5 text-center",
																idx < MENTOR_SCORING_LEVELS.length - 1 &&
																	"border-r",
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
																	name={`criterion-${criterion.key}`}
																	value={lvl.level}
																	checked={isChecked}
																	disabled={isSubmitted}
																	onChange={() =>
																		handleRateCriterion(
																			criterion.key,
																			lvl.level,
																		)
																	}
																	aria-label={`${criterion.name}: ${lvl.label}`}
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
					)}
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
								value={improvementPoint}
								disabled={isSubmitted}
								onChange={(e) => {
									setImprovementPoint(e.target.value);
									scheduleAutosave({ improvementPoint: e.target.value });
								}}
								placeholder="One specific next practice focus for the candidate"
								className="h-10 bg-card"
							/>
						</div>
					</div>

					{/* Assessment note + Live AI Draft */}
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
									disabled={aiDraftMutation.isPending}
									onClick={() => void handleDraftWithAi()}
									className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-primary underline-offset-4 hover:underline disabled:cursor-wait disabled:opacity-60"
								>
									{aiDraftMutation.isPending ? (
										<Loader2Icon
											className="size-3.5 animate-spin"
											aria-hidden="true"
										/>
									) : (
										<SparklesIcon className="size-3.5" aria-hidden="true" />
									)}
									{aiDraftMutation.isPending
										? "Drafting note..."
										: "Draft with AI"}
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
									{initData.mustHaveSkills.length === 0 ? (
										<p className="px-2 py-2 text-xs text-muted-foreground">
											No must-have skills configured on this track.
										</p>
									) : (
										<div className="flex flex-col gap-1">
											{initData.mustHaveSkills.map((skill) => {
												const checked = mustHaveFlags.some(
													(f) => f.skillNodeId === skill.skillNodeId,
												);
												return (
													<DropdownMenuItem
														key={skill.skillNodeId}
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
														<span>{skill.skillName}</span>
													</DropdownMenuItem>
												);
											})}
										</div>
									)}
								</DropdownMenuContent>
							</DropdownMenu>

							{mustHaveFlags.length > 0 ? (
								<div className="mt-1 flex flex-wrap gap-1.5">
									{mustHaveFlags.map((flag) => (
										<span
											key={flag.skillNodeId}
											className="inline-flex items-center gap-1.5 bg-warning/15 px-2.5 py-1 text-xs font-medium text-warning"
										>
											{flag.skillName}
											{!isSubmitted ? (
												<button
													type="button"
													aria-label={`Remove flag ${flag.skillName}`}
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
								{recommendedTopicIds.length === 0 && isSubmitted ? (
									<span className="text-sm text-muted-foreground">
										None selected
									</span>
								) : null}

								{recommendedTopicIds.map((topicId) => {
									const label = topicMap.get(topicId) ?? topicId.slice(0, 8);
									return (
										<span
											key={topicId}
											className="inline-flex items-center gap-1.5 bg-secondary px-2.5 py-1 text-xs font-medium text-primary"
										>
											{label}
											{!isSubmitted ? (
												<button
													type="button"
													aria-label={`Remove topic ${label}`}
													onClick={() => handleRemoveTopic(topicId)}
													className="cursor-pointer text-primary/75 hover:text-primary"
												>
													<XIcon className="size-3" aria-hidden="true" />
												</button>
											) : null}
										</span>
									);
								})}

								{!isSubmitted && availableTopics.length > 0 ? (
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
										<DropdownMenuContent
											align="start"
											className="max-h-60 w-64 overflow-y-auto p-1.5"
										>
											{availableTopics.map((topic) => (
												<DropdownMenuItem
													key={topic.id}
													onSelect={() => handleAddTopic(topic.id)}
													className="cursor-pointer text-xs"
												>
													{topic.name}
												</DropdownMenuItem>
											))}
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
						{submittedCard ? (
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
									disabled={saveDraftMutation.isPending}
									onClick={() => void handleSaveDraftClick()}
									className="h-10 border-primary/35 px-5 font-semibold text-primary hover:bg-secondary hover:text-primary"
								>
									{saveDraftMutation.isPending ? "Saving..." : "Save draft"}
								</Button>
								<Button
									type="button"
									disabled={
										!canSubmitByEligibility ||
										validateMutation.isPending ||
										submitMutation.isPending
									}
									onClick={() => void handleReviewAndSubmit()}
									className="h-10 gap-2 px-5 font-semibold"
								>
									{validateMutation.isPending ? (
										<Loader2Icon
											className="size-4 animate-spin"
											aria-hidden="true"
										/>
									) : null}
									Review &amp; submit
									<ArrowRightIcon className="size-4" aria-hidden="true" />
								</Button>
							</>
						)}
					</div>
				</div>
			</footer>

			{/* Confirm Final Submission Dialog (Backed by Dry-Run Validation) */}
			<AlertDialog open={confirmSubmitOpen} onOpenChange={setConfirmSubmitOpen}>
				<AlertDialogContent className="sm:max-w-lg">
					<AlertDialogHeader>
						<AlertDialogTitle>Confirm Mentor Scorecard</AlertDialogTitle>
						<AlertDialogDescription>
							Once submitted, this Scorecard for{" "}
							<strong className="font-medium text-foreground">
								{candidateName}
							</strong>{" "}
							becomes read-only and updates their Mastery and Readiness Score.
						</AlertDialogDescription>
					</AlertDialogHeader>

					<div className="flex flex-col gap-3 border bg-surface p-4 text-xs">
						{validationPreview && !validationPreview.valid ? (
							<div className="border border-destructive/30 bg-destructive/10 p-3 text-destructive">
								<p className="font-semibold">Submission blocked:</p>
								<ul className="mt-1 list-disc pl-4">
									{validationPreview.blockingIssues.map((issue) => (
										<li key={issue}>{issue}</li>
									))}
								</ul>
							</div>
						) : null}

						<div className="grid grid-cols-1 gap-1.5">
							{displayedCriteria.map((c) => {
								const lvl = ratings[c.key];
								return (
									<div
										key={c.key}
										className="flex items-center justify-between gap-2"
									>
										<span className="text-muted-foreground">{c.name}</span>
										<span className="font-semibold text-primary">
											{lvl ? MENTOR_SCORING_LEVEL_LABEL[lvl] : "Unrated"}
										</span>
									</div>
								);
							})}
						</div>

						{validationPreview ? (
							<div className="flex items-center justify-between border-t pt-2.5 font-medium text-foreground">
								<span>Server normalized preview</span>
								<span className="font-mono text-primary">
									{validationPreview.preview.overallNormalized.toFixed(1)}/100 (
									{validationPreview.preview.assessmentLevel.replaceAll(
										"_",
										" ",
									)}
									)
								</span>
							</div>
						) : null}
					</div>

					<AlertDialogFooter>
						<AlertDialogCancel>Continue editing</AlertDialogCancel>
						<AlertDialogAction
							disabled={
								submitMutation.isPending ||
								(validationPreview ? !validationPreview.valid : false)
							}
							onClick={() => void handleConfirmSubmit()}
						>
							{submitMutation.isPending ? "Submitting..." : "Confirm & submit"}
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>

			<ScoringGuideSheet
				interviewId={interviewId}
				open={guideOpen}
				onOpenChange={setGuideOpen}
				preloaded={{
					trackName: initData.careerTrack.name,
					packVersion: initData.pack.version,
					scoringGuide: initData.scoringGuide,
					mustHaveSkills: initData.mustHaveSkills.map((s) => ({
						id: s.skillNodeId,
						name: s.skillName,
					})),
				}}
			/>

			<DisputeCorrectionSheet
				scorecardId={submittedCard?.id ?? null}
				candidateName={candidateName}
				trackName={initData.careerTrack.name}
				open={correctionOpen}
				onOpenChange={setCorrectionOpen}
				initialMode="request_correction"
			/>

			<ProfileVerificationSheet
				open={profileSheetOpen}
				onOpenChange={setProfileSheetOpen}
			/>
		</div>
	);
}
