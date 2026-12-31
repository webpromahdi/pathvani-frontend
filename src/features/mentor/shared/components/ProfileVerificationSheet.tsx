"use client";

import {
	AlertTriangleIcon,
	BadgeCheckIcon,
	CheckCircle2Icon,
	ChevronDownIcon,
	ChevronUpIcon,
	ClipboardCheckIcon,
	Loader2Icon,
	PencilIcon,
	ShieldCheckIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
	MENTOR_SCORING_LEVEL_LABEL,
	MENTOR_SCORING_LEVELS,
	type MentorCalibrationAssessmentSummary,
	type MentorScoringLevelInt,
} from "@/api/contracts/mentor";
import { getErrorMessage } from "@/api/errors";
import InitialsAvatar from "@/components/shared/InitialsAvatar";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { formatDhakaDateDayMonthYear } from "@/lib/dhaka-date";
import { cn } from "@/lib/utils";
import {
	useMentorCalibrationAssessmentDetail,
	useMentorCalibrationAssessments,
	useMentorCalibrationStatus,
	useMentorProfile,
	useSubmitCalibrationAssessment,
	useUpdateMentorPreferences,
	useUpdateMentorProfile,
} from "../hooks/use-mentor-queries";

interface ProfileVerificationSheetProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}

function SampleAssessmentPanel({
	assessment,
	onSubmitted,
}: {
	assessment: MentorCalibrationAssessmentSummary;
	onSubmitted: () => void;
}) {
	const detailQuery = useMentorCalibrationAssessmentDetail(assessment.id);
	const submitMutation = useSubmitCalibrationAssessment();

	const [ratings, setRatings] = useState<
		Record<string, MentorScoringLevelInt | undefined>
	>({});
	const [strength, setStrength] = useState("");
	const [improvementPoint, setImprovementPoint] = useState("");
	const [assessmentNote, setAssessmentNote] = useState("");

	if (detailQuery.isPending) {
		return (
			<div className="border-t bg-surface/60 p-4">
				<LoadingState label="Loading calibration assessment" />
			</div>
		);
	}

	if (detailQuery.isError || !detailQuery.data) {
		return (
			<div className="border-t bg-surface/60 p-4">
				<ErrorState
					description={getErrorMessage(detailQuery.error)}
					onRetry={() => void detailQuery.refetch()}
				/>
			</div>
		);
	}

	const detail = detailQuery.data;
	const criteria = (detail.scoringGuide?.criteria ?? []).slice(0, 4);
	const isAssigned = detail.status === "assigned";

	const handleSubmit = async () => {
		if (criteria.length < 3) {
			toast.error("Scoring guide criteria are incomplete for this assessment.");
			return;
		}
		const missing = criteria.filter((c) => !ratings[c.key]);
		if (missing.length > 0) {
			toast.error(`Rate all ${criteria.length} criteria before submitting.`);
			return;
		}
		if (strength.trim().length < 5) {
			toast.error("Enter a candidate strength (at least 5 characters).");
			return;
		}
		if (improvementPoint.trim().length < 5) {
			toast.error("Enter an improvement point (at least 5 characters).");
			return;
		}
		if (assessmentNote.trim().length < 5) {
			toast.error("Enter a brief assessment note (at least 5 characters).");
			return;
		}

		try {
			const res = await submitMutation.mutateAsync({
				assessmentId: detail.id,
				criteriaScores: criteria.map((c) => ({
					criterionKey: c.key,
					criterionName: c.name,
					level: ratings[c.key] as MentorScoringLevelInt,
					weight: c.weight,
				})),
				strength: strength.trim(),
				improvementPoint: improvementPoint.trim(),
				assessmentNote: assessmentNote.trim(),
			});
			if (res.agreement.passedThreshold) {
				toast.success(
					`Calibration submitted (${res.agreement.overallAgreementPercent}% agreement). Awaiting Platform Admin approval.`,
				);
			} else {
				toast.warning(
					`Agreement was ${res.agreement.overallAgreementPercent}% (threshold ${detail.agreementThresholdPercent}%). Recalibration required.`,
				);
			}
			await detailQuery.refetch();
			onSubmitted();
		} catch (error) {
			toast.error(getErrorMessage(error));
		}
	};

	return (
		<div className="flex flex-col gap-4 border-t bg-surface/60 p-4">
			<div className="border bg-card p-3">
				<p className="font-mono text-[11px] font-medium text-muted-foreground uppercase">
					Standardized interview transcript · {detail.packVersion}
				</p>
				<p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-foreground">
					{detail.sampleTranscript}
				</p>
			</div>

			{isAssigned ? (
				<>
					<div className="flex flex-col gap-3">
						{criteria.map((criterion) => {
							const selected = ratings[criterion.key];
							return (
								<div
									key={criterion.key}
									className="flex flex-col gap-2 border bg-card p-3"
								>
									<p className="text-xs font-semibold text-foreground">
										{criterion.name}
									</p>
									{criterion.observableBehaviors.length > 0 ? (
										<ul className="list-disc space-y-0.5 pl-4 text-[11px] text-muted-foreground">
											{criterion.observableBehaviors.slice(0, 3).map((b) => (
												<li key={b}>{b}</li>
											))}
										</ul>
									) : null}
									<div className="mt-1 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
										{MENTOR_SCORING_LEVELS.map((lvl) => {
											const active = selected === lvl.level;
											return (
												<button
													key={lvl.level}
													type="button"
													onClick={() =>
														setRatings((prev) => ({
															...prev,
															[criterion.key]: lvl.level,
														}))
													}
													aria-pressed={active}
													className={cn(
														"cursor-pointer border px-2 py-1.5 text-xs font-medium transition-colors",
														active
															? "border-primary bg-primary text-primary-foreground"
															: "border-border bg-background text-foreground hover:bg-secondary/60",
													)}
												>
													{lvl.label}
												</button>
											);
										})}
									</div>
								</div>
							);
						})}
					</div>

					<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
						<div className="flex flex-col gap-1">
							<Label htmlFor={`cal-str-${detail.id}`} className="text-xs">
								Strength
							</Label>
							<Input
								id={`cal-str-${detail.id}`}
								value={strength}
								onChange={(e) => setStrength(e.target.value)}
								placeholder="Observed strength..."
								className="h-9 bg-card text-xs"
							/>
						</div>
						<div className="flex flex-col gap-1">
							<Label htmlFor={`cal-imp-${detail.id}`} className="text-xs">
								Improvement point
							</Label>
							<Input
								id={`cal-imp-${detail.id}`}
								value={improvementPoint}
								onChange={(e) => setImprovementPoint(e.target.value)}
								placeholder="Key improvement point..."
								className="h-9 bg-card text-xs"
							/>
						</div>
					</div>

					<div className="flex flex-col gap-1">
						<Label htmlFor={`cal-note-${detail.id}`} className="text-xs">
							Assessment note
						</Label>
						<Textarea
							id={`cal-note-${detail.id}`}
							rows={2}
							value={assessmentNote}
							onChange={(e) => setAssessmentNote(e.target.value)}
							placeholder="Concise rationale grounded in the approved Scoring Guide..."
							className="bg-card text-xs"
						/>
					</div>

					<div className="flex flex-wrap items-center justify-between gap-2 pt-1">
						<p className="text-[11px] text-muted-foreground">
							Pass threshold: {detail.agreementThresholdPercent}% agreement ·
							Admin sign-off required to activate calibration.
						</p>
						<Button
							type="button"
							size="sm"
							disabled={submitMutation.isPending}
							onClick={() => void handleSubmit()}
							className="gap-1.5"
						>
							{submitMutation.isPending ? (
								<Loader2Icon
									className="size-3.5 animate-spin"
									aria-hidden="true"
								/>
							) : null}
							Submit calibration
						</Button>
					</div>
				</>
			) : (
				<div className="flex flex-col gap-3">
					{detail.agreementDetails ? (
						<div className="border bg-card p-3">
							<div className="flex items-center justify-between gap-2 text-xs">
								<span className="font-semibold text-foreground">
									Reference agreement breakdown
								</span>
								<span className="font-mono font-semibold text-primary">
									{detail.agreementDetails.overallAgreementPercent}% (threshold{" "}
									{detail.agreementThresholdPercent}%)
								</span>
							</div>
							<ul className="mt-2 divide-y text-xs">
								{detail.agreementDetails.criteriaComparisons.map((comp) => (
									<li
										key={comp.criterionKey}
										className="flex flex-wrap items-center justify-between gap-2 py-1.5"
									>
										<span className="text-foreground">
											{comp.criterionName}
										</span>
										<span className="font-mono text-[11px] text-muted-foreground">
											Yours:{" "}
											<strong className="text-foreground">
												{MENTOR_SCORING_LEVEL_LABEL[
													comp.mentorLevel as MentorScoringLevelInt
												] ?? comp.mentorLevel}
											</strong>{" "}
											· Ref:{" "}
											<strong className="text-foreground">
												{MENTOR_SCORING_LEVEL_LABEL[
													comp.referenceLevel as MentorScoringLevelInt
												] ?? comp.referenceLevel}
											</strong>{" "}
											({comp.agreementPercent}%)
										</span>
									</li>
								))}
							</ul>
						</div>
					) : null}

					{detail.referenceEvaluation?.rationale ? (
						<div className="border bg-card p-3 text-xs">
							<p className="font-semibold text-foreground">
								Reference evaluation rationale
							</p>
							<p className="mt-1 leading-relaxed text-muted-foreground">
								{detail.referenceEvaluation.rationale}
							</p>
						</div>
					) : null}

					{detail.status === "submitted" ? (
						<p className="text-xs text-primary">
							Submitted and awaiting Platform Admin calibration sign-off.
						</p>
					) : null}
				</div>
			)}
		</div>
	);
}

export default function ProfileVerificationSheet({
	open,
	onOpenChange,
}: ProfileVerificationSheetProps) {
	const profileQuery = useMentorProfile();
	const calibrationQuery = useMentorCalibrationStatus(open);
	const assessmentsQuery = useMentorCalibrationAssessments({ limit: 20 }, open);
	const updateProfileMutation = useUpdateMentorProfile();
	const updatePrefsMutation = useUpdateMentorPreferences();

	const [activeSampleId, setActiveSampleId] = useState<string | null>(null);
	const [editingProfile, setEditingProfile] = useState(false);
	const [headline, setHeadline] = useState("");
	const [title, setTitle] = useState("");
	const [company, setCompany] = useState("");
	const [bio, setBio] = useState("");

	const profileData = profileQuery.data;

	const startEditingProfile = () => {
		if (!profileData) return;
		setHeadline(profileData.profile.headline ?? "");
		setTitle(profileData.profile.title ?? "");
		setCompany(profileData.profile.company ?? "");
		setBio(profileData.profile.bio ?? "");
		setEditingProfile(true);
	};

	const handleSaveProfile = async (e: React.FormEvent) => {
		e.preventDefault();
		try {
			await updateProfileMutation.mutateAsync({
				...(headline.trim() ? { headline: headline.trim() } : {}),
				...(title.trim() ? { title: title.trim() } : {}),
				...(company.trim() ? { company: company.trim() } : {}),
				...(bio.trim() ? { bio: bio.trim() } : {}),
			});
			toast.success("Mentor profile updated.");
			setEditingProfile(false);
		} catch (error) {
			toast.error(getErrorMessage(error));
		}
	};

	const handleTogglePreference = async (
		key:
			| "emailReminders"
			| "scorecardReminders"
			| "disputeAlerts"
			| "calibrationAlerts"
			| "payoutAlerts",
		nextValue: boolean,
	) => {
		try {
			await updatePrefsMutation.mutateAsync({ [key]: nextValue });
			toast.success("Notification preference saved.");
		} catch (error) {
			toast.error(getErrorMessage(error));
		}
	};

	const assessments = assessmentsQuery.data?.items ?? [];
	const pendingAssessmentsCount = assessments.filter(
		(a) => a.status === "assigned" || a.status === "recalibration_required",
	).length;

	return (
		<Sheet open={open} onOpenChange={onOpenChange}>
			<SheetContent
				side="right"
				className="flex w-full flex-col gap-0 p-0 sm:max-w-xl"
			>
				<SheetHeader className="border-b px-6 py-5">
					<SheetTitle className="text-lg font-bold tracking-tight">
						Profile &amp; Verification
					</SheetTitle>
					<SheetDescription>
						Mentor verification status, approved specializations, calibration
						record, and assigned sample assessments.
					</SheetDescription>
				</SheetHeader>

				<ScrollArea className="min-h-0 flex-1">
					<div className="flex flex-col gap-6 p-6">
						{profileQuery.isPending ? (
							<LoadingState label="Loading mentor profile" />
						) : profileQuery.isError || !profileData ? (
							<ErrorState
								description={getErrorMessage(profileQuery.error)}
								onRetry={() => void profileQuery.refetch()}
							/>
						) : (
							<>
								{/* Mentor Identity & Approved Specializations */}
								<section className="flex flex-col gap-4 border bg-surface p-4">
									<div className="flex items-start justify-between gap-3">
										<div className="flex items-start gap-3.5">
											<InitialsAvatar
												name={profileData.account.fullName}
												size="md"
											/>
											<div className="min-w-0">
												<div className="flex flex-wrap items-center gap-2">
													<p className="text-sm font-bold text-foreground">
														{profileData.account.fullName}
													</p>
													<Badge
														variant="secondary"
														className={cn(
															"gap-1 text-xs font-medium",
															profileData.verification.screeningStatus ===
																"approved" && profileData.verification.isActive
																? "bg-success/15 text-success"
																: "bg-warning/15 text-warning",
														)}
													>
														<BadgeCheckIcon
															className="size-3.5"
															aria-hidden="true"
														/>
														{profileData.verification.screeningStatus ===
														"approved"
															? profileData.verification.isActive
																? "Verified Mentor"
																: "Approved · Inactive"
															: profileData.verification.screeningStatus.replaceAll(
																	"_",
																	" ",
																)}
													</Badge>
												</div>
												<p className="mt-0.5 text-xs text-muted-foreground">
													{[
														profileData.profile.title,
														profileData.profile.company,
													]
														.filter(Boolean)
														.join(" · ") ||
														profileData.profile.headline ||
														profileData.account.email}
												</p>
												{profileData.profile.credentials ? (
													<p className="mt-1 text-xs text-muted-foreground">
														{profileData.profile.credentials}
													</p>
												) : null}
											</div>
										</div>
										<Button
											type="button"
											variant="ghost"
											size="sm"
											onClick={() =>
												editingProfile
													? setEditingProfile(false)
													: startEditingProfile()
											}
											className="h-8 gap-1 px-2 text-xs"
										>
											<PencilIcon className="size-3.5" aria-hidden="true" />
											{editingProfile ? "Cancel" : "Edit"}
										</Button>
									</div>

									{editingProfile ? (
										<form
											onSubmit={(e) => void handleSaveProfile(e)}
											className="flex flex-col gap-3 border-t pt-3"
											noValidate
										>
											<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
												<div className="flex flex-col gap-1">
													<Label htmlFor="mp-title" className="text-xs">
														Title
													</Label>
													<Input
														id="mp-title"
														value={title}
														onChange={(e) => setTitle(e.target.value)}
														className="h-9 bg-card text-xs"
													/>
												</div>
												<div className="flex flex-col gap-1">
													<Label htmlFor="mp-company" className="text-xs">
														Company / Organization
													</Label>
													<Input
														id="mp-company"
														value={company}
														onChange={(e) => setCompany(e.target.value)}
														className="h-9 bg-card text-xs"
													/>
												</div>
											</div>
											<div className="flex flex-col gap-1">
												<Label htmlFor="mp-headline" className="text-xs">
													Headline
												</Label>
												<Input
													id="mp-headline"
													value={headline}
													onChange={(e) => setHeadline(e.target.value)}
													className="h-9 bg-card text-xs"
												/>
											</div>
											<div className="flex flex-col gap-1">
												<Label htmlFor="mp-bio" className="text-xs">
													Bio
												</Label>
												<Textarea
													id="mp-bio"
													rows={2}
													value={bio}
													onChange={(e) => setBio(e.target.value)}
													className="bg-card text-xs"
												/>
											</div>
											<div className="flex justify-end gap-2">
												<Button
													type="button"
													variant="outline"
													size="sm"
													onClick={() => setEditingProfile(false)}
												>
													Cancel
												</Button>
												<Button
													type="submit"
													size="sm"
													disabled={updateProfileMutation.isPending}
												>
													{updateProfileMutation.isPending
														? "Saving..."
														: "Save profile"}
												</Button>
											</div>
										</form>
									) : null}

									<div className="flex flex-col gap-1.5">
										<p className="font-mono text-[11px] text-muted-foreground uppercase">
											Approved Career Tracks
										</p>
										{profileData.verification.approvedSpecializations.length ===
										0 ? (
											<p className="text-xs text-muted-foreground">
												No approved Career Tracks assigned yet.
											</p>
										) : (
											<div className="flex flex-wrap gap-1.5">
												{profileData.verification.approvedSpecializations.map(
													(track) => (
														<Badge
															key={track.id}
															variant="secondary"
															className="bg-secondary text-xs font-medium text-primary"
														>
															{track.name}
														</Badge>
													),
												)}
											</div>
										)}
									</div>
								</section>

								{/* Calibration Status */}
								<section className="flex flex-col gap-3">
									<div className="flex items-center justify-between gap-2">
										<h3 className="text-sm font-semibold text-foreground">
											Calibration status
										</h3>
										<Badge
											variant="secondary"
											className={cn(
												"text-xs font-medium",
												profileData.calibration.isCalibrationActive
													? "bg-success/15 text-success"
													: "bg-destructive/15 text-destructive",
											)}
										>
											{profileData.calibration.status.replaceAll("_", " ")}
										</Badge>
									</div>

									<div
										className={cn(
											"border p-4",
											profileData.calibration.isCalibrationActive
												? "bg-card"
												: "border-destructive/35 bg-destructive/5",
										)}
									>
										<div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
											<div>
												<p className="text-xs text-muted-foreground">
													Scorecard authority
												</p>
												<p className="mt-1 text-sm font-semibold text-foreground">
													{profileData.calibration.canSubmitQualifyingScorecards
														? "Active"
														: "Paused"}
												</p>
											</div>
											<div>
												<p className="text-xs text-muted-foreground">
													Last calibrated
												</p>
												<p className="mt-1 text-sm font-semibold text-foreground">
													{profileData.calibration.calibratedAt
														? formatDhakaDateDayMonthYear(
																profileData.calibration.calibratedAt,
															)
														: "Not recorded"}
												</p>
											</div>
											<div className="col-span-2 sm:col-span-1">
												<p className="text-xs text-muted-foreground">
													Valid until
												</p>
												<p className="mt-1 text-sm font-semibold text-foreground">
													{profileData.calibration.calibrationExpiresAt
														? formatDhakaDateDayMonthYear(
																profileData.calibration.calibrationExpiresAt,
															)
														: "—"}
												</p>
											</div>
										</div>

										<p className="mt-3 text-xs leading-relaxed text-muted-foreground">
											{profileData.calibration.isCalibrationActive
												? "Your calibration is active. Submitted professional Scorecards count toward candidate Readiness Scores and verification."
												: "Active verification and calibration are required before submitting qualifying Scorecards. Complete an assigned calibration assessment below."}
										</p>

										{!profileData.calibration.isCalibrationActive ? (
											<div className="mt-3 flex items-start gap-2 border border-destructive/30 bg-destructive/10 p-2.5 text-xs text-destructive">
												<AlertTriangleIcon
													className="mt-0.5 size-4 shrink-0"
													aria-hidden="true"
												/>
												<span>
													Scorecard submission is restricted until calibration
													is active and approved by Platform Admin.
												</span>
											</div>
										) : null}
									</div>
								</section>

								<Separator />

								{/* Assigned Sample Assessments (§9.3) */}
								<section className="flex flex-col gap-3">
									<div className="flex items-center justify-between gap-2">
										<h3 className="text-sm font-semibold text-foreground">
											Assigned sample assessments
										</h3>
										<span className="font-mono text-xs text-muted-foreground">
											{pendingAssessmentsCount} pending
										</span>
									</div>

									{assessmentsQuery.isPending ? (
										<LoadingState label="Loading calibration assessments" />
									) : assessmentsQuery.isError ? (
										<ErrorState
											description={getErrorMessage(assessmentsQuery.error)}
											onRetry={() => void assessmentsQuery.refetch()}
										/>
									) : assessments.length === 0 ? (
										<p className="border bg-card px-4 py-4 text-xs text-muted-foreground">
											No sample calibration assessments are currently assigned.
										</p>
									) : (
										<div className="flex flex-col gap-3">
											{assessments.map((sample) => {
												const isExpanded = activeSampleId === sample.id;
												return (
													<div key={sample.id} className="border bg-card">
														<div className="flex flex-wrap items-start justify-between gap-3 p-4">
															<div className="min-w-0 flex-1">
																<div className="flex flex-wrap items-center gap-2">
																	<p className="text-sm font-semibold text-foreground">
																		{sample.title}
																	</p>
																	<Badge
																		variant="secondary"
																		className={cn(
																			"text-[11px] font-medium",
																			sample.status === "passed"
																				? "bg-success/15 text-success"
																				: sample.status ===
																							"recalibration_required" ||
																						sample.status === "expired"
																					? "bg-destructive/15 text-destructive"
																					: "bg-secondary text-primary",
																		)}
																	>
																		{sample.status === "assigned"
																			? "Assigned"
																			: sample.agreementScorePercent !== null
																				? `${sample.status.replaceAll("_", " ")} · ${sample.agreementScorePercent}%`
																				: sample.status.replaceAll("_", " ")}
																	</Badge>
																</div>
																<p className="mt-1 text-xs text-muted-foreground">
																	{sample.careerTrackName} ·{" "}
																	{sample.packVersion}
																	{sample.dueAt
																		? ` · Due ${formatDhakaDateDayMonthYear(sample.dueAt)}`
																		: ""}
																</p>
															</div>
															<Button
																type="button"
																variant={
																	sample.status === "assigned"
																		? "default"
																		: "outline"
																}
																size="sm"
																onClick={() =>
																	setActiveSampleId(
																		isExpanded ? null : sample.id,
																	)
																}
																className="gap-1.5"
															>
																<ClipboardCheckIcon
																	className="size-3.5"
																	aria-hidden="true"
																/>
																{isExpanded
																	? "Hide"
																	: sample.status === "assigned"
																		? "Assess sample"
																		: "Review"}
																{isExpanded ? (
																	<ChevronUpIcon
																		className="size-3.5"
																		aria-hidden="true"
																	/>
																) : (
																	<ChevronDownIcon
																		className="size-3.5"
																		aria-hidden="true"
																	/>
																)}
															</Button>
														</div>

														{isExpanded ? (
															<SampleAssessmentPanel
																assessment={sample}
																onSubmitted={() => {
																	void assessmentsQuery.refetch();
																	void calibrationQuery.refetch();
																}}
															/>
														) : null}
													</div>
												);
											})}
										</div>
									)}
								</section>

								{/* Calibration Evaluation History */}
								{(calibrationQuery.data?.history.length ?? 0) > 0 ? (
									<>
										<Separator />
										<section className="flex flex-col gap-3">
											<h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
												<ShieldCheckIcon
													className="size-4 text-primary"
													aria-hidden="true"
												/>
												Calibration evaluation history
											</h3>
											<ul className="divide-y border bg-card">
												{calibrationQuery.data?.history.map((entry) => (
													<li
														key={entry.id}
														className="flex items-start justify-between gap-3 px-4 py-3 text-xs"
													>
														<div className="min-w-0">
															<p className="flex items-center gap-1.5 font-medium text-foreground">
																<CheckCircle2Icon
																	className="size-3.5 shrink-0 text-success"
																	aria-hidden="true"
																/>
																{entry.careerTrackName} · Score{" "}
																{entry.overallNormalized.toFixed(1)}
															</p>
															<p className="mt-0.5 text-muted-foreground">
																{entry.assessmentNote}
															</p>
														</div>
														<span className="shrink-0 font-mono text-[11px] text-muted-foreground">
															{formatDhakaDateDayMonthYear(entry.submittedAt)}
														</span>
													</li>
												))}
											</ul>
										</section>
									</>
								) : null}

								<Separator />

								{/* Notification Preferences */}
								<section className="flex flex-col gap-3">
									<h3 className="text-sm font-semibold text-foreground">
										Notification preferences
									</h3>
									<div className="flex flex-col gap-2.5 border bg-card p-4 text-xs">
										{(
											[
												["emailReminders", "Interview email reminders"],
												["scorecardReminders", "Pending scorecard alerts"],
												["disputeAlerts", "Dispute & correction updates"],
												["calibrationAlerts", "Calibration expiry reminders"],
												["payoutAlerts", "Weekly payout notifications"],
											] as const
										).map(([key, label]) => {
											const checked = Boolean(
												profileData.notificationPreferences[key],
											);
											const id = `pref-${key}`;
											return (
												<label
													key={key}
													htmlFor={id}
													className="flex cursor-pointer items-center justify-between gap-3"
												>
													<span className="text-foreground">{label}</span>
													<Checkbox
														id={id}
														checked={checked}
														disabled={updatePrefsMutation.isPending}
														onCheckedChange={(val) =>
															void handleTogglePreference(key, Boolean(val))
														}
													/>
												</label>
											);
										})}
									</div>
								</section>
							</>
						)}
					</div>
				</ScrollArea>
			</SheetContent>
		</Sheet>
	);
}
