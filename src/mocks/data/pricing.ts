import type {
	PricingComparisonGroup,
	PricingPlan,
	PricingPolicy,
} from "@/api/contracts/pricing";
import {
	pauseLimitsConfig,
	scoringConfig,
	subscriptionPlanConfig,
} from "@/mocks/config/policy-defaults";
import type { FaqItem } from "@/types/content";

export const pricingPlans: PricingPlan[] = [
	{
		id: "free",
		name: "Skill Check",
		label: "Free",
		description: "Find your strengths and skill gaps.",
		price: 0,
		currency: subscriptionPlanConfig.currency,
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
		name: subscriptionPlanConfig.planName,
		label: "Paid",
		description: "Build your skills with guided practice.",
		price: subscriptionPlanConfig.priceBdt,
		currency: subscriptionPlanConfig.currency,
		durationDays: subscriptionPlanConfig.durationDays,
		billingNote: `One payment · ${subscriptionPlanConfig.durationDays} days`,
		isIllustrative: subscriptionPlanConfig.isIllustrative,
		featured: true,
		ctaLabel: "Choose 3-Month Pass",
		features: [
			{ text: "Everything in Skill Check" },
			{ text: "Personalized weekly Sprints" },
			{ text: "Career Quest missions" },
			{ text: "Chapter Checkpoints" },
			{ text: "Progress tracking" },
		],
	},
];

export const pricingComparisonGroups: PricingComparisonGroup[] = [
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

export const pricingComparisonFootnote =
	"Eligibility and assessment requirements apply.";

export const pricingPolicies: PricingPolicy[] = [
	{
		id: "one-time-payment",
		icon: "one-time-payment",
		title: "One-time payment",
		description: `No automatic renewal. Pay once for ${subscriptionPlanConfig.durationDays} days of access.`,
	},
	{
		id: "pass-activation",
		icon: "pass-activation",
		title: "Pass activation",
		description: "Starts only after payment verification succeeds.",
	},
	{
		id: "interview-eligibility",
		icon: "interview-eligibility",
		title: "Interview eligibility",
		description: `Progress unlocks up to ${subscriptionPlanConfig.maxProInterviewsTotal} expert interviews (${subscriptionPlanConfig.maxProInterviewsPerWeek}/week).`,
	},
	{
		id: "refunds-extensions",
		icon: "refunds-extensions",
		title: "Refunds & extensions",
		description: `Eligible before ${subscriptionPlanConfig.refundCutoffCompletedProInterviews} completed pro interviews. Pauses do not extend expiry.`,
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

export const pricingFaqs: FaqItem[] = [
	{
		id: "start-free",
		question: "Can I start for free?",
		answer:
			"Yes. Every learner starts with the free Skill Check—choose a Career Track, upload your CV, take one Skill Test, and receive your AI Skill-Gap Report and initial read-only Skill Map with no payment required.",
	},
	{
		id: "pass-start",
		question: "When does my pass start?",
		answer: `Your ${subscriptionPlanConfig.durationDays}-day pass starts only after payment verification succeeds. Once verified, you are automatically placed in an open Batch for your Career Track and unlock weekly Sprints and Career Quest. Prices in ${subscriptionPlanConfig.currency} are illustrative and may change before launch.`,
	},
	{
		id: "interview-eligibility",
		question: "How do I qualify for interviews?",
		answer: `Professional Mock Interviews are earned through progress, never purchased. Reaching a Pre-Mentor Score of at least ${scoringConfig.mockInterviewMinPreMentorScore}/60 and completing required Chapter Checkpoints unlocks eligibility for up to ${subscriptionPlanConfig.maxProInterviewsPerWeek} qualifying ${subscriptionPlanConfig.interviewDurationMinutes}-minute interview per eligible week, up to ${subscriptionPlanConfig.maxProInterviewsTotal} per pass. Verified Jobs and Readiness Passports also require independent professional assessment.`,
	},
	{
		id: "pause-preparation",
		question: "Can I pause my preparation?",
		answer: `Yes. During an active pass, you can take up to ${pauseLimitsConfig.maxSelfDeclaredRestDaysPerWeek} self-declared rest days per week, plus up to ${pauseLimitsConfig.maxSelfDeclaredExamPauseDaysPerPass} exam days and ${pauseLimitsConfig.maxSelfDeclaredHolidayPauseDaysPerPass} holiday days per pass. Pauses longer than ${pauseLimitsConfig.requireAdminApprovalAboveDays} consecutive days require admin approval, and pauses never extend your ${subscriptionPlanConfig.durationDays}-day pass expiry.`,
	},
	{
		id: "after-expiry",
		question: `What happens after ${subscriptionPlanConfig.durationDays} days?`,
		answer:
			"Your 3-Month Pass ends automatically with no renewal charges. Your Skill-Gap Report, completed history, score ledger, achievements, valid Readiness Passports, and any earned Verified Jobs access remain preserved, and score freshness decay is suspended. Buying another pass is optional.",
	},
	{
		id: "refund-policy",
		question: "Can I request a refund?",
		answer: `Standard refund requests are eligible before completing ${subscriptionPlanConfig.refundCutoffCompletedProInterviews} Professional Mock Interviews under your active pass. Once ${subscriptionPlanConfig.refundCutoffCompletedProInterviews} or more pro interviews are completed, standard refunds no longer apply except for verified Pathvani service-delivery failures reviewed by Platform Admin.`,
	},
];
