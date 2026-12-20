import type { LearnerScenario } from "@/api/contracts/learner/learner";
import { subscriptionPlanConfig } from "@/mocks/config/policy-defaults";

export const scenarioDescriptions: Record<
	LearnerScenario,
	{
		label: string;
		description: string;
		group: "foundation" | "phase3" | "sprint" | "phase4";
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
		label: "Free learner with completed diagnosis",
		description:
			"Skill Test completed and analyzed; My Career Track shows results and the Unlock 3-Month Pass entry point.",
		group: "phase3",
	},
	subscription_checkout: {
		label: "Subscription checkout",
		description:
			"Free diagnosed learner ready on the SSLCommerz 3-Month Pass checkout view with unchecked Terms & Conditions.",
		group: "phase3",
	},
	payment_processing: {
		label: "Payment processing",
		description:
			"Diagnosed learner mid-handoff with an active SSLCommerz checkout session in processing state.",
		group: "phase3",
	},
	payment_pending: {
		label: "Payment pending",
		description:
			"Diagnosed learner with a persisted pending SSLCommerz transaction awaiting verification (paid access not active).",
		group: "phase3",
	},
	payment_pending_resolved: {
		label: "Pending payment resolved successfully",
		description:
			"Persisted pending SSLCommerz transaction configured to resolve as verified success when Check Payment Status is clicked.",
		group: "phase3",
	},
	payment_failed: {
		label: "Payment failed",
		description:
			"Diagnosed learner with a confirmed failed SSLCommerz attempt shown inline on checkout with Try Again.",
		group: "phase3",
	},
	payment_cancelled: {
		label: "Payment cancelled",
		description:
			"Diagnosed learner who cancelled on SSLCommerz; inline notice shown on checkout with free access retained.",
		group: "phase3",
	},
	payment_verified_success: {
		label: "Verified payment success",
		description:
			"Newly verified SSLCommerz payment with active 3-Month Pass, receipt details, and Set Up Your Sprint CTA.",
		group: "phase3",
	},
	paid_new: {
		label: "Active subscription · Sprint not yet set up",
		description:
			"Active 3-Month Pass with automatic Batch assignment and no Sprint generated yet (shows Set Up Your Sprint CTA).",
		group: "phase3",
	},
	paid: {
		label: "Active subscription",
		description:
			"Active 3-Month Pass with verified SSLCommerz receipt, Batch membership, Sprint progress, and Continue Preparation CTA.",
		group: "phase3",
	},
	paid_pauses: {
		label: "Active pass · Approved & pending pauses",
		description:
			"Active pass with self-declared rest/exam pauses plus both approved and pending extended pause requests.",
		group: "phase3",
	},
	paid_expired: {
		label: "Expired subscription",
		description:
			"Expired 3-Month Pass with 0 remaining days, preserved diagnostic/score/passport history, previous receipt, and Purchase Again.",
		group: "phase3",
	},
	sprint_generating: {
		label: "Sprint generation (in progress preview)",
		description:
			"Active pass displaying the 3-stage 'Building your weekly Sprint' transition state.",
		group: "sprint",
	},
	sprint_generation_failed: {
		label: "Sprint generation failure (retryable)",
		description:
			"Simulated generation failure preserving learner preferences and offering Try Again recovery.",
		group: "sprint",
	},
	sprint_active_demo: {
		label: "Active weekly Sprint (Reference fixture · 4/10 · 40%)",
		description:
			"Midweek Backend Developer reference demo (21–27 Dec 2026, Wed 23 Dec, 3h 45m, 4 of 10 completed, pause preview ready).",
		group: "sprint",
	},
	sprint_partial: {
		label: "Partially completed Sprint",
		description:
			"Active pass midweek with earlier tasks completed and today's activities partially finished.",
		group: "sprint",
	},
	sprint_rest_day: {
		label: "Rest day (scheduled recovery)",
		description:
			"Active weekly Sprint where today is a scheduled rest day while the full week remains browsable.",
		group: "sprint",
	},
	sprint_all_done_today: {
		label: "All daily tasks completed",
		description:
			"Every activity scheduled for today is completed, with upcoming days still planned later this week.",
		group: "sprint",
	},
	sprint_week_completed: {
		label: "Weekly Sprint completed (100%)",
		description:
			"All scheduled activities for the current Monday–Sunday week are completed.",
		group: "sprint",
	},
	sprint_next_week_updated: {
		label: "Updated next-week schedule",
		description:
			"Current week stays untouched while next week's updated schedule (4 days · 60 min Intensive) is persisted.",
		group: "sprint",
	},
	sprint_pause_pending: {
		label: "Pending pause approval",
		description:
			"Extended pause request (>7 days) awaiting admin approval; regular preparation and scoring stay active until approved.",
		group: "sprint",
	},
	sprint_pause_active_exam: {
		label: "Active examination pause",
		description:
			"Self-declared Examination pause active today; Consistency excluded, skill freshness protected, Resume Preparation ready.",
		group: "sprint",
	},
	sprint_pause_resumed: {
		label: "Resumed preparation (early resume)",
		description:
			"Learner resumed early from an examination pause today with remaining tasks restored within daily time limits.",
		group: "sprint",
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
