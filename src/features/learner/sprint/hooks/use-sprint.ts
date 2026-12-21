"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { sprintClient } from "@/api/clients/learner/sprint.client";
import type {
	DeclareSelfPauseInput,
	GenerateSprintInput,
	RecordPreparationActivityInput,
	RequestExtendedPauseInput,
	UpdateSprintPreferencesInput,
	UpdateSprintScheduleInput,
} from "@/api/contracts/learner/sprint";
import {
	learnerKeys,
	useLearnerId,
} from "@/features/learner/shared/hooks/use-learner-queries";

export function useSprintPreferences(
	enrollmentId: string | null | undefined,
	enabled = true,
) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.sprintPreferences(learnerId, enrollmentId),
		queryFn: () => {
			if (!enrollmentId) throw new Error("Missing enrollment ID.");
			return sprintClient.getPreferences(enrollmentId);
		},
		enabled:
			enabled && learnerId !== "anonymous" && Boolean(enrollmentId?.trim()),
		retry: false,
	});
}

export function useUpsertSprintPreferences() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: ({
			enrollmentId,
			input,
		}: {
			enrollmentId: string;
			input: UpdateSprintPreferencesInput;
		}) => sprintClient.upsertPreferences(enrollmentId, input),
		onSuccess: (preferences, { enrollmentId }) => {
			queryClient.setQueryData(
				learnerKeys.sprintPreferences(learnerId, enrollmentId),
				preferences,
			);
			void queryClient.invalidateQueries({
				queryKey: learnerKeys.sprintCurrent(learnerId, enrollmentId),
			});
		},
	});
}

export function useLatestSprintGeneration(
	enrollmentId: string | null | undefined,
	options?: { enabled?: boolean; poll?: boolean; pollIntervalMs?: number },
) {
	const learnerId = useLearnerId();
	const enabled =
		(options?.enabled ?? true) &&
		learnerId !== "anonymous" &&
		Boolean(enrollmentId?.trim());
	const poll = options?.poll ?? false;
	const pollIntervalMs = options?.pollIntervalMs ?? 2000;

	return useQuery({
		queryKey: learnerKeys.sprintLatestGeneration(learnerId, enrollmentId),
		queryFn: () => {
			if (!enrollmentId) throw new Error("Missing enrollment ID.");
			return sprintClient.getLatestGeneration(enrollmentId);
		},
		enabled,
		retry: false,
		refetchInterval: (query) => {
			if (!poll) return false;
			const status = query.state.data?.status;
			if (status === "completed" || status === "failed") {
				return false;
			}
			return pollIntervalMs;
		},
	});
}

export function useSprintGenerationById(
	enrollmentId: string | null | undefined,
	generationId: string | null | undefined,
	options?: { enabled?: boolean; poll?: boolean; pollIntervalMs?: number },
) {
	const learnerId = useLearnerId();
	const enabled =
		(options?.enabled ?? true) &&
		learnerId !== "anonymous" &&
		Boolean(enrollmentId?.trim()) &&
		Boolean(generationId?.trim());
	const poll = options?.poll ?? false;
	const pollIntervalMs = options?.pollIntervalMs ?? 2000;

	return useQuery({
		queryKey: learnerKeys.sprintGenerationById(
			learnerId,
			enrollmentId,
			generationId ?? "none",
		),
		queryFn: () => {
			if (!enrollmentId || !generationId) {
				throw new Error("Missing enrollment or generation ID.");
			}
			return sprintClient.getGenerationById(enrollmentId, generationId);
		},
		enabled,
		retry: false,
		refetchInterval: (query) => {
			if (!poll) return false;
			const status = query.state.data?.status;
			if (status === "completed" || status === "failed") {
				return false;
			}
			return pollIntervalMs;
		},
	});
}

export function useCurrentSprint(
	enrollmentId: string | null | undefined,
	enabled = true,
) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.sprintCurrent(learnerId, enrollmentId),
		queryFn: () => {
			if (!enrollmentId) throw new Error("Missing enrollment ID.");
			return sprintClient.getCurrentWeekSprint(enrollmentId);
		},
		enabled:
			enabled && learnerId !== "anonymous" && Boolean(enrollmentId?.trim()),
		retry: false,
	});
}

export function useSprintWeek(
	enrollmentId: string | null | undefined,
	weekNumber: number | null,
	enabled = true,
) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey:
			weekNumber === null
				? learnerKeys.sprintCurrent(learnerId, enrollmentId)
				: learnerKeys.sprintWeek(learnerId, weekNumber, enrollmentId),
		queryFn: () => {
			if (!enrollmentId) throw new Error("Missing enrollment ID.");
			return weekNumber === null
				? sprintClient.getCurrentWeekSprint(enrollmentId)
				: sprintClient.getSprintWeek(enrollmentId, weekNumber);
		},
		enabled:
			enabled && learnerId !== "anonymous" && Boolean(enrollmentId?.trim()),
		retry: false,
	});
}

export function usePauseSummary(
	enrollmentId: string | null | undefined,
	enabled = true,
) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.pauseSummary(learnerId, enrollmentId),
		queryFn: () => {
			if (!enrollmentId) throw new Error("Missing enrollment ID.");
			return sprintClient.getPauseSummary(enrollmentId);
		},
		enabled:
			enabled && learnerId !== "anonymous" && Boolean(enrollmentId?.trim()),
		retry: false,
	});
}

export function useExtendedPauseRequests(
	enrollmentId: string | null | undefined,
	enabled = true,
) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.extendedPauses(learnerId, enrollmentId),
		queryFn: () => {
			if (!enrollmentId) throw new Error("Missing enrollment ID.");
			return sprintClient.listExtendedPauseRequests(enrollmentId);
		},
		enabled:
			enabled && learnerId !== "anonymous" && Boolean(enrollmentId?.trim()),
		retry: false,
	});
}

export function useGenerateSprint() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: ({
			enrollmentId,
			input = {},
		}: {
			enrollmentId: string;
			input?: GenerateSprintInput;
		}) => sprintClient.generateWeeklySprint(enrollmentId, input),
		onSuccess: (sprint, { enrollmentId }) => {
			queryClient.setQueryData(
				learnerKeys.sprintCurrent(learnerId, enrollmentId),
				sprint,
			);
			void queryClient.invalidateQueries({
				queryKey: learnerKeys.all(learnerId),
			});
		},
	});
}

export function useUpdateSprintSchedule() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: ({
			enrollmentId,
			input,
		}: {
			enrollmentId: string;
			input: UpdateSprintScheduleInput;
		}) => sprintClient.updateSprintSchedule(enrollmentId, input),
		onSuccess: (result, { enrollmentId }) => {
			if (result.currentWeekSprint) {
				queryClient.setQueryData(
					learnerKeys.sprintCurrent(learnerId, enrollmentId),
					result.currentWeekSprint,
				);
			}
			void queryClient.invalidateQueries({
				queryKey: learnerKeys.all(learnerId),
			});
		},
	});
}

export function useRecordPreparationActivity() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: ({
			enrollmentId,
			input,
		}: {
			enrollmentId: string;
			input: RecordPreparationActivityInput;
		}) => sprintClient.recordPreparationActivity(enrollmentId, input),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: learnerKeys.all(learnerId) }),
	});
}

export function useDeclareSelfPause() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: ({
			enrollmentId,
			input,
		}: {
			enrollmentId: string;
			input: DeclareSelfPauseInput;
		}) => sprintClient.declareSelfPause(enrollmentId, input),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: learnerKeys.all(learnerId) }),
	});
}

export function useCancelSelfPause() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: ({
			enrollmentId,
			calendarDate,
		}: {
			enrollmentId: string;
			calendarDate: string;
		}) => sprintClient.cancelSelfPause(enrollmentId, calendarDate),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: learnerKeys.all(learnerId) }),
	});
}

export function useSubmitExtendedPause() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: ({
			enrollmentId,
			input,
		}: {
			enrollmentId: string;
			input: RequestExtendedPauseInput;
		}) => sprintClient.submitExtendedPauseRequest(enrollmentId, input),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: learnerKeys.all(learnerId) }),
	});
}

export function useResumePreparation() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: ({
			enrollmentId,
			pauseId,
			note,
		}: {
			enrollmentId: string;
			pauseId?: string;
			note?: string;
		}) => sprintClient.resumePreparation(enrollmentId, pauseId, note),
		onSuccess: (result, { enrollmentId }) => {
			if (result.currentWeekSprint) {
				queryClient.setQueryData(
					learnerKeys.sprintCurrent(learnerId, enrollmentId),
					result.currentWeekSprint,
				);
			}
			void queryClient.invalidateQueries({
				queryKey: learnerKeys.all(learnerId),
			});
		},
	});
}
