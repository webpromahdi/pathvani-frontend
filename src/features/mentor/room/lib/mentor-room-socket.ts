"use client";

import { useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import type {
	MentorGuideQuestion,
	MentorInterviewStatus,
	ProInterviewTimerState,
	SafeCandidateQuestionPrompt,
} from "@/api/contracts/mentor";
import { refreshAuthSession } from "@/api/http-client";
import { env } from "@/config/env";
import type { InterviewSocketConnectionState } from "@/features/learner/interviews/lib/interview-socket";

export interface ProSessionStateSocketPayload {
	sessionType?: "professional";
	interviewId: string;
	status: MentorInterviewStatus;
	timer: ProInterviewTimerState;
	mentorJoined: boolean;
	candidateJoined: boolean;
	currentQuestion?: SafeCandidateQuestionPrompt | null;
}

export interface ProSessionQuestionChangedPayload {
	interviewId: string;
	currentQuestion: SafeCandidateQuestionPrompt | null;
}

export interface ProSessionPrivateGuidePayload {
	interviewId: string;
	currentQuestionIndex: number;
	currentQuestion: MentorGuideQuestion | null;
}

export interface ProSessionEndedPayload {
	interviewId: string;
	status: MentorInterviewStatus;
	endedAt: string;
}

export interface UseProInterviewRoomSocketOptions {
	interviewId: string | null;
	enabled: boolean;
	onStateUpdate?: (payload: ProSessionStateSocketPayload) => void;
	onQuestionChanged?: (payload: ProSessionQuestionChangedPayload) => void;
	onPrivateGuide?: (payload: ProSessionPrivateGuidePayload) => void;
	onSessionEnded?: (payload: ProSessionEndedPayload) => void;
	onError?: (payload: { code: string; message: string }) => void;
}

function buildInterviewNamespaceUrl(): string {
	const base = env.apiBaseUrl.replace(/\/+$/, "");
	return base ? `${base}/interviews` : "/interviews";
}

function isAuthHandshakeError(err: Error): boolean {
	const msg = (err.message ?? "").toUpperCase();
	return (
		msg.includes("UNAUTHENTICATED") ||
		msg.includes("INVALID_TOKEN") ||
		msg.includes("TOKEN_EXPIRED")
	);
}

/**
 * Connects to the backend Socket.IO `/interviews` namespace using HttpOnly cookies
 * (`withCredentials: true`), subscribes to `session:<interviewId>`, recovers expired
 * tokens via single-flight `refreshAuthSession`, and streams live professional room
 * state, mentor-only AI guide updates, and session completion events.
 */
export function useProInterviewRoomSocket(
	options: UseProInterviewRoomSocketOptions,
): { connectionState: InterviewSocketConnectionState } {
	const { interviewId, enabled } = options;
	const [connectionState, setConnectionState] =
		useState<InterviewSocketConnectionState>("idle");

	const callbacksRef = useRef(options);
	callbacksRef.current = options;

	useEffect(() => {
		if (!enabled || !interviewId) {
			setConnectionState("idle");
			return;
		}

		let disposed = false;
		let attemptedRefresh = false;
		setConnectionState("connecting");

		const socket: Socket = io(buildInterviewNamespaceUrl(), {
			withCredentials: true,
			transports: ["websocket", "polling"],
			reconnection: true,
			reconnectionAttempts: 10,
			reconnectionDelay: 1000,
			reconnectionDelayMax: 5000,
		});

		const subscribe = () => {
			socket.emit("session:subscribe", { roomId: interviewId });
		};

		socket.on("connect", () => {
			if (disposed) return;
			attemptedRefresh = false;
			setConnectionState("connected");
			subscribe();
		});

		socket.io.on("reconnect_attempt", () => {
			if (!disposed) setConnectionState("reconnecting");
		});

		socket.on("disconnect", () => {
			if (!disposed) setConnectionState("disconnected");
		});

		socket.on("connect_error", (err) => {
			if (disposed) return;
			if (!attemptedRefresh && isAuthHandshakeError(err)) {
				attemptedRefresh = true;
				setConnectionState("reconnecting");
				void refreshAuthSession()
					.then(() => {
						if (!disposed) socket.connect();
					})
					.catch(() => {
						if (!disposed) setConnectionState("disconnected");
					});
				return;
			}
			setConnectionState("reconnecting");
		});

		socket.on("session:snapshot", (payload: ProSessionStateSocketPayload) => {
			if (payload?.interviewId === interviewId) {
				callbacksRef.current.onStateUpdate?.(payload);
			}
		});

		socket.on("pro_session:state", (payload: ProSessionStateSocketPayload) => {
			if (payload?.interviewId === interviewId) {
				callbacksRef.current.onStateUpdate?.(payload);
			}
		});

		socket.on(
			"pro_session:question_changed",
			(payload: ProSessionQuestionChangedPayload) => {
				if (payload?.interviewId === interviewId) {
					callbacksRef.current.onQuestionChanged?.(payload);
				}
			},
		);

		socket.on(
			"pro_session:private_guide",
			(payload: ProSessionPrivateGuidePayload) => {
				if (payload?.interviewId === interviewId) {
					callbacksRef.current.onPrivateGuide?.(payload);
				}
			},
		);

		socket.on("pro_session:ended", (payload: ProSessionEndedPayload) => {
			if (payload?.interviewId === interviewId) {
				callbacksRef.current.onSessionEnded?.(payload);
			}
		});

		socket.on(
			"interview:error",
			(payload: { code: string; message: string }) => {
				callbacksRef.current.onError?.(payload);
			},
		);

		return () => {
			disposed = true;
			socket.removeAllListeners();
			socket.disconnect();
		};
	}, [enabled, interviewId]);

	return { connectionState };
}
