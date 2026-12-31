import type {
	MentorCalibrationAssessmentSummary,
	MentorProfileResponse,
} from "@/api/contracts/mentor";
import { formatDhakaDateDayMonthYear } from "@/lib/dhaka-date";

export type MentorOnboardingState =
	| "awaiting_admin_approval"
	| "awaiting_calibration_assignment"
	| "assessment_assigned"
	| "assessment_under_review"
	| "recalibration_required"
	| "calibration_expired"
	| "fully_verified_active"
	| "suspended_or_restricted";

export type StatusTone =
	| "success"
	| "warning"
	| "primary"
	| "destructive"
	| "muted";

export type ChecklistStepIcon =
	| "account"
	| "approval"
	| "calibration"
	| "interviews";

export interface MentorChecklistStep {
	id: "account" | "approval" | "calibration" | "interviews";
	label: string;
	icon: ChecklistStepIcon;
	status:
		| "complete"
		| "pending"
		| "ready"
		| "warning"
		| "locked"
		| "restricted";
	statusLabel: string;
	tone: StatusTone;
}

export interface MentorVerificationSummaryRow {
	id: "approval" | "calibration" | "scorecards";
	label: string;
	statusLabel: string;
	icon: "check" | "clock" | "alert" | "lock";
	tone: StatusTone;
}

export interface MentorSidebarBadge {
	label: string;
	tone: StatusTone;
}

export interface MentorBannerModel {
	eyebrow: string;
	title: string;
	description: string;
	ctaLabel: string;
	ctaAction: "start_assessment" | "open_verification" | "open_profile";
	accentRatio: number;
}

export interface MentorVerificationCallout {
	title: string;
	description: string;
	tone: "primary" | "warning" | "destructive" | "success";
	icon: "clock" | "clipboard" | "alert" | "check";
	showStartAssessment: boolean;
}

export interface MentorOnboardingModel {
	state: MentorOnboardingState;
	/** True when the mentor has not yet satisfied all verification & calibration requirements. */
	isOnboardingMode: boolean;
	/** True when the mentor is fully approved, active, and calibrated for live interviews. */
	canManageAvailability: boolean;
	canSubmitScorecards: boolean;
	/** First actionable assigned assessment (status === "assigned" and not past dueAt), if any. */
	actionableAssessment: MentorCalibrationAssessmentSummary | null;
	/** Latest submitted assessment awaiting Platform Admin sign-off, if any. */
	submittedAssessment: MentorCalibrationAssessmentSummary | null;
	sidebarBadge: MentorSidebarBadge;
	banner: MentorBannerModel;
	checklist: {
		completedCount: number;
		totalCount: 4;
		steps: MentorChecklistStep[];
	};
	verificationSummary: MentorVerificationSummaryRow[];
	verificationCallout: MentorVerificationCallout;
	tracksCardHeading: string;
	tracksSheetHeading: string;
	firstName: string;
	roleSubtitle: string;
}

function isAssessmentActionable(
	assessment: MentorCalibrationAssessmentSummary,
	nowMs: number,
): boolean {
	if (assessment.status !== "assigned") return false;
	if (!assessment.dueAt) return true;
	const dueMs = new Date(assessment.dueAt).getTime();
	return Number.isNaN(dueMs) || dueMs > nowMs;
}

function getFirstName(fullName: string): string {
	const trimmed = fullName.trim();
	if (!trimmed) return "Mentor";
	return trimmed.split(/\s+/)[0] ?? trimmed;
}

function getRoleSubtitle(profile: MentorProfileResponse): string {
	const parts = [profile.profile.title, profile.profile.company].filter(
		(v): v is string => Boolean(v?.trim()),
	);
	if (parts.length > 0) return parts.join(" · ");
	if (profile.profile.headline?.trim()) return profile.profile.headline.trim();
	return "Mentor";
}

/**
 * Pure, deterministic state resolver for Mentor onboarding, verification,
 * sidebar badges, and permissions driven strictly by live backend data.
 */
export function resolveMentorOnboardingModel(input: {
	profile: MentorProfileResponse;
	assessments?: readonly MentorCalibrationAssessmentSummary[];
	nowMs?: number;
}): MentorOnboardingModel {
	const { profile } = input;
	const assessments = input.assessments ?? [];
	const nowMs = input.nowMs ?? Date.now();

	const { account, verification, calibration } = profile;
	const firstName = getFirstName(account.fullName);
	const roleSubtitle = getRoleSubtitle(profile);

	const actionableAssessment =
		assessments.find((a) => isAssessmentActionable(a, nowMs)) ?? null;
	const submittedAssessment =
		assessments.find((a) => a.status === "submitted") ?? null;

	const isSuspendedOrRestricted =
		account.status === "suspended" ||
		account.status === "deleted" ||
		verification.screeningStatus === "suspended" ||
		verification.screeningStatus === "rejected" ||
		(verification.screeningStatus === "approved" && !verification.isActive);

	const isAwaitingApproval =
		!isSuspendedOrRestricted &&
		(verification.screeningStatus === "pending" ||
			verification.screeningStatus === "in_review");

	const isFullyVerifiedActive =
		!isSuspendedOrRestricted &&
		account.status === "active" &&
		verification.screeningStatus === "approved" &&
		verification.isActive &&
		calibration.isCalibrationActive;

	let state: MentorOnboardingState;
	if (isSuspendedOrRestricted) {
		state = "suspended_or_restricted";
	} else if (isAwaitingApproval) {
		state = "awaiting_admin_approval";
	} else if (isFullyVerifiedActive) {
		state = "fully_verified_active";
	} else if (calibration.status === "recalibration_required") {
		state = "recalibration_required";
	} else if (calibration.status === "expired") {
		state = "calibration_expired";
	} else if (actionableAssessment) {
		state = "assessment_assigned";
	} else if (submittedAssessment) {
		state = "assessment_under_review";
	} else {
		state = "awaiting_calibration_assignment";
	}

	const canManageAvailability = isFullyVerifiedActive;
	const canSubmitScorecards = Boolean(
		isFullyVerifiedActive && calibration.canSubmitQualifyingScorecards,
	);
	const tracksCardHeading = isAwaitingApproval
		? "Proposed career tracks"
		: "Career tracks";
	const tracksSheetHeading = isAwaitingApproval
		? "Proposed career tracks"
		: "Approved career tracks";

	// Build state-specific UI models
	switch (state) {
		case "awaiting_admin_approval":
			return {
				state,
				isOnboardingMode: true,
				canManageAvailability,
				canSubmitScorecards,
				actionableAssessment: null,
				submittedAssessment: null,
				sidebarBadge: { label: "Pending", tone: "warning" },
				banner: {
					eyebrow: "MENTOR SETUP",
					title: "Your profile is under review",
					description:
						"A platform admin is reviewing your mentor profile. No action needed right now.",
					ctaLabel: "View verification details",
					ctaAction: "open_verification",
					accentRatio: 0.25,
				},
				checklist: {
					completedCount: 1,
					totalCount: 4,
					steps: [
						{
							id: "account",
							label: "Account created",
							icon: "account",
							status: "complete",
							statusLabel: "Complete",
							tone: "success",
						},
						{
							id: "approval",
							label: "Mentor approval",
							icon: "approval",
							status: "pending",
							statusLabel: "Under review",
							tone: "warning",
						},
						{
							id: "calibration",
							label: "Calibration assessment",
							icon: "calibration",
							status: "locked",
							statusLabel: "Locked",
							tone: "muted",
						},
						{
							id: "interviews",
							label: "Interview access",
							icon: "interviews",
							status: "locked",
							statusLabel: "Locked",
							tone: "muted",
						},
					],
				},
				verificationSummary: [
					{
						id: "approval",
						label: "Mentor approval",
						statusLabel: "Under review",
						icon: "clock",
						tone: "warning",
					},
					{
						id: "calibration",
						label: "Calibration",
						statusLabel: "Locked",
						icon: "lock",
						tone: "muted",
					},
					{
						id: "scorecards",
						label: "Scorecard submission",
						statusLabel: "Locked",
						icon: "lock",
						tone: "muted",
					},
				],
				verificationCallout: {
					title: "Profile under review",
					description:
						"A platform admin is reviewing your profile and proposed career tracks. You will be notified once approved.",
					tone: "primary",
					icon: "clock",
					showStartAssessment: false,
				},
				tracksCardHeading,
				tracksSheetHeading,
				firstName,
				roleSubtitle,
			};

		case "awaiting_calibration_assignment":
			return {
				state,
				isOnboardingMode: true,
				canManageAvailability,
				canSubmitScorecards,
				actionableAssessment: null,
				submittedAssessment: null,
				sidebarBadge: { label: "Pending", tone: "warning" },
				banner: {
					eyebrow: "MENTOR SETUP",
					title: "Waiting for an assessment",
					description:
						"Your profile is approved. A platform admin will assign your calibration assessment. No action needed yet.",
					ctaLabel: "View verification details",
					ctaAction: "open_verification",
					accentRatio: 0.5,
				},
				checklist: {
					completedCount: 2,
					totalCount: 4,
					steps: [
						{
							id: "account",
							label: "Account created",
							icon: "account",
							status: "complete",
							statusLabel: "Complete",
							tone: "success",
						},
						{
							id: "approval",
							label: "Mentor approval",
							icon: "approval",
							status: "complete",
							statusLabel: "Approved",
							tone: "success",
						},
						{
							id: "calibration",
							label: "Calibration assessment",
							icon: "calibration",
							status: "pending",
							statusLabel: "Awaiting assignment",
							tone: "warning",
						},
						{
							id: "interviews",
							label: "Interview access",
							icon: "interviews",
							status: "locked",
							statusLabel: "Locked",
							tone: "muted",
						},
					],
				},
				verificationSummary: [
					{
						id: "approval",
						label: "Mentor approval",
						statusLabel: "Approved",
						icon: "check",
						tone: "success",
					},
					{
						id: "calibration",
						label: "Calibration",
						statusLabel: "Awaiting assignment",
						icon: "clock",
						tone: "warning",
					},
					{
						id: "scorecards",
						label: "Scorecard submission",
						statusLabel: "Locked",
						icon: "lock",
						tone: "muted",
					},
				],
				verificationCallout: {
					title: "Waiting for an assessment",
					description:
						"A platform admin will assign your sample interview. No action is needed from you right now.",
					tone: "primary",
					icon: "clock",
					showStartAssessment: false,
				},
				tracksCardHeading,
				tracksSheetHeading,
				firstName,
				roleSubtitle,
			};

		case "assessment_assigned": {
			const trackLabel = actionableAssessment?.careerTrackName;
			return {
				state,
				isOnboardingMode: true,
				canManageAvailability,
				canSubmitScorecards,
				actionableAssessment,
				submittedAssessment,
				sidebarBadge: { label: "Action", tone: "primary" },
				banner: {
					eyebrow: "MENTOR SETUP",
					title: "Your assessment is ready",
					description: trackLabel
						? `Score a sample interview using the ${trackLabel} scoring guide to complete calibration.`
						: "Score your assigned sample interview using the approved scoring guide to complete calibration.",
					ctaLabel: "Start assessment",
					ctaAction: "start_assessment",
					accentRatio: 0.65,
				},
				checklist: {
					completedCount: 2,
					totalCount: 4,
					steps: [
						{
							id: "account",
							label: "Account created",
							icon: "account",
							status: "complete",
							statusLabel: "Complete",
							tone: "success",
						},
						{
							id: "approval",
							label: "Mentor approval",
							icon: "approval",
							status: "complete",
							statusLabel: "Approved",
							tone: "success",
						},
						{
							id: "calibration",
							label: "Calibration assessment",
							icon: "calibration",
							status: "ready",
							statusLabel: "Ready to start",
							tone: "primary",
						},
						{
							id: "interviews",
							label: "Interview access",
							icon: "interviews",
							status: "locked",
							statusLabel: "Locked",
							tone: "muted",
						},
					],
				},
				verificationSummary: [
					{
						id: "approval",
						label: "Mentor approval",
						statusLabel: "Approved",
						icon: "check",
						tone: "success",
					},
					{
						id: "calibration",
						label: "Calibration",
						statusLabel: "Ready to start",
						icon: "clock",
						tone: "primary",
					},
					{
						id: "scorecards",
						label: "Scorecard submission",
						statusLabel: "Locked",
						icon: "lock",
						tone: "muted",
					},
				],
				verificationCallout: {
					title: "Your assessment is ready",
					description: trackLabel
						? `Score the ${trackLabel} sample interview below using the approved scoring guide.`
						: "Score your assigned sample interview below using the approved scoring guide.",
					tone: "primary",
					icon: "clipboard",
					showStartAssessment: Boolean(actionableAssessment),
				},
				tracksCardHeading,
				tracksSheetHeading,
				firstName,
				roleSubtitle,
			};
		}

		case "assessment_under_review":
			return {
				state,
				isOnboardingMode: true,
				canManageAvailability,
				canSubmitScorecards,
				actionableAssessment: null,
				submittedAssessment,
				sidebarBadge: { label: "In Review", tone: "warning" },
				banner: {
					eyebrow: "MENTOR SETUP",
					title: "Assessment under review",
					description:
						"Your calibration assessment has been submitted and is awaiting final review from a platform admin.",
					ctaLabel: "View verification details",
					ctaAction: "open_verification",
					accentRatio: 0.78,
				},
				checklist: {
					completedCount: 2,
					totalCount: 4,
					steps: [
						{
							id: "account",
							label: "Account created",
							icon: "account",
							status: "complete",
							statusLabel: "Complete",
							tone: "success",
						},
						{
							id: "approval",
							label: "Mentor approval",
							icon: "approval",
							status: "complete",
							statusLabel: "Approved",
							tone: "success",
						},
						{
							id: "calibration",
							label: "Calibration assessment",
							icon: "calibration",
							status: "pending",
							statusLabel: "Under review",
							tone: "warning",
						},
						{
							id: "interviews",
							label: "Interview access",
							icon: "interviews",
							status: "locked",
							statusLabel: "Locked",
							tone: "muted",
						},
					],
				},
				verificationSummary: [
					{
						id: "approval",
						label: "Mentor approval",
						statusLabel: "Approved",
						icon: "check",
						tone: "success",
					},
					{
						id: "calibration",
						label: "Calibration",
						statusLabel: "Under review",
						icon: "clock",
						tone: "warning",
					},
					{
						id: "scorecards",
						label: "Scorecard submission",
						statusLabel: "Locked",
						icon: "lock",
						tone: "muted",
					},
				],
				verificationCallout: {
					title: "Assessment under review",
					description:
						"Your sample evaluation has been submitted. Interview access unlocks automatically once a platform admin approves your calibration.",
					tone: "primary",
					icon: "clock",
					showStartAssessment: false,
				},
				tracksCardHeading,
				tracksSheetHeading,
				firstName,
				roleSubtitle,
			};

		case "recalibration_required": {
			const hasActionable = Boolean(actionableAssessment);
			const trackLabel = actionableAssessment?.careerTrackName;
			return {
				state,
				isOnboardingMode: true,
				canManageAvailability,
				canSubmitScorecards,
				actionableAssessment,
				submittedAssessment,
				sidebarBadge: { label: "Action", tone: "destructive" },
				banner: {
					eyebrow: "RECALIBRATION",
					title: hasActionable
						? "Recalibration assessment ready"
						: "Recalibration required",
					description: hasActionable
						? trackLabel
							? `Complete your assigned ${trackLabel} calibration sample to restore full interview and scorecard access.`
							: "Complete your assigned calibration sample to restore full interview and scorecard access."
						: "Your calibration needs renewal before you can host new interviews or submit qualifying scorecards. A platform admin will assign a new sample assessment.",
					ctaLabel: hasActionable
						? "Start assessment"
						: "View verification details",
					ctaAction: hasActionable ? "start_assessment" : "open_verification",
					accentRatio: 0.5,
				},
				checklist: {
					completedCount: 2,
					totalCount: 4,
					steps: [
						{
							id: "account",
							label: "Account created",
							icon: "account",
							status: "complete",
							statusLabel: "Complete",
							tone: "success",
						},
						{
							id: "approval",
							label: "Mentor approval",
							icon: "approval",
							status: "complete",
							statusLabel: "Approved",
							tone: "success",
						},
						{
							id: "calibration",
							label: "Calibration assessment",
							icon: "calibration",
							status: hasActionable ? "ready" : "warning",
							statusLabel: hasActionable
								? "Ready to start"
								: "Recalibration required",
							tone: hasActionable ? "primary" : "destructive",
						},
						{
							id: "interviews",
							label: "Interview access",
							icon: "interviews",
							status: "locked",
							statusLabel: "Locked",
							tone: "muted",
						},
					],
				},
				verificationSummary: [
					{
						id: "approval",
						label: "Mentor approval",
						statusLabel: "Approved",
						icon: "check",
						tone: "success",
					},
					{
						id: "calibration",
						label: "Calibration",
						statusLabel: hasActionable
							? "Ready to start"
							: "Recalibration required",
						icon: hasActionable ? "clock" : "alert",
						tone: hasActionable ? "primary" : "destructive",
					},
					{
						id: "scorecards",
						label: "Scorecard submission",
						statusLabel: "Locked",
						icon: "lock",
						tone: "muted",
					},
				],
				verificationCallout: {
					title: hasActionable
						? "Recalibration assessment ready"
						: "Recalibration required",
					description: hasActionable
						? "Score the assigned sample interview below to realign with the current scoring guide."
						: "A platform admin will assign a new sample interview so you can complete recalibration.",
					tone: hasActionable ? "primary" : "destructive",
					icon: hasActionable ? "clipboard" : "alert",
					showStartAssessment: hasActionable,
				},
				tracksCardHeading,
				tracksSheetHeading,
				firstName,
				roleSubtitle,
			};
		}

		case "calibration_expired": {
			const hasActionable = Boolean(actionableAssessment);
			const expiredLabel = calibration.calibrationExpiresAt
				? ` on ${formatDhakaDateDayMonthYear(calibration.calibrationExpiresAt)}`
				: "";
			return {
				state,
				isOnboardingMode: true,
				canManageAvailability,
				canSubmitScorecards,
				actionableAssessment,
				submittedAssessment,
				sidebarBadge: { label: "Action", tone: "destructive" },
				banner: {
					eyebrow: "RECALIBRATION",
					title: "Your calibration has expired",
					description: hasActionable
						? `Your previous calibration expired${expiredLabel}. Score the assigned sample interview to reactivate interview access.`
						: `Your previous calibration expired${expiredLabel}. A platform admin will assign a renewal assessment to restore interview access.`,
					ctaLabel: hasActionable
						? "Start assessment"
						: "View verification details",
					ctaAction: hasActionable ? "start_assessment" : "open_verification",
					accentRatio: 0.5,
				},
				checklist: {
					completedCount: 2,
					totalCount: 4,
					steps: [
						{
							id: "account",
							label: "Account created",
							icon: "account",
							status: "complete",
							statusLabel: "Complete",
							tone: "success",
						},
						{
							id: "approval",
							label: "Mentor approval",
							icon: "approval",
							status: "complete",
							statusLabel: "Approved",
							tone: "success",
						},
						{
							id: "calibration",
							label: "Calibration assessment",
							icon: "calibration",
							status: hasActionable ? "ready" : "warning",
							statusLabel: hasActionable ? "Ready to start" : "Expired",
							tone: hasActionable ? "primary" : "destructive",
						},
						{
							id: "interviews",
							label: "Interview access",
							icon: "interviews",
							status: "locked",
							statusLabel: "Locked",
							tone: "muted",
						},
					],
				},
				verificationSummary: [
					{
						id: "approval",
						label: "Mentor approval",
						statusLabel: "Approved",
						icon: "check",
						tone: "success",
					},
					{
						id: "calibration",
						label: "Calibration",
						statusLabel: hasActionable ? "Ready to start" : "Expired",
						icon: hasActionable ? "clock" : "alert",
						tone: hasActionable ? "primary" : "destructive",
					},
					{
						id: "scorecards",
						label: "Scorecard submission",
						statusLabel: "Locked",
						icon: "lock",
						tone: "muted",
					},
				],
				verificationCallout: {
					title: "Calibration expired",
					description: hasActionable
						? "Complete your assigned renewal assessment below to reactivate scorecard submission."
						: "Scorecard submission is paused until a platform admin assigns and approves your renewal assessment.",
					tone: hasActionable ? "primary" : "destructive",
					icon: hasActionable ? "clipboard" : "alert",
					showStartAssessment: hasActionable,
				},
				tracksCardHeading,
				tracksSheetHeading,
				firstName,
				roleSubtitle,
			};
		}

		case "suspended_or_restricted": {
			const isRejected = verification.screeningStatus === "rejected";
			const isAccountSuspended =
				account.status === "suspended" ||
				verification.screeningStatus === "suspended";
			const approvalLabel = isRejected
				? "Not approved"
				: isAccountSuspended
					? "Suspended"
					: "Paused";
			return {
				state,
				isOnboardingMode: true,
				canManageAvailability: false,
				canSubmitScorecards: false,
				actionableAssessment: null,
				submittedAssessment: null,
				sidebarBadge: { label: "Restricted", tone: "destructive" },
				banner: {
					eyebrow: "ACCOUNT STATUS",
					title: isRejected
						? "Mentor application not approved"
						: "Mentor access is currently restricted",
					description: isRejected
						? "Your mentor application was not approved. Review your verification status or contact a platform admin for guidance."
						: "Hosting new interviews and submitting qualifying scorecards are currently paused. Your past interview history and earnings remain accessible.",
					ctaLabel: "View verification details",
					ctaAction: "open_verification",
					accentRatio: 0.25,
				},
				checklist: {
					completedCount: 1,
					totalCount: 4,
					steps: [
						{
							id: "account",
							label: "Account created",
							icon: "account",
							status: "complete",
							statusLabel: "Complete",
							tone: "success",
						},
						{
							id: "approval",
							label: "Mentor approval",
							icon: "approval",
							status: "restricted",
							statusLabel: approvalLabel,
							tone: "destructive",
						},
						{
							id: "calibration",
							label: "Calibration assessment",
							icon: "calibration",
							status: "locked",
							statusLabel: "Locked",
							tone: "muted",
						},
						{
							id: "interviews",
							label: "Interview access",
							icon: "interviews",
							status: "locked",
							statusLabel: "Locked",
							tone: "muted",
						},
					],
				},
				verificationSummary: [
					{
						id: "approval",
						label: "Mentor approval",
						statusLabel: approvalLabel,
						icon: "alert",
						tone: "destructive",
					},
					{
						id: "calibration",
						label: "Calibration",
						statusLabel: "Paused",
						icon: "lock",
						tone: "muted",
					},
					{
						id: "scorecards",
						label: "Scorecard submission",
						statusLabel: "Locked",
						icon: "lock",
						tone: "muted",
					},
				],
				verificationCallout: {
					title: isRejected
						? "Application not approved"
						: "Mentor access restricted",
					description: isRejected
						? "Please contact a platform administrator if you believe this decision needs review."
						: "Your mentor account is currently paused or restricted. Contact a platform administrator to reactivate interview access.",
					tone: "destructive",
					icon: "alert",
					showStartAssessment: false,
				},
				tracksCardHeading,
				tracksSheetHeading,
				firstName,
				roleSubtitle,
			};
		}

		case "fully_verified_active": {
			const validUntil = calibration.calibrationExpiresAt
				? `Valid until ${formatDhakaDateDayMonthYear(calibration.calibrationExpiresAt)}`
				: "Your calibration is active.";
			return {
				state,
				isOnboardingMode: false,
				canManageAvailability: true,
				canSubmitScorecards,
				actionableAssessment,
				submittedAssessment,
				sidebarBadge: { label: "Verified", tone: "success" },
				banner: {
					eyebrow: "MENTOR STATUS",
					title: "You are verified and active",
					description: `${validUntil}. You can manage availability, host live interviews, and submit qualifying scorecards.`,
					ctaLabel: "View verification details",
					ctaAction: "open_verification",
					accentRatio: 1,
				},
				checklist: {
					completedCount: 4,
					totalCount: 4,
					steps: [
						{
							id: "account",
							label: "Account created",
							icon: "account",
							status: "complete",
							statusLabel: "Complete",
							tone: "success",
						},
						{
							id: "approval",
							label: "Mentor approval",
							icon: "approval",
							status: "complete",
							statusLabel: "Approved",
							tone: "success",
						},
						{
							id: "calibration",
							label: "Calibration assessment",
							icon: "calibration",
							status: "complete",
							statusLabel: "Calibrated",
							tone: "success",
						},
						{
							id: "interviews",
							label: "Interview access",
							icon: "interviews",
							status: "complete",
							statusLabel: "Active",
							tone: "success",
						},
					],
				},
				verificationSummary: [
					{
						id: "approval",
						label: "Mentor approval",
						statusLabel: "Approved",
						icon: "check",
						tone: "success",
					},
					{
						id: "calibration",
						label: "Calibration",
						statusLabel: "Calibrated",
						icon: "check",
						tone: "success",
					},
					{
						id: "scorecards",
						label: "Scorecard submission",
						statusLabel: "Active",
						icon: "check",
						tone: "success",
					},
				],
				verificationCallout: {
					title: "Verified and calibrated",
					description: `${validUntil}. Submitted professional scorecards count toward candidate Readiness Scores.`,
					tone: "success",
					icon: "check",
					showStartAssessment: false,
				},
				tracksCardHeading,
				tracksSheetHeading,
				firstName,
				roleSubtitle,
			};
		}
	}
}
