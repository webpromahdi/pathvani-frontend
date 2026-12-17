import type {
	AcceptInviteInput,
	ChangePasswordInput,
	LoginInput,
	PendingVerification,
	PublicInvitation,
	RegisterInput,
	ResetTokenStatus,
	Session,
} from "@/api/contracts/auth";
import { httpRequest } from "@/api/http-client";
import { isMockMode } from "@/config/env";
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
 * Returns prototype demo hints strictly while running in mock mode.
 * Returns `null` in live HTTP mode so prototype helpers never leak to production.
 */
export function getAuthDemoHints(): AuthDemoHints | null {
	if (!isMockMode) return null;
	return {
		otpCode: MOCK_OTP_CODE,
		expiredOtpCode: MOCK_EXPIRED_OTP_CODE,
		resetTokens: MOCK_RESET_TOKENS,
		demoAccounts,
		sampleInvitations: seedInvitations,
	};
}

export const authClient = {
	getSession: (): Session | null => authService.getSession(),

	subscribe: (listener: () => void) => authService.subscribe(listener),

	login: (input: LoginInput): Promise<Session> =>
		isMockMode
			? authService.login(input)
			: httpRequest<Session>("/api/v1/auth/login", {
					method: "POST",
					body: input,
				}),

	signInWithGoogle: (): Promise<Session> =>
		isMockMode
			? authService.signInWithGoogle()
			: httpRequest<Session>("/api/v1/auth/google", { method: "POST" }),

	register: (input: RegisterInput): Promise<PendingVerification> =>
		isMockMode
			? authService.register(input)
			: httpRequest<PendingVerification>("/api/v1/auth/register", {
					method: "POST",
					body: input,
				}),

	getPendingVerification: (): PendingVerification | null =>
		authService.getPendingVerification(),

	cancelPendingVerification: () => authService.cancelPendingVerification(),

	verifyEmail: (code: string): Promise<Session> =>
		isMockMode
			? authService.verifyEmail(code)
			: httpRequest<Session>("/api/v1/auth/verify-email", {
					method: "POST",
					body: { code },
				}),

	resendVerificationCode: (): Promise<PendingVerification> =>
		isMockMode
			? authService.resendVerificationCode()
			: httpRequest<PendingVerification>("/api/v1/auth/resend-verification", {
					method: "POST",
				}),

	requestPasswordReset: (email: string): Promise<{ email: string }> =>
		isMockMode
			? authService.requestPasswordReset(email)
			: httpRequest<{ email: string }>("/api/v1/auth/forgot-password", {
					method: "POST",
					body: { email },
				}),

	checkResetToken: (token: string | null): Promise<ResetTokenStatus> =>
		isMockMode
			? authService.checkResetToken(token)
			: httpRequest<ResetTokenStatus>("/api/v1/auth/reset-token", {
					query: { token },
				}),

	resetPassword: (
		token: string,
		password: string,
	): Promise<{ email: string }> =>
		isMockMode
			? authService.resetPassword(token, password)
			: httpRequest<{ email: string }>("/api/v1/auth/reset-password", {
					method: "POST",
					body: { token, password },
				}),

	getInvitation: (token: string | null): Promise<PublicInvitation> =>
		isMockMode
			? authService.getInvitation(token)
			: httpRequest<PublicInvitation>("/api/v1/auth/invitations/lookup", {
					query: { token },
				}),

	acceptInvitation: (input: AcceptInviteInput): Promise<Session> =>
		isMockMode
			? authService.acceptInvitation(input)
			: httpRequest<Session>("/api/v1/auth/invitations/accept", {
					method: "POST",
					body: input,
				}),

	changePassword: (input: ChangePasswordInput): Promise<Session> =>
		isMockMode
			? authService.changePassword(input)
			: httpRequest<Session>("/api/v1/auth/change-password", {
					method: "POST",
					body: input,
				}),

	logout: (): Promise<void> =>
		isMockMode
			? authService.logout()
			: httpRequest<void>("/api/v1/auth/logout", { method: "POST" }),
};
