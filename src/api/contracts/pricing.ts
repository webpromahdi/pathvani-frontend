import type { FaqItem } from "@/types/content";

export type PlanId = "free" | "three-month-pass";

export interface PricingPlan {
	id: PlanId;
	name: string;
	label: string;
	description: string;
	price: number;
	currency: "BDT";
	durationDays?: number;
	billingNote: string;
	/** True while the commercial price is unapproved. */
	isIllustrative: boolean;
	featured: boolean;
	features: { text: string; note?: string }[];
	ctaLabel: string;
}

export type ComparisonCellStatus =
	| "included"
	| "not_included"
	| "text"
	| "upcoming"
	| "upcoming_eligibility";

export interface PricingComparisonCell {
	status: ComparisonCellStatus;
	label?: string;
}

export interface PricingComparisonRow {
	id: string;
	feature: string;
	free: PricingComparisonCell;
	paid: PricingComparisonCell;
}

export interface PricingComparisonGroup {
	id: string;
	title: string;
	rows: PricingComparisonRow[];
}

export type PricingPolicyIcon =
	| "one-time-payment"
	| "pass-activation"
	| "interview-eligibility"
	| "refunds-extensions"
	| "verified-credentials"
	| "no-employment-guarantee";

export interface PricingPolicy {
	id: string;
	icon: PricingPolicyIcon;
	title: string;
	description: string;
}

export interface PricingCatalog {
	plans: PricingPlan[];
	comparisonGroups: PricingComparisonGroup[];
	comparisonFootnote: string;
	policies: PricingPolicy[];
	faqs: FaqItem[];
}
