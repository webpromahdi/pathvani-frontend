"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
	devScenarioClient,
	type PaymentSimulationOptionsInput,
} from "@/api/clients/dev-scenario.client";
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
import type { ResponseMap } from "@/api/contracts/assessment";
import type { IntakeProfile } from "@/api/contracts/learner/enrollment";
import type {
	LearnerJourney,
	LearnerScenario,
} from "@/api/contracts/learner/learner";
import type { CvUploadInput } from "@/lib/cv-validation";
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
		mutationFn: (slug: string) => enrollmentClient.selectCareerTrack(slug),
		onSuccess: invalidate,
	});
}

export function useSaveIntakeDraft() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: (draft: Partial<IntakeProfile>) =>
			enrollmentClient.saveIntakeDraft(draft),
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
			enrollmentClient.saveIntakeProfile(profile),
		onSuccess: invalidate,
	});
}

export function useUploadCv() {
	const invalidate = useInvalidateLearner();
	return useMutation({
		mutationFn: (input: CvUploadInput) => enrollmentClient.uploadCv(input),
		onSuccess: invalidate,
	});
}

export function useRemoveCv() {
	const invalidate = useInvalidateLearner();
	return useMutation({
		mutationFn: () => enrollmentClient.removeCv(),
		onSuccess: invalidate,
	});
}

export function useStartAttempt() {
	const invalidate = useInvalidateLearner();
	return useMutation({
		mutationFn: () => diagnosticClient.startAttempt(),
		onSuccess: invalidate,
	});
}

export function useSaveAssessmentDraft() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: (input: {
			responses: ResponseMap;
			currentIndex: number;
			flaggedQuestionIds?: string[];
		}) => diagnosticClient.saveDraft(input),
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
		mutationFn: (input: {
			responses: ResponseMap;
			flaggedQuestionIds?: string[];
		}) => diagnosticClient.submit(input),
		onSuccess: invalidate,
	});
}

export function useUpdateLearnerProfile() {
	const invalidate = useInvalidateLearner();
	return useMutation({
		mutationFn: (input: ProfileUpdateInput) =>
			learnerJourneyClient.updateProfile(input),
		onSuccess: invalidate,
	});
}

export function useUpdatePreferences() {
	const invalidate = useInvalidateLearner();
	return useMutation({
		mutationFn: (input: PreferencesInput) =>
			learnerJourneyClient.updatePreferences(input),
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

export function useSetPaymentSimulationOptions() {
	const invalidate = useInvalidateLearner();
	return useMutation({
		mutationFn: (input: PaymentSimulationOptionsInput) =>
			devScenarioClient.setPaymentSimulationOptions(input),
		onSuccess: invalidate,
	});
}

export function useSetFailNextSubmission() {
	return useMutation({
		mutationFn: (value: boolean) =>
			devScenarioClient.setFailNextSubmission(value),
	});
}

export function useSetFailNextPaymentHistory() {
	return useMutation({
		mutationFn: (value: boolean) =>
			devScenarioClient.setFailNextPaymentHistory(value),
	});
}

export function useSetFailNextSprintGeneration() {
	return useMutation({
		mutationFn: (value: boolean) =>
			devScenarioClient.setFailNextSprintGeneration(value),
	});
}

export function useClearSprintViewHint() {
	const invalidate = useInvalidateLearner();
	return useMutation({
		mutationFn: () => devScenarioClient.clearSprintViewHint(),
		onSuccess: invalidate,
	});
}
