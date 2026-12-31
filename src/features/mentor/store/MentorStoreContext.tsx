"use client";

import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useState,
} from "react";
import {
	APPROVED_SCORING_GUIDES,
	INITIAL_AVAILABILITY_SLOTS,
	INITIAL_CORRECTIONS,
	INITIAL_DISPUTES,
	INITIAL_EARNINGS,
	INITIAL_INTERVIEWS,
	INITIAL_MENTOR_PROFILE,
	INITIAL_PAYOUT_DETAILS,
	INITIAL_PAYOUTS,
	INITIAL_SCORECARDS,
} from "../data/mentor-seed";
import {
	calculateCalibrationAgreement,
	canRemoveSlot,
	canSubmitQualifyingScorecard,
	findOverlappingSlot,
	MOCK_TODAY_DHAKA,
} from "../lib/schedule-utils";
import type {
	ApprovedScoringGuide,
	AvailabilitySlot,
	CalibrationStatus,
	InterviewEarningRecord,
	MentorInterview,
	MentorIssueCategory,
	MentorProfile,
	MentorScorecard,
	MentorScorecardDraft,
	MentorTrackId,
	PayoutDetails,
	PayoutRecord,
	ScorecardCorrectionRequest,
	ScorecardDispute,
	ScoringLevel,
} from "../types";

const DRAFT_STORAGE_KEY = "pathvani:mentor-scorecard-drafts:v1";

function readStoredDrafts(): Record<string, MentorScorecardDraft> {
	if (typeof window === "undefined") return {};
	try {
		const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
		if (!raw) return {};
		const parsed = JSON.parse(raw) as unknown;
		if (!parsed || typeof parsed !== "object") return {};
		return parsed as Record<string, MentorScorecardDraft>;
	} catch {
		return {};
	}
}

function writeStoredDrafts(drafts: Record<string, MentorScorecardDraft>) {
	if (typeof window === "undefined") return;
	try {
		window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(drafts));
	} catch {
		// Ignore quota/private-mode storage errors in prototype mode.
	}
}

export interface MentorStoreValue {
	todayDhaka: string;
	profile: MentorProfile;
	scoringGuides: Record<MentorTrackId, ApprovedScoringGuide>;
	slots: AvailabilitySlot[];
	interviews: MentorInterview[];
	scorecards: Record<string, MentorScorecard>;
	recoveredDraftIds: Record<string, boolean>;
	disputes: ScorecardDispute[];
	corrections: ScorecardCorrectionRequest[];
	earnings: InterviewEarningRecord[];
	payouts: PayoutRecord[];
	payoutDetails: PayoutDetails;

	// Sheet state shared across sidebar + focused views
	profileSheetOpen: boolean;
	setProfileSheetOpen: (open: boolean) => void;

	// Availability mutations
	addAvailabilitySlots: (
		items: Array<{
			date: string;
			startMinute: number;
			endMinute: number;
			trackId: MentorTrackId;
			trackName: string;
		}>,
	) => { addedCount: number; skippedCount: number };
	removeAvailabilitySlot: (slotId: string) => {
		removed: boolean;
		reason?: string;
	};

	// Interview Room mutations
	markInterviewInProgress: (interviewId: string) => void;
	completeInterview: (interviewId: string) => void;
	reportInterviewIssue: (params: {
		interviewId: string;
		category: MentorIssueCategory;
		note: string;
	}) => void;

	// Scorecard mutations
	saveScorecardDraft: (
		interviewId: string,
		draft: Omit<MentorScorecardDraft, "updatedAtIso">,
	) => void;
	submitScorecard: (
		interviewId: string,
		draft: Omit<MentorScorecardDraft, "updatedAtIso">,
	) => { ok: boolean; error?: string };

	// Disputes & Corrections mutations
	respondToDispute: (disputeId: string, response: string) => void;
	submitCorrectionRequest: (params: {
		interviewId: string;
		affectedSection: string;
		reason: string;
		proposedSummary: string;
	}) => void;

	// Profile & Calibration mutations
	setSimulatedCalibrationStatus: (status: CalibrationStatus) => void;
	submitSampleCalibration: (
		sampleId: string,
		ratings: Record<string, ScoringLevel>,
	) => { agreementPercent: number; passed: boolean };

	// Payout details mutation
	updatePayoutDetails: (next: Partial<PayoutDetails>) => void;
}

const MentorStoreContext = createContext<MentorStoreValue | null>(null);

export function MentorStoreProvider({ children }: { children: ReactNode }) {
	const [profile, setProfile] = useState<MentorProfile>(INITIAL_MENTOR_PROFILE);
	const [slots, setSlots] = useState<AvailabilitySlot[]>(
		INITIAL_AVAILABILITY_SLOTS,
	);
	const [interviews, setInterviews] =
		useState<MentorInterview[]>(INITIAL_INTERVIEWS);
	const [scorecards, setScorecards] =
		useState<Record<string, MentorScorecard>>(INITIAL_SCORECARDS);
	const [recoveredDraftIds, setRecoveredDraftIds] = useState<
		Record<string, boolean>
	>({});
	const [disputes, setDisputes] =
		useState<ScorecardDispute[]>(INITIAL_DISPUTES);
	const [corrections, setCorrections] =
		useState<ScorecardCorrectionRequest[]>(INITIAL_CORRECTIONS);
	const [earnings, setEarnings] =
		useState<InterviewEarningRecord[]>(INITIAL_EARNINGS);
	const [payouts] = useState<PayoutRecord[]>(INITIAL_PAYOUTS);
	const [payoutDetails, setPayoutDetails] = useState<PayoutDetails>(
		INITIAL_PAYOUT_DETAILS,
	);
	const [profileSheetOpen, setProfileSheetOpen] = useState(false);

	// Hydrate persisted draft edits on mount for seamless draft recovery.
	useEffect(() => {
		const persisted = readStoredDrafts();
		const keys = Object.keys(persisted);
		if (keys.length === 0) return;

		const recoveredFlags: Record<string, boolean> = {};
		setScorecards((prev) => {
			const next = { ...prev };
			for (const interviewId of keys) {
				const existing = next[interviewId];
				const draft = persisted[interviewId];
				if (!draft || existing?.status === "submitted") continue;
				next[interviewId] = {
					interviewId,
					status: "draft",
					ratings: draft.ratings,
					strength: draft.strength,
					improvement: draft.improvement,
					assessmentNote: draft.assessmentNote,
					mustHaveFlags: draft.mustHaveFlags,
					recommendedTopics: draft.recommendedTopics,
					aiDraftUsed: draft.aiDraftUsed,
					updatedAtIso: draft.updatedAtIso,
					countedTowardVerification: true,
				};
				recoveredFlags[interviewId] = true;
			}
			return next;
		});
		setRecoveredDraftIds(recoveredFlags);
	}, []);

	const addAvailabilitySlots = useCallback(
		(
			items: Array<{
				date: string;
				startMinute: number;
				endMinute: number;
				trackId: MentorTrackId;
				trackName: string;
			}>,
		) => {
			let addedCount = 0;
			let skippedCount = 0;
			setSlots((prev) => {
				const working = [...prev];
				for (const item of items) {
					const approved = profile.approvedTracks.some(
						(t) => t.id === item.trackId,
					);
					if (!approved) {
						skippedCount += 1;
						continue;
					}
					const overlap = findOverlappingSlot(
						working,
						item.date,
						item.startMinute,
						item.endMinute,
					);
					if (overlap) {
						skippedCount += 1;
						continue;
					}
					working.push({
						id: `slot-${item.date}-${item.startMinute}-${Date.now()}-${addedCount}`,
						date: item.date,
						startMinute: item.startMinute,
						endMinute: item.endMinute,
						trackId: item.trackId,
						trackName: item.trackName,
						status: "available",
					});
					addedCount += 1;
				}
				return working.sort((a, b) =>
					a.date !== b.date
						? a.date.localeCompare(b.date)
						: a.startMinute - b.startMinute,
				);
			});
			return { addedCount, skippedCount };
		},
		[profile.approvedTracks],
	);

	const removeAvailabilitySlot = useCallback(
		(slotId: string) => {
			const target = slots.find((s) => s.id === slotId);
			if (!target) {
				return { removed: false, reason: "Slot not found." };
			}
			if (!canRemoveSlot(target)) {
				return {
					removed: false,
					reason:
						target.status === "booked"
							? "Booked slots are protected and cannot be removed."
							: "Completed interview slots cannot be removed.",
				};
			}
			setSlots((prev) => prev.filter((s) => s.id !== slotId));
			return { removed: true };
		},
		[slots],
	);

	const markInterviewInProgress = useCallback((interviewId: string) => {
		setInterviews((prev) =>
			prev.map((item) =>
				item.id === interviewId && item.status === "upcoming"
					? { ...item, status: "in_progress" }
					: item,
			),
		);
	}, []);

	const completeInterview = useCallback(
		(interviewId: string) => {
			const nowIso = new Date().toISOString();
			let completedInterview: MentorInterview | null = null;

			setInterviews((prev) =>
				prev.map((item) => {
					if (item.id !== interviewId) return item;
					completedInterview = item;
					if (item.status === "completed") return item;
					return {
						...item,
						status: "awaiting_scorecard",
						completedAtIso: item.completedAtIso ?? nowIso,
					};
				}),
			);

			setSlots((prev) =>
				prev.map((slot) =>
					slot.interviewId === interviewId
						? { ...slot, status: "completed" }
						: slot,
				),
			);

			setScorecards((prev) => {
				if (prev[interviewId]) return prev;
				const emptyRatings: Record<string, ScoringLevel | null> = {};
				for (const c of completedInterview?.criteriaPrompts ?? []) {
					emptyRatings[c.criterionId] = null;
				}
				return {
					...prev,
					[interviewId]: {
						interviewId,
						status: "draft",
						ratings: emptyRatings,
						strength: "",
						improvement: "",
						assessmentNote: "",
						mustHaveFlags: [],
						recommendedTopics: [],
						aiDraftUsed: false,
						updatedAtIso: nowIso,
						countedTowardVerification: true,
					},
				};
			});

			setEarnings((prev) => {
				if (prev.some((e) => e.interviewId === interviewId)) return prev;
				const target =
					completedInterview ?? interviews.find((i) => i.id === interviewId);
				if (!target) return prev;
				const newRecord: InterviewEarningRecord = {
					id: `earn-live-${interviewId}`,
					interviewId: target.id,
					date: target.date,
					monthKey: target.date.slice(0, 7),
					startMinute: target.startMinute,
					trackId: target.trackId,
					trackName: target.trackName,
					candidateName: target.candidateName,
					amountBdt: payoutDetails.illustrativeRateBdt,
					status: "pending",
					scorecardSubmitted: false,
				};
				return [newRecord, ...prev];
			});
		},
		[interviews, payoutDetails.illustrativeRateBdt],
	);

	const reportInterviewIssue = useCallback(
		(params: {
			interviewId: string;
			category: MentorIssueCategory;
			note: string;
		}) => {
			const nowIso = new Date().toISOString();
			setInterviews((prev) =>
				prev.map((item) =>
					item.id === params.interviewId
						? {
								...item,
								issueReports: [
									...item.issueReports,
									{
										id: `issue-${Date.now()}`,
										category: params.category,
										note: params.note.trim(),
										reportedAtIso: nowIso,
										qualifiesForRedo:
											params.category === "technical_failure" ||
											params.category === "audio_video_disruption",
									},
								],
							}
						: item,
				),
			);
		},
		[],
	);

	const saveScorecardDraft = useCallback(
		(
			interviewId: string,
			draft: Omit<MentorScorecardDraft, "updatedAtIso">,
		) => {
			const nowIso = new Date().toISOString();
			const fullDraft: MentorScorecardDraft = {
				...draft,
				updatedAtIso: nowIso,
			};
			setScorecards((prev) => {
				if (prev[interviewId]?.status === "submitted") return prev;
				return {
					...prev,
					[interviewId]: {
						interviewId,
						status: "draft",
						...fullDraft,
						countedTowardVerification: true,
					},
				};
			});
			const persisted = readStoredDrafts();
			persisted[interviewId] = fullDraft;
			writeStoredDrafts(persisted);
		},
		[],
	);

	const submitScorecard = useCallback(
		(
			interviewId: string,
			draft: Omit<MentorScorecardDraft, "updatedAtIso">,
		) => {
			const gate = canSubmitQualifyingScorecard(profile);
			if (!gate.allowed) {
				return { ok: false, error: gate.reason };
			}
			const existing = scorecards[interviewId];
			if (existing?.status === "submitted") {
				return {
					ok: false,
					error:
						"Submitted scorecards are read-only and require a correction request to change.",
				};
			}

			const nowIso = new Date().toISOString();
			setScorecards((prev) => ({
				...prev,
				[interviewId]: {
					interviewId,
					status: "submitted",
					...draft,
					updatedAtIso: nowIso,
					submittedAtIso: nowIso,
					countedTowardVerification: true,
				},
			}));

			setInterviews((prev) =>
				prev.map((item) =>
					item.id === interviewId
						? {
								...item,
								status: "completed",
								completedAtIso: item.completedAtIso ?? nowIso,
							}
						: item,
				),
			);

			setSlots((prev) =>
				prev.map((slot) =>
					slot.interviewId === interviewId
						? { ...slot, status: "completed" }
						: slot,
				),
			);

			setEarnings((prev) => {
				const existingEarning = prev.find((e) => e.interviewId === interviewId);
				if (existingEarning) {
					return prev.map((e) =>
						e.interviewId === interviewId
							? { ...e, scorecardSubmitted: true }
							: e,
					);
				}
				const target = interviews.find((i) => i.id === interviewId);
				if (!target) return prev;
				return [
					{
						id: `earn-live-${interviewId}`,
						interviewId: target.id,
						date: target.date,
						monthKey: target.date.slice(0, 7),
						startMinute: target.startMinute,
						trackId: target.trackId,
						trackName: target.trackName,
						candidateName: target.candidateName,
						amountBdt: payoutDetails.illustrativeRateBdt,
						status: "pending",
						scorecardSubmitted: true,
					},
					...prev,
				];
			});

			const persisted = readStoredDrafts();
			delete persisted[interviewId];
			writeStoredDrafts(persisted);
			setRecoveredDraftIds((prev) => {
				const next = { ...prev };
				delete next[interviewId];
				return next;
			});

			return { ok: true };
		},
		[interviews, payoutDetails.illustrativeRateBdt, profile, scorecards],
	);

	const respondToDispute = useCallback(
		(disputeId: string, response: string) => {
			setDisputes((prev) =>
				prev.map((d) =>
					d.id === disputeId
						? {
								...d,
								mentorResponse: response.trim(),
								status: d.status === "open" ? "under_review" : d.status,
							}
						: d,
				),
			);
		},
		[],
	);

	const submitCorrectionRequest = useCallback(
		(params: {
			interviewId: string;
			affectedSection: string;
			reason: string;
			proposedSummary: string;
		}) => {
			const interview = interviews.find((i) => i.id === params.interviewId);
			if (!interview) return;
			const newRequest: ScorecardCorrectionRequest = {
				id: `corr-${Date.now()}`,
				interviewId: interview.id,
				candidateName: interview.candidateName,
				trackName: interview.trackName,
				requestedAtIso: new Date().toISOString(),
				affectedSection: params.affectedSection,
				reason: params.reason.trim(),
				proposedSummary: params.proposedSummary.trim(),
				status: "pending_review",
			};
			setCorrections((prev) => [newRequest, ...prev]);
		},
		[interviews],
	);

	const setSimulatedCalibrationStatus = useCallback(
		(status: CalibrationStatus) => {
			setProfile((prev) => ({
				...prev,
				calibrationStatus: status,
				calibrationAgreementPercent:
					status === "recalibration_required"
						? 78
						: status === "expiring_soon"
							? 88
							: 92,
			}));
		},
		[],
	);

	const submitSampleCalibration = useCallback(
		(sampleId: string, ratings: Record<string, ScoringLevel>) => {
			const sample = profile.sampleAssessments.find((s) => s.id === sampleId);
			if (!sample) return { agreementPercent: 0, passed: false };

			const agreementPercent = calculateCalibrationAgreement(sample, ratings);
			const passed = agreementPercent >= profile.calibrationThresholdPercent;
			const nowIso = new Date().toISOString();

			setProfile((prev) => {
				const updatedSamples = prev.sampleAssessments.map((item) =>
					item.id === sampleId
						? {
								...item,
								status: "completed" as const,
								submittedRatings: ratings,
								agreementPercent,
								completedAtIso: nowIso,
							}
						: item,
				);
				return {
					...prev,
					sampleAssessments: updatedSamples,
					calibrationAgreementPercent: agreementPercent,
					calibrationStatus: passed ? "calibrated" : "recalibration_required",
					lastCalibratedDate: MOCK_TODAY_DHAKA,
				};
			});

			return { agreementPercent, passed };
		},
		[profile.calibrationThresholdPercent, profile.sampleAssessments],
	);

	const updatePayoutDetails = useCallback((next: Partial<PayoutDetails>) => {
		setPayoutDetails((prev) => ({ ...prev, ...next }));
	}, []);

	const value = useMemo<MentorStoreValue>(
		() => ({
			todayDhaka: MOCK_TODAY_DHAKA,
			profile,
			scoringGuides: APPROVED_SCORING_GUIDES,
			slots,
			interviews,
			scorecards,
			recoveredDraftIds,
			disputes,
			corrections,
			earnings,
			payouts,
			payoutDetails,
			profileSheetOpen,
			setProfileSheetOpen,
			addAvailabilitySlots,
			removeAvailabilitySlot,
			markInterviewInProgress,
			completeInterview,
			reportInterviewIssue,
			saveScorecardDraft,
			submitScorecard,
			respondToDispute,
			submitCorrectionRequest,
			setSimulatedCalibrationStatus,
			submitSampleCalibration,
			updatePayoutDetails,
		}),
		[
			addAvailabilitySlots,
			completeInterview,
			corrections,
			disputes,
			earnings,
			interviews,
			markInterviewInProgress,
			payoutDetails,
			payouts,
			profile,
			profileSheetOpen,
			recoveredDraftIds,
			removeAvailabilitySlot,
			reportInterviewIssue,
			respondToDispute,
			saveScorecardDraft,
			scorecards,
			setSimulatedCalibrationStatus,
			slots,
			submitCorrectionRequest,
			submitSampleCalibration,
			submitScorecard,
			updatePayoutDetails,
		],
	);

	return (
		<MentorStoreContext.Provider value={value}>
			{children}
		</MentorStoreContext.Provider>
	);
}

export function useMentorStore(): MentorStoreValue {
	const ctx = useContext(MentorStoreContext);
	if (!ctx) {
		throw new Error("useMentorStore must be used inside MentorStoreProvider");
	}
	return ctx;
}
