export type UserRole = "learner" | "mentor" | "platform_admin" | "recruiter";

export type AccountStatus =
	| "active"
	| "pending_invite"
	| "suspended"
	| "deleted"
	| "pending_verification"
	| "invited";

export type AuthProvider = "password" | "google";
export type BackendAuthProvider = "credential" | "google";

/** Raw user shape returned by backend `/api/v1/auth/*` endpoints (`SafeAuthUser` / `SafeUserProfile`). */
export interface BackendAuthUser {
	id: string;
	fullName: string;
	email: string | null;
	phone: string | null;
	authProvider: BackendAuthProvider;
	role: UserRole;
	status: "pending_invite" | "active" | "suspended" | "deleted";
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
	email: string;
	phone?: string | null;
	role: UserRole;
	status: AccountStatus;
	provider: AuthProvider;
	authProvider?: BackendAuthProvider;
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
	email?: string;
	otp?: string;
	token?: string;
	newPassword: string;
}

export interface PublicInvitation {
	token: string;
	email: string;
	fullName: string;
	role: Exclude<UserRole, "learner">;
	invitedBy: string;
}

export interface AcceptInviteHttpInput {
	email: string;
	inviteToken: string;
	password: string;
}

export interface AcceptInviteMockInput {
	token: string;
	fullName: string;
	temporaryPassword: string;
}

export type AcceptInviteInput = AcceptInviteHttpInput | AcceptInviteMockInput;

export interface ChangePasswordInput {
	currentPassword?: string;
	newPassword: string;
}

export interface ChangePasswordResult {
	session: Session | null;
	requiresReauth: boolean;
	message: string;
}

export type ResetTokenStatus = "valid" | "expired" | "invalid";

/**
 * Normalizes backend `SafeAuthUser` / `SafeUserProfile` into the frontend `UserAccount` DTO.
 * Keeps `provider: "password" | "google"` aligned with existing UI components while preserving
 * backend metadata (`authProvider`, `emailVerifiedAt`, `phone`, `recruiterCompanyId`, etc.).
 */
export function mapBackendUserToAccount(user: BackendAuthUser): UserAccount {
	return {
		id: user.id,
		fullName: user.fullName,
		email: user.email ?? "",
		phone: user.phone,
		role: user.role,
		status: user.status,
		provider: user.authProvider === "google" ? "google" : "password",
		authProvider: user.authProvider,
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
