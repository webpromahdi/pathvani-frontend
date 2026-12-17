import { httpSessionStore } from "@/api/auth-session-store";
import type {
	AcceptInviteHttpInput,
	AcceptInviteInput,
	AcceptInviteMockInput,
	BackendAuthSessionData,
	BackendMeData,
	BackendRegisterData,
	ChangePasswordInput,
	ChangePasswordResult,
	ForgotPasswordResult,
	LoginInput,
	PendingVerification,
	PublicInvitation,
	RefreshTokenResult,
	RegisterInput,
	ResendOtpInput,
	ResetPasswordInput,
	ResetTokenStatus,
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
	HTTP_OTP_RESEND_SECONDS,
	OAUTH_REDIRECT_STORAGE_KEY,
} from "@/config/auth";
import { isAuthMockMode } from "@/config/env";
import { getSafeRedirect } from "@/config/routes";
import {
	demoAccounts,
	MOCK_EXPIRED_OTP_CODE,
	MOCK_OTP_CODE,
	MOCK_RESET_TOKENS,
	seedInvitations,
} from "@/mocks/data/accounts";
import { authService } from "@/mocks/handlers/auth.handler";
import type { DemoAccount, MockInvitationRecord } from "@/mocks/types";

export type { DemoAccount, MockInvitationRecord };

export interface AuthDemoHints {
	otpCode: string;
	expiredOtpCode: string;
	resetTokens: { valid: string; expired: string };
	demoAccounts: DemoAccount[];
	sampleInvitations: MockInvitationRecord[];
}

/**
 * Returns prototype demo hints strictly while authentication runs in mock mode.
 * Returns `null` in live HTTP auth mode so prototype helpers never leak.
 */
export function getAuthDemoHints(): AuthDemoHints | null {
	if (!isAuthMockMode) return null;
	return {
		otpCode: MOCK_OTP_CODE,
		expiredOtpCode: MOCK_EXPIRED_OTP_CODE,
		resetTokens: MOCK_RESET_TOKENS,
		demoAccounts,
		sampleInvitations: seedInvitations,
	};
}

function toPendingVerification(data: BackendRegisterData): PendingVerification {
	const now = Date.now();
	return {
		email: data.email,
		issuedAt: now,
		expiresAt: now + data.expiresInSeconds * 1000,
		expiresInSeconds: data.expiresInSeconds,
		resendAvailableInSeconds:
			data.resendAvailableInSeconds ?? HTTP_OTP_RESEND_SECONDS,
	};
}

function isHttpAcceptInviteInput(
	input: AcceptInviteInput,
): input is AcceptInviteHttpInput {
	return "inviteToken" in input;
}

export function getGoogleAuthStartUrl(): string {
	return buildApiUrl(GOOGLE_AUTH_ENDPOINT);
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
}

/** Consumes and clears any post-OAuth relative redirect hint. */
export function consumeOAuthRedirectHint(): string | null {
	if (typeof window === "undefined") return null;
	try {
		const raw = window.sessionStorage.getItem(OAUTH_REDIRECT_STORAGE_KEY);
		window.sessionStorage.removeItem(OAUTH_REDIRECT_STORAGE_KEY);
		return getSafeRedirect(raw);
	} catch {
		return null;
	}
}

export const authClient = {
	getSession: (): Session | null =>
		isAuthMockMode ? authService.getSession() : httpSessionStore.getSession(),

	subscribe: (listener: () => void) =>
		isAuthMockMode
			? authService.subscribe(listener)
			: httpSessionStore.subscribe(listener),

	/**
	 * Fetches the authoritative current session from `GET /api/v1/auth/me` (with
	 * single-flight refresh fallback when `accessToken` has expired).
	 * Returns `null` cleanly for anonymous visitors without throwing.
	 */
	fetchSession: async (): Promise<Session | null> => {
		if (isAuthMockMode) {
			return authService.getSession();
		}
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
		if (isAuthMockMode) {
			const session = authService.getSession();
			if (!session) {
				throw new Error("Unauthenticated");
			}
			return session;
		}
		const data = await httpRequest<BackendMeData>("/api/v1/auth/me", {
			method: "GET",
		});
		const session = createSessionFromBackendUser(data.user);
		httpSessionStore.setSession(session, { broadcast: true });
		return session;
	},

	refreshToken: async (): Promise<RefreshTokenResult> => {
		if (isAuthMockMode) {
			return {};
		}
		return refreshAuthSession();
	},

	login: async (input: LoginInput): Promise<Session> => {
		if (isAuthMockMode) {
			return authService.login(input);
		}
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
	 * In mock mode, resolves a simulated Google Learner session.
	 * In HTTP mode, redirects the browser to `GET /api/v1/auth/google`.
	 */
	signInWithGoogle: async (options?: {
		redirect?: string | null;
	}): Promise<Session | null> => {
		if (isAuthMockMode) {
			return authService.signInWithGoogle();
		}
		saveOAuthRedirectHint(options?.redirect);
		if (typeof window !== "undefined") {
			window.location.assign(getGoogleAuthStartUrl());
		}
		return null;
	},

	register: async (input: RegisterInput): Promise<PendingVerification> => {
		if (isAuthMockMode) {
			return authService.register(input);
		}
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
		isAuthMockMode
			? authService.getPendingVerification()
			: httpSessionStore.getPendingVerification(),

	cancelPendingVerification: () => {
		if (isAuthMockMode) {
			authService.cancelPendingVerification();
		} else {
			httpSessionStore.setPendingVerification(null);
		}
	},

	verifyEmail: async (input: VerifyEmailInput): Promise<Session> => {
		if (isAuthMockMode) {
			return authService.verifyEmail(input.otp);
		}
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
		if (isAuthMockMode) {
			return authService.resendVerificationCode();
		}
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
		if (isAuthMockMode) {
			return authService.requestPasswordReset(normalizedEmail);
		}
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

	checkResetToken: async (token: string | null): Promise<ResetTokenStatus> => {
		if (isAuthMockMode) {
			return authService.checkResetToken(token);
		}
		// Backend password reset uses email + 6-digit OTP directly without a token-check endpoint.
		return "valid";
	},

	resetPassword: async (
		input: ResetPasswordInput,
	): Promise<{ email?: string; message: string }> => {
		if (isAuthMockMode) {
			const res = await authService.resetPassword(
				input.token ?? "",
				input.newPassword,
			);
			return { email: res.email, message: "Password reset successfully." };
		}
		const envelope = await httpRequestWithMeta<undefined>(
			"/api/v1/auth/reset-password",
			{
				method: "POST",
				body: {
					email: (input.email ?? "").trim().toLowerCase(),
					otp: (input.otp ?? "").trim(),
					newPassword: input.newPassword,
				},
			},
		);
		httpSessionStore.clearSession({ broadcast: true });
		return {
			email: input.email?.trim().toLowerCase(),
			message:
				envelope.message ||
				"Password reset successfully. Please log in with your new password.",
		};
	},

	getInvitation: async (token: string | null): Promise<PublicInvitation> => {
		if (isAuthMockMode) {
			return authService.getInvitation(token);
		}
		// Backend does not expose an unauthenticated invitation lookup endpoint;
		// invitation email + token come from the invite URL query parameters.
		throw new Error("Invitation lookup is only available in mock auth mode.");
	},

	acceptInvitation: async (input: AcceptInviteInput): Promise<Session> => {
		if (isAuthMockMode) {
			return authService.acceptInvitation(input as AcceptInviteMockInput);
		}
		if (!isHttpAcceptInviteInput(input)) {
			throw new Error(
				"Expected backend invite payload with email, inviteToken, and password.",
			);
		}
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
		if (isAuthMockMode) {
			const session = await authService.changePassword(input);
			return {
				session,
				requiresReauth: false,
				message: "Your password has been updated.",
			};
		}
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
			session: null,
			requiresReauth: true,
			message:
				envelope.message ||
				"Password changed successfully. Please log in again with your new password.",
		};
	},

	logout: async (): Promise<void> => {
		if (isAuthMockMode) {
			return authService.logout();
		}
		try {
			await httpRequest<undefined>("/api/v1/auth/logout", {
				method: "POST",
				suppressSessionExpiredHandler: true,
			});
		} catch (error) {
			// If session already expired server-side, still complete local logout cleanup cleanly.
			if (!(isServiceError(error) && error.status === 401)) {
				throw error;
			}
		} finally {
			httpSessionStore.clearSession({ broadcast: true });
		}
	},

	logoutAll: async (): Promise<void> => {
		if (isAuthMockMode) {
			return authService.logoutAll();
		}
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
