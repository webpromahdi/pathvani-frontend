import type { PendingVerification, Session } from "@/api/contracts/auth";

type Listener = () => void;

type AuthBroadcastEvent = { type: "SIGNED_OUT" } | { type: "SESSION_UPDATED" };

const AUTH_CHANNEL_NAME = "pathvani-auth-sync";

const sessionListeners = new Set<Listener>();
const pendingListeners = new Set<Listener>();
const crossTabListeners = new Set<(event: AuthBroadcastEvent) => void>();

/**
 * In-memory-only HTTP auth state.
 * Credentials and tokens are NEVER stored in browser storage (localStorage/sessionStorage/JS cookies);
 * authentication relies exclusively on backend HttpOnly cookies (`accessToken`, `refreshToken`).
 */
let currentHttpSession: Session | null = null;
let currentHttpPendingVerification: PendingVerification | null = null;
let broadcastChannel: BroadcastChannel | null = null;

function ensureBroadcastChannel(): BroadcastChannel | null {
	if (
		typeof window === "undefined" ||
		typeof BroadcastChannel === "undefined"
	) {
		return null;
	}
	if (!broadcastChannel) {
		try {
			broadcastChannel = new BroadcastChannel(AUTH_CHANNEL_NAME);
			broadcastChannel.onmessage = (
				message: MessageEvent<AuthBroadcastEvent>,
			) => {
				const payload = message.data;
				if (!payload || typeof payload !== "object" || !("type" in payload)) {
					return;
				}
				if (payload.type === "SIGNED_OUT") {
					currentHttpSession = null;
					notifySessionListeners();
				}
				for (const listener of crossTabListeners) {
					listener(payload);
				}
			};
		} catch {
			broadcastChannel = null;
		}
	}
	return broadcastChannel;
}

function notifySessionListeners() {
	for (const listener of sessionListeners) {
		listener();
	}
}

function notifyPendingListeners() {
	for (const listener of pendingListeners) {
		listener();
	}
}

function broadcast(event: AuthBroadcastEvent) {
	const channel = ensureBroadcastChannel();
	if (!channel) return;
	try {
		channel.postMessage(event);
	} catch {
		// Ignore channel errors in restricted browser contexts.
	}
}

export const httpSessionStore = {
	getSession(): Session | null {
		return currentHttpSession;
	},

	setSession(session: Session | null, options?: { broadcast?: boolean }): void {
		const hadSession = currentHttpSession !== null;
		currentHttpSession = session;
		notifySessionListeners();

		if (options?.broadcast) {
			if (session === null && hadSession) {
				broadcast({ type: "SIGNED_OUT" });
			} else if (session !== null) {
				broadcast({ type: "SESSION_UPDATED" });
			}
		}
	},

	clearSession(options?: { broadcast?: boolean }): void {
		currentHttpSession = null;
		notifySessionListeners();
		if (options?.broadcast) {
			broadcast({ type: "SIGNED_OUT" });
		}
	},

	subscribe(listener: Listener): () => void {
		ensureBroadcastChannel();
		sessionListeners.add(listener);
		return () => {
			sessionListeners.delete(listener);
		};
	},

	subscribeCrossTab(listener: (event: AuthBroadcastEvent) => void): () => void {
		ensureBroadcastChannel();
		crossTabListeners.add(listener);
		return () => {
			crossTabListeners.delete(listener);
		};
	},

	getPendingVerification(): PendingVerification | null {
		return currentHttpPendingVerification;
	},

	setPendingVerification(pending: PendingVerification | null): void {
		currentHttpPendingVerification = pending;
		notifyPendingListeners();
	},

	subscribePendingVerification(listener: Listener): () => void {
		pendingListeners.add(listener);
		return () => {
			pendingListeners.delete(listener);
		};
	},

	/** Test-only reset helper to isolate unit tests cleanly. */
	resetForTests(): void {
		currentHttpSession = null;
		currentHttpPendingVerification = null;
		notifySessionListeners();
		notifyPendingListeners();
	},
};
