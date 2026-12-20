"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { sprintClient } from "@/api/clients/learner/sprint.client";
import type {
	DeclareSelfPauseInput,
	GenerateSprintInput,
	RecordPreparationActivityInput,
	RequestExtendedPauseInput,
	UpdateSprintScheduleInput,
} from "@/api/contracts/learner/sprint";
import {
	learnerKeys,
	useLearnerId,
} from "@/features/learner/shared/hooks/use-learner-queries";

export function useCurrentSprint(enabled = true) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.sprintCurrent(learnerId),
		queryFn: () => sprintClient.getCurrentWeekSprint(),
		enabled,
		retry: false,
	});
}

export function useSprintWeek(weekNumber: number | null, enabled = true) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey:
			weekNumber === null
				? learnerKeys.sprintCurrent(learnerId)
				: learnerKeys.sprintWeek(learnerId, weekNumber),
		queryFn: () =>
			weekNumber === null
				? sprintClient.getCurrentWeekSprint()
				: sprintClient.getSprintWeek(weekNumber),
		enabled,
		retry: false,
	});
}

export function usePauseSummary(enabled = true) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.pauseSummary(learnerId),
		queryFn: () => sprintClient.getPauseSummary(),
		enabled,
		retry: false,
	});
}

export function useExtendedPauseRequests(enabled = true) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.extendedPauses(learnerId),
		queryFn: () => sprintClient.listExtendedPauseRequests(),
		enabled,
	});
}

export function useGenerateSprint() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: (input: GenerateSprintInput = {}) =>
			sprintClient.generateWeeklySprint(input),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: learnerKeys.all(learnerId) }),
	});
}

export function useUpdateSprintSchedule() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: (input: UpdateSprintScheduleInput) =>
			sprintClient.updateSprintSchedule(input),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: learnerKeys.all(learnerId) }),
	});
}

export function useRecordPreparationActivity() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: (input: RecordPreparationActivityInput) =>
			sprintClient.recordPreparationActivity(input),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: learnerKeys.all(learnerId) }),
	});
}

export function useDeclareSelfPause() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: (input: DeclareSelfPauseInput) =>
			sprintClient.declareSelfPause(input),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: learnerKeys.all(learnerId) }),
	});
}

export function useCancelSelfPause() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: (calendarDate: string) =>
			sprintClient.cancelSelfPause(calendarDate),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: learnerKeys.all(learnerId) }),
	});
}

export function useSubmitExtendedPause() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: (input: RequestExtendedPauseInput) =>
			sprintClient.submitExtendedPauseRequest(input),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: learnerKeys.all(learnerId) }),
	});
}

export function useResumePreparation() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: (pauseId?: string) => sprintClient.resumePreparation(pauseId),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: learnerKeys.all(learnerId) }),
	});
}
