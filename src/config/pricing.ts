import type {
	BackendPassPlanDisclosure,
	PricingCatalog,
	PricingComparisonGroup,
	PricingPlan,
	PricingPolicy,
} from "@/api/contracts/pricing";
import type { FaqItem } from "@/types/content";

const PRICING_COMPARISON_GROUPS: PricingComparisonGroup[] = [
	{
		id: "getting-started",
		title: "Getting started",
		rows: [
			{
				id: "initial-skill-test",
				feature: "Initial Skill Test",
				free: { status: "text", label: "1 test" },
				paid: { status: "text", label: "1 test" },
			},
			{
				id: "skill-gap-report",
				feature: "Skill-Gap Report",
				free: { status: "included" },
				paid: { status: "included" },
			},
			{
				id: "initial-skill-map",
				feature: "Initial Skill Map",
				free: { status: "included" },
				paid: { status: "included" },
			},
		],
	},
	{
		id: "guided-practice",
		title: "Guided practice",
		rows: [
			{
				id: "weekly-sprints",
				feature: "Weekly Sprints",
				free: { status: "not_included" },
				paid: { status: "included" },
			},
			{
				id: "career-quest",
				feature: "Career Quest",
				free: { status: "not_included" },
				paid: { status: "included" },
			},
			{
				id: "targeted-reviews",
				feature: "Targeted Reviews",
				free: { status: "not_included" },
				paid: { status: "included" },
			},
			{
				id: "ai-coach-cv-studio",
				feature: "AI Coach & CV Studio",
				free: { status: "not_included" },
				paid: { status: "upcoming" },
			},
		],
	},
	{
		id: "interviews-credentials",
		title: "Interviews & credentials",
		rows: [
			{
				id: "peer-mock-interviews",
				feature: "Peer Mock Interviews",
				free: { status: "not_included" },
				paid: { status: "upcoming" },
			},
			{
				id: "pro-mock-interviews",
				feature: "Professional Mock Interviews",
				free: { status: "not_included" },
				paid: { status: "upcoming_eligibility" },
			},
			{
				id: "readiness-passport",
				feature: "Readiness Passport",
				free: { status: "not_included" },
				paid: { status: "upcoming_eligibility" },
			},
			{
				id: "verified-jobs",
				feature: "Verified Jobs",
				free: { status: "not_included" },
				paid: { status: "upcoming_eligibility" },
			},
		],
	},
];

const PRICING_COMPARISON_FOOTNOTE =
	"Eligibility and assessment requirements apply.";

const DEFAULT_PAID_FEATURES = [
	"Personalized weekly Sprint",
	"Career Quest & practice",
	"Chapter Checkpoints",
	"Progress tracking",
];

function buildPaidFeatures(
	plan: BackendPassPlanDisclosure,
): { text: string; note?: string }[] {
	const benefitLabels =
		Array.isArray(plan.benefits) && plan.benefits.length > 0
			? plan.benefits.map((benefit) => benefit.label)
			: DEFAULT_PAID_FEATURES;

	return [
		{ text: "Everything in Skill Check" },
		...benefitLabels.map((label) => ({ text: label })),
	];
}

function buildPricingPolicies(
	plan: BackendPassPlanDisclosure,
): PricingPolicy[] {
	return [
		{
			id: "one-time-payment",
			icon: "one-time-payment",
			title: "One-time payment",
			description: `No automatic renewal. Pay once for ${plan.durationMonths} months (${plan.durationDays} days) of access.`,
		},
		{
			id: "pass-activation",
			icon: "pass-activation",
			title: "Pass activation",
			description: `Starts only after ${plan.paymentGateway} payment verification succeeds.`,
		},
		{
			id: "interview-eligibility",
			icon: "interview-eligibility",
			title: "Interview eligibility",
			description: `Progress unlocks up to ${plan.maxProInterviewsTotal} expert interviews (${plan.maxProInterviewsPerWeek}/week, ${plan.interviewDurationMinutes} min each).`,
		},
		{
			id: "refunds-extensions",
			icon: "refunds-extensions",
			title: "Refunds & extensions",
			description: `Eligible before ${plan.refundCutoffCompletedProInterviews} completed pro interviews. Pauses do not extend expiry.`,
		},
		{
			id: "verified-credentials",
			icon: "verified-credentials",
			title: "Verified credentials",
			description:
				"Readiness Passport and Verified Jobs are earned through assessment.",
		},
		{
			id: "no-employment-guarantee",
			icon: "no-employment-guarantee",
			title: "No employment guarantee",
			description:
				"Hiring decisions rest with employers. Employment is not guaranteed.",
		},
	];
}

function buildPricingFaqs(plan: BackendPassPlanDisclosure): FaqItem[] {
	const durationLabel = `${plan.durationMonths} ${plan.durationMonths === 1 ? "month" : "months"} (${plan.durationDays} days)`;
	return [
		{
			id: "start-free",
			question: "Can I start for free?",
			answer:
				"Yes. Every learner starts with the free Skill Check—choose a Career Track, upload your CV, take one Skill Test, and receive your AI Skill-Gap Report and initial read-only Skill Map with no payment required.",
		},
		{
			id: "pass-start",
			question: "When does my pass start?",
			answer: `Your ${plan.planName} (${durationLabel}) starts only after ${plan.paymentGateway} payment verification succeeds. Once verified, you are automatically placed in an open Batch for your Career Track and unlock weekly Sprints and Career Quest.`,
		},
		{
			id: "interview-eligibility",
			question: "How do I qualify for interviews?",
			answer: `Professional Mock Interviews are earned through progress, never purchased. Reaching the required Pre-Mentor Score threshold and completing required Chapter Checkpoints unlocks eligibility for up to ${plan.maxProInterviewsPerWeek} qualifying ${plan.interviewDurationMinutes}-minute interview per eligible week, up to ${plan.maxProInterviewsTotal} per pass. Verified Jobs and Readiness Passports also require independent professional assessment.`,
		},
		{
			id: "pause-preparation",
			question: "Can I pause my preparation?",
			answer: `Yes. During an active pass, you can schedule self-declared rest days, exam pauses, or holiday pauses within configured pass limits, or request an extended pause for admin review. Pauses protect Consistency and Skill Freshness but never extend your ${plan.planName} expiry date.`,
		},
		{
			id: "after-expiry",
			question: `What happens after ${plan.durationMonths} months?`,
			answer: `Your ${plan.planName} ends automatically with no renewal charges. Your Skill-Gap Report, completed history, score ledger, achievements, valid Readiness Passports, and any earned Verified Jobs access remain preserved, and score freshness decay is suspended. Buying another pass is optional.`,
		},
		{
			id: "refund-policy",
			question: "Can I request a refund?",
			answer:
				plan.refundPolicyDisclosure ||
				`Standard refund requests are eligible before completing ${plan.refundCutoffCompletedProInterviews} Professional Mock Interviews under your active pass.`,
		},
	];
}

/**
 * Maps live backend `GET /api/v1/payments/plans` pricing & policy disclosure into
 * the public pricing catalog rendered on `/` and `/pricing`.
 */
export function buildPricingCatalogFromPassPlan(
	passPlan: BackendPassPlanDisclosure,
): PricingCatalog {
	const priceBdt = Math.round(passPlan.pricePoisha / 100);
	const plans: PricingPlan[] = [
		{
			id: "free",
			name: "Skill Check",
			label: "Free",
			description: "Find your strengths and skill gaps.",
			price: 0,
			currency: passPlan.currency,
			billingNote: "One free assessment",
			isIllustrative: false,
			featured: false,
			ctaLabel: "Start Free Skill Test",
			features: [
				{ text: "Choose a Career Track" },
				{ text: "Upload your CV" },
				{ text: "Take one Skill Test" },
				{ text: "Get a Skill-Gap Report" },
				{ text: "View your initial Skill Map" },
			],
		},
		{
			id: "three-month-pass",
			name: passPlan.planName,
			label: "Paid",
			description: "Build your skills with guided practice.",
			price: priceBdt,
			currency: passPlan.currency,
			durationMonths: passPlan.durationMonths,
			durationDays: passPlan.durationDays,
			billingNote: `One-time payment · ${passPlan.durationMonths} ${passPlan.durationMonths === 1 ? "month" : "months"}`,
			isIllustrative: passPlan.isIllustrative,
			featured: true,
			ctaLabel: `Choose ${passPlan.planName}`,
			features: buildPaidFeatures(passPlan),
		},
	];

	return {
		plans,
		comparisonGroups: PRICING_COMPARISON_GROUPS,
		comparisonFootnote: PRICING_COMPARISON_FOOTNOTE,
		policies: buildPricingPolicies(passPlan),
		faqs: buildPricingFaqs(passPlan),
		passPlan,
	};
}
