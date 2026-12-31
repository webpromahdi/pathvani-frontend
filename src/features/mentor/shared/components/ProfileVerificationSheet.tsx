"use client";

import {
	AlertTriangleIcon,
	ArrowRightIcon,
	CheckCircle2Icon,
	ChevronDownIcon,
	ChevronUpIcon,
	ClipboardCheckIcon,
	ClockIcon,
	Loader2Icon,
	LockIcon,
	MailIcon,
	PencilIcon,
	PhoneIcon,
	ShieldCheckIcon,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
	type CalibrationAssessmentStatus,
	MENTOR_SCORING_LEVEL_LABEL,
	MENTOR_SCORING_LEVELS,
	type MentorCalibrationAssessmentSummary,
	type MentorNotificationPreferences,
	type MentorScoringLevelInt,
} from "@/api/contracts/mentor";
import { getErrorMessage } from "@/api/errors";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import UserAvatar from "@/components/shared/UserAvatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "@/components/ui/collapsible";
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { formatDhakaDateDayMonthYear } from "@/lib/dhaka-date";
import { cn } from "@/lib/utils";
import {
	type MentorVerificationSummaryRow,
	resolveMentorOnboardingModel,
} from "../../lib/onboarding-state";
import {
	useMentorCalibrationAssessmentDetail,
	useMentorCalibrationAssessments,
	useMentorCalibrationStatus,
	useMentorProfile,
	useSubmitCalibrationAssessment,
	useUpdateMentorPreferences,
	useUpdateMentorProfile,
} from "../hooks/use-mentor-queries";
import { type MentorProfileSheetTab, useMentorUi } from "../MentorUiContext";
import ExpandableTrackBadges from "./ExpandableTrackBadges";

interface ProfileVerificationSheetProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}

const ASSESSMENT_STATUS_LABEL: Record<CalibrationAssessmentStatus, string> = {
	assigned: "Ready to start",
	submitted: "Under review",
	passed: "Passed",
	recalibration_required: "Recalibration required",
	expired: "Expired",
};

type BooleanNotificationKey = Exclude<
	keyof MentorNotificationPreferences,
	"upcomingInterviewLeadMinutes"
>;

const NOTIFICATION_ITEMS: ReadonlyArray<{
	key: BooleanNotificationKey;
	label: string;
	description: string;
}> = [
	{
		key: "emailReminders",
		label: "Interview email reminders",
		description: "Receive email reminders before scheduled interviews.",
	},
	{
		key: "inAppReminders",
		label: "In-app interview reminders",
		description: "Show upcoming session alerts inside your mentor workspace.",
	},
	{
		key: "pendingScorecardAlerts",
		label: "Pending scorecard alerts",
		description:
			"Get notified when a completed interview still needs a scorecard.",
	},
	{
		key: "disputeAlerts",
		label: "Dispute & correction updates",
		description:
			"Alerts when a learner disputes a scorecard or a correction is reviewed.",
	},
	{
		key: "calibrationAlerts",
		label: "Calibration reminders",
		description:
			"Reminders for new calibration assignments and upcoming renewals.",
	},
	{
		key: "payoutAlerts",
		label: "Payout notifications",
		description: "Updates when interview earnings are released or paid out.",
	},
];

function VerificationRowStatus({ row }: { row: MentorVerificationSummaryRow }) {
	const toneClass =
		row.tone === "success"
			? "text-success"
			: row.tone === "warning"
				? "text-warning"
				: row.tone === "primary"
					? "text-primary"
					: row.tone === "destructive"
						? "text-destructive"
						: "text-muted-foreground";

	const Icon =
		row.icon === "check"
			? CheckCircle2Icon
			: row.icon === "clock"
				? ClockIcon
				: row.icon === "alert"
					? AlertTriangleIcon
					: LockIcon;

	return (
		<span
			className={cn(
				"inline-flex shrink-0 items-center gap-1.5 text-xs font-medium sm:text-sm",
				toneClass,
			)}
		>
			<Icon className="size-4 shrink-0" aria-hidden="true" />
			<span>{row.statusLabel}</span>
		</span>
	);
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
					`Calibration submitted (${res.agreement.overallAgreementPercent}% agreement). Awaiting admin approval.`,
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
					Sample interview transcript · {detail.packVersion}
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
							placeholder="Concise rationale grounded in the approved scoring guide..."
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
	const {
		profileSheetTab,
		setProfileSheetTab,
		profileSheetEditMode,
		setProfileSheetEditMode,
		profileSheetAssessmentId,
		setProfileSheetAssessmentId,
	} = useMentorUi();

	const profileQuery = useMentorProfile();
	const calibrationQuery = useMentorCalibrationStatus(open);
	const assessmentsQuery = useMentorCalibrationAssessments({ limit: 20 }, open);
	const updateProfileMutation = useUpdateMentorProfile();
	const updatePrefsMutation = useUpdateMentorPreferences();

	const [headline, setHeadline] = useState("");
	const [title, setTitle] = useState("");
	const [company, setCompany] = useState("");
	const [bio, setBio] = useState("");
	const [faqOpen, setFaqOpen] = useState(true);

	const profileData = profileQuery.data;
	const assessments = assessmentsQuery.data?.items ?? [];

	const onboardingModel = useMemo(() => {
		if (!profileData) return null;
		return resolveMentorOnboardingModel({
			profile: profileData,
			assessments,
		});
	}, [assessments, profileData]);

	// Pre-fill edit fields when entering edit mode (including from dashboard "Edit profile" button)
	useEffect(() => {
		if (!open || !profileSheetEditMode || !profileData) return;
		setHeadline(profileData.profile.headline ?? "");
		setTitle(profileData.profile.title ?? "");
		setCompany(profileData.profile.company ?? "");
		setBio(profileData.profile.bio ?? "");
	}, [open, profileData, profileSheetEditMode]);

	// Default calibration explainer open while onboarding, collapsed once fully calibrated
	useEffect(() => {
		if (!onboardingModel) return;
		setFaqOpen(onboardingModel.state !== "fully_verified_active");
	}, [onboardingModel?.state, onboardingModel]);

	const handleToggleEdit = () => {
		if (profileSheetEditMode) {
			setProfileSheetEditMode(false);
			return;
		}
		if (profileData) {
			setHeadline(profileData.profile.headline ?? "");
			setTitle(profileData.profile.title ?? "");
			setCompany(profileData.profile.company ?? "");
			setBio(profileData.profile.bio ?? "");
		}
		setProfileSheetEditMode(true);
	};

	const handleSaveProfile = async (e: React.FormEvent) => {
		e.preventDefault();
		try {
			await updateProfileMutation.mutateAsync({
				headline: headline.trim(),
				title: title.trim(),
				company: company.trim(),
				bio: bio.trim(),
			});
			toast.success("Mentor profile updated.");
			setProfileSheetEditMode(false);
		} catch (error) {
			toast.error(getErrorMessage(error));
		}
	};

	const handleTogglePreference = async (
		key: BooleanNotificationKey,
		nextValue: boolean,
	) => {
		try {
			await updatePrefsMutation.mutateAsync({ [key]: nextValue });
			toast.success("Notification preference saved.");
		} catch (error) {
			toast.error(getErrorMessage(error));
		}
	};

	const tabs: ReadonlyArray<{ id: MentorProfileSheetTab; label: string }> = [
		{ id: "profile", label: "Profile" },
		{ id: "verification", label: "Verification" },
		{ id: "notifications", label: "Notifications" },
	];

	const calloutToneClasses =
		onboardingModel?.verificationCallout.tone === "destructive"
			? "border border-destructive/30 bg-destructive/10 text-foreground"
			: onboardingModel?.verificationCallout.tone === "success"
				? "border border-success/25 bg-success/10 text-foreground"
				: "bg-surface-strong text-foreground";

	const calloutIconColor =
		onboardingModel?.verificationCallout.tone === "destructive"
			? "text-destructive"
			: onboardingModel?.verificationCallout.tone === "success"
				? "text-success"
				: "text-primary";

	const CalloutIcon =
		onboardingModel?.verificationCallout.icon === "alert"
			? AlertTriangleIcon
			: onboardingModel?.verificationCallout.icon === "check"
				? CheckCircle2Icon
				: onboardingModel?.verificationCallout.icon === "clipboard"
					? ClipboardCheckIcon
					: ClockIcon;

	const tracks = profileData?.verification.approvedSpecializations ?? [];
	const calibrationHistory = calibrationQuery.data?.history ?? [];

	return (
		<Sheet open={open} onOpenChange={onOpenChange}>
			<SheetContent
				side="right"
				className="flex w-full flex-col gap-0 p-0 sm:max-w-lg"
			>
				<SheetHeader className="px-6 pt-6 pb-0">
					<SheetTitle className="text-xl font-bold tracking-tight text-foreground">
						Profile &amp; Verification
					</SheetTitle>
					<SheetDescription className="sr-only">
						Manage your mentor profile, verification progress, calibration
						assessments, and notification preferences.
					</SheetDescription>

					{/* 3-Tab Underline Navigation */}
					<div
						role="tablist"
						aria-label="Profile and verification sections"
						className="mt-4 flex items-center gap-6 border-b border-border"
					>
						{tabs.map((tab) => {
							const active = profileSheetTab === tab.id;
							return (
								<button
									key={tab.id}
									type="button"
									role="tab"
									aria-selected={active}
									onClick={() => setProfileSheetTab(tab.id)}
									className={cn(
										"-mb-px cursor-pointer border-b-2 pb-3 text-sm transition-colors outline-none focus-visible:text-primary",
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
				</SheetHeader>

				<ScrollArea className="min-h-0 flex-1">
					<div className="flex flex-col gap-6 px-6 py-6">
						{profileQuery.isPending ? (
							<LoadingState label="Loading mentor profile" />
						) : profileQuery.isError || !profileData || !onboardingModel ? (
							<ErrorState
								description={getErrorMessage(profileQuery.error)}
								onRetry={() => void profileQuery.refetch()}
							/>
						) : profileSheetTab === "profile" ? (
							/* =======================================================
							 * TAB 1: PROFILE
							 * ======================================================= */
							<div role="tabpanel" className="flex flex-col gap-5">
								{/* Identity Row + Edit Button */}
								<div className="flex items-start justify-between gap-3">
									<div className="flex min-w-0 items-center gap-3.5">
										<UserAvatar
											name={profileData.account.fullName}
											avatarUrl={
												profileData.account.avatarUrl ??
												profileData.profile.avatarUrl
											}
											size="md"
											className="size-12 bg-secondary text-sm font-bold text-primary"
										/>
										<div className="min-w-0">
											<p className="truncate text-base font-bold text-foreground">
												{profileData.account.fullName}
											</p>
											<p className="mt-0.5 truncate text-xs text-muted-foreground sm:text-sm">
												{onboardingModel.roleSubtitle}
											</p>
										</div>
									</div>

									<Button
										type="button"
										variant="outline"
										size="sm"
										onClick={handleToggleEdit}
										className="h-8 shrink-0 gap-1.5 border-primary/30 px-3 text-xs font-semibold text-primary hover:bg-secondary hover:text-primary"
									>
										<PencilIcon className="size-3.5" aria-hidden="true" />
										{profileSheetEditMode ? "Cancel" : "Edit"}
									</Button>
								</div>

								{/* Email & Phone */}
								<div className="flex flex-col gap-2 text-sm text-foreground">
									<div className="flex items-center gap-2.5">
										<MailIcon
											className="size-4 shrink-0 text-muted-foreground"
											aria-hidden="true"
										/>
										<span className="truncate">
											{profileData.account.email}
										</span>
									</div>
									{profileData.account.phone ? (
										<div className="flex items-center gap-2.5 text-muted-foreground">
											<PhoneIcon
												className="size-4 shrink-0"
												aria-hidden="true"
											/>
											<span className="tabular-nums">
												{profileData.account.phone}
											</span>
										</div>
									) : null}
								</div>

								{/* Inline Edit Profile Form */}
								{profileSheetEditMode ? (
									<form
										onSubmit={(e) => void handleSaveProfile(e)}
										className="flex flex-col gap-3.5 border border-border bg-surface p-4"
										noValidate
									>
										<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
											<div className="flex flex-col gap-1.5">
												<Label htmlFor="mp-title" className="text-xs">
													Title
												</Label>
												<Input
													id="mp-title"
													value={title}
													onChange={(e) => setTitle(e.target.value)}
													placeholder="e.g. Senior Software Engineer"
													className="h-9 bg-card text-xs"
												/>
											</div>
											<div className="flex flex-col gap-1.5">
												<Label htmlFor="mp-company" className="text-xs">
													Company / Organization
												</Label>
												<Input
													id="mp-company"
													value={company}
													onChange={(e) => setCompany(e.target.value)}
													placeholder="e.g. Acme Tech"
													className="h-9 bg-card text-xs"
												/>
											</div>
										</div>
										<div className="flex flex-col gap-1.5">
											<Label htmlFor="mp-headline" className="text-xs">
												Headline
											</Label>
											<Input
												id="mp-headline"
												value={headline}
												onChange={(e) => setHeadline(e.target.value)}
												placeholder="Short professional headline"
												className="h-9 bg-card text-xs"
											/>
										</div>
										<div className="flex flex-col gap-1.5">
											<Label htmlFor="mp-bio" className="text-xs">
												About
											</Label>
											<Textarea
												id="mp-bio"
												rows={3}
												value={bio}
												onChange={(e) => setBio(e.target.value)}
												placeholder="Describe how you help candidates prepare for technical interviews..."
												className="bg-card text-xs"
											/>
										</div>
										<div className="flex justify-end gap-2 pt-1">
											<Button
												type="button"
												variant="outline"
												size="sm"
												onClick={() => setProfileSheetEditMode(false)}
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
													: "Save changes"}
											</Button>
										</div>
									</form>
								) : null}

								<Separator />

								{/* About Section */}
								<section className="flex flex-col gap-2">
									<h3 className="text-sm font-bold text-foreground">About</h3>
									{profileData.profile.bio?.trim() ? (
										<p className="text-sm/relaxed text-muted-foreground">
											{profileData.profile.bio}
										</p>
									) : (
										<p className="text-sm/relaxed text-muted-foreground">
											No bio added yet. Select Edit to add a short summary of
											your mentoring background.
										</p>
									)}
								</section>

								<Separator />

								{/* Career Tracks Section */}
								<section className="flex flex-col gap-3">
									<div className="flex items-center gap-2">
										<h3 className="text-sm font-bold text-foreground">
											{onboardingModel.tracksSheetHeading}
										</h3>
										{tracks.length > 0 ? (
											<Badge
												variant="secondary"
												className="bg-secondary px-2 py-0.5 font-mono text-xs font-semibold text-primary tabular-nums"
											>
												{tracks.length}
											</Badge>
										) : null}
									</div>

									<ExpandableTrackBadges
										tracks={tracks}
										initialCount={3}
										showChevron
										emptyLabel="No career tracks assigned yet."
									/>
								</section>
							</div>
						) : profileSheetTab === "verification" ? (
							/* =======================================================
							 * TAB 2: VERIFICATION
							 * ======================================================= */
							<div role="tabpanel" className="flex flex-col gap-5">
								{/* Verification Progress Summary */}
								<section className="flex flex-col gap-3">
									<h3 className="text-base font-bold tracking-tight text-foreground">
										Verification progress
									</h3>

									<ul className="divide-y divide-border/80 border border-border bg-card">
										{onboardingModel.verificationSummary.map((row) => (
											<li
												key={row.id}
												className="flex items-center justify-between gap-3 px-4 py-3.5"
											>
												<span className="text-sm font-semibold text-foreground">
													{row.label}
												</span>
												<VerificationRowStatus row={row} />
											</li>
										))}
									</ul>

									{profileData.calibration.isCalibrationActive &&
									profileData.calibration.calibrationExpiresAt ? (
										<p className="text-xs text-muted-foreground">
											Calibration valid until{" "}
											<span className="font-medium text-foreground">
												{formatDhakaDateDayMonthYear(
													profileData.calibration.calibrationExpiresAt,
												)}
											</span>
											.
										</p>
									) : null}
								</section>

								{/* Contextual Status Callout */}
								<section
									className={cn("flex flex-col gap-3 p-4", calloutToneClasses)}
								>
									<div className="flex items-start gap-3">
										<CalloutIcon
											className={cn("mt-0.5 size-5 shrink-0", calloutIconColor)}
											aria-hidden="true"
										/>
										<div className="min-w-0 flex-1">
											<p
												className={cn(
													"text-sm font-bold",
													onboardingModel.verificationCallout.tone ===
														"destructive"
														? "text-destructive"
														: onboardingModel.verificationCallout.tone ===
																"success"
															? "text-success"
															: "text-primary",
												)}
											>
												{onboardingModel.verificationCallout.title}
											</p>
											<p className="mt-1 text-xs/relaxed text-muted-foreground">
												{onboardingModel.verificationCallout.description}
											</p>
										</div>
									</div>

									{onboardingModel.verificationCallout.showStartAssessment &&
									onboardingModel.actionableAssessment ? (
										<div className="pl-8">
											<Button
												type="button"
												size="sm"
												onClick={() =>
													setProfileSheetAssessmentId(
														onboardingModel.actionableAssessment?.id ?? null,
													)
												}
												className="gap-1.5"
											>
												<span>Start assessment</span>
												<ArrowRightIcon
													className="size-3.5"
													aria-hidden="true"
												/>
											</Button>
										</div>
									) : null}
								</section>

								{/* Collapsible Calibration Guidance */}
								<Collapsible
									open={faqOpen}
									onOpenChange={setFaqOpen}
									className="border border-border bg-card"
								>
									<CollapsibleTrigger className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left text-sm font-bold text-foreground transition-colors hover:bg-surface/70">
										<span>What is calibration?</span>
										{faqOpen ? (
											<ChevronUpIcon
												className="size-4 shrink-0 text-muted-foreground"
												aria-hidden="true"
											/>
										) : (
											<ChevronDownIcon
												className="size-4 shrink-0 text-muted-foreground"
												aria-hidden="true"
											/>
										)}
									</CollapsibleTrigger>
									<CollapsibleContent className="border-t border-border/80 px-4 py-3.5 text-xs/relaxed text-muted-foreground">
										You score a sample interview using the approved guide so
										mentors apply the same standards.
									</CollapsibleContent>
								</Collapsible>

								{/* Assigned & Recent Sample Assessments */}
								{assessmentsQuery.isPending ? (
									<LoadingState label="Loading calibration assessments" />
								) : assessmentsQuery.isError ? (
									<ErrorState
										description={getErrorMessage(assessmentsQuery.error)}
										onRetry={() => void assessmentsQuery.refetch()}
									/>
								) : assessments.length > 0 ? (
									<section className="flex flex-col gap-3">
										<h3 className="text-sm font-bold text-foreground">
											Calibration assessments
										</h3>

										<div className="flex flex-col gap-3">
											{assessments.map((sample) => {
												const isExpanded =
													profileSheetAssessmentId === sample.id;
												const isActionable =
													onboardingModel.actionableAssessment?.id ===
													sample.id;
												const statusLabel =
													ASSESSMENT_STATUS_LABEL[sample.status] ??
													sample.status;

												return (
													<div
														key={sample.id}
														className="border border-border bg-card"
													>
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
																					: sample.status === "submitted"
																						? "bg-warning/15 text-warning"
																						: "bg-secondary text-primary",
																		)}
																	>
																		{sample.agreementScorePercent !== null &&
																		sample.status !== "assigned"
																			? `${statusLabel} · ${sample.agreementScorePercent}%`
																			: statusLabel}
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
																variant={isActionable ? "default" : "outline"}
																size="sm"
																onClick={() =>
																	setProfileSheetAssessmentId(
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
																	: isActionable
																		? "Start assessment"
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
																	void profileQuery.refetch();
																}}
															/>
														) : null}
													</div>
												);
											})}
										</div>
									</section>
								) : null}

								{/* Calibration Evaluation History */}
								{calibrationHistory.length > 0 ? (
									<section className="flex flex-col gap-3">
										<h3 className="flex items-center gap-2 text-sm font-bold text-foreground">
											<ShieldCheckIcon
												className="size-4 text-primary"
												aria-hidden="true"
											/>
											Calibration history
										</h3>
										<ul className="divide-y divide-border/80 border border-border bg-card">
											{calibrationHistory.map((entry) => (
												<li
													key={entry.id}
													className="flex items-start justify-between gap-3 px-4 py-3 text-xs"
												>
													<div className="min-w-0">
														<p className="flex items-center gap-1.5 font-semibold text-foreground">
															<CheckCircle2Icon
																className="size-3.5 shrink-0 text-success"
																aria-hidden="true"
															/>
															<span>
																{entry.careerTrackName} · Score{" "}
																{entry.overallNormalized.toFixed(1)}
															</span>
														</p>
														<p className="mt-0.5 text-muted-foreground">
															{entry.assessmentNote}
														</p>
													</div>
													<span className="shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
														{formatDhakaDateDayMonthYear(entry.submittedAt)}
													</span>
												</li>
											))}
										</ul>
									</section>
								) : null}
							</div>
						) : (
							/* =======================================================
							 * TAB 3: NOTIFICATIONS
							 * ======================================================= */
							<div role="tabpanel" className="flex flex-col gap-4">
								<div>
									<h3 className="text-base font-bold tracking-tight text-foreground">
										Notification preferences
									</h3>
									<p className="mt-1 text-xs/relaxed text-muted-foreground">
										Choose which updates you want to receive for interviews,
										scorecards, calibration, and payouts.
									</p>
								</div>

								<ul className="divide-y divide-border/80 border border-border bg-card">
									{NOTIFICATION_ITEMS.map((item) => {
										const checked = Boolean(
											profileData.notificationPreferences[item.key],
										);
										const id = `mentor-pref-${item.key}`;
										return (
											<li
												key={item.key}
												className="flex items-center justify-between gap-4 px-4 py-3.5"
											>
												<div className="min-w-0 flex-1">
													<Label
														htmlFor={id}
														className="cursor-pointer text-sm font-semibold text-foreground"
													>
														{item.label}
													</Label>
													<p className="mt-0.5 text-xs text-muted-foreground">
														{item.description}
													</p>
												</div>
												<Switch
													id={id}
													checked={checked}
													disabled={updatePrefsMutation.isPending}
													onCheckedChange={(val) =>
														void handleTogglePreference(item.key, val)
													}
												/>
											</li>
										);
									})}
								</ul>
							</div>
						)}
					</div>
				</ScrollArea>
			</SheetContent>
		</Sheet>
	);
}
