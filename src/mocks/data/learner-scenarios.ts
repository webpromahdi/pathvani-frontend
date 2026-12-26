import type { LearnerScenario } from "@/api/contracts/learner/learner";

export type DeferredPhase4Scenario = Extract<
	LearnerScenario,
	| "paid_new"
	| "quest_in_progress"
	| "quest_draft"
	| "quest_assisted"
	| "quest_independent"
	| "quest_retry"
	| "checkpoint_failed"
	| "checkpoint_passed"
	| "daily_quest_done"
	| "sprint_all_done_today"
	| "review_due"
	| "mock_eligible"
	| "readiness_finalized"
>;

/**
 * Scenario catalog exclusively for deferred Phase 04 (Career Quest & Scoring) mock screens.
 * Integrated modules (Onboarding, Diagnostics, Subscription/Payments, Batches, Sprint)
 * are driven exclusively by live backend APIs and have no dev-scenario mocks.
 */
export const deferredScenarioDescriptions: Record<
	DeferredPhase4Scenario,
	{
		label: string;
		description: string;
	}
> = {
	paid_new: {
		label: "First-time Career Quest learner (Level 1, 0 XP, empty reviews)",
		description:
			"Newly activated 3-Month Pass learner starting their first mission with 0 XP, 0-day streak, starter daily practice, and an empty review queue.",
	},
	quest_in_progress: {
		label: "Mission in progress (Discover stage)",
		description:
			"Active learner mid-way through a Quest Mission at the Discover stage ready to continue into the challenge.",
	},
	quest_draft: {
		label: "Saved mission draft (Challenge answers preserved)",
		description:
			"Active learner with partially answered challenge responses saved to return and submit without losing work.",
	},
	quest_assisted: {
		label: "Assisted mission attempt (excluded from Mastery)",
		description:
			"Learner completed a mission using Hint and Worked Example; feedback saved while excluded from Mastery until an independent retry.",
	},
	quest_independent: {
		label: "Eligible independent attempt recorded",
		description:
			"Learner completed an independent mission with full Mastery evidence, Score Ledger row, XP award, and Skill Map update.",
	},
	quest_retry: {
		label: "Incorrect response & equivalent retry ready",
		description:
			"Learner scored below pass on attempt 1 with prior progress intact and an equivalent independent retry available.",
	},
	checkpoint_failed: {
		label: "Failed Chapter Checkpoint (progress preserved)",
		description:
			"Learner missed a Chapter Checkpoint without losing completed missions, XP, or achievements; concept review and retry queued.",
	},
	checkpoint_passed: {
		label: "Passed Chapter Checkpoint (chapter unlocked)",
		description:
			"Learner passed a required Chapter Checkpoint independently, updating Skill Map, achievements, and unlocking dependent chapters.",
	},
	daily_quest_done: {
		label: "Today's Daily Quest completed",
		description:
			"Learner finished today's Batch Daily Quest (Asia/Dhaka) with answer-free shareable summary and duplicate-XP protection active.",
	},
	sprint_all_done_today: {
		label: "Completed daily practice, Daily Quest & empty review queue",
		description:
			"Learner finished all of today's scheduled practice missions and Daily Quest with zero pending concept reviews.",
	},
	review_due: {
		label: "Targeted Review Queue due today",
		description:
			"Weak concepts from Skill Test and mission attempts are due today in the spaced-repetition Targeted Review Queue.",
	},
	mock_eligible: {
		label: "Professional Mock Interview eligibility satisfied",
		description:
			"Pre-Mentor Score >= 51/60, all required Chapter Checkpoints passed, and active 3-Month Pass (interview module shown as upcoming).",
	},
	readiness_finalized: {
		label: "Finalized Readiness Score (45/15/40 with Mentor evidence)",
		description:
			"Preview of full 45/15/40 scoring config with 3 qualifying Mentor Scorecards, finalized Readiness Score out of 100, and scorecard correction chain.",
	},
};

export const DEFERRED_MOCK_TRACKS = [
	{ slug: "machine-learning-engineer", title: "Machine Learning Engineer" },
	{ slug: "backend-developer", title: "Backend Developer" },
	{ slug: "frontend-developer", title: "Frontend Developer" },
] as const;
