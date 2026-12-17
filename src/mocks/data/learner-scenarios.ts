import type { LearnerScenario } from "@/api/contracts/learner/learner";
import { subscriptionPlanConfig } from "@/mocks/config/policy-defaults";

/** Seeded journey state for demo learner accounts. Each account keeps its own isolated record. */
export const seededLearnerScenarios: Record<
	string,
	{ scenario: LearnerScenario; careerTrackSlug: string }
> = {
	usr_learner: { scenario: "new", careerTrackSlug: "frontend-developer" },
	usr_learner_onboarding: {
		scenario: "onboarding",
		careerTrackSlug: "backend-developer",
	},
	usr_learner_assessing: {
		scenario: "assessing",
		careerTrackSlug: "backend-developer",
	},
	usr_learner_diagnosed: {
		scenario: "diagnosed_free",
		careerTrackSlug: "frontend-developer",
	},
	usr_learner_paid: { scenario: "paid", careerTrackSlug: "frontend-developer" },
};

export const scenarioDescriptions: Record<
	LearnerScenario,
	{
		label: string;
		description: string;
		group: "foundation" | "phase3" | "phase4";
	}
> = {
	new: {
		label: "Newly registered",
		description: "No Career Track selected yet.",
		group: "foundation",
	},
	onboarding: {
		label: "Onboarding in progress",
		description: "Career Track selected; profile partly filled.",
		group: "foundation",
	},
	assessing: {
		label: "Assessment in progress",
		description: "Onboarding complete; Skill Test draft saved.",
		group: "foundation",
	},
	diagnosed_free: {
		label: "Diagnosed · Free plan",
		description:
			"Skill Test submitted; Skill-Gap Report ready for 3-Month Pass checkout.",
		group: "phase3",
	},
	payment_pending: {
		label: "Payment pending",
		description:
			"Diagnosed learner with an unverified pending 3-Month Pass transaction (pass not yet active).",
		group: "phase3",
	},
	payment_failed: {
		label: "Payment failed",
		description:
			"Diagnosed learner with a failed checkout attempt in payment history (free access retained).",
		group: "phase3",
	},
	payment_cancelled: {
		label: "Payment cancelled",
		description:
			"Diagnosed learner who cancelled a sandbox checkout (free access retained).",
		group: "phase3",
	},
	paid_new: {
		label: "Newly activated 3-Month Pass",
		description:
			"Verified payment and automatic Batch assignment complete; no Sprint or missions completed yet.",
		group: "phase3",
	},
	paid: {
		label: "Active 3-Month Pass · Sprint & Quest progress",
		description:
			"Active pass with Batch membership, Week 1–2 Sprint history, completed missions, Skill Map, ledger entries, and active streak.",
		group: "phase3",
	},
	paid_pauses: {
		label: "Active pass · Approved & pending pauses",
		description:
			"Active pass with self-declared rest/exam pauses plus both approved and pending extended pause requests.",
		group: "phase3",
	},
	paid_expired: {
		label: "Expired 3-Month Pass · History preserved",
		description:
			"Pass expired; new paid activities disabled while historical Sprints, reports, scores, ledger, and achievements remain readable.",
		group: "phase3",
	},
	quest_in_progress: {
		label: "Mission in progress (Discover stage)",
		description:
			"Active learner mid-way through a Quest Mission at the Discover stage ready to continue into the challenge.",
		group: "phase4",
	},
	quest_draft: {
		label: "Saved mission draft (Challenge answers preserved)",
		description:
			"Active learner with partially answered challenge responses saved to return and submit without losing work.",
		group: "phase4",
	},
	quest_assisted: {
		label: "Assisted mission attempt (excluded from Mastery)",
		description:
			"Learner completed a mission using Hint and Worked Example; feedback saved while excluded from Mastery until an independent retry.",
		group: "phase4",
	},
	quest_independent: {
		label: "Eligible independent attempt recorded",
		description:
			"Learner completed an independent mission with full Mastery evidence, Score Ledger row, XP award, and Skill Map update.",
		group: "phase4",
	},
	quest_retry: {
		label: "Incorrect response & equivalent retry ready",
		description:
			"Learner scored below pass on attempt 1 with prior progress intact and an equivalent independent retry available.",
		group: "phase4",
	},
	checkpoint_failed: {
		label: "Failed Chapter Checkpoint (progress preserved)",
		description:
			"Learner missed a Chapter Checkpoint without losing completed missions, XP, or achievements; concept review and retry queued.",
		group: "phase4",
	},
	checkpoint_passed: {
		label: "Passed Chapter Checkpoint (chapter unlocked)",
		description:
			"Learner passed a required Chapter Checkpoint independently, updating Skill Map, achievements, and unlocking dependent chapters.",
		group: "phase4",
	},
	daily_quest_done: {
		label: "Today's Daily Quest completed",
		description:
			"Learner finished today's Batch Daily Quest (Asia/Dhaka) with answer-free shareable summary and duplicate-XP protection active.",
		group: "phase4",
	},
	review_due: {
		label: "Targeted Review Queue due today",
		description:
			"Weak concepts from Skill Test and mission attempts are due today in the spaced-repetition Targeted Review Queue.",
		group: "phase4",
	},
	mock_eligible: {
		label: "Professional Mock Interview eligibility satisfied",
		description:
			"Pre-Mentor Score >= 51/60, all required Chapter Checkpoints passed, and active 3-Month Pass (interview module shown as upcoming).",
		group: "phase4",
	},
	readiness_finalized: {
		label: "Finalized Readiness Score (45/15/40 with Mentor evidence)",
		description:
			"Preview of full 45/15/40 scoring config with 3 qualifying Mentor Scorecards, finalized Readiness Score out of 100, and scorecard correction chain.",
		group: "phase4",
	},
};

export const PASS_DURATION_DAYS = subscriptionPlanConfig.durationDays;
