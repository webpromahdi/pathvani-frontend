"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
	learnerKeys,
	useLearnerId,
} from "@/features/learner/hooks/use-learner-queries";
import { unwrap } from "@/services/api-client";
import { sprintService } from "@/services/learner/sprint-service";
import type {
	DeclareSelfPauseInput,
	GenerateSprintInput,
	RecordPreparationActivityInput,
	RequestExtendedPauseInput,
	UpdateSprintScheduleInput,
} from "@/types/sprint";

export function useCurrentSprint(enabled = true) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.sprintCurrent(learnerId),
		queryFn: () => unwrap(sprintService.getCurrentWeekSprint()),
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
				? unwrap(sprintService.getCurrentWeekSprint())
				: unwrap(sprintService.getSprintWeek(weekNumber)),
		enabled,
		retry: false,
	});
}

export function usePauseSummary(enabled = true) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.pauseSummary(learnerId),
		queryFn: () => unwrap(sprintService.getPauseSummary()),
		enabled,
		retry: false,
	});
}

export function useExtendedPauseRequests(enabled = true) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.extendedPauses(learnerId),
		queryFn: () => unwrap(sprintService.listExtendedPauseRequests()),
		enabled,
	});
}

export function useGenerateSprint() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: (input: GenerateSprintInput = {}) =>
			unwrap(sprintService.generateWeeklySprint(input)),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: learnerKeys.all(learnerId) }),
	});
}

export function useUpdateSprintSchedule() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: (input: UpdateSprintScheduleInput) =>
			unwrap(sprintService.updateSprintSchedule(input)),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: learnerKeys.all(learnerId) }),
	});
}

export function useRecordPreparationActivity() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: (input: RecordPreparationActivityInput) =>
			unwrap(sprintService.recordPreparationActivity(input)),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: learnerKeys.all(learnerId) }),
	});
}

export function useDeclareSelfPause() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: (input: DeclareSelfPauseInput) =>
			unwrap(sprintService.declareSelfPause(input)),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: learnerKeys.all(learnerId) }),
	});
}

export function useCancelSelfPause() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: (calendarDate: string) =>
			unwrap(sprintService.cancelSelfPause(calendarDate)),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: learnerKeys.all(learnerId) }),
	});
}

export function useSubmitExtendedPause() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: (input: RequestExtendedPauseInput) =>
			unwrap(sprintService.submitExtendedPauseRequest(input)),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: learnerKeys.all(learnerId) }),
	});
}
