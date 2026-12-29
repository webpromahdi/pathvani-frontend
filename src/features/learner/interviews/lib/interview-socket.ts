"use client";

import { useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import type {
	PrivateAiInterviewGuideView,
	RoomLobbyStateView,
	SerializedLiveSessionView,
	SocketInterviewErrorPayload,
	SocketLobbyFinalizedPayload,
	SocketPresenceChangedPayload,
	SocketQuestionChangedPayload,
	SocketReconnectPausedPayload,
	SocketReconnectResumedPayload,
	SocketScheduleRebuiltPayload,
	SocketScorecardDraftOpenedPayload,
	SocketSessionEndedPayload,
	SocketTurnChangedPayload,
} from "@/api/contracts/learner/interview";
import { refreshAuthSession } from "@/api/http-client";
import { env } from "@/config/env";

export type InterviewSocketConnectionState =
	| "idle"
	| "connecting"
	| "connected"
	| "reconnecting"
	| "disconnected";

function buildInterviewNamespaceUrl(): string {
	const base = env.apiBaseUrl.replace(/\/+$/, "");
	return base ? `${base}/interviews` : "/interviews";
}

function createInterviewSocket(): Socket {
	return io(buildInterviewNamespaceUrl(), {
		withCredentials: true,
		transports: ["websocket", "polling"],
		reconnection: true,
		reconnectionAttempts: 10,
		reconnectionDelay: 1000,
		reconnectionDelayMax: 5000,
	});
}

function isAuthHandshakeError(err: Error): boolean {
	const msg = (err.message ?? "").toUpperCase();
	return (
		msg.includes("UNAUTHENTICATED") ||
		msg.includes("INVALID_TOKEN") ||
		msg.includes("TOKEN_EXPIRED")
	);
}

export interface UseInterviewLobbySocketOptions {
	roomId: string | null;
	enabled: boolean;
	onSnapshot?: (lobby: RoomLobbyStateView) => void;
	onUpdated?: (payload: RoomLobbyStateView | { roomId: string }) => void;
	onFinalized?: (payload: SocketLobbyFinalizedPayload) => void;
	onError?: (payload: SocketInterviewErrorPayload) => void;
}

/**
 * Connects to the backend Socket.IO `/interviews` namespace using HttpOnly cookies
 * (`withCredentials: true`), subscribes to `lobby:<roomId>`, and recovers expired
 * access tokens via the single-flight `refreshAuthSession` helper.
 */
export function useInterviewLobbySocket(
	options: UseInterviewLobbySocketOptions,
): { connectionState: InterviewSocketConnectionState } {
	const { roomId, enabled } = options;
	const [connectionState, setConnectionState] =
		useState<InterviewSocketConnectionState>("idle");

	const callbacksRef = useRef(options);
	callbacksRef.current = options;

	useEffect(() => {
		if (!enabled || !roomId) {
			setConnectionState("idle");
			return;
		}

		let disposed = false;
		let attemptedRefresh = false;
		setConnectionState("connecting");

		const socket = createInterviewSocket();

		const subscribe = () => {
			socket.emit("lobby:subscribe", { roomId });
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
						if (!disposed) {
							socket.connect();
						}
					})
					.catch(() => {
						if (!disposed) setConnectionState("disconnected");
					});
				return;
			}
			setConnectionState("reconnecting");
		});

		socket.on("lobby:snapshot", (payload: RoomLobbyStateView) => {
			callbacksRef.current.onSnapshot?.(payload);
		});

		socket.on(
			"lobby:updated",
			(payload: RoomLobbyStateView | { roomId: string }) => {
				callbacksRef.current.onUpdated?.(payload);
			},
		);

		socket.on("lobby:finalized", (payload: SocketLobbyFinalizedPayload) => {
			callbacksRef.current.onFinalized?.(payload);
		});

		socket.on("interview:error", (payload: SocketInterviewErrorPayload) => {
			callbacksRef.current.onError?.(payload);
		});

		return () => {
			disposed = true;
			socket.removeAllListeners();
			socket.disconnect();
		};
	}, [enabled, roomId]);

	return { connectionState };
}

export interface UseInterviewSessionSocketOptions {
	roomId: string | null;
	enabled: boolean;
	heartbeatIntervalMs?: number;
	onSnapshot?: (session: SerializedLiveSessionView) => void;
	onTurnChanged?: (payload: SocketTurnChangedPayload) => void;
	onPrivateGuide?: (guide: PrivateAiInterviewGuideView) => void;
	onQuestionChanged?: (payload: SocketQuestionChangedPayload) => void;
	onPresenceChanged?: (payload: SocketPresenceChangedPayload) => void;
	onReconnectPaused?: (payload: SocketReconnectPausedPayload) => void;
	onReconnectResumed?: (payload: SocketReconnectResumedPayload) => void;
	onScheduleRebuilt?: (payload: SocketScheduleRebuiltPayload) => void;
	onScorecardDraftOpened?: (payload: SocketScorecardDraftOpenedPayload) => void;
	onSessionEnded?: (payload: SocketSessionEndedPayload) => void;
	onError?: (payload: SocketInterviewErrorPayload) => void;
}

/**
 * Connects to the backend Socket.IO `/interviews` namespace for a live peer session,
 * subscribes to `session:<roomId>`, emits periodic `session:heartbeat` pings, and
 * forwards every authoritative turn/presence/guide/reconnect/rebuild event.
 */
export function useInterviewSessionSocket(
	options: UseInterviewSessionSocketOptions,
): { connectionState: InterviewSocketConnectionState } {
	const { roomId, enabled, heartbeatIntervalMs = 15_000 } = options;
	const [connectionState, setConnectionState] =
		useState<InterviewSocketConnectionState>("idle");

	const callbacksRef = useRef(options);
	callbacksRef.current = options;

	useEffect(() => {
		if (!enabled || !roomId) {
			setConnectionState("idle");
			return;
		}

		let disposed = false;
		let attemptedRefresh = false;
		setConnectionState("connecting");

		const socket = createInterviewSocket();

		const subscribe = () => {
			socket.emit("session:subscribe", { roomId });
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
						if (!disposed) {
							socket.connect();
						}
					})
					.catch(() => {
						if (!disposed) setConnectionState("disconnected");
					});
				return;
			}
			setConnectionState("reconnecting");
		});

		socket.on("session:snapshot", (payload: SerializedLiveSessionView) => {
			callbacksRef.current.onSnapshot?.(payload);
		});

		socket.on("session:turn_changed", (payload: SocketTurnChangedPayload) => {
			callbacksRef.current.onTurnChanged?.(payload);
		});

		socket.on(
			"session:private_guide",
			(payload: PrivateAiInterviewGuideView) => {
				callbacksRef.current.onPrivateGuide?.(payload);
			},
		);

		socket.on(
			"session:question_changed",
			(payload: SocketQuestionChangedPayload) => {
				callbacksRef.current.onQuestionChanged?.(payload);
			},
		);

		socket.on(
			"session:presence_changed",
			(payload: SocketPresenceChangedPayload) => {
				callbacksRef.current.onPresenceChanged?.(payload);
			},
		);

		socket.on(
			"session:reconnect_paused",
			(payload: SocketReconnectPausedPayload) => {
				callbacksRef.current.onReconnectPaused?.(payload);
			},
		);

		socket.on(
			"session:reconnect_resumed",
			(payload: SocketReconnectResumedPayload) => {
				callbacksRef.current.onReconnectResumed?.(payload);
			},
		);

		socket.on(
			"session:schedule_rebuilt",
			(payload: SocketScheduleRebuiltPayload) => {
				callbacksRef.current.onScheduleRebuilt?.(payload);
			},
		);

		socket.on(
			"session:scorecard_draft_opened",
			(payload: SocketScorecardDraftOpenedPayload) => {
				callbacksRef.current.onScorecardDraftOpened?.(payload);
			},
		);

		socket.on("session:ended", (payload: SocketSessionEndedPayload) => {
			callbacksRef.current.onSessionEnded?.(payload);
		});

		socket.on("interview:error", (payload: SocketInterviewErrorPayload) => {
			callbacksRef.current.onError?.(payload);
		});

		const heartbeatTimer = window.setInterval(() => {
			if (socket.connected) {
				socket.emit("session:heartbeat", { roomId });
			}
		}, heartbeatIntervalMs);

		return () => {
			disposed = true;
			window.clearInterval(heartbeatTimer);
			socket.removeAllListeners();
			socket.disconnect();
		};
	}, [enabled, heartbeatIntervalMs, roomId]);

	return { connectionState };
}
