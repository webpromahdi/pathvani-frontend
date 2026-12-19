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

function sanitizeResponses(
	responses: ResponseMap,
	validQuestionIds: Set<string>,
): ResponseMap {
	const cleaned: ResponseMap = {};
	for (const [questionId, response] of Object.entries(responses)) {
		if (!validQuestionIds.has(questionId)) continue;
		if (response.type === "text") {
			if (response.text.trim().length === 0) continue;
			cleaned[questionId] = response;
		} else if (response.optionId) {
			cleaned[questionId] = response;
		}
	}
	return cleaned;
}

function sanitizeFlaggedIds(
	flaggedQuestionIds: string[] | undefined,
	validQuestionIds: Set<string>,
): string[] {
	if (!Array.isArray(flaggedQuestionIds)) return [];
	return Array.from(
		new Set(flaggedQuestionIds.filter((id) => validQuestionIds.has(id))),
	);
}

function current() {
	const user = requireLearnerSession();
	const record = learnerStore.read(user.id);
	const enrollment = requireEnrollment(record);
	const track = findTrack(enrollment.careerTrackSlug);
	const assessment = findAssessment(enrollment.careerTrackSlug);
	const attempt =
		record.attempt?.enrollmentId === enrollment.id ? record.attempt : null;
	const report =
		record.report?.enrollmentId === enrollment.id ? record.report : null;
	return {
		user,
		record,
		enrollment,
		track,
		assessment,
		attempt,
		report,
	};
}

export const diagnosticService = {
	getSession: () =>
		mockApi(
			(): DiagnosticSession => {
				const { attempt, assessment } = current();
				return { assessment, attempt };
			},
			"Diagnostic retrieved.",
			250,
		),

	/** Starts the single free attempt, or returns the existing draft to resume. */
	startAttempt: () =>
		mockApi(() => {
			const {
				user,
				record,
				enrollment,
				assessment,
				attempt: existing,
			} = current();
			if (!hasCompletedOnboarding(enrollment)) {
				apiFail(
					"ONBOARDING_INCOMPLETE",
					"Complete your Career Track, profile and CV before starting the Skill Test.",
				);
			}
			if (existing?.status === "submitted") {
				apiFail(
					"FREE_ATTEMPT_USED",
					"Your free Skill Test has already been submitted.",
				);
			}
			if (existing) return existing;
			const now = new Date().toISOString();
			const attempt: DiagnosticAttempt = {
				id: `att_${user.id}_${Date.now().toString(36)}`,
				enrollmentId: enrollment.id,
				assessmentId: assessment.id,
				assessmentVersion: assessment.version,
				status: "draft",
				responses: {},
				flaggedQuestionIds: [],
				currentIndex: 0,
				startedAt: now,
				lastSavedAt: now,
				submittedAt: null,
			};
			learnerStore.write(user.id, { ...record, attempt });
			return attempt;
		}, "Diagnostic started."),

	saveDraft: (input: {
		responses: ResponseMap;
		currentIndex: number;
		flaggedQuestionIds?: string[];
	}) =>
		mockApi(
			() => {
				const { user, record, assessment, attempt: existing } = current();
				if (!existing) {
					apiFail(
						"ATTEMPT_NOT_FOUND",
						"Start the Skill Test before saving answers.",
					);
				}
				if (existing.status === "submitted") {
					apiFail(
						"ATTEMPT_ALREADY_SUBMITTED",
						"This assessment has already been submitted.",
					);
				}
				const validIds = new Set(assessment.questions.map((q) => q.id));
				const boundedIndex = Math.min(
					Math.max(input.currentIndex, 0),
					Math.max(0, assessment.questions.length - 1),
				);
				const attempt: DiagnosticAttempt = {
					...existing,
					responses: sanitizeResponses(input.responses, validIds),
					flaggedQuestionIds:
						input.flaggedQuestionIds !== undefined
							? sanitizeFlaggedIds(input.flaggedQuestionIds, validIds)
							: existing.flaggedQuestionIds,
					currentIndex: boundedIndex,
					lastSavedAt: new Date().toISOString(),
				};
				learnerStore.write(user.id, { ...record, attempt });
				return attempt;
			},
			"Draft saved.",
			200,
		),

	submit: (input: { responses: ResponseMap; flaggedQuestionIds?: string[] }) =>
		mockApi(
			() => {
				const {
					user,
					record,
					enrollment,
					track,
					assessment,
					attempt: existing,
				} = current();
				if (!existing) {
					apiFail(
						"ATTEMPT_NOT_FOUND",
						"Start the Skill Test before submitting.",
					);
				}
				if (existing.status === "submitted") {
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
				const validIds = new Set(assessment.questions.map((q) => q.id));
				const completedAt = new Date().toISOString();
				const attempt: DiagnosticAttempt = {
					...existing,
					responses: sanitizeResponses(input.responses, validIds),
					flaggedQuestionIds:
						input.flaggedQuestionIds !== undefined
							? sanitizeFlaggedIds(input.flaggedQuestionIds, validIds)
							: existing.flaggedQuestionIds,
					status: "submitted",
					submittedAt: completedAt,
					lastSavedAt: completedAt,
				};
				const report = generateSkillGapReport(
					track,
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
			650,
		),

	getReport: () =>
		mockApi(
			() => {
				const { user, record, track, assessment, attempt, report } = current();
				if (!report) {
					apiFail(
						"REPORT_NOT_FOUND",
						"Your Skill-Gap Report is available after you submit the Skill Test.",
					);
				}
				// Transparently upgrade any pre-v2 persisted report shape so all 3 result tabs render cleanly
				if (
					(!report.skillMapNodes || !report.findings) &&
					attempt?.status === "submitted"
				) {
					const upgraded = generateSkillGapReport(
						track,
						assessment,
						attempt,
						report.completedAt,
					);
					learnerStore.write(user.id, { ...record, report: upgraded });
					return upgraded;
				}
				return report;
			},
			"Skill-Gap Report retrieved.",
			250,
		),
};
