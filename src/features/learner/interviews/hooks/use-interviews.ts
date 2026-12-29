"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { interviewClient } from "@/api/clients/learner/interview.client";
import type {
	BookProfessionalInterviewInput,
	CreatePrivateMatchInput,
	PeerScorecardDraftPayload,
	ReportInterviewIssueInput,
	SubmitPeerScorecardInput,
} from "@/api/contracts/learner/interview";
import {
	learnerKeys,
	useLearnerId,
} from "@/features/learner/shared/hooks/use-learner-queries";

export function usePeerRooms(
	enrollmentId: string | null | undefined,
	enabled = true,
) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.peerRooms(learnerId, enrollmentId),
		queryFn: () => {
			if (!enrollmentId) throw new Error("Missing enrollment ID.");
			return interviewClient.listPeerRooms(enrollmentId);
		},
		enabled:
			enabled && learnerId !== "anonymous" && Boolean(enrollmentId?.trim()),
		staleTime: 15_000,
		retry: false,
	});
}

export function usePeerLobby(
	enrollmentId: string | null | undefined,
	roomId: string | null | undefined,
	enabled = true,
) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.peerLobby(learnerId, enrollmentId, roomId),
		queryFn: () => {
			if (!enrollmentId || !roomId) {
				throw new Error("Missing enrollment or room ID.");
			}
			return interviewClient.getPeerLobby(enrollmentId, roomId);
		},
		enabled:
			enabled &&
			learnerId !== "anonymous" &&
			Boolean(enrollmentId?.trim()) &&
			Boolean(roomId?.trim()),
		staleTime: 5_000,
		retry: false,
	});
}

export function usePeerHistory(
	enrollmentId: string | null | undefined,
	pagination: { page?: number; limit?: number } = { page: 1, limit: 20 },
	enabled = true,
) {
	const learnerId = useLearnerId();
	const page = pagination.page ?? 1;
	const limit = pagination.limit ?? 20;
	return useQuery({
		queryKey: learnerKeys.peerHistory(learnerId, enrollmentId, page, limit),
		queryFn: () => {
			if (!enrollmentId) throw new Error("Missing enrollment ID.");
			return interviewClient.listPeerHistory(enrollmentId, { page, limit });
		},
		enabled:
			enabled && learnerId !== "anonymous" && Boolean(enrollmentId?.trim()),
		retry: false,
	});
}

export function useLiveSessionState(
	roomId: string | null | undefined,
	enabled = true,
) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.liveSessionState(learnerId, roomId),
		queryFn: () => {
			if (!roomId) throw new Error("Missing room ID.");
			return interviewClient.getSessionState(roomId);
		},
		enabled: enabled && learnerId !== "anonymous" && Boolean(roomId?.trim()),
		staleTime: 0,
		retry: false,
	});
}

export function useProfessionalOverview(
	enrollmentId: string | null | undefined,
	enabled = true,
) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.proOverview(learnerId, enrollmentId),
		queryFn: () => {
			if (!enrollmentId) throw new Error("Missing enrollment ID.");
			return interviewClient.getProfessionalOverview(enrollmentId);
		},
		enabled:
			enabled && learnerId !== "anonymous" && Boolean(enrollmentId?.trim()),
		staleTime: 30_000,
		retry: false,
	});
}

export function useProfessionalHistory(
	enrollmentId: string | null | undefined,
	enabled = true,
) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.proHistory(learnerId, enrollmentId),
		queryFn: () => {
			if (!enrollmentId) throw new Error("Missing enrollment ID.");
			return interviewClient.listProfessionalHistory(enrollmentId);
		},
		enabled:
			enabled && learnerId !== "anonymous" && Boolean(enrollmentId?.trim()),
		retry: false,
	});
}

/* -------------------------------------------------------------------------- */
/* Mutations                                                                  */
/* -------------------------------------------------------------------------- */

export function useJoinPeerRoom() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: ({
			enrollmentId,
			roomId,
		}: {
			enrollmentId: string;
			roomId: string;
		}) => interviewClient.joinPeerRoom(enrollmentId, roomId),
		onSuccess: (lobby, { enrollmentId, roomId }) => {
			queryClient.setQueryData(
				learnerKeys.peerLobby(learnerId, enrollmentId, roomId),
				lobby,
			);
			void queryClient.invalidateQueries({
				queryKey: learnerKeys.peerRooms(learnerId, enrollmentId),
			});
		},
	});
}

export function useLeavePeerRoom() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: ({
			enrollmentId,
			roomId,
		}: {
			enrollmentId: string;
			roomId: string;
		}) => interviewClient.leavePeerRoom(enrollmentId, roomId),
		onSuccess: (_res, { enrollmentId, roomId }) => {
			queryClient.removeQueries({
				queryKey: learnerKeys.peerLobby(learnerId, enrollmentId, roomId),
			});
			void queryClient.invalidateQueries({
				queryKey: learnerKeys.peerRooms(learnerId, enrollmentId),
			});
		},
	});
}

export function useUpdatePeerReadiness() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: ({
			enrollmentId,
			roomId,
			status,
		}: {
			enrollmentId: string;
			roomId: string;
			status: "ready" | "waiting";
		}) => interviewClient.updatePeerReadiness(enrollmentId, roomId, status),
		onSuccess: (lobby, { enrollmentId, roomId }) => {
			queryClient.setQueryData(
				learnerKeys.peerLobby(learnerId, enrollmentId, roomId),
				lobby,
			);
			void queryClient.invalidateQueries({
				queryKey: learnerKeys.peerRooms(learnerId, enrollmentId),
			});
		},
	});
}

export function useEnterPeerRoom() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: ({
			enrollmentId,
			roomId,
			consentedToUnscored,
		}: {
			enrollmentId: string;
			roomId: string;
			consentedToUnscored?: boolean;
		}) =>
			interviewClient.enterPeerRoom(enrollmentId, roomId, consentedToUnscored),
		onSuccess: (result, { enrollmentId, roomId }) => {
			queryClient.setQueryData(
				learnerKeys.liveSessionState(learnerId, roomId),
				result.session,
			);
			void queryClient.invalidateQueries({
				queryKey: learnerKeys.peerRooms(learnerId, enrollmentId),
			});
			void queryClient.invalidateQueries({
				queryKey: learnerKeys.peerLobby(learnerId, enrollmentId, roomId),
			});
		},
	});
}

export function useRequestPrivateMatch() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: ({
			enrollmentId,
			input,
		}: {
			enrollmentId: string;
			input: CreatePrivateMatchInput;
		}) => interviewClient.requestPrivateMatch(enrollmentId, input),
		onSuccess: (_result, { enrollmentId }) => {
			void queryClient.invalidateQueries({
				queryKey: learnerKeys.peerRooms(learnerId, enrollmentId),
			});
		},
	});
}

export function useCancelPrivateMatch() {
	return useMutation({
		mutationFn: ({
			enrollmentId,
			requestId,
		}: {
			enrollmentId: string;
			requestId: string;
		}) => interviewClient.cancelPrivateMatch(enrollmentId, requestId),
	});
}

export function useIssueSessionToken() {
	return useMutation({
		mutationFn: ({ roomId }: { roomId: string }) =>
			interviewClient.issueSessionToken(roomId),
	});
}

export function useNextTurnQuestion() {
	return useMutation({
		mutationFn: ({ roomId, turnId }: { roomId: string; turnId: string }) =>
			interviewClient.nextTurnQuestion(roomId, turnId),
	});
}

export function useCompleteTurn() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: ({ roomId, turnId }: { roomId: string; turnId: string }) =>
			interviewClient.completeTurn(roomId, turnId),
		onSuccess: (_res, { roomId }) => {
			void queryClient.invalidateQueries({
				queryKey: learnerKeys.liveSessionState(learnerId, roomId),
			});
		},
	});
}

export function useLeaveLiveSession() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: ({
			roomId,
			deliberate = true,
		}: {
			roomId: string;
			deliberate?: boolean;
		}) => interviewClient.leaveLiveSession(roomId, deliberate),
		onSuccess: (_res, { roomId }) => {
			void queryClient.invalidateQueries({
				queryKey: learnerKeys.liveSessionState(learnerId, roomId),
			});
			void queryClient.invalidateQueries({
				queryKey: ["learner", learnerId, "interviews"],
			});
		},
	});
}

export function useSaveObserverNotes() {
	return useMutation({
		mutationFn: ({ roomId, notes }: { roomId: string; notes: string }) =>
			interviewClient.saveObserverNotes(roomId, notes),
	});
}

export function useSavePeerScorecardDraft() {
	return useMutation({
		mutationFn: ({
			roomId,
			turnId,
			payload,
		}: {
			roomId: string;
			turnId: string;
			payload: PeerScorecardDraftPayload;
		}) => interviewClient.savePeerScorecardDraft(roomId, turnId, payload),
	});
}

export function useSubmitPeerScorecard() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: ({
			roomId,
			turnId,
			input,
		}: {
			roomId: string;
			turnId: string;
			input: SubmitPeerScorecardInput;
		}) => interviewClient.submitPeerScorecard(roomId, turnId, input),
		onSuccess: (_card, { roomId }) => {
			void queryClient.invalidateQueries({
				queryKey: learnerKeys.liveSessionState(learnerId, roomId),
			});
			void queryClient.invalidateQueries({
				queryKey: learnerKeys.all(learnerId),
			});
		},
	});
}

export function useReportInterviewIssue() {
	return useMutation({
		mutationFn: ({
			roomId,
			input,
		}: {
			roomId: string;
			input: ReportInterviewIssueInput;
		}) => interviewClient.reportIssue(roomId, input),
	});
}

export function useBookProfessionalInterview() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: ({
			enrollmentId,
			input,
		}: {
			enrollmentId: string;
			input: BookProfessionalInterviewInput;
		}) => interviewClient.bookProfessionalInterview(enrollmentId, input),
		onSuccess: () =>
			queryClient.invalidateQueries({
				queryKey: learnerKeys.all(learnerId),
			}),
	});
}

export function useCancelProfessionalBooking() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: ({
			enrollmentId,
			interviewId,
		}: {
			enrollmentId: string;
			interviewId: string;
		}) => interviewClient.cancelProfessionalBooking(enrollmentId, interviewId),
		onSuccess: () =>
			queryClient.invalidateQueries({
				queryKey: learnerKeys.all(learnerId),
			}),
	});
}

export function useJoinProfessionalInterview() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: ({
			enrollmentId,
			interviewId,
		}: {
			enrollmentId: string;
			interviewId: string;
		}) => interviewClient.joinProfessionalInterview(enrollmentId, interviewId),
		onSuccess: (_res, { enrollmentId }) => {
			void queryClient.invalidateQueries({
				queryKey: learnerKeys.proOverview(learnerId, enrollmentId),
			});
			void queryClient.invalidateQueries({
				queryKey: learnerKeys.proHistory(learnerId, enrollmentId),
			});
		},
	});
}

export function useSubmitScorecardDispute() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: ({
			scorecardId,
			reason,
		}: {
			scorecardId: string;
			reason: string;
		}) => interviewClient.submitScorecardDispute(scorecardId, reason),
		onSuccess: () =>
			queryClient.invalidateQueries({
				queryKey: ["learner", learnerId, "interviews"],
			}),
	});
}
