import type { UserAccount, UserRole } from "@/api/contracts/auth";

/** Mock-only record. Plain-text passwords exist solely for the local prototype store. */
export interface MockAccountRecord extends UserAccount {
	password: string;
}

export interface MockInvitationRecord {
	token: string;
	email: string;
	fullName: string;
	role: Exclude<UserRole, "learner">;
	invitedBy: string;
	status: "pending" | "accepted" | "expired";
	temporaryPassword: string;
}

export interface DemoAccount {
	label: string;
	description: string;
	email: string;
	password: string;
	role: UserRole;
}
