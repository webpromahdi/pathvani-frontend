import type {
	BackendMockInterview,
	LiveKitJoinInfo,
	SerializedLiveSessionView,
} from "@/api/contracts/learner/interview";

export interface RoomEntryHandoff {
	livekit: LiveKitJoinInfo;
	peerSession?: SerializedLiveSessionView;
	professionalInterview?: BackendMockInterview;
	createdAtMs: number;
}

const MAX_HANDOFF_AGE_MS = 2 * 60 * 1000;
const handoffByRoomId = new Map<string, RoomEntryHandoff>();

/**
 * In-memory-only handoff for freshly issued LiveKit join tokens between
 * Lobby/Booking entry mutations and `/learner/interviews/room/[roomId]`.
 * Never persists tokens to `localStorage` or `sessionStorage`; page refreshes
 * fall back directly to authoritative backend token/join endpoints.
 */
export function setRoomEntryHandoff(
	roomId: string,
	handoff: Omit<RoomEntryHandoff, "createdAtMs">,
): void {
	handoffByRoomId.set(roomId, {
		...handoff,
		createdAtMs: Date.now(),
	});
}

export function consumeRoomEntryHandoff(
	roomId: string,
): RoomEntryHandoff | null {
	const entry = handoffByRoomId.get(roomId);
	if (!entry) return null;
	if (Date.now() - entry.createdAtMs > MAX_HANDOFF_AGE_MS) {
		handoffByRoomId.delete(roomId);
		return null;
	}
	return entry;
}

export function clearRoomEntryHandoff(roomId: string): void {
	handoffByRoomId.delete(roomId);
}
