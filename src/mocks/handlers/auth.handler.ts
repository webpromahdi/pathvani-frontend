import type {
	AcceptInviteMockInput,
	ChangePasswordInput,
	LoginInput,
	PendingVerification,
	PublicInvitation,
	RegisterInput,
	ResetTokenStatus,
	Session,
	UserAccount,
} from "@/api/contracts/auth";
import {
	GOOGLE_DEMO_ACCOUNT,
	MOCK_EXPIRED_OTP_CODE,
	MOCK_OTP_CODE,
	MOCK_RESET_TOKENS,
	OTP_TTL_MS,
} from "@/mocks/data/accounts";
import { mockRequest, ServiceError } from "@/mocks/runtime";
import { mockDatabase } from "@/mocks/stores/auth-store";
import type { MockAccountRecord } from "@/mocks/types";

/*
 * MOCK AUTHENTICATION SERVICE.
 * Simulates the contract of a future REST auth API. It performs no real
 * security checks and stores data in local browser storage only.
 */

export type AuthErrorCode =
	| "invalid_credentials"
	| "email_not_verified"
	| "email_in_use"
	| "invalid_code"
	| "expired_code"
	| "no_pending_verification"
	| "invalid_reset_token"
	| "expired_reset_token"
	| "invalid_invite"
	| "expired_invite"
	| "used_invite"
	| "invalid_temporary_password"
	| "incorrect_password"
	| "password_reused"
	| "unauthenticated";

type Listener = () => void;

const listeners = new Set<Listener>();
let initialized = false;
let currentSession: Session | null = null;

function ensureSession(): Session | null {
	if (!initialized && typeof window !== "undefined") {
		currentSession = mockDatabase.getSession();
		initialized = true;
	}
	return currentSession;
}

function toPublicUser(record: MockAccountRecord): UserAccount {
	const { password, ...user } = record;
	void password;
	return user;
}

function setSession(session: Session | null) {
	currentSession = session;
	initialized = true;
	mockDatabase.saveSession(session);
	for (const listener of listeners) {
		listener();
	}
}

function startSession(record: MockAccountRecord) {
	const session: Session = {
		user: toPublicUser(record),
		issuedAt: new Date().toISOString(),
	};
	setSession(session);
	return session;
}

function issueVerification(email: string): PendingVerification {
	const now = Date.now();
	const pending = { email, issuedAt: now, expiresAt: now + OTP_TTL_MS };
	mockDatabase.savePendingVerification(pending);
	return pending;
}

function fail(
	code: AuthErrorCode,
	message: string,
	details?: Record<string, string>,
): never {
	throw new ServiceError<AuthErrorCode>(code, message, details);
}

export const authService = {
	getSession: () => ensureSession(),

	subscribe(listener: Listener) {
		listeners.add(listener);
		return () => listeners.delete(listener);
	},

	login(input: LoginInput) {
		return mockRequest(() => {
			const account = mockDatabase.findAccountByEmail(input.email);
			if (
				!account ||
				account.provider !== "password" ||
				account.password !== input.password
			) {
				fail(
					"invalid_credentials",
					"The email or password you entered is incorrect.",
				);
			}
			if (account.status === "pending_verification") {
				issueVerification(account.email);
				fail("email_not_verified", "Verify your email address to continue.", {
					email: account.email,
				});
			}
			return startSession(account);
		});
	},

	signInWithGoogle() {
		return mockRequest(() => {
			const existing = mockDatabase.findAccountByEmail(
				GOOGLE_DEMO_ACCOUNT.email,
			);
			const account =
				existing ??
				mockDatabase.upsertAccount(structuredClone(GOOGLE_DEMO_ACCOUNT));
			return startSession(account);
		}, 900);
	},

	register(input: RegisterInput) {
		return mockRequest(() => {
			if (mockDatabase.findAccountByEmail(input.email)) {
				fail(
					"email_in_use",
					"An account with this email already exists. Log in instead.",
				);
			}
			mockDatabase.upsertAccount({
				id: `usr_${Date.now().toString(36)}`,
				fullName: input.fullName.trim(),
				email: input.email.trim().toLowerCase(),
				password: input.password,
				role: "learner",
				status: "pending_verification",
				provider: "password",
				mustChangePassword: false,
				onboardingComplete: false,
			});
			return issueVerification(input.email.trim().toLowerCase());
		});
	},

	getPendingVerification: () => mockDatabase.getPendingVerification(),

	cancelPendingVerification() {
		mockDatabase.savePendingVerification(null);
	},

	verifyEmail(code: string) {
		return mockRequest(() => {
			const pending = mockDatabase.getPendingVerification();
			if (!pending)
				fail(
					"no_pending_verification",
					"There is no verification in progress.",
				);
			if (code === MOCK_EXPIRED_OTP_CODE || Date.now() > pending.expiresAt) {
				fail(
					"expired_code",
					"This code has expired. Request a new code to continue.",
				);
			}
			if (code !== MOCK_OTP_CODE)
				fail(
					"invalid_code",
					"That code is incorrect. Check the code and try again.",
				);

			const account = mockDatabase.findAccountByEmail(pending.email);
			if (!account)
				fail(
					"no_pending_verification",
					"There is no verification in progress.",
				);
			const verified = mockDatabase.upsertAccount({
				...account,
				status: "active",
			});
			mockDatabase.savePendingVerification(null);
			return startSession(verified);
		});
	},

	resendVerificationCode() {
		return mockRequest(() => {
			const pending = mockDatabase.getPendingVerification();
			if (!pending)
				fail(
					"no_pending_verification",
					"There is no verification in progress.",
				);
			return issueVerification(pending.email);
		}, 500);
	},

	requestPasswordReset(email: string) {
		return mockRequest(() => {
			const account = mockDatabase.findAccountByEmail(email);
			if (account && account.provider === "password") {
				mockDatabase.saveResetRequests({
					...mockDatabase.getResetRequests(),
					[MOCK_RESET_TOKENS.valid]: account.email,
				});
			}
			// Always resolve identically to avoid revealing which emails are registered.
			return { email: email.trim().toLowerCase() };
		});
	},

	checkResetToken(token: string | null) {
		return mockRequest((): ResetTokenStatus => {
			if (token === MOCK_RESET_TOKENS.expired) return "expired";
			if (token === MOCK_RESET_TOKENS.valid) return "valid";
			return "invalid";
		}, 400);
	},

	resetPassword(token: string, password: string) {
		return mockRequest(() => {
			if (token === MOCK_RESET_TOKENS.expired)
				fail("expired_reset_token", "This reset link has expired.");
			if (token !== MOCK_RESET_TOKENS.valid)
				fail("invalid_reset_token", "This reset link is invalid.");
			const email =
				mockDatabase.getResetRequests()[token] ?? "learner@pathvani.test";
			const account = mockDatabase.findAccountByEmail(email);
			if (account)
				mockDatabase.upsertAccount({
					...account,
					password,
					mustChangePassword: false,
				});
			const remaining = mockDatabase.getResetRequests();
			delete remaining[token];
			mockDatabase.saveResetRequests(remaining);
			return { email };
		});
	},

	getInvitation(token: string | null) {
		return mockRequest((): PublicInvitation => {
			const invitation = mockDatabase
				.getInvitations()
				.find((item) => item.token === token);
			if (!invitation)
				fail("invalid_invite", "This invitation link is invalid.");
			if (invitation.status === "expired")
				fail("expired_invite", "This invitation has expired.");
			if (invitation.status === "accepted")
				fail("used_invite", "This invitation has already been activated.");
			const { temporaryPassword, status, ...publicInvitation } = invitation;
			void temporaryPassword;
			void status;
			return publicInvitation;
		}, 500);
	},

	acceptInvitation(input: AcceptInviteMockInput) {
		return mockRequest(() => {
			const invitations = mockDatabase.getInvitations();
			const invitation = invitations.find((item) => item.token === input.token);
			if (!invitation)
				fail("invalid_invite", "This invitation link is invalid.");
			if (invitation.status === "expired")
				fail("expired_invite", "This invitation has expired.");
			if (invitation.status === "accepted")
				fail("used_invite", "This invitation has already been activated.");
			if (invitation.temporaryPassword !== input.temporaryPassword) {
				fail(
					"invalid_temporary_password",
					"The temporary password from your invitation is incorrect.",
				);
			}

			mockDatabase.saveInvitations(
				invitations.map((item) =>
					item.token === input.token ? { ...item, status: "accepted" } : item,
				),
			);
			const account = mockDatabase.upsertAccount({
				id: `usr_${invitation.role}_${Date.now().toString(36)}`,
				fullName: input.fullName.trim(),
				email: invitation.email,
				password: invitation.temporaryPassword,
				role: invitation.role,
				status: "active",
				provider: "password",
				mustChangePassword: true,
				onboardingComplete: true,
			});
			return startSession(account);
		});
	},

	changePassword(input: ChangePasswordInput) {
		return mockRequest(() => {
			const session = ensureSession();
			if (!session)
				fail("unauthenticated", "Your session has ended. Log in again.");
			const account = mockDatabase.findAccountByEmail(session.user.email);
			if (!account)
				fail("unauthenticated", "Your session has ended. Log in again.");
			if (
				account.provider === "password" &&
				(!account.mustChangePassword || input.currentPassword) &&
				account.password !== input.currentPassword
			) {
				fail("incorrect_password", "Your current password is incorrect.");
			}
			if (
				input.currentPassword &&
				input.currentPassword === input.newPassword
			) {
				fail(
					"password_reused",
					"Choose a password that differs from your current one.",
				);
			}
			const updated = mockDatabase.upsertAccount({
				...account,
				password: input.newPassword,
				provider: "password",
				mustChangePassword: false,
			});
			return startSession(updated);
		});
	},

	/** Applies a profile change to the account record and refreshes the active session. */
	applyAccountUpdate(update: { fullName: string }) {
		const session = ensureSession();
		if (!session)
			fail("unauthenticated", "Your session has ended. Log in again.");
		const account = mockDatabase.findAccountByEmail(session.user.email);
		if (!account)
			fail("unauthenticated", "Your session has ended. Log in again.");
		const updated = mockDatabase.upsertAccount({
			...account,
			fullName: update.fullName.trim(),
		});
		setSession({ ...session, user: toPublicUser(updated) });
		return toPublicUser(updated);
	},

	logout() {
		return mockRequest(() => setSession(null), 250);
	},

	logoutAll() {
		return mockRequest(() => setSession(null), 250);
	},
};
