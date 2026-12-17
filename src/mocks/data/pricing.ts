import type { PricingPlan, PricingPolicy } from "@/api/contracts/pricing";
import { subscriptionPlanConfig } from "@/mocks/config/policy-defaults";
import type { FaqItem } from "@/types/content";

export const pricingPlans: PricingPlan[] = [
	{
		id: "free",
		name: "Skill Check",
		label: "Free",
		description: "Discover where you stand and what to prepare first.",
		price: 0,
		currency: "BDT",
		billingNote: "Free forever",
		isIllustrative: false,
		featured: false,
		ctaLabel: "Start Free Skill Test",
		features: [
			{ text: "Account registration" },
			{ text: "Career Track selection" },
			{ text: "CV upload" },
			{ text: "One Skill Test" },
			{ text: "One AI-generated Skill-Gap Report" },
			{ text: "Initial Skill Map and preparation overview" },
		],
	},
	{
		id: "three-month-pass",
		name: subscriptionPlanConfig.planName,
		label: "Paid",
		description:
			"Structured preparation, practice interviews and professional verification.",
		price: subscriptionPlanConfig.priceBdt,
		currency: subscriptionPlanConfig.currency,
		billingNote: "One-time payment · No automatic renewal",
		isIllustrative: subscriptionPlanConfig.isIllustrative,
		featured: true,
		ctaLabel: "Choose 3-Month Pass",
		features: [
			{ text: "Personalized weekly Sprint plans" },
			{ text: "Career Quest and Chapter Checkpoints" },
			{ text: "Targeted reviews and Daily Quests" },
			{ text: "Peer-to-Peer Mock Interviews" },
			{ text: "AI Coach and CV Studio" },
			{ text: "Professional Mock Interviews", note: "Subject to eligibility" },
			{
				text: "Readiness Passport",
				note: "Subject to assessment and approval",
			},
		],
	},
];

export const pricingPolicies: PricingPolicy[] = [
	{
		title: "One-time payment",
		description:
			"The 3-Month Pass is paid once. It does not renew automatically.",
	},
	{
		title: "Interviews are earned",
		description: `Professional Mock Interviews unlock through eligibility: up to ${subscriptionPlanConfig.maxProInterviewsPerWeek} qualifying ${subscriptionPlanConfig.interviewDurationMinutes}-minute interview per eligible week, with a maximum of ${subscriptionPlanConfig.maxProInterviewsTotal} during the pass.`,
	},
	{
		title: "Verified Jobs cannot be purchased",
		description:
			"Access to Verified Jobs depends on professional assessment, never on payment.",
	},
	{
		title: "No employment guarantee",
		description:
			"Pathvani helps you prepare and prove your skills. Employment outcomes are not guaranteed.",
	},
];

export const pricingFaqs: FaqItem[] = [
	{
		id: "renewal",
		question: "Will I be charged again after three months?",
		answer:
			"No. The 3-Month Pass is a one-time payment with no automatic renewal.",
	},
	{
		id: "upgrade",
		question: "Do I need to start with the free plan?",
		answer:
			"Every learner begins with the free Skill Test. It creates your Skill-Gap Report and Skill Map, which the 3-Month Pass uses to personalize your weekly Sprints.",
	},
	{
		id: "interviews",
		question: "How many Professional Mock Interviews are included?",
		answer: `Professional Mock Interviews are earned, not bought. You can unlock up to ${subscriptionPlanConfig.maxProInterviewsPerWeek} qualifying ${subscriptionPlanConfig.interviewDurationMinutes}-minute interview per eligible week, to a maximum of ${subscriptionPlanConfig.maxProInterviewsTotal} during your pass.`,
	},
	{
		id: "jobs",
		question: "Can I pay for access to Verified Jobs?",
		answer:
			"No. Verified Jobs access is granted only through professional assessment and approval. It cannot be purchased.",
	},
	{
		id: "price",
		question: "Is the price shown final?",
		answer:
			"Not yet. Prices shown are illustrative and may change before launch.",
	},
];
