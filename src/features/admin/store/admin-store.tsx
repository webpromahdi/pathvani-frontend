"use client";

import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useMemo,
	useState,
} from "react";
import {
	ADMIN_REFERENCE_TODAY,
	SEED_ADMINS,
	SEED_AUDIT_LOGS,
	SEED_BATCHES,
	SEED_CAREER_TRACKS,
	SEED_DAILY_ACTIVATIONS,
	SEED_LEARNERS,
	SEED_MENTOR_PAYOUTS,
	SEED_MENTORS,
	SEED_PASS_PRICING,
	SEED_PASSES,
	SEED_PEER_ROOMS,
	SEED_PERMISSION_MATRIX,
	SEED_PREPARATION_RULES,
	SEED_PRO_INTERVIEWS,
	SEED_QUESTION_BANK,
	SEED_REFUNDS,
	SEED_REVIEWS,
	SEED_SCORING_VERSIONS,
	SEED_TRANSACTIONS,
} from "@/features/admin/data/seed";
import type {
	AdminAccountRecord,
	AdminAuditLogEntry,
	AdminBatchRecord,
	AdminCareerTrack,
	AdminLearnerRecord,
	AdminMentorPayoutRecord,
	AdminMentorRecord,
	AdminPassRecord,
	AdminPaymentTransaction,
	AdminPeerRoomRecord,
	AdminProInterviewRecord,
	AdminRefundRecord,
	AdminReviewRecord,
	AdminSubRole,
	BatchStatus,
	ContentReviewStatus,
	DailyActivationPoint,
	MentorScreeningStatus,
	PassPricingConfig,
	PayoutSettlementStatus,
	PreparationRulesConfig,
	QuestionBankItem,
	RolePermissionMatrixRow,
	ScoringConfigVersion,
	TrackPublicationStatus,
} from "@/features/admin/data/types";

export interface CreateBatchInput {
	name: string;
	trackId: string;
	capacity: number;
	autoOverflowEnabled: boolean;
}

export interface BulkSchedulePeerRoomsInput {
	trackId: string;
	batchId: string;
	topic: string;
	scheduledDate: string;
	startTime: string;
	roomCount: number;
}

export interface AddMentorInput {
	fullName: string;
	email: string;
	phone: string;
	organization: string;
	experienceYears: number;
	specializationTrackIds: string[];
	weeklyCapacitySlots: number;
}

export interface InviteAdminInput {
	fullName: string;
	email: string;
	subRole: AdminSubRole;
}

export interface CreateTrackInput {
	name: string;
	category: string;
	description: string;
	iconKey: AdminCareerTrack["iconKey"];
}

interface AdminStoreValue {
	selectedTrackId: string;
	setSelectedTrackId: (trackId: string) => void;
	tracks: AdminCareerTrack[];
	questions: QuestionBankItem[];
	batches: AdminBatchRecord[];
	learners: AdminLearnerRecord[];
	mentors: AdminMentorRecord[];
	admins: AdminAccountRecord[];
	peerRooms: AdminPeerRoomRecord[];
	proInterviews: AdminProInterviewRecord[];
	reviews: AdminReviewRecord[];
	transactions: AdminPaymentTransaction[];
	passes: AdminPassRecord[];
	refunds: AdminRefundRecord[];
	mentorPayouts: AdminMentorPayoutRecord[];
	passPricing: PassPricingConfig;
	scoringVersions: ScoringConfigVersion[];
	preparationRules: PreparationRulesConfig;
	permissionMatrix: RolePermissionMatrixRow[];
	auditLogs: AdminAuditLogEntry[];
	dailyActivations: DailyActivationPoint[];

	// Computed operational KPIs
	pendingReviewCount: number;
	pendingPaymentsVerificationCount: number;
	pendingDisputesCount: number;
	mentorsNeedingRecalibrationCount: number;
	todayInterviewsTotal: number;
	getTrackName: (trackId: string | null) => string;
	getBatchName: (batchId: string | null) => string;

	// User & Mentor & Admin actions
	toggleLearnerAccountStatus: (learnerId: string) => void;
	reassignLearnerBatch: (learnerId: string, targetBatchId: string) => void;
	addMentor: (input: AddMentorInput) => AdminMentorRecord;
	updateMentorScreening: (
		mentorId: string,
		status: MentorScreeningStatus,
	) => void;
	sendMentorInvite: (mentorId: string) => void;
	calibrateMentor: (
		mentorId: string,
		agreementPercent: number,
		validMonths: number,
	) => void;
	toggleMentorAccountStatus: (mentorId: string) => void;
	inviteAdmin: (input: InviteAdminInput) => AdminAccountRecord;
	updateAdminRole: (adminId: string, subRole: AdminSubRole) => void;
	toggleAdminAccessStatus: (adminId: string) => void;

	// Batch actions
	createBatch: (input: CreateBatchInput) => AdminBatchRecord;
	updateBatchCapacity: (batchId: string, capacity: number) => void;
	toggleBatchStatus: (batchId: string, nextStatus: BatchStatus) => void;

	// Interview actions
	scheduleBulkPeerRooms: (
		input: BulkSchedulePeerRoomsInput,
	) => AdminPeerRoomRecord[];
	reschedulePeerRoom: (
		roomId: string,
		scheduledDate: string,
		scheduledTimeLabel: string,
	) => void;
	cancelPeerRoom: (roomId: string) => void;
	markProInterviewNoShow: (
		interviewId: string,
		party: "learner" | "mentor",
	) => void;
	grantProInterviewRedo: (interviewId: string, reason: string) => void;

	// Track & Content actions
	createCareerTrack: (input: CreateTrackInput) => AdminCareerTrack;
	updateTrackStatus: (trackId: string, status: TrackPublicationStatus) => void;
	updateTrackCurriculum: (
		trackId: string,
		updater: (track: AdminCareerTrack) => AdminCareerTrack,
		auditSummary: string,
	) => void;
	validateKnowledgePack: (trackId: string) => void;
	publishKnowledgePackVersion: (trackId: string, summary: string) => void;
	importKnowledgePackManifest: (
		trackId: string,
		fileName: string,
		addedChunks: number,
	) => void;
	saveQuestion: (
		question: QuestionBankItem,
		sendToReviews?: boolean,
	) => QuestionBankItem;
	updateQuestionStatus: (
		questionId: string,
		status: ContentReviewStatus,
	) => void;

	// Review actions
	moveReviewToInReview: (reviewId: string, actorName?: string) => void;
	resolveReview: (
		reviewId: string,
		decision: "approved" | "rejected" | "resolved" | "correction_requested",
		remark: string,
		actorName?: string,
	) => void;

	// Payment, Pass, Refund, Payout actions
	verifyAndSettleTransaction: (txId: string, note: string) => void;
	reconcileTransaction: (txId: string) => void;
	extendPass: (passId: string, extraDays: number, reason: string) => void;
	decideRefund: (
		refundId: string,
		decision: "approved" | "rejected" | "processed",
		note: string,
	) => void;
	updatePassPricing: (nextPricing: PassPricingConfig) => void;
	updateMentorPayoutStatus: (
		payoutId: string,
		status: PayoutSettlementStatus,
	) => void;

	// Settings actions
	publishScoringConfig: (
		next: Omit<
			ScoringConfigVersion,
			"version" | "isActive" | "publishedAt" | "publishedBy"
		>,
		actorName?: string,
	) => void;
	savePreparationRules: (
		next: Omit<PreparationRulesConfig, "version" | "updatedAt" | "updatedBy">,
		reason: string,
		actorName?: string,
	) => void;
	savePermissionMatrix: (
		next: RolePermissionMatrixRow[],
		actorName?: string,
	) => void;
}

const AdminStoreContext = createContext<AdminStoreValue | null>(null);

const BASELINE_TODAY_INTERVIEW_OFFSET = 31; // + 7 seeded today rooms/sessions = 38 matching reference image

function nowDhakaIso(): string {
	return `${ADMIN_REFERENCE_TODAY}T20:48:00+06:00`;
}

function addMonthsToDate(dateStr: string, months: number): string {
	const [y, m, d] = dateStr.split("-").map(Number);
	const base = new Date(Date.UTC(y ?? 2026, (m ?? 12) - 1 + months, d ?? 30));
	const yyyy = base.getUTCFullYear();
	const mm = String(base.getUTCMonth() + 1).padStart(2, "0");
	const dd = String(base.getUTCDate()).padStart(2, "0");
	return `${yyyy}-${mm}-${dd}`;
}

function addDaysToDate(dateStr: string, days: number): string {
	const [y, m, d] = dateStr.split("-").map(Number);
	const base = new Date(Date.UTC(y ?? 2026, (m ?? 12) - 1, (d ?? 30) + days));
	const yyyy = base.getUTCFullYear();
	const mm = String(base.getUTCMonth() + 1).padStart(2, "0");
	const dd = String(base.getUTCDate()).padStart(2, "0");
	return `${yyyy}-${mm}-${dd}`;
}

const SUB_ROLE_PERMISSIONS: Record<AdminSubRole, string[]> = {
	super_admin: [
		"All Platform Operations",
		"Scoring & Rules Configuration",
		"Payments & Payout Release",
		"Role & Permission Governance",
	],
	operations_admin: [
		"Users & Mentor Screening",
		"Batches & Peer Squad Rooms",
		"Disputes & Pause Reviews",
	],
	content_curator: [
		"Tracks & Curriculum",
		"Knowledge Packs & Question Bank",
		"AI Content Reviews",
	],
	finance_support: [
		"Payment Verification & Reconciliation",
		"Refund Review",
		"Mentor Payout Settlements",
	],
};

export function AdminStoreProvider({ children }: { children: ReactNode }) {
	const [selectedTrackId, setSelectedTrackId] = useState<string>("all");
	const [tracks, setTracks] = useState<AdminCareerTrack[]>(SEED_CAREER_TRACKS);
	const [questions, setQuestions] =
		useState<QuestionBankItem[]>(SEED_QUESTION_BANK);
	const [batches, setBatches] = useState<AdminBatchRecord[]>(SEED_BATCHES);
	const [learners, setLearners] = useState<AdminLearnerRecord[]>(SEED_LEARNERS);
	const [mentors, setMentors] = useState<AdminMentorRecord[]>(SEED_MENTORS);
	const [admins, setAdmins] = useState<AdminAccountRecord[]>(SEED_ADMINS);
	const [peerRooms, setPeerRooms] =
		useState<AdminPeerRoomRecord[]>(SEED_PEER_ROOMS);
	const [proInterviews, setProInterviews] =
		useState<AdminProInterviewRecord[]>(SEED_PRO_INTERVIEWS);
	const [reviews, setReviews] = useState<AdminReviewRecord[]>(SEED_REVIEWS);
	const [transactions, setTransactions] =
		useState<AdminPaymentTransaction[]>(SEED_TRANSACTIONS);
	const [passes, setPasses] = useState<AdminPassRecord[]>(SEED_PASSES);
	const [refunds, setRefunds] = useState<AdminRefundRecord[]>(SEED_REFUNDS);
	const [mentorPayouts, setMentorPayouts] =
		useState<AdminMentorPayoutRecord[]>(SEED_MENTOR_PAYOUTS);
	const [passPricing, setPassPricing] =
		useState<PassPricingConfig>(SEED_PASS_PRICING);
	const [scoringVersions, setScoringVersions] = useState<
		ScoringConfigVersion[]
	>(SEED_SCORING_VERSIONS);
	const [preparationRules, setPreparationRules] =
		useState<PreparationRulesConfig>(SEED_PREPARATION_RULES);
	const [permissionMatrix, setPermissionMatrix] = useState<
		RolePermissionMatrixRow[]
	>(SEED_PERMISSION_MATRIX);
	const [auditLogs, setAuditLogs] =
		useState<AdminAuditLogEntry[]>(SEED_AUDIT_LOGS);
	const [dailyActivations] = useState<DailyActivationPoint[]>(
		SEED_DAILY_ACTIVATIONS,
	);

	const appendAudit = useCallback(
		(entry: Omit<AdminAuditLogEntry, "id" | "timestamp" | "adminEmail">) => {
			setAuditLogs((prev) => [
				{
					...entry,
					id: `aud-${Date.now()}-${Math.floor(Math.random() * 999)}`,
					adminEmail: "admin@pathvani.local",
					timestamp: nowDhakaIso(),
				},
				...prev,
			]);
		},
		[],
	);

	const getTrackName = useCallback(
		(trackId: string | null) => {
			if (!trackId) return "All Tracks";
			return tracks.find((t) => t.id === trackId)?.name ?? "Unknown Track";
		},
		[tracks],
	);

	const getBatchName = useCallback(
		(batchId: string | null) => {
			if (!batchId) return "Unassigned";
			return batches.find((b) => b.id === batchId)?.name ?? "Unassigned";
		},
		[batches],
	);

	// Users actions
	const toggleLearnerAccountStatus = useCallback(
		(learnerId: string) => {
			setLearners((prev) =>
				prev.map((learner) => {
					if (learner.id !== learnerId) return learner;
					const nextAccount =
						learner.accountStatus === "active" ? "suspended" : "active";
					const nextPass =
						nextAccount === "suspended"
							? "suspended"
							: learner.passExpiresAt
								? "active_pass"
								: "free_tier";
					appendAudit({
						adminName: "Mahdi Al Hasan",
						action:
							nextAccount === "suspended"
								? "Suspended Learner Account"
								: "Reactivated Learner Account",
						category: "users",
						resource: `${learner.fullName} (${learner.email})`,
						summary: `Changed account status to ${nextAccount}.`,
						details: { learnerId, status: nextAccount },
					});
					return {
						...learner,
						accountStatus: nextAccount,
						passStatus: nextPass,
					};
				}),
			);
		},
		[appendAudit],
	);

	const reassignLearnerBatch = useCallback(
		(learnerId: string, targetBatchId: string) => {
			const learner = learners.find((l) => l.id === learnerId);
			const targetBatch = batches.find((b) => b.id === targetBatchId);
			if (!learner || !targetBatch) return;
			const previousBatchId = learner.batchId;

			setLearners((prev) =>
				prev.map((l) =>
					l.id === learnerId ? { ...l, batchId: targetBatchId } : l,
				),
			);

			setBatches((prev) =>
				prev.map((b) => {
					if (b.id === previousBatchId) {
						const count = Math.max(0, b.memberCount - 1);
						return {
							...b,
							memberCount: count,
							status:
								b.status === "full" && count < b.capacity ? "open" : b.status,
						};
					}
					if (b.id === targetBatchId) {
						const count = b.memberCount + 1;
						return {
							...b,
							memberCount: count,
							status: count >= b.capacity ? "full" : b.status,
						};
					}
					return b;
				}),
			);

			setPasses((prev) =>
				prev.map((p) =>
					p.learnerId === learnerId ? { ...p, batchName: targetBatch.name } : p,
				),
			);

			appendAudit({
				adminName: "Mahdi Al Hasan",
				action: "Reassigned Learner Batch",
				category: "batches",
				resource: `${learner.fullName} → ${targetBatch.name}`,
				summary: `Moved learner from ${getBatchName(previousBatchId)} to ${targetBatch.name}.`,
				details: {
					learnerId,
					fromBatch: getBatchName(previousBatchId),
					toBatch: targetBatch.name,
				},
			});
		},
		[appendAudit, batches, getBatchName, learners],
	);

	const addMentor = useCallback(
		(input: AddMentorInput): AdminMentorRecord => {
			const created: AdminMentorRecord = {
				id: `mnt-${Date.now()}`,
				fullName: input.fullName.trim(),
				email: input.email.trim().toLowerCase(),
				phone: input.phone.trim(),
				organization: input.organization.trim(),
				experienceYears: input.experienceYears,
				specializationTrackIds: input.specializationTrackIds,
				screeningStatus: "applied",
				calibrationStatus: "uncalibrated",
				calibrationAgreementPercent: null,
				calibrationValidUntil: null,
				weeklyCapacitySlots: input.weeklyCapacitySlots,
				weeklyBookedSlots: 0,
				completedInterviewsThisMonth: 0,
				accountStatus: "invited",
				inviteSentAt: ADMIN_REFERENCE_TODAY,
				lastActiveAt: null,
			};
			setMentors((prev) => [created, ...prev]);
			appendAudit({
				adminName: "Mahdi Al Hasan",
				action: "Provisioned Mentor Account",
				category: "users",
				resource: `${created.fullName} (${created.email})`,
				summary:
					"Created mentor profile and dispatched email account-access invitation.",
				details: {
					mentorId: created.id,
					weeklyCapacity: created.weeklyCapacitySlots,
				},
			});
			return created;
		},
		[appendAudit],
	);

	const updateMentorScreening = useCallback(
		(mentorId: string, status: MentorScreeningStatus) => {
			setMentors((prev) =>
				prev.map((m) => {
					if (m.id !== mentorId) return m;
					appendAudit({
						adminName: "Mahdi Al Hasan",
						action: "Updated Mentor Screening",
						category: "users",
						resource: m.fullName,
						summary: `Screening stage updated from ${m.screeningStatus} to ${status}.`,
						details: { mentorId, from: m.screeningStatus, to: status },
					});
					return {
						...m,
						screeningStatus: status,
						accountStatus: status === "approved" ? "active" : m.accountStatus,
					};
				}),
			);
		},
		[appendAudit],
	);

	const sendMentorInvite = useCallback(
		(mentorId: string) => {
			setMentors((prev) =>
				prev.map((m) => {
					if (m.id !== mentorId) return m;
					appendAudit({
						adminName: "Mahdi Al Hasan",
						action: "Sent Mentor Account-Access Link",
						category: "users",
						resource: `${m.fullName} (${m.email})`,
						summary:
							"Dispatched time-limited account access email so mentor can sign in and set password.",
						details: { mentorId, email: m.email },
					});
					return { ...m, inviteSentAt: ADMIN_REFERENCE_TODAY };
				}),
			);
		},
		[appendAudit],
	);

	const calibrateMentor = useCallback(
		(mentorId: string, agreementPercent: number, validMonths: number) => {
			const minAgreement =
				scoringVersions.find((v) => v.isActive)
					?.mentorCalibrationMinAgreement ?? 85;
			const passed = agreementPercent >= minAgreement;
			const validUntil = passed
				? addMonthsToDate(ADMIN_REFERENCE_TODAY, validMonths)
				: null;
			setMentors((prev) =>
				prev.map((m) => {
					if (m.id !== mentorId) return m;
					appendAudit({
						adminName: "Mahdi Al Hasan",
						action: passed
							? "Completed Mentor Calibration"
							: "Recorded Failed Calibration Attempt",
						category: "users",
						resource: m.fullName,
						summary: `Sample assessment agreement: ${agreementPercent}% (threshold ${minAgreement}%).`,
						details: {
							mentorId,
							agreementPercent,
							passed,
							validUntil: validUntil ?? "none",
						},
					});
					return {
						...m,
						calibrationAgreementPercent: agreementPercent,
						calibrationStatus: passed ? "calibrated" : "recalibration_required",
						calibrationValidUntil: validUntil,
						accountStatus: passed ? "active" : m.accountStatus,
					};
				}),
			);
		},
		[appendAudit, scoringVersions],
	);

	const toggleMentorAccountStatus = useCallback(
		(mentorId: string) => {
			setMentors((prev) =>
				prev.map((m) => {
					if (m.id !== mentorId) return m;
					const next = m.accountStatus === "suspended" ? "active" : "suspended";
					appendAudit({
						adminName: "Mahdi Al Hasan",
						action:
							next === "suspended"
								? "Suspended Mentor Account"
								: "Activated Mentor Account",
						category: "users",
						resource: m.fullName,
						summary: `Mentor account status changed to ${next}.`,
						details: { mentorId, status: next },
					});
					return { ...m, accountStatus: next };
				}),
			);
		},
		[appendAudit],
	);

	const inviteAdmin = useCallback(
		(input: InviteAdminInput): AdminAccountRecord => {
			const created: AdminAccountRecord = {
				id: `adm-${Date.now()}`,
				fullName: input.fullName.trim(),
				email: input.email.trim().toLowerCase(),
				subRole: input.subRole,
				permissions: SUB_ROLE_PERMISSIONS[input.subRole],
				accessStatus: "invited",
				lastActiveAt: nowDhakaIso(),
				createdAt: ADMIN_REFERENCE_TODAY,
			};
			setAdmins((prev) => [created, ...prev]);
			appendAudit({
				adminName: "Mahdi Al Hasan",
				action: "Invited Admin Account",
				category: "users",
				resource: `${created.fullName} (${created.subRole})`,
				summary: `Sent admin invitation with ${created.subRole} scope.`,
				details: { adminId: created.id, subRole: created.subRole },
			});
			return created;
		},
		[appendAudit],
	);

	const updateAdminRole = useCallback(
		(adminId: string, subRole: AdminSubRole) => {
			setAdmins((prev) =>
				prev.map((a) => {
					if (a.id !== adminId) return a;
					appendAudit({
						adminName: "Mahdi Al Hasan",
						action: "Updated Admin Permissions",
						category: "users",
						resource: a.fullName,
						summary: `Updated role scope from ${a.subRole} to ${subRole}.`,
						details: { adminId, from: a.subRole, to: subRole },
					});
					return {
						...a,
						subRole,
						permissions: SUB_ROLE_PERMISSIONS[subRole],
					};
				}),
			);
		},
		[appendAudit],
	);

	const toggleAdminAccessStatus = useCallback(
		(adminId: string) => {
			setAdmins((prev) =>
				prev.map((a) => {
					if (a.id !== adminId) return a;
					const next = a.accessStatus === "suspended" ? "active" : "suspended";
					appendAudit({
						adminName: "Mahdi Al Hasan",
						action:
							next === "suspended"
								? "Suspended Admin Access"
								: "Restored Admin Access",
						category: "users",
						resource: a.fullName,
						summary: `Admin access status changed to ${next}.`,
						details: { adminId, status: next },
					});
					return { ...a, accessStatus: next };
				}),
			);
		},
		[appendAudit],
	);

	// Batch actions
	const createBatch = useCallback(
		(input: CreateBatchInput): AdminBatchRecord => {
			const created: AdminBatchRecord = {
				id: `bat-${Date.now()}`,
				name: input.name.trim(),
				trackId: input.trackId,
				capacity: input.capacity,
				memberCount: 0,
				status: "open",
				autoOverflowEnabled: input.autoOverflowEnabled,
				createdAt: ADMIN_REFERENCE_TODAY,
				avgPreMentorScore: 0,
				activePeerRoomsCount: 0,
				skillGapHeatmap: [
					{
						skillName: "Core Track Skills",
						needsImprovement: 0,
						developing: 0,
						proficient: 0,
						mastered: 0,
					},
				],
				chapterCompletion: [
					{ chapter: "Chapter 1", completionRate: 0, checkpointPassRate: 0 },
				],
				readinessDistribution: [
					{ band: "0–30", learners: 0 },
					{ band: "30–40", learners: 0 },
					{ band: "40–50.9", learners: 0 },
					{ band: "51–60 (Unlocked)", learners: 0, isProEligibleBand: true },
				],
			};
			setBatches((prev) => [created, ...prev]);
			appendAudit({
				adminName: "Mahdi Al Hasan",
				action: "Created Batch",
				category: "batches",
				resource: created.name,
				summary: `Created open batch for ${getTrackName(created.trackId)} with capacity ${created.capacity}.`,
				details: {
					batchId: created.id,
					track: getTrackName(created.trackId),
					capacity: created.capacity,
				},
			});
			return created;
		},
		[appendAudit, getTrackName],
	);

	const updateBatchCapacity = useCallback(
		(batchId: string, capacity: number) => {
			setBatches((prev) =>
				prev.map((b) => {
					if (b.id !== batchId) return b;
					const nextStatus: BatchStatus =
						b.status === "closed"
							? "closed"
							: b.memberCount >= capacity
								? "full"
								: "open";
					appendAudit({
						adminName: "Mahdi Al Hasan",
						action: "Updated Batch Capacity",
						category: "batches",
						resource: b.name,
						summary: `Capacity updated from ${b.capacity} to ${capacity}.`,
						details: { batchId, from: b.capacity, to: capacity },
					});
					return { ...b, capacity, status: nextStatus };
				}),
			);
		},
		[appendAudit],
	);

	const toggleBatchStatus = useCallback(
		(batchId: string, nextStatus: BatchStatus) => {
			setBatches((prev) =>
				prev.map((b) => {
					if (b.id !== batchId) return b;
					appendAudit({
						adminName: "Mahdi Al Hasan",
						action:
							nextStatus === "open"
								? "Opened Batch Enrollment"
								: "Closed Batch Enrollment",
						category: "batches",
						resource: b.name,
						summary: `Enrollment status changed from ${b.status} to ${nextStatus}.`,
						details: { batchId, from: b.status, to: nextStatus },
					});
					return { ...b, status: nextStatus };
				}),
			);
		},
		[appendAudit],
	);

	// Interview actions
	const scheduleBulkPeerRooms = useCallback(
		(input: BulkSchedulePeerRoomsInput): AdminPeerRoomRecord[] => {
			const batch = batches.find((b) => b.id === input.batchId);
			const prefix = batch
				? batch.name.replace("Batch ", "").slice(0, 10)
				: "Track";
			const period: AdminPeerRoomRecord["period"] =
				input.scheduledDate === ADMIN_REFERENCE_TODAY
					? "today"
					: input.scheduledDate > ADMIN_REFERENCE_TODAY
						? "upcoming"
						: "past";

			const createdRooms: AdminPeerRoomRecord[] = Array.from(
				{ length: input.roomCount },
				(_, idx) => {
					const letter = String.fromCharCode(65 + idx);
					return {
						id: `pr-${Date.now()}-${idx + 1}`,
						roomName: `${prefix} Squad Room ${letter}${idx + 1}`,
						trackId: input.trackId,
						batchId: input.batchId,
						topic: input.topic,
						scheduledDate: input.scheduledDate,
						scheduledTimeLabel: `${input.startTime} (45 min)`,
						period,
						status: "open",
						maxSeats: 6,
						participants: [],
						turns: [],
					};
				},
			);

			setPeerRooms((prev) => [...createdRooms, ...prev]);
			setBatches((prev) =>
				prev.map((b) =>
					b.id === input.batchId
						? {
								...b,
								activePeerRoomsCount: b.activePeerRoomsCount + input.roomCount,
							}
						: b,
				),
			);

			appendAudit({
				adminName: "Mahdi Al Hasan",
				action: "Scheduled Peer Squad Rooms",
				category: "interviews",
				resource: `${getBatchName(input.batchId)} · ${input.roomCount} room(s)`,
				summary: `Scheduled ${input.roomCount} six-seat room(s) for "${input.topic}" on ${input.scheduledDate}.`,
				details: {
					batchId: input.batchId,
					topic: input.topic,
					roomCount: input.roomCount,
					scheduledDate: input.scheduledDate,
				},
			});

			return createdRooms;
		},
		[appendAudit, batches, getBatchName],
	);

	const reschedulePeerRoom = useCallback(
		(roomId: string, scheduledDate: string, scheduledTimeLabel: string) => {
			const period: AdminPeerRoomRecord["period"] =
				scheduledDate === ADMIN_REFERENCE_TODAY
					? "today"
					: scheduledDate > ADMIN_REFERENCE_TODAY
						? "upcoming"
						: "past";
			setPeerRooms((prev) =>
				prev.map((r) => {
					if (r.id !== roomId) return r;
					appendAudit({
						adminName: "Mahdi Al Hasan",
						action: "Rescheduled Peer Room",
						category: "interviews",
						resource: r.roomName,
						summary: `Moved session to ${scheduledDate} · ${scheduledTimeLabel}.`,
						details: { roomId, scheduledDate, scheduledTimeLabel },
					});
					return { ...r, scheduledDate, scheduledTimeLabel, period };
				}),
			);
		},
		[appendAudit],
	);

	const cancelPeerRoom = useCallback(
		(roomId: string) => {
			setPeerRooms((prev) =>
				prev.map((r) => {
					if (r.id !== roomId) return r;
					appendAudit({
						adminName: "Mahdi Al Hasan",
						action: "Cancelled Peer Room",
						category: "interviews",
						resource: r.roomName,
						summary:
							"Cancelled room without penalizing reserved learners' practice credits.",
						details: { roomId, participantsCount: r.participants.length },
					});
					return { ...r, status: "cancelled" };
				}),
			);
		},
		[appendAudit],
	);

	const markProInterviewNoShow = useCallback(
		(interviewId: string, party: "learner" | "mentor") => {
			setProInterviews((prev) =>
				prev.map((item) => {
					if (item.id !== interviewId) return item;
					const nextStatus =
						party === "learner" ? "learner_no_show" : "mentor_no_show";
					appendAudit({
						adminName: "Mahdi Al Hasan",
						action:
							party === "learner"
								? "Recorded Learner No-Show"
								: "Recorded Mentor No-Show",
						category: "interviews",
						resource: `${item.learnerName} · ${item.mentorName}`,
						summary:
							party === "mentor"
								? "Marked mentor no-show and flagged booking as eligible for free redo."
								: "Marked confirmed learner no-show.",
						details: { interviewId, status: nextStatus },
					});
					return {
						...item,
						status: nextStatus,
						redoEligible: party === "mentor",
					};
				}),
			);
		},
		[appendAudit],
	);

	const grantProInterviewRedo = useCallback(
		(interviewId: string, reason: string) => {
			setProInterviews((prev) =>
				prev.map((item) => {
					if (item.id !== interviewId) return item;
					appendAudit({
						adminName: "Mahdi Al Hasan",
						action: "Granted Verified Technical Redo",
						category: "interviews",
						resource: `${item.learnerName} (${item.id})`,
						summary: `Granted no-cost redo interview without consuming weekly cap. Reason: ${reason}`,
						details: { interviewId, reason },
					});
					return {
						...item,
						status: "redo_granted",
						redoEligible: false,
						notes: `Redo granted: ${reason}`,
					};
				}),
			);
		},
		[appendAudit],
	);

	// Track & Content actions
	const createCareerTrack = useCallback(
		(input: CreateTrackInput): AdminCareerTrack => {
			const slug = input.name
				.toLowerCase()
				.replace(/[^a-z0-9]+/g, "-")
				.replace(/(^-|-$)/g, "");
			const created: AdminCareerTrack = {
				id: `trk-${slug || Date.now()}`,
				slug: slug || `track-${Date.now()}`,
				name: input.name.trim(),
				category: input.category,
				description: input.description.trim(),
				iconKey: input.iconKey,
				publicationStatus: "draft",
				activeLearnersCount: 0,
				updatedAt: nowDhakaIso(),
				skills: [
					{
						id: `sk-${Date.now()}`,
						title: "Core Role Fundamentals",
						weightPercent: 100,
						description:
							"Foundational technical competencies for this Career Track.",
						chapters: [
							{
								id: `ch-${Date.now()}`,
								title: "Fundamentals & Mental Models",
								description:
									"Core concepts, terminology, and diagnostic readiness checks.",
								checkpointRequired: true,
								checkpointPassScore: 75,
								checkpointDurationMinutes: 8,
								concepts: [
									{
										id: `con-${Date.now()}`,
										title: "Core Architecture Overview",
										difficulty: "beginner",
										summary:
											"Primary workflows and baseline engineering trade-offs.",
										requiredConcepts: [
											"Core terminology",
											"Problem decomposition",
										],
										missions: [
											{
												id: `mis-${Date.now()}`,
												title: "Diagnostic Warmup Mission",
												objective:
													"Establish core vocabulary and baseline reasoning.",
												estimatedMinutes: 6,
												challengeCount: 2,
												isCheckpoint: false,
											},
										],
									},
								],
							},
						],
					},
				],
				knowledgePack: {
					id: `kp-${Date.now()}`,
					name: `${input.name.trim()} Role Knowledge Pack`,
					activeVersion: "v0.1-draft",
					validationStatus: "warnings",
					lastValidatedAt: nowDhakaIso(),
					indexedChunks: 0,
					sources: [],
					scoringCriteria: [
						{
							id: `sc-${Date.now()}`,
							name: "Technical Accuracy",
							weightPercent: 50,
							mustHave: true,
							level1: "Insufficient understanding.",
							level2: "Developing grasp with gaps.",
							level3: "Proficient and accurate explanation.",
							level4: "Advanced precision with edge-case awareness.",
						},
						{
							id: `sc-${Date.now() + 1}`,
							name: "Applied Problem Solving",
							weightPercent: 50,
							mustHave: true,
							level1: "Cannot apply concept to scenario.",
							level2: "Partial application with guidance.",
							level3: "Clean structured solution.",
							level4: "Optimal trade-off evaluation.",
						},
					],
					versions: [
						{
							version: "v0.1-draft",
							status: "draft",
							publishedAt: ADMIN_REFERENCE_TODAY,
							publishedBy: "Mahdi Al Hasan",
							summary: "Initial Career Track Knowledge Pack scaffold.",
							validationStatus: "warnings",
						},
					],
				},
			};
			setTracks((prev) => [created, ...prev]);
			appendAudit({
				adminName: "Mahdi Al Hasan",
				action: "Created Career Track",
				category: "content",
				resource: created.name,
				summary: `Created draft Career Track in ${created.category}.`,
				details: { trackId: created.id, category: created.category },
			});
			return created;
		},
		[appendAudit],
	);

	const updateTrackStatus = useCallback(
		(trackId: string, status: TrackPublicationStatus) => {
			setTracks((prev) =>
				prev.map((t) => {
					if (t.id !== trackId) return t;
					appendAudit({
						adminName: "Mahdi Al Hasan",
						action: "Updated Track Publication Status",
						category: "content",
						resource: t.name,
						summary: `Status changed from ${t.publicationStatus} to ${status}.`,
						details: { trackId, from: t.publicationStatus, to: status },
					});
					return { ...t, publicationStatus: status, updatedAt: nowDhakaIso() };
				}),
			);
		},
		[appendAudit],
	);

	const updateTrackCurriculum = useCallback(
		(
			trackId: string,
			updater: (track: AdminCareerTrack) => AdminCareerTrack,
			auditSummary: string,
		) => {
			setTracks((prev) =>
				prev.map((t) => {
					if (t.id !== trackId) return t;
					const updated = updater(t);
					appendAudit({
						adminName: "Mahdi Al Hasan",
						action: "Updated Curriculum Structure",
						category: "content",
						resource: t.name,
						summary: auditSummary,
						details: { trackId },
					});
					return { ...updated, updatedAt: nowDhakaIso() };
				}),
			);
		},
		[appendAudit],
	);

	const validateKnowledgePack = useCallback(
		(trackId: string) => {
			setTracks((prev) =>
				prev.map((t) => {
					if (t.id !== trackId) return t;
					const updatedSources = t.knowledgePack.sources.map((s) => ({
						...s,
						verificationStatus: "verified" as const,
						lastReviewedAt: ADMIN_REFERENCE_TODAY,
					}));
					appendAudit({
						adminName: "Mahdi Al Hasan",
						action: "Validated Knowledge Pack",
						category: "content",
						resource: `${t.name} ${t.knowledgePack.activeVersion}`,
						summary:
							"Schema, citation provenance, and scoring rubric weights validated cleanly.",
						details: {
							trackId,
							version: t.knowledgePack.activeVersion,
							indexedChunks: t.knowledgePack.indexedChunks,
						},
					});
					return {
						...t,
						knowledgePack: {
							...t.knowledgePack,
							validationStatus: "passed",
							lastValidatedAt: nowDhakaIso(),
							sources: updatedSources,
						},
					};
				}),
			);
		},
		[appendAudit],
	);

	const publishKnowledgePackVersion = useCallback(
		(trackId: string, summary: string) => {
			setTracks((prev) =>
				prev.map((t) => {
					if (t.id !== trackId) return t;
					const match = /^v(\d+)\.(\d+)/.exec(t.knowledgePack.activeVersion);
					const nextVersion = match
						? `v${match[1]}.${Number(match[2]) + 1}`
						: "v1.0";
					appendAudit({
						adminName: "Mahdi Al Hasan",
						action: "Published Knowledge Pack Version",
						category: "content",
						resource: `${t.name} ${nextVersion}`,
						summary,
						details: {
							trackId,
							previousVersion: t.knowledgePack.activeVersion,
							newVersion: nextVersion,
						},
					});
					return {
						...t,
						updatedAt: nowDhakaIso(),
						knowledgePack: {
							...t.knowledgePack,
							activeVersion: nextVersion,
							validationStatus: "passed",
							lastValidatedAt: nowDhakaIso(),
							versions: [
								{
									version: nextVersion,
									status: "active",
									publishedAt: ADMIN_REFERENCE_TODAY,
									publishedBy: "Mahdi Al Hasan",
									summary,
									validationStatus: "passed",
								},
								...t.knowledgePack.versions.map((v) => ({
									...v,
									status: "archived" as const,
								})),
							],
						},
					};
				}),
			);
		},
		[appendAudit],
	);

	const importKnowledgePackManifest = useCallback(
		(trackId: string, fileName: string, addedChunks: number) => {
			setTracks((prev) =>
				prev.map((t) => {
					if (t.id !== trackId) return t;
					appendAudit({
						adminName: "Mahdi Al Hasan",
						action: "Imported Knowledge Pack Bundle",
						category: "content",
						resource: `${t.name} (${fileName})`,
						summary: `Imported ${addedChunks} validated RAG chunks from ${fileName}.`,
						details: { trackId, fileName, addedChunks },
					});
					return {
						...t,
						knowledgePack: {
							...t.knowledgePack,
							indexedChunks: t.knowledgePack.indexedChunks + addedChunks,
							lastValidatedAt: nowDhakaIso(),
							sources: [
								{
									id: `src-${Date.now()}`,
									title: `Imported Bundle — ${fileName}`,
									publisher: "Pathvani Curated Pack",
									url: `https://docs.pathvani.internal/packs/${t.slug}`,
									sourceType: "curated",
									verificationStatus: "verified",
									lastReviewedAt: ADMIN_REFERENCE_TODAY,
								},
								...t.knowledgePack.sources,
							],
						},
					};
				}),
			);
		},
		[appendAudit],
	);

	const saveQuestion = useCallback(
		(question: QuestionBankItem, sendToReviews = false): QuestionBankItem => {
			const nextQuestion: QuestionBankItem = {
				...question,
				reviewStatus: sendToReviews ? "in_review" : question.reviewStatus,
				updatedAt: ADMIN_REFERENCE_TODAY,
			};

			setQuestions((prev) => {
				const exists = prev.some((q) => q.id === nextQuestion.id);
				if (exists) {
					return prev.map((q) => (q.id === nextQuestion.id ? nextQuestion : q));
				}
				return [nextQuestion, ...prev];
			});

			if (sendToReviews) {
				setReviews((prev) => [
					{
						id: `rev-${Date.now()}`,
						title: `AI-Generated Question Review — ${nextQuestion.conceptTitle}`,
						category: "ai_content",
						trackId: nextQuestion.trackId,
						submittedBy: "AI Content Pipeline",
						submittedByRole: "AI Pipeline",
						submittedAt: nowDhakaIso(),
						priority: "medium",
						status: "open",
						summary: `Question "${nextQuestion.prompt.slice(0, 110)}..." queued from Tracks & Content for technical accuracy review.`,
						evidenceItems: [
							{ label: "Question ID", value: nextQuestion.id },
							{ label: "Skill", value: nextQuestion.skillName },
							{
								label: "Difficulty & Type",
								value: `${nextQuestion.difficulty} · ${nextQuestion.questionType}`,
							},
						],
						relatedRecordLabel: `Question ${nextQuestion.id}`,
						relatedRecordId: nextQuestion.id,
						decisionHistory: [],
					},
					...prev,
				]);
			}

			appendAudit({
				adminName: "Mahdi Al Hasan",
				action: sendToReviews
					? "Sent AI Question to Reviews"
					: "Saved Question Bank Item",
				category: "content",
				resource: `${nextQuestion.id} (${nextQuestion.skillName})`,
				summary: sendToReviews
					? "Queued AI-assisted question into the unified Reviews inbox."
					: `Saved question in ${nextQuestion.reviewStatus} state.`,
				details: {
					questionId: nextQuestion.id,
					status: nextQuestion.reviewStatus,
				},
			});

			return nextQuestion;
		},
		[appendAudit],
	);

	const updateQuestionStatus = useCallback(
		(questionId: string, status: ContentReviewStatus) => {
			setQuestions((prev) =>
				prev.map((q) => {
					if (q.id !== questionId) return q;
					appendAudit({
						adminName: "Mahdi Al Hasan",
						action: "Changed Question Review Status",
						category: "content",
						resource: `${q.id} (${q.conceptTitle})`,
						summary: `Transitioned question from ${q.reviewStatus} to ${status}.`,
						details: { questionId, from: q.reviewStatus, to: status },
					});
					return {
						...q,
						reviewStatus: status,
						updatedAt: ADMIN_REFERENCE_TODAY,
					};
				}),
			);
		},
		[appendAudit],
	);

	// Review actions
	const moveReviewToInReview = useCallback(
		(reviewId: string, actorName = "Mahdi Al Hasan") => {
			setReviews((prev) =>
				prev.map((r) => {
					if (r.id !== reviewId) return r;
					appendAudit({
						adminName: actorName,
						action: "Started Review",
						category: "reviews",
						resource: r.title,
						summary: "Moved review request into In Review.",
						details: { reviewId, category: r.category },
					});
					return {
						...r,
						status: "in_review",
						decisionHistory: [
							...r.decisionHistory,
							{
								id: `dh-${Date.now()}`,
								actor: actorName,
								action: "Moved to In Review",
								remark: "Assigned for active investigation.",
								timestamp: nowDhakaIso(),
							},
						],
					};
				}),
			);
		},
		[appendAudit],
	);

	const resolveReview = useCallback(
		(
			reviewId: string,
			decision: "approved" | "rejected" | "resolved" | "correction_requested",
			remark: string,
			actorName = "Mahdi Al Hasan",
		) => {
			const target = reviews.find((r) => r.id === reviewId);
			if (!target) return;

			const actionLabel =
				decision === "approved"
					? "Approved"
					: decision === "rejected"
						? "Rejected"
						: decision === "correction_requested"
							? "Requested Correction"
							: "Resolved";

			setReviews((prev) =>
				prev.map((r) => {
					if (r.id !== reviewId) return r;
					return {
						...r,
						status: "resolved",
						resolution: decision,
						decisionHistory: [
							...r.decisionHistory,
							{
								id: `dh-${Date.now()}`,
								actor: actorName,
								action: actionLabel,
								remark: remark.trim() || "Decision recorded.",
								timestamp: nowDhakaIso(),
							},
						],
					};
				}),
			);

			// Cross-screen state synchronization!
			if (target.category === "ai_content" && decision === "approved") {
				setQuestions((prev) =>
					prev.map((q) =>
						q.id === target.relatedRecordId
							? {
									...q,
									reviewStatus: "approved",
									updatedAt: ADMIN_REFERENCE_TODAY,
								}
							: q,
					),
				);
			}
			if (target.category === "technical_issue" && decision === "approved") {
				setProInterviews((prev) =>
					prev.map((item) =>
						item.id === target.relatedRecordId
							? {
									...item,
									status: "redo_granted",
									redoEligible: false,
									notes: `Redo approved via Review ${target.id}`,
								}
							: item,
					),
				);
			}

			appendAudit({
				adminName: actorName,
				action: `Review ${actionLabel}`,
				category: "reviews",
				resource: target.title,
				summary:
					remark.trim() ||
					`${actionLabel} ${target.category} request (${target.relatedRecordLabel}).`,
				details: {
					reviewId,
					decision,
					relatedRecordId: target.relatedRecordId,
				},
			});
		},
		[appendAudit, reviews],
	);

	// Payment, Pass, Refund, Payout actions
	const verifyAndSettleTransaction = useCallback(
		(txId: string, note: string) => {
			const tx = transactions.find((t) => t.id === txId);
			if (!tx) return;

			// Find compatible open batch or auto-create overflow batch (preserving automatic batch assignment!)
			let assignedBatch = batches.find(
				(b) =>
					b.trackId === tx.trackId &&
					b.status === "open" &&
					b.memberCount < b.capacity,
			);
			let createdOverflowBatch: AdminBatchRecord | null = null;
			if (!assignedBatch) {
				const trackBatchesCount = batches.filter(
					(b) => b.trackId === tx.trackId,
				).length;
				createdOverflowBatch = {
					id: `bat-auto-${Date.now()}`,
					name: `${getTrackName(tx.trackId).split(" ")[0]} Batch #0${trackBatchesCount + 1}`,
					trackId: tx.trackId,
					capacity: 60,
					memberCount: 1,
					status: "open",
					autoOverflowEnabled: true,
					createdAt: ADMIN_REFERENCE_TODAY,
					avgPreMentorScore: 0,
					activePeerRoomsCount: 0,
					skillGapHeatmap: [],
					chapterCompletion: [],
					readinessDistribution: [],
				};
				assignedBatch = createdOverflowBatch;
			}

			const batchName = assignedBatch.name;
			const assignedBatchId = assignedBatch.id;

			setTransactions((prev) =>
				prev.map((item) =>
					item.id === txId
						? {
								...item,
								status: "settled",
								riskFlagReason: undefined,
								batchAssignedName: batchName,
							}
						: item,
				),
			);

			if (createdOverflowBatch) {
				setBatches((prev) => [createdOverflowBatch, ...prev]);
			} else {
				setBatches((prev) =>
					prev.map((b) => {
						if (b.id !== assignedBatchId) return b;
						const nextCount = b.memberCount + 1;
						return {
							...b,
							memberCount: nextCount,
							status: nextCount >= b.capacity ? "full" : "open",
						};
					}),
				);
			}

			setTracks((prev) =>
				prev.map((t) =>
					t.id === tx.trackId
						? { ...t, activeLearnersCount: t.activeLearnersCount + 1 }
						: t,
				),
			);

			const expiresAt = addMonthsToDate(
				ADMIN_REFERENCE_TODAY,
				passPricing.durationMonths,
			);
			setLearners((prev) =>
				prev.map((l) =>
					l.id === tx.learnerId
						? {
								...l,
								passStatus: "active_pass",
								batchId: assignedBatchId,
								passStartedAt: ADMIN_REFERENCE_TODAY,
								passExpiresAt: expiresAt,
								proInterviewsCap: passPricing.maxProInterviews,
							}
						: l,
				),
			);

			setPasses((prev) => [
				{
					id: `pass-${Date.now()}`,
					learnerId: tx.learnerId,
					learnerName: tx.learnerName,
					trackId: tx.trackId,
					batchName,
					activatedAt: ADMIN_REFERENCE_TODAY,
					expiresAt,
					proInterviewsUsed: 0,
					proInterviewsCap: passPricing.maxProInterviews,
					status: "active",
					extensionDaysGranted: 0,
				},
				...prev,
			]);

			appendAudit({
				adminName: "Mahdi Al Hasan",
				action: "Verified & Settled Payment",
				category: "payments",
				resource: `${tx.reference} (${tx.learnerName})`,
				summary: `Settled BDT ${tx.amountBdt.toLocaleString()}, activated 3-Month Pass, and auto-assigned to ${batchName}. ${note}`,
				details: {
					txId,
					amountBdt: tx.amountBdt,
					batchAssigned: batchName,
					expiresAt,
				},
			});
		},
		[
			appendAudit,
			batches,
			getTrackName,
			passPricing.durationMonths,
			passPricing.maxProInterviews,
			transactions,
		],
	);

	const reconcileTransaction = useCallback(
		(txId: string) => {
			const tx = transactions.find((t) => t.id === txId);
			if (!tx) return;
			appendAudit({
				adminName: "Mahdi Al Hasan",
				action: "Reconciled Gateway Record",
				category: "payments",
				resource: tx.reference,
				summary: `Matched SSLCommerz settlement ledger for ${tx.reference} (${tx.status}).`,
				details: { txId, gateway: tx.gateway, status: tx.status },
			});
		},
		[appendAudit, transactions],
	);

	const extendPass = useCallback(
		(passId: string, extraDays: number, reason: string) => {
			setPasses((prev) =>
				prev.map((p) => {
					if (p.id !== passId) return p;
					const nextExpiry = addDaysToDate(p.expiresAt, extraDays);
					setLearners((lrns) =>
						lrns.map((l) =>
							l.id === p.learnerId
								? {
										...l,
										passExpiresAt: nextExpiry,
										passStatus: "active_pass",
									}
								: l,
						),
					);
					appendAudit({
						adminName: "Mahdi Al Hasan",
						action: "Granted Service-Failure Pass Extension",
						category: "payments",
						resource: `${p.learnerName} (+${extraDays} days)`,
						summary: `Extended pass expiry from ${p.expiresAt} to ${nextExpiry}. Reason: ${reason}`,
						details: { passId, extraDays, nextExpiry, reason },
					});
					return {
						...p,
						expiresAt: nextExpiry,
						status: "active",
						extensionDaysGranted: p.extensionDaysGranted + extraDays,
						extensionReason: reason,
					};
				}),
			);
		},
		[appendAudit],
	);

	const decideRefund = useCallback(
		(
			refundId: string,
			decision: "approved" | "rejected" | "processed",
			note: string,
		) => {
			setRefunds((prev) =>
				prev.map((r) => {
					if (r.id !== refundId) return r;
					if (decision === "processed" || decision === "approved") {
						setTransactions((txs) =>
							txs.map((t) =>
								t.reference === r.paymentReference
									? { ...t, status: "refunded" }
									: t,
							),
						);
					}
					appendAudit({
						adminName: "Mahdi Al Hasan",
						action: `Refund ${decision.charAt(0).toUpperCase() + decision.slice(1)}`,
						category: "payments",
						resource: `${r.paymentReference} (${r.learnerName})`,
						summary: `Refund of BDT ${r.amountBdt.toLocaleString()} marked ${decision}. ${note}`,
						details: {
							refundId,
							decision,
							completedProInterviews: r.completedProInterviews,
						},
					});
					return { ...r, status: decision, reviewerNote: note };
				}),
			);
		},
		[appendAudit],
	);

	const updatePassPricing = useCallback(
		(nextPricing: PassPricingConfig) => {
			setPassPricing({
				...nextPricing,
				autoRenew: false,
				updatedAt: ADMIN_REFERENCE_TODAY,
			});
			appendAudit({
				adminName: "Mahdi Al Hasan",
				action: "Updated 3-Month Pass Pricing",
				category: "payments",
				resource: `${nextPricing.passName} · BDT ${nextPricing.priceBdt.toLocaleString()}`,
				summary: `Updated one-time pass price to BDT ${nextPricing.priceBdt.toLocaleString()} (${nextPricing.maxProInterviews} pro interviews cap).`,
				details: {
					priceBdt: nextPricing.priceBdt,
					maxProInterviews: nextPricing.maxProInterviews,
					autoRenew: false,
				},
			});
		},
		[appendAudit],
	);

	const updateMentorPayoutStatus = useCallback(
		(payoutId: string, status: PayoutSettlementStatus) => {
			setMentorPayouts((prev) =>
				prev.map((p) => {
					if (p.id !== payoutId) return p;
					appendAudit({
						adminName: "Mahdi Al Hasan",
						action:
							status === "paid"
								? "Released Mentor Payout"
								: status === "on_hold"
									? "Placed Mentor Payout On Hold"
									: "Approved Mentor Payout",
						category: "payments",
						resource: `${p.mentorName} · ${p.periodLabel}`,
						summary: `Payout of BDT ${p.payableAmountBdt.toLocaleString()} updated to ${status}.`,
						details: { payoutId, amountBdt: p.payableAmountBdt, status },
					});
					return {
						...p,
						status,
						settledAt: status === "paid" ? ADMIN_REFERENCE_TODAY : p.settledAt,
					};
				}),
			);
		},
		[appendAudit],
	);

	// Settings actions
	const publishScoringConfig = useCallback(
		(
			next: Omit<
				ScoringConfigVersion,
				"version" | "isActive" | "publishedAt" | "publishedBy"
			>,
			actorName = "Mahdi Al Hasan",
		) => {
			setScoringVersions((prev) => {
				const latest = prev[0]?.version ?? "v3.2";
				const match = /^v(\d+)\.(\d+)/.exec(latest);
				const nextVersion = match
					? `v${match[1]}.${Number(match[2]) + 1}`
					: "v3.3";
				const created: ScoringConfigVersion = {
					...next,
					version: nextVersion,
					isActive: true,
					publishedAt: nowDhakaIso(),
					publishedBy: actorName,
				};
				appendAudit({
					adminName: actorName,
					action: "Published Scoring Configuration",
					category: "settings",
					resource: `Scoring Config ${nextVersion}`,
					summary: `Weights ${next.practiceWeight}/${next.peerWeight}/${next.mentorWeight}, Pro unlock ${next.proInterviewUnlockThreshold}/60. Reason: ${next.changeReason}`,
					details: {
						version: nextVersion,
						practiceWeight: next.practiceWeight,
						peerWeight: next.peerWeight,
						mentorWeight: next.mentorWeight,
						proUnlock: next.proInterviewUnlockThreshold,
					},
				});
				return [created, ...prev.map((item) => ({ ...item, isActive: false }))];
			});
		},
		[appendAudit],
	);

	const savePreparationRules = useCallback(
		(
			next: Omit<PreparationRulesConfig, "version" | "updatedAt" | "updatedBy">,
			reason: string,
			actorName = "Mahdi Al Hasan",
		) => {
			setPreparationRules((prev) => {
				const match = /^v(\d+)\.(\d+)/.exec(prev.version);
				const nextVersion = match
					? `v${match[1]}.${Number(match[2]) + 1}`
					: "v2.1";
				appendAudit({
					adminName: actorName,
					action: "Updated Preparation Rules",
					category: "settings",
					resource: `Preparation Rules ${nextVersion}`,
					summary: `${reason || "Updated pause, interview, and freshness parameters."}`,
					details: {
						version: nextVersion,
						selfRestDaysPerWeek: next.selfRestDaysPerWeek,
						freshnessGraceDays: next.freshnessGraceDays,
						dailyXpCap: next.dailyXpCap,
					},
				});
				return {
					...next,
					version: nextVersion,
					updatedAt: nowDhakaIso(),
					updatedBy: actorName,
				};
			});
		},
		[appendAudit],
	);

	const savePermissionMatrix = useCallback(
		(next: RolePermissionMatrixRow[], actorName = "Mahdi Al Hasan") => {
			setPermissionMatrix(next);
			appendAudit({
				adminName: actorName,
				action: "Updated Role Permission Matrix",
				category: "settings",
				resource: "RBAC Policy Matrix",
				summary:
					"Saved updated platform admin sub-role access controls (scoring integrity locks preserved).",
				details: { capabilitiesCount: next.length },
			});
		},
		[appendAudit],
	);

	// Computed operational KPIs
	const pendingReviewCount = useMemo(
		() => reviews.filter((r) => r.status !== "resolved").length,
		[reviews],
	);
	const pendingPaymentsVerificationCount = useMemo(
		() => transactions.filter((t) => t.status === "under_review").length,
		[transactions],
	);
	const pendingDisputesCount = useMemo(
		() =>
			reviews.filter(
				(r) => r.status !== "resolved" && r.category === "interview_dispute",
			).length,
		[reviews],
	);
	const mentorsNeedingRecalibrationCount = useMemo(
		() =>
			mentors.filter((m) => m.calibrationStatus === "recalibration_required")
				.length,
		[mentors],
	);
	const todayInterviewsTotal = useMemo(() => {
		const peerToday = peerRooms.filter(
			(r) => r.period === "today" && r.status !== "cancelled",
		).length;
		const proToday = proInterviews.filter(
			(i) => i.period === "today" && i.status !== "cancelled",
		).length;
		return BASELINE_TODAY_INTERVIEW_OFFSET + peerToday + proToday;
	}, [peerRooms, proInterviews]);

	const value = useMemo<AdminStoreValue>(
		() => ({
			selectedTrackId,
			setSelectedTrackId,
			tracks,
			questions,
			batches,
			learners,
			mentors,
			admins,
			peerRooms,
			proInterviews,
			reviews,
			transactions,
			passes,
			refunds,
			mentorPayouts,
			passPricing,
			scoringVersions,
			preparationRules,
			permissionMatrix,
			auditLogs,
			dailyActivations,
			pendingReviewCount,
			pendingPaymentsVerificationCount,
			pendingDisputesCount,
			mentorsNeedingRecalibrationCount,
			todayInterviewsTotal,
			getTrackName,
			getBatchName,
			toggleLearnerAccountStatus,
			reassignLearnerBatch,
			addMentor,
			updateMentorScreening,
			sendMentorInvite,
			calibrateMentor,
			toggleMentorAccountStatus,
			inviteAdmin,
			updateAdminRole,
			toggleAdminAccessStatus,
			createBatch,
			updateBatchCapacity,
			toggleBatchStatus,
			scheduleBulkPeerRooms,
			reschedulePeerRoom,
			cancelPeerRoom,
			markProInterviewNoShow,
			grantProInterviewRedo,
			createCareerTrack,
			updateTrackStatus,
			updateTrackCurriculum,
			validateKnowledgePack,
			publishKnowledgePackVersion,
			importKnowledgePackManifest,
			saveQuestion,
			updateQuestionStatus,
			moveReviewToInReview,
			resolveReview,
			verifyAndSettleTransaction,
			reconcileTransaction,
			extendPass,
			decideRefund,
			updatePassPricing,
			updateMentorPayoutStatus,
			publishScoringConfig,
			savePreparationRules,
			savePermissionMatrix,
		}),
		[
			selectedTrackId,
			tracks,
			questions,
			batches,
			learners,
			mentors,
			admins,
			peerRooms,
			proInterviews,
			reviews,
			transactions,
			passes,
			refunds,
			mentorPayouts,
			passPricing,
			scoringVersions,
			preparationRules,
			permissionMatrix,
			auditLogs,
			dailyActivations,
			pendingReviewCount,
			pendingPaymentsVerificationCount,
			pendingDisputesCount,
			mentorsNeedingRecalibrationCount,
			todayInterviewsTotal,
			getTrackName,
			getBatchName,
			toggleLearnerAccountStatus,
			reassignLearnerBatch,
			addMentor,
			updateMentorScreening,
			sendMentorInvite,
			calibrateMentor,
			toggleMentorAccountStatus,
			inviteAdmin,
			updateAdminRole,
			toggleAdminAccessStatus,
			createBatch,
			updateBatchCapacity,
			toggleBatchStatus,
			scheduleBulkPeerRooms,
			reschedulePeerRoom,
			cancelPeerRoom,
			markProInterviewNoShow,
			grantProInterviewRedo,
			createCareerTrack,
			updateTrackStatus,
			updateTrackCurriculum,
			validateKnowledgePack,
			publishKnowledgePackVersion,
			importKnowledgePackManifest,
			saveQuestion,
			updateQuestionStatus,
			moveReviewToInReview,
			resolveReview,
			verifyAndSettleTransaction,
			reconcileTransaction,
			extendPass,
			decideRefund,
			updatePassPricing,
			updateMentorPayoutStatus,
			publishScoringConfig,
			savePreparationRules,
			savePermissionMatrix,
		],
	);

	return (
		<AdminStoreContext.Provider value={value}>
			{children}
		</AdminStoreContext.Provider>
	);
}

export function useAdminStore(): AdminStoreValue {
	const ctx = useContext(AdminStoreContext);
	if (!ctx) {
		throw new Error("useAdminStore must be used within AdminStoreProvider");
	}
	return ctx;
}
