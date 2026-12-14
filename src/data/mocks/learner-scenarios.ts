import { subscriptionPlanConfig } from "@/lib/learner-config";
import type { LearnerScenario } from "@/types/learner";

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
	{ label: string; description: string; group: "foundation" | "phase3" }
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
		description: "Onboarding complete; diagnostic draft saved.",
		group: "foundation",
	},
	diagnosed_free: {
		label: "Diagnosed · Free plan",
		description:
			"Diagnostic submitted; Skill-Gap Report ready for 3-Month Pass checkout.",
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
			"Verified payment and automatic Batch assignment complete; no Sprint generated yet.",
		group: "phase3",
	},
	paid: {
		label: "Active 3-Month Pass · Sprint history",
		description:
			"Active pass with Batch membership, Week 1 history, current Week 2 Sprint, active days, and streak.",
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
			"Pass expired; new paid activities disabled while historical Sprints, reports, and scores remain readable.",
		group: "phase3",
	},
};

export const PASS_DURATION_DAYS = subscriptionPlanConfig.durationDays;
