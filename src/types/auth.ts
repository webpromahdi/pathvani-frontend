export type UserRole = "learner" | "mentor" | "platform_admin" | "recruiter";

export type AccountStatus = "active" | "pending_verification" | "invited";

export type AuthProvider = "password" | "google";

export interface UserAccount {
	id: string;
	fullName: string;
	email: string;
	role: UserRole;
	status: AccountStatus;
	provider: AuthProvider;
	mustChangePassword: boolean;
	onboardingComplete: boolean;
}

/** Mock-only record. Plain-text passwords exist solely for the local prototype store. */
export interface MockAccountRecord extends UserAccount {
	password: string;
}

export interface Session {
	user: UserAccount;
	issuedAt: string;
}

export interface LoginInput {
	email: string;
	password: string;
}

export interface RegisterInput {
	fullName: string;
	email: string;
	password: string;
}

export interface PendingVerification {
	email: string;
	issuedAt: number;
	expiresAt: number;
}

export interface Invitation {
	token: string;
	email: string;
	fullName: string;
	role: Exclude<UserRole, "learner">;
	invitedBy: string;
	status: "pending" | "accepted" | "expired";
	temporaryPassword: string;
}

export interface PublicInvitation {
	token: string;
	email: string;
	fullName: string;
	role: Exclude<UserRole, "learner">;
	invitedBy: string;
}

export interface AcceptInviteInput {
	token: string;
	fullName: string;
	temporaryPassword: string;
}

export interface ChangePasswordInput {
	currentPassword: string;
	newPassword: string;
}

export type ResetTokenStatus = "valid" | "expired" | "invalid";

export interface DemoAccount {
	label: string;
	description: string;
	email: string;
	password: string;
	role: UserRole;
}
