import { httpSessionStore } from "@/api/auth-session-store";
import type {
	AcceptInviteInput,
	BackendAuthSessionData,
	BackendMeData,
	BackendRegisterData,
	ChangePasswordInput,
	ChangePasswordResult,
	ForgotPasswordResult,
	LoginInput,
	PendingVerification,
	RefreshTokenResult,
	RegisterInput,
	ResendOtpInput,
	ResetPasswordInput,
	Session,
	VerifyEmailInput,
} from "@/api/contracts/auth";
import { createSessionFromBackendUser } from "@/api/contracts/auth";
import { getErrorStatus, isServiceError } from "@/api/errors";
import {
	buildApiUrl,
	httpRequest,
	httpRequestWithMeta,
	refreshAuthSession,
} from "@/api/http-client";
import {
	GOOGLE_AUTH_ENDPOINT,
	OAUTH_REDIRECT_COOKIE_NAME,
	OAUTH_REDIRECT_STORAGE_KEY,
	OTP_RESEND_SECONDS,
} from "@/config/auth";
import { getSafeRedirect } from "@/config/routes";

function toPendingVerification(data: BackendRegisterData): PendingVerification {
	const now = Date.now();
	return {
		email: data.email,
		issuedAt: now,
		expiresAt: now + data.expiresInSeconds * 1000,
		expiresInSeconds: data.expiresInSeconds,
		resendAvailableInSeconds:
			data.resendAvailableInSeconds ?? OTP_RESEND_SECONDS,
	};
}

export function getGoogleAuthStartUrl(): string {
	return buildApiUrl(GOOGLE_AUTH_ENDPOINT);
}

function writeOAuthRedirectCookie(value: string | null) {
	if (typeof window === "undefined") return;
	if ("cookieStore" in window && window.cookieStore) {
		if (value) {
			void window.cookieStore
				.set({
					name: OAUTH_REDIRECT_COOKIE_NAME,
					value: encodeURIComponent(value),
					path: "/",
					expires: Date.now() + 300_000,
					sameSite: "lax",
				})
				.catch(() => {});
		} else {
			void window.cookieStore
				.delete({ name: OAUTH_REDIRECT_COOKIE_NAME, path: "/" })
				.catch(() => {});
		}
		return;
	}
	if (typeof document === "undefined") return;
	const secure = window.location.protocol === "https:" ? "; Secure" : "";
	const raw = value
		? `${OAUTH_REDIRECT_COOKIE_NAME}=${encodeURIComponent(value)}; Path=/; Max-Age=300; SameSite=Lax${secure}`
		: `${OAUTH_REDIRECT_COOKIE_NAME}=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
	// biome-ignore lint/suspicious/noDocumentCookie: Fallback when Cookie Store API is unavailable.
	document.cookie = raw;
}

/** Stores a validated post-OAuth destination path (non-credential UI hint only). */
export function saveOAuthRedirectHint(redirect: string | null | undefined) {
	if (typeof window === "undefined") return;
	const safe = getSafeRedirect(redirect);
	try {
		if (safe) {
			window.sessionStorage.setItem(OAUTH_REDIRECT_STORAGE_KEY, safe);
		} else {
			window.sessionStorage.removeItem(OAUTH_REDIRECT_STORAGE_KEY);
		}
	} catch {
		// Ignore storage access errors in private browsing contexts.
	}
	writeOAuthRedirectCookie(safe);
}

/** Consumes and clears any post-OAuth relative redirect hint. */
export function consumeOAuthRedirectHint(): string | null {
	if (typeof window === "undefined") return null;
	writeOAuthRedirectCookie(null);
	try {
		const raw = window.sessionStorage.getItem(OAUTH_REDIRECT_STORAGE_KEY);
		window.sessionStorage.removeItem(OAUTH_REDIRECT_STORAGE_KEY);
		return getSafeRedirect(raw);
	} catch {
		return null;
	}
}

export const authClient = {
	getSession: (): Session | null => httpSessionStore.getSession(),

	subscribe: (listener: () => void) => httpSessionStore.subscribe(listener),

	/**
	 * Fetches the authoritative current session from `GET /api/v1/auth/me` (with
	 * single-flight refresh fallback when `accessToken` has expired).
	 * Returns `null` cleanly for anonymous visitors without throwing.
	 */
	fetchSession: async (): Promise<Session | null> => {
		try {
			const data = await httpRequest<BackendMeData>("/api/v1/auth/me", {
				method: "GET",
				suppressSessionExpiredHandler: true,
			});
			const session = createSessionFromBackendUser(data.user);
			httpSessionStore.setSession(session);
			return session;
		} catch (error) {
			const status = getErrorStatus(error);
			if (status === 401 || status === 403) {
				httpSessionStore.clearSession();
				return null;
			}
			throw error;
		}
	},

	/** Authoritative `GET /api/v1/auth/me` call that throws if unauthenticated. */
	getMe: async (): Promise<Session> => {
		const data = await httpRequest<BackendMeData>("/api/v1/auth/me", {
			method: "GET",
		});
		const session = createSessionFromBackendUser(data.user);
		httpSessionStore.setSession(session, { broadcast: true });
		return session;
	},

	refreshToken: async (): Promise<RefreshTokenResult> => refreshAuthSession(),

	login: async (input: LoginInput): Promise<Session> => {
		const data = await httpRequest<BackendAuthSessionData>(
			"/api/v1/auth/login",
			{
				method: "POST",
				body: {
					email: input.email.trim().toLowerCase(),
					password: input.password,
				},
			},
		);
		const session = createSessionFromBackendUser(data.user);
		httpSessionStore.setSession(session, { broadcast: true });
		return session;
	},

	/**
	 * Authenticates a locally enabled backend-seeded demo account through the
	 * same-origin Next.js Route Handler (`POST /api/auth/demo-login`), which reads
	 * the server-only password and calls the real backend `POST /api/v1/auth/login`.
	 */
	demoLogin: async (email: string): Promise<Session> => {
		const data = await httpRequest<BackendAuthSessionData>(
			"/api/auth/demo-login",
			{
				method: "POST",
				baseUrl: "",
				skipAuthRefresh: true,
				body: { email: email.trim().toLowerCase() },
			},
		);
		const session = createSessionFromBackendUser(data.user);
		httpSessionStore.setSession(session, { broadcast: true });
		return session;
	},

	/** Redirects the browser to `GET /api/v1/auth/google` for Google OAuth 2.0. */
	signInWithGoogle: async (options?: {
		redirect?: string | null;
	}): Promise<void> => {
		saveOAuthRedirectHint(options?.redirect);
		if (typeof window !== "undefined") {
			window.location.assign(getGoogleAuthStartUrl());
		}
	},

	register: async (input: RegisterInput): Promise<PendingVerification> => {
		const trimmedPhone = input.phone?.trim();
		const payload: RegisterInput = {
			fullName: input.fullName.trim(),
			email: input.email.trim().toLowerCase(),
			password: input.password,
			...(trimmedPhone ? { phone: trimmedPhone } : {}),
		};
		const data = await httpRequest<BackendRegisterData>(
			"/api/v1/auth/register",
			{
				method: "POST",
				body: payload,
			},
		);
		const pending = toPendingVerification(data);
		httpSessionStore.setPendingVerification(pending);
		return pending;
	},

	getPendingVerification: (): PendingVerification | null =>
		httpSessionStore.getPendingVerification(),

	cancelPendingVerification: () => {
		httpSessionStore.setPendingVerification(null);
	},

	verifyEmail: async (input: VerifyEmailInput): Promise<Session> => {
		const data = await httpRequest<BackendAuthSessionData>(
			"/api/v1/auth/verify-email",
			{
				method: "POST",
				body: {
					email: input.email.trim().toLowerCase(),
					otp: input.otp.trim(),
				},
			},
		);
		const session = createSessionFromBackendUser(data.user);
		httpSessionStore.setPendingVerification(null);
		httpSessionStore.setSession(session, { broadcast: true });
		return session;
	},

	resendVerificationCode: async (
		input?: ResendOtpInput,
	): Promise<PendingVerification> => {
		const email =
			input?.email?.trim().toLowerCase() ??
			httpSessionStore.getPendingVerification()?.email ??
			"";
		const data = await httpRequest<BackendRegisterData>(
			"/api/v1/auth/resend-otp",
			{
				method: "POST",
				body: { email },
			},
		);
		const pending = toPendingVerification(data);
		httpSessionStore.setPendingVerification(pending);
		return pending;
	},

	requestPasswordReset: async (
		email: string,
	): Promise<ForgotPasswordResult> => {
		const normalizedEmail = email.trim().toLowerCase();
		const data = await httpRequest<{ expiresInSeconds?: number }>(
			"/api/v1/auth/forgot-password",
			{
				method: "POST",
				body: { email: normalizedEmail },
			},
		);
		return {
			email: normalizedEmail,
			expiresInSeconds: data?.expiresInSeconds,
		};
	},

	resetPassword: async (
		input: ResetPasswordInput,
	): Promise<{ email: string; message: string }> => {
		const normalizedEmail = input.email.trim().toLowerCase();
		const envelope = await httpRequestWithMeta<undefined>(
			"/api/v1/auth/reset-password",
			{
				method: "POST",
				body: {
					email: normalizedEmail,
					otp: input.otp.trim(),
					newPassword: input.newPassword,
				},
			},
		);
		httpSessionStore.clearSession({ broadcast: true });
		return {
			email: normalizedEmail,
			message:
				envelope.message ||
				"Password reset successfully. Please log in with your new password.",
		};
	},

	acceptInvitation: async (input: AcceptInviteInput): Promise<Session> => {
		const data = await httpRequest<BackendAuthSessionData>(
			"/api/v1/auth/accept-invite",
			{
				method: "POST",
				body: {
					email: input.email.trim().toLowerCase(),
					inviteToken: input.inviteToken.trim(),
					password: input.password,
				},
			},
		);
		const session = createSessionFromBackendUser(data.user);
		httpSessionStore.setSession(session, { broadcast: true });
		return session;
	},

	changePassword: async (
		input: ChangePasswordInput,
	): Promise<ChangePasswordResult> => {
		const body: ChangePasswordInput = {
			newPassword: input.newPassword,
			...(input.currentPassword && input.currentPassword.length > 0
				? { currentPassword: input.currentPassword }
				: {}),
		};
		const envelope = await httpRequestWithMeta<undefined>(
			"/api/v1/auth/change-password",
			{
				method: "POST",
				body,
			},
		);
		// Backend revokes all sessions and clears auth cookies on password change.
		httpSessionStore.clearSession({ broadcast: true });
		return {
			message:
				envelope.message ||
				"Password changed successfully. Please log in again with your new password.",
		};
	},

	logout: async (): Promise<void> => {
		try {
			await httpRequest<undefined>("/api/v1/auth/logout", {
				method: "POST",
				suppressSessionExpiredHandler: true,
			});
		} catch (error) {
			if (!(isServiceError(error) && error.status === 401)) {
				throw error;
			}
		} finally {
			httpSessionStore.clearSession({ broadcast: true });
		}
	},

	logoutAll: async (): Promise<void> => {
		try {
			await httpRequest<undefined>("/api/v1/auth/logout-all", {
				method: "POST",
				suppressSessionExpiredHandler: true,
			});
		} catch (error) {
			if (!(isServiceError(error) && error.status === 401)) {
				throw error;
			}
		} finally {
			httpSessionStore.clearSession({ broadcast: true });
		}
	},
};
