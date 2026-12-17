import type { PendingVerification, Session } from "@/api/contracts/auth";
import { seedAccounts, seedInvitations } from "@/mocks/data/accounts";
import { mockPersistence } from "@/mocks/stores/persistence";
import type { MockAccountRecord, MockInvitationRecord } from "@/mocks/types";

/*
 * MOCK ONLY. A local, client-side stand-in for a backend data store.
 * Nothing here is secure and it must never be used for production auth.
 */

const KEYS = {
	accounts: "pathvani.mock.v1.accounts",
	invitations: "pathvani.mock.v1.invitations",
	session: "pathvani.mock.v1.session",
	pendingVerification: "pathvani.mock.v1.pending-verification",
	resetRequests: "pathvani.mock.v1.reset-requests",
} as const;

export const mockDatabase = {
	getAccounts(): MockAccountRecord[] {
		const stored = mockPersistence.get<MockAccountRecord[]>(KEYS.accounts);
		if (!stored) return structuredClone(seedAccounts);
		// Seed accounts added in later phases are merged into previously persisted stores.
		const missing = seedAccounts.filter(
			(seed) => !stored.some((account) => account.id === seed.id),
		);
		return [...stored, ...structuredClone(missing)];
	},
	saveAccounts(accounts: MockAccountRecord[]) {
		mockPersistence.set(KEYS.accounts, accounts);
	},
	findAccountByEmail(email: string) {
		const normalized = email.trim().toLowerCase();
		return (
			this.getAccounts().find(
				(account) => account.email.toLowerCase() === normalized,
			) ?? null
		);
	},
	upsertAccount(record: MockAccountRecord) {
		const accounts = this.getAccounts();
		const index = accounts.findIndex((account) => account.id === record.id);
		if (index >= 0) accounts[index] = record;
		else accounts.push(record);
		this.saveAccounts(accounts);
		return record;
	},

	getInvitations(): MockInvitationRecord[] {
		return (
			mockPersistence.get<MockInvitationRecord[]>(KEYS.invitations) ??
			structuredClone(seedInvitations)
		);
	},
	saveInvitations(invitations: MockInvitationRecord[]) {
		mockPersistence.set(KEYS.invitations, invitations);
	},

	getSession() {
		return mockPersistence.get<Session>(KEYS.session);
	},
	saveSession(session: Session | null) {
		if (session) mockPersistence.set(KEYS.session, session);
		else mockPersistence.remove(KEYS.session);
	},

	getPendingVerification() {
		return mockPersistence.get<PendingVerification>(KEYS.pendingVerification);
	},
	savePendingVerification(value: PendingVerification | null) {
		if (value) mockPersistence.set(KEYS.pendingVerification, value);
		else mockPersistence.remove(KEYS.pendingVerification);
	},

	getResetRequests() {
		return (
			mockPersistence.get<Record<string, string>>(KEYS.resetRequests) ?? {}
		);
	},
	saveResetRequests(value: Record<string, string>) {
		mockPersistence.set(KEYS.resetRequests, value);
	},
};
