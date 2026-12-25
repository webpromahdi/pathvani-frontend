"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { httpSessionStore } from "@/api/auth-session-store";
import { devScenarioClient } from "@/api/clients/dev-scenario.client";
import {
	type DiagnosticSession,
	diagnosticClient,
} from "@/api/clients/learner/diagnostic.client";
import { enrollmentClient } from "@/api/clients/learner/enrollment.client";
import {
	learnerJourneyClient,
	type PreferencesInput,
	type ProfileUpdateInput,
} from "@/api/clients/learner/journey.client";
import type { PaginatedResult } from "@/api/contracts/api";
import { createSessionFromBackendUser } from "@/api/contracts/auth";
import type {
	SaveDiagnosticDraftInput,
	SkillGapReport,
	SubmitDiagnosticInput,
} from "@/api/contracts/learner/diagnostic";
import type {
	Enrollment,
	IntakeProfile,
} from "@/api/contracts/learner/enrollment";
import type {
	LearnerJourney,
	LearnerScenario,
} from "@/api/contracts/learner/learner";
import { setAuthenticatedSessionCache } from "@/features/auth/lib/session-cache";
import { learnerKeys, useLearnerId } from "./use-learner-queries";

function useInvalidateLearner() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return () =>
		queryClient.invalidateQueries({ queryKey: learnerKeys.all(learnerId) });
}

function upsertEnrollmentInCache(
	queryClient: ReturnType<typeof useQueryClient>,
	learnerId: string,
	updatedEnrollment: Enrollment,
) {
	queryClient.setQueryData<PaginatedResult<Enrollment>>(
		learnerKeys.enrollments(learnerId),
		(existing) => {
			if (!existing) {
				return {
					items: [updatedEnrollment],
					meta: { page: 1, limit: 20, total: 1 },
				};
			}
			const exists = existing.items.some(
				(item) => item.id === updatedEnrollment.id,
			);
			const nextItems = exists
				? existing.items.map((item) =>
						item.id === updatedEnrollment.id ? updatedEnrollment : item,
					)
				: [updatedEnrollment, ...existing.items];
			return {
				items: nextItems,
				meta: {
					...existing.meta,
					total: exists ? existing.meta.total : existing.meta.total + 1,
				},
			};
		},
	);
	queryClient.setQueryData<Enrollment>(
		learnerKeys.enrollment(learnerId, updatedEnrollment.id),
		updatedEnrollment,
	);
}

export type SelectCareerTrackInput =
	| string
	| {
			careerTrackSlug: string;
			enrollmentId?: string | null;
	  };

export function useSelectCareerTrack() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: (input: SelectCareerTrackInput) =>
			typeof input === "string"
				? enrollmentClient.selectCareerTrack(input)
				: enrollmentClient.selectCareerTrack(
						input.careerTrackSlug,
						input.enrollmentId,
					),
		onSuccess: (updatedEnrollment) => {
			upsertEnrollmentInCache(queryClient, learnerId, updatedEnrollment);
			void queryClient.invalidateQueries({
				queryKey: learnerKeys.all(learnerId),
			});
		},
	});
}

export function useSaveIntakeDraft() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: ({
			enrollmentId,
			draft,
		}: {
			enrollmentId: string;
			draft: Partial<IntakeProfile>;
		}) => enrollmentClient.saveIntakeDraft(enrollmentId, draft),
		onSuccess: (enrollment) => {
			upsertEnrollmentInCache(queryClient, learnerId, enrollment);
			queryClient.setQueryData<LearnerJourney>(
				learnerKeys.journey(learnerId),
				(journey) => (journey ? { ...journey, enrollment } : journey),
			);
		},
	});
}

export function useSaveIntakeProfile() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: ({
			enrollmentId,
			profile,
		}: {
			enrollmentId: string;
			profile: IntakeProfile;
		}) => enrollmentClient.saveIntakeProfile(enrollmentId, profile),
		onSuccess: (enrollment) => {
			upsertEnrollmentInCache(queryClient, learnerId, enrollment);
			void queryClient.invalidateQueries({
				queryKey: learnerKeys.all(learnerId),
			});
		},
	});
}

export function useUploadCv() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: ({
			enrollmentId,
			file,
		}: {
			enrollmentId: string;
			file: File;
		}) => diagnosticClient.uploadCv(enrollmentId, file),
		onSuccess: (result) => {
			queryClient.setQueryData(learnerKeys.cv(learnerId, result.enrollmentId), {
				enrollmentId: result.enrollmentId,
				cv: { ...result.cv, isExpired: false },
				onboardingState: result.onboardingState,
				extractedPlainTextCached: result.extractedPlainTextCached,
			});
			if (result.cvComparison) {
				queryClient.setQueryData<SkillGapReport>(
					learnerKeys.report(learnerId, result.enrollmentId),
					(prev) =>
						prev
							? {
									...prev,
									cvComparison: result.cvComparison,
									cvAsset: {
										fileName: result.cv.fileName,
										...(result.cv.fileSize !== null
											? { fileSize: result.cv.fileSize }
											: {}),
										...(result.cv.mimeType !== null
											? { mimeType: result.cv.mimeType }
											: {}),
										extractionStatus: result.cv.extractionStatus ?? null,
										uploadedAt: result.cv.uploadedAt,
										expiresAt: result.cv.expiresAt,
									},
								}
							: prev,
				);
			}
			// Invalidate journey/overview/enrollments/report without wiping the in-memory CV extraction state
			void queryClient.invalidateQueries({
				queryKey: learnerKeys.all(learnerId),
				predicate: (query) => query.queryKey[2] !== "cv",
			});
		},
	});
}

export function useRemoveCv() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: (enrollmentId: string) =>
			diagnosticClient.deleteCv(enrollmentId),
		onSuccess: (result) => {
			queryClient.setQueryData(learnerKeys.cv(learnerId, result.enrollmentId), {
				enrollmentId: result.enrollmentId,
				cv: null,
				onboardingState: result.onboardingState,
			});
			void queryClient.invalidateQueries({
				queryKey: learnerKeys.all(learnerId),
			});
		},
	});
}

export function useStartAttempt() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: (enrollmentId: string) =>
			diagnosticClient.startAttempt(enrollmentId),
		onSuccess: (result, enrollmentId) => {
			queryClient.setQueryData<DiagnosticSession>(
				learnerKeys.diagnostic(learnerId, enrollmentId),
				(prev) => ({
					assessment: result.assessment,
					attempt: result.attempt,
					onboardingCompleted: true,
					entitlement: prev?.entitlement,
				}),
			);
			void queryClient.invalidateQueries({
				queryKey: learnerKeys.all(learnerId),
			});
		},
	});
}

export function useSaveAssessmentDraft() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: ({
			enrollmentId,
			draft,
		}: {
			enrollmentId: string;
			draft: SaveDiagnosticDraftInput;
		}) => diagnosticClient.saveDraft(enrollmentId, draft),
		onSuccess: (savedAttempt, { enrollmentId }) => {
			queryClient.setQueryData<DiagnosticSession>(
				learnerKeys.diagnostic(learnerId, enrollmentId),
				(session) =>
					session
						? {
								...session,
								attempt: {
									...(session.attempt ?? savedAttempt),
									...savedAttempt,
									assessmentId:
										session.attempt?.assessmentId ?? session.assessment.id,
									assessmentVersion:
										session.attempt?.assessmentVersion ??
										session.assessment.version,
									startedAt:
										session.attempt?.startedAt ?? savedAttempt.startedAt,
								},
							}
						: session,
			);
			void queryClient.invalidateQueries({
				queryKey: learnerKeys.journey(learnerId),
			});
			void queryClient.invalidateQueries({
				queryKey: learnerKeys.careerTrackOverview(learnerId, enrollmentId),
			});
			void queryClient.invalidateQueries({
				queryKey: learnerKeys.diagnosticReview(learnerId, enrollmentId),
			});
		},
	});
}

export function useSubmitAssessment() {
	const invalidate = useInvalidateLearner();
	return useMutation({
		mutationFn: ({
			enrollmentId,
			input,
		}: {
			enrollmentId: string;
			input: SubmitDiagnosticInput;
		}) => diagnosticClient.submit(enrollmentId, input),
		onSuccess: invalidate,
	});
}

export function useRetryDiagnosticAnalysis() {
	const invalidate = useInvalidateLearner();
	return useMutation({
		mutationFn: (enrollmentId: string) =>
			diagnosticClient.retryAnalysis(enrollmentId),
		onSuccess: invalidate,
	});
}

export function useUpdateLearnerProfile() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: (input: ProfileUpdateInput) =>
			learnerJourneyClient.updateProfile(input),
		onSuccess: (result) => {
			const nextSession = createSessionFromBackendUser(result.rawUser);
			httpSessionStore.setSession(nextSession, { broadcast: true });
			setAuthenticatedSessionCache(queryClient, nextSession);
			void queryClient.invalidateQueries({
				queryKey: learnerKeys.all(learnerId),
			});
		},
	});
}

export function useUpdatePreferences() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: ({
			enrollmentId,
			preferences,
		}: {
			enrollmentId: string;
			preferences: PreferencesInput;
		}) => learnerJourneyClient.updatePreferences(enrollmentId, preferences),
		onSuccess: (enrollment) => {
			upsertEnrollmentInCache(queryClient, learnerId, enrollment);
			void queryClient.invalidateQueries({
				queryKey: learnerKeys.all(learnerId),
			});
		},
	});
}

export function useApplyScenario() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: ({
			scenario,
			careerTrackSlug,
		}: {
			scenario: LearnerScenario;
			careerTrackSlug: string;
		}) => devScenarioClient.applyScenario(scenario, careerTrackSlug),
		onSuccess: () =>
			queryClient.removeQueries({ queryKey: learnerKeys.all(learnerId) }),
	});
}

export function useResetScenario() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: (careerTrackSlug?: string) =>
			devScenarioClient.resetScenario(careerTrackSlug),
		onSuccess: () =>
			queryClient.removeQueries({ queryKey: learnerKeys.all(learnerId) }),
	});
}
