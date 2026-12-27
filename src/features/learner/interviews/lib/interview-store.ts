"use client";

import { useCallback, useEffect, useState } from "react";
import {
	INITIAL_PEER_HISTORY,
	INITIAL_PEER_ROOMS,
} from "../data/peer-fixtures";
import {
	INITIAL_PRO_HISTORY,
	PRO_ELIGIBILITY_PRESETS,
	PRO_REFERENCE_DHAKA_DATE,
} from "../data/professional-fixtures";
import type {
	ActiveLiveSession,
	PeerInterviewHistoryItem,
	ProfessionalBooking,
	ProfessionalEligibilityState,
	ProfessionalInterviewHistoryItem,
	ScheduledPeerRoom,
} from "../data/types";

/**
 * Client-side prototype persistence key (strictly non-auth UI simulation data:
 * room seats, active interview turn index, drafts, scorecards, and bookings).
 * No credentials, tokens, or user auth session data are ever stored here.
 */
const INTERVIEW_STORAGE_KEY = "pathvani_interviews_prototype_v1";

export interface InterviewPrototypeState {
	rooms: ScheduledPeerRoom[];
	/** IDs of rooms where current learner has joined & consented. */
	joinedRoomIds: string[];
	/** Active lobby roomId if learner entered a room lobby. */
	activeLobbyRoomId: string | null;
	/** Whether cutoff has elapsed for a given roomId (locks Ready/Undo and shows finalized schedule). */
	finalizedLobbyByRoomId: Record<string, boolean>;
	/** Partner 4-week scored interview counts keyed by `minId::maxId`. */
	partnerHistory4Weeks: Record<string, number>;
	peerHistory: PeerInterviewHistoryItem[];
	/** Active or recently ended live interview session (peer shared, peer private, or pro mentor). */
	liveSession: ActiveLiveSession | null;
	/** Professional Mock Interview state. */
	proReferenceDhakaDate: string;
	proEligibility: ProfessionalEligibilityState;
	proBookings: ProfessionalBooking[];
	proHistory: ProfessionalInterviewHistoryItem[];
}

export function createInitialInterviewState(): InterviewPrototypeState {
	return {
		rooms: INITIAL_PEER_ROOMS.map((room) => ({
			...room,
			members: room.members.map((m) => ({ ...m })),
		})),
		joinedRoomIds: [],
		activeLobbyRoomId: null,
		finalizedLobbyByRoomId: {},
		partnerHistory4Weeks: {},
		peerHistory: INITIAL_PEER_HISTORY,
		liveSession: null,
		proReferenceDhakaDate: PRO_REFERENCE_DHAKA_DATE,
		proEligibility: { ...PRO_ELIGIBILITY_PRESETS.eligible },
		proBookings: [],
		proHistory: INITIAL_PRO_HISTORY,
	};
}

function readStoredState(): InterviewPrototypeState | null {
	if (typeof window === "undefined") return null;
	try {
		const raw = window.sessionStorage.getItem(INTERVIEW_STORAGE_KEY);
		if (!raw) return null;
		const parsed = JSON.parse(raw) as Partial<InterviewPrototypeState>;
		if (!parsed || !Array.isArray(parsed.rooms)) return null;
		const fallback = createInitialInterviewState();
		return {
			...fallback,
			...parsed,
		};
	} catch {
		return null;
	}
}

function writeStoredState(state: InterviewPrototypeState): void {
	if (typeof window === "undefined") return;
	try {
		window.sessionStorage.setItem(INTERVIEW_STORAGE_KEY, JSON.stringify(state));
	} catch {
		// Ignore quota/private-mode storage errors silently
	}
}

export function useInterviewPrototypeStore() {
	const [state, setState] = useState<InterviewPrototypeState>(() =>
		createInitialInterviewState(),
	);
	const [hydrated, setHydrated] = useState(false);

	useEffect(() => {
		const stored = readStoredState();
		if (stored) {
			setState(stored);
		}
		setHydrated(true);
	}, []);

	const updateState = useCallback(
		(
			updater:
				| InterviewPrototypeState
				| ((prev: InterviewPrototypeState) => InterviewPrototypeState),
		) => {
			setState((prev) => {
				const next = typeof updater === "function" ? updater(prev) : updater;
				writeStoredState(next);
				return next;
			});
		},
		[],
	);

	const resetStore = useCallback(() => {
		const fresh = createInitialInterviewState();
		writeStoredState(fresh);
		setState(fresh);
	}, []);

	return {
		state,
		hydrated,
		updateState,
		resetStore,
	};
}
