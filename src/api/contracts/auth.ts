export type UserRole = "learner" | "mentor" | "platform_admin" | "recruiter";

export type AccountStatus =
	| "active"
	| "pending_invite"
	| "suspended"
	| "deleted";

export type AuthProvider = "password" | "google";
export type BackendAuthProvider = "credential" | "google";

/** Raw user shape returned by backend `/api/v1/auth/*` endpoints (`SafeAuthUser` / `SafeUserProfile`). */
export interface BackendAuthUser {
	id: string;
	fullName: string;
	avatarUrl?: string | null;
	email: string | null;
	phone: string | null;
	authProvider: BackendAuthProvider;
	hasPassword?: boolean;
	role: UserRole;
	status: AccountStatus;
	emailVerifiedAt: string | null;
	phoneVerifiedAt: string | null;
	mustChangePassword: boolean;
	recruiterCompanyId?: string | null;
	profile?: Record<string, unknown>;
	mentorProfile?: Record<string, unknown> | null;
	createdAt?: string;
	updatedAt?: string;
}

export interface UserAccount {
	id: string;
	fullName: string;
	avatarUrl?: string | null;
	email: string;
	phone?: string | null;
	role: UserRole;
	status: AccountStatus;
	provider: AuthProvider;
	authProvider?: BackendAuthProvider;
	hasPassword?: boolean;
	emailVerifiedAt?: string | null;
	phoneVerifiedAt?: string | null;
	mustChangePassword: boolean;
	onboardingComplete: boolean;
	recruiterCompanyId?: string | null;
	createdAt?: string;
	updatedAt?: string;
}

export interface Session {
	user: UserAccount;
	issuedAt: string;
}

/** Public, credential-free metadata for locally enabled backend-seeded demo accounts. */
export interface DemoAccountOption {
	label: string;
	description: string;
	email: string;
	role: UserRole;
}

/** Backend payload returned by `login`, `verify-email`, and `accept-invite`. */
export interface BackendAuthSessionData {
	user: BackendAuthUser;
	accessToken?: string;
}

/** Backend payload returned by `GET /api/v1/auth/me`. */
export interface BackendMeData {
	user: BackendAuthUser;
}

/** Backend payload returned by `POST /api/v1/auth/refresh-token`. */
export interface RefreshTokenResult {
	accessToken?: string;
}

/** Backend payload returned by `POST /api/v1/auth/register` and `POST /api/v1/auth/resend-otp`. */
export interface BackendRegisterData {
	email: string;
	expiresInSeconds: number;
	resendAvailableInSeconds: number;
}

/** Backend payload returned by `POST /api/v1/auth/forgot-password`. */
export interface ForgotPasswordResult {
	email: string;
	expiresInSeconds?: number;
}

export interface LoginInput {
	email: string;
	password: string;
}

export interface RegisterInput {
	fullName: string;
	email: string;
	password: string;
	phone?: string;
}

export interface PendingVerification {
	email: string;
	issuedAt: number;
	expiresAt: number;
	expiresInSeconds?: number;
	resendAvailableInSeconds?: number;
}

export interface VerifyEmailInput {
	email: string;
	otp: string;
}

export interface ResendOtpInput {
	email: string;
}

export interface ResetPasswordInput {
	email: string;
	otp: string;
	newPassword: string;
}

export interface AcceptInviteInput {
	email: string;
	inviteToken: string;
	password: string;
}

export interface ChangePasswordInput {
	currentPassword?: string;
	newPassword: string;
}

export interface ChangePasswordResult {
	message: string;
}

/**
 * Normalizes backend `SafeAuthUser` / `SafeUserProfile` into the frontend `UserAccount` DTO.
 * Keeps `provider: "password" | "google"` aligned with existing UI components while preserving
 * backend metadata (`authProvider`, `emailVerifiedAt`, `phone`, `recruiterCompanyId`, etc.).
 */
export function mapBackendUserToAccount(user: BackendAuthUser): UserAccount {
	return {
		id: user.id,
		fullName: user.fullName,
		avatarUrl: user.avatarUrl ?? null,
		email: user.email ?? "",
		phone: user.phone,
		role: user.role,
		status: user.status,
		provider: user.authProvider === "google" ? "google" : "password",
		authProvider: user.authProvider,
		hasPassword: user.hasPassword ?? user.authProvider !== "google",
		emailVerifiedAt: user.emailVerifiedAt,
		phoneVerifiedAt: user.phoneVerifiedAt,
		mustChangePassword: Boolean(user.mustChangePassword),
		onboardingComplete: user.role !== "learner",
		recruiterCompanyId: user.recruiterCompanyId ?? null,
		createdAt: user.createdAt,
		updatedAt: user.updatedAt,
	};
}

export function createSessionFromBackendUser(user: BackendAuthUser): Session {
	return {
		user: mapBackendUserToAccount(user),
		issuedAt: new Date().toISOString(),
	};
}
