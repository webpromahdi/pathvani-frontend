import type { ResponseMap } from "@/api/contracts/assessment";
import type {
	DiagnosticAssessment,
	DiagnosticAttempt,
} from "@/api/contracts/learner/diagnostic";
import { hasCompletedOnboarding } from "@/lib/learner-stage";
import { generateSkillGapReport } from "@/mocks/engines/report-generator";
import {
	buildDiagnosticLedgerEntries,
	buildInitialReviewQueueFromDiagnostic,
} from "@/mocks/engines/review-queue-engine";
import { buildScoringConfiguration } from "@/mocks/engines/scoring-engine";
import {
	findAssessment,
	findTrack,
	requireEnrollment,
} from "@/mocks/engines/shared";
import { apiFail, mockApi } from "@/mocks/runtime";
import {
	learnerStore,
	requireLearnerSession,
} from "@/mocks/stores/learner-store";

export interface DiagnosticSession {
	assessment: DiagnosticAssessment;
	attempt: DiagnosticAttempt | null;
}

function current() {
	const user = requireLearnerSession();
	const record = learnerStore.read(user.id);
	const enrollment = requireEnrollment(record);
	return {
		user,
		record,
		enrollment,
		assessment: findAssessment(enrollment.careerTrackSlug),
	};
}

export const diagnosticService = {
	getSession: () =>
		mockApi(
			(): DiagnosticSession => {
				const { record, assessment } = current();
				return { assessment, attempt: record.attempt };
			},
			"Diagnostic retrieved.",
			300,
		),

	/** Starts the single free attempt, or returns the existing draft to resume. */
	startAttempt: () =>
		mockApi(() => {
			const { user, record, enrollment, assessment } = current();
			if (!hasCompletedOnboarding(enrollment)) {
				apiFail(
					"ONBOARDING_INCOMPLETE",
					"Complete your Career Track, profile and CV before starting the Skill Test.",
				);
			}
			if (record.attempt?.status === "submitted") {
				apiFail(
					"FREE_ATTEMPT_USED",
					"Your free Skill Test has already been submitted.",
				);
			}
			if (record.attempt) return record.attempt;
			const now = new Date().toISOString();
			const attempt: DiagnosticAttempt = {
				id: `att_${user.id}_${Date.now().toString(36)}`,
				enrollmentId: enrollment.id,
				assessmentId: assessment.id,
				assessmentVersion: assessment.version,
				status: "draft",
				responses: {},
				currentIndex: 0,
				startedAt: now,
				lastSavedAt: now,
				submittedAt: null,
			};
			learnerStore.write(user.id, { ...record, attempt });
			return attempt;
		}, "Diagnostic started."),

	saveDraft: (input: { responses: ResponseMap; currentIndex: number }) =>
		mockApi(
			() => {
				const { user, record } = current();
				if (!record.attempt)
					apiFail(
						"ATTEMPT_NOT_FOUND",
						"Start the Skill Test before saving answers.",
					);
				if (record.attempt.status === "submitted") {
					apiFail(
						"ATTEMPT_ALREADY_SUBMITTED",
						"This assessment has already been submitted.",
					);
				}
				const attempt = {
					...record.attempt,
					...input,
					lastSavedAt: new Date().toISOString(),
				};
				learnerStore.write(user.id, { ...record, attempt });
				return attempt;
			},
			"Draft saved.",
			250,
		),

	submit: (input: { responses: ResponseMap }) =>
		mockApi(
			() => {
				const { user, record, enrollment, assessment } = current();
				if (!record.attempt)
					apiFail(
						"ATTEMPT_NOT_FOUND",
						"Start the Skill Test before submitting.",
					);
				if (record.attempt.status === "submitted") {
					apiFail(
						"ATTEMPT_ALREADY_SUBMITTED",
						"This assessment has already been submitted.",
					);
				}
				if (record.devFlags.failNextSubmission) {
					learnerStore.write(user.id, {
						...record,
						devFlags: { ...record.devFlags, failNextSubmission: false },
					});
					apiFail(
						"SUBMISSION_FAILED",
						"We couldn't submit your assessment. Your answers are saved. Please try again.",
					);
				}
				const completedAt = new Date().toISOString();
				const attempt: DiagnosticAttempt = {
					...record.attempt,
					responses: input.responses,
					status: "submitted",
					submittedAt: completedAt,
					lastSavedAt: completedAt,
				};
				const report = generateSkillGapReport(
					findTrack(enrollment.careerTrackSlug),
					assessment,
					attempt,
					completedAt,
				);
				const config = buildScoringConfiguration(record.scoringConfigMode);
				const diagLedger = buildDiagnosticLedgerEntries({
					enrollmentId: enrollment.id,
					userId: user.id,
					careerTrackSlug: enrollment.careerTrackSlug,
					report,
					configId: config.id,
					configVersion: config.version,
				});
				const initialReviews = buildInitialReviewQueueFromDiagnostic({
					careerTrackSlug: enrollment.careerTrackSlug,
					report,
				});
				const existingIds = new Set(record.scoreLedger.map((e) => e.id));
				const nextScoreLedger = [
					...record.scoreLedger,
					...diagLedger.filter((e) => !existingIds.has(e.id)),
				];
				learnerStore.write(user.id, {
					...record,
					attempt,
					report,
					scoreLedger: nextScoreLedger,
					reviewQueue:
						record.reviewQueue.length > 0 ? record.reviewQueue : initialReviews,
				});
				return report;
			},
			"Assessment submitted. Your Skill-Gap Report is ready.",
			1400,
		),

	getReport: () =>
		mockApi(
			() => {
				const { record } = current();
				if (!record.report)
					apiFail(
						"REPORT_NOT_FOUND",
						"Your Skill-Gap Report is available after you submit the Skill Test.",
					);
				return record.report;
			},
			"Skill-Gap Report retrieved.",
			350,
		),
};
