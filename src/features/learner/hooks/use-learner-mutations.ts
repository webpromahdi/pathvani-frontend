"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { CvUploadInput } from "@/lib/cv-validation";
import { unwrap } from "@/services/api-client";
import { devScenarioService } from "@/services/learner/dev-scenario-service";
import {
	type DiagnosticSession,
	diagnosticService,
} from "@/services/learner/diagnostic-service";
import { enrollmentService } from "@/services/learner/enrollment-service";
import {
	learnerService,
	type PreferencesInput,
	type ProfileUpdateInput,
} from "@/services/learner/learner-service";
import type { ResponseMap } from "@/types/assessment";
import type { IntakeProfile } from "@/types/enrollment";
import type { LearnerJourney, LearnerScenario } from "@/types/learner";
import { learnerKeys, useLearnerId } from "./use-learner-queries";

function useInvalidateLearner() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return () =>
		queryClient.invalidateQueries({ queryKey: learnerKeys.all(learnerId) });
}

export function useSelectCareerTrack() {
	const invalidate = useInvalidateLearner();
	return useMutation({
		mutationFn: (slug: string) =>
			unwrap(enrollmentService.selectCareerTrack(slug)),
		onSuccess: invalidate,
	});
}

export function useSaveIntakeDraft() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: (draft: Partial<IntakeProfile>) =>
			unwrap(enrollmentService.saveIntakeDraft(draft)),
		onSuccess: (enrollment) =>
			queryClient.setQueryData<LearnerJourney>(
				learnerKeys.journey(learnerId),
				(journey) => (journey ? { ...journey, enrollment } : journey),
			),
	});
}

export function useSaveIntakeProfile() {
	const invalidate = useInvalidateLearner();
	return useMutation({
		mutationFn: (profile: IntakeProfile) =>
			unwrap(enrollmentService.saveIntakeProfile(profile)),
		onSuccess: invalidate,
	});
}

export function useUploadCv() {
	const invalidate = useInvalidateLearner();
	return useMutation({
		mutationFn: (input: CvUploadInput) =>
			unwrap(enrollmentService.uploadCv(input)),
		onSuccess: invalidate,
	});
}

export function useRemoveCv() {
	const invalidate = useInvalidateLearner();
	return useMutation({
		mutationFn: () => unwrap(enrollmentService.removeCv()),
		onSuccess: invalidate,
	});
}

export function useStartAttempt() {
	const invalidate = useInvalidateLearner();
	return useMutation({
		mutationFn: () => unwrap(diagnosticService.startAttempt()),
		onSuccess: invalidate,
	});
}

export function useSaveAssessmentDraft() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: (input: { responses: ResponseMap; currentIndex: number }) =>
			unwrap(diagnosticService.saveDraft(input)),
		onSuccess: (attempt) => {
			queryClient.setQueryData<DiagnosticSession>(
				learnerKeys.diagnostic(learnerId),
				(session) => (session ? { ...session, attempt } : session),
			);
			queryClient.invalidateQueries({
				queryKey: learnerKeys.journey(learnerId),
			});
		},
	});
}

export function useSubmitAssessment() {
	const invalidate = useInvalidateLearner();
	return useMutation({
		mutationFn: (input: { responses: ResponseMap }) =>
			unwrap(diagnosticService.submit(input)),
		onSuccess: invalidate,
	});
}

export function useUpdateLearnerProfile() {
	const invalidate = useInvalidateLearner();
	return useMutation({
		mutationFn: (input: ProfileUpdateInput) =>
			unwrap(learnerService.updateProfile(input)),
		onSuccess: invalidate,
	});
}

export function useUpdatePreferences() {
	const invalidate = useInvalidateLearner();
	return useMutation({
		mutationFn: (input: PreferencesInput) =>
			unwrap(learnerService.updatePreferences(input)),
		onSuccess: invalidate,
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
		}) => unwrap(devScenarioService.applyScenario(scenario, careerTrackSlug)),
		onSuccess: () =>
			queryClient.removeQueries({ queryKey: learnerKeys.all(learnerId) }),
	});
}

export function useSetFailNextSubmission() {
	return useMutation({
		mutationFn: (value: boolean) =>
			unwrap(devScenarioService.setFailNextSubmission(value)),
	});
}

export function useSetFailNextPaymentHistory() {
	return useMutation({
		mutationFn: (value: boolean) =>
			unwrap(devScenarioService.setFailNextPaymentHistory(value)),
	});
}
