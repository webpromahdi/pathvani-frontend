import { ROUTES } from "@/config/routes";
import type {
	FaqItem,
	FeatureNavItem,
	JourneyStage,
	NavItem,
	PrimaryNavItem,
} from "@/types/content";

export const siteConfig = {
	name: "Pathvani",
	tagline: "Train with AI. Get verified by experts. Prove you're job-ready.",
	description:
		"AI-powered career preparation, professional skill assessment and verified opportunities for technology job seekers.",
	footerDescription:
		"AI-powered career preparation, real interview practice, and expert-verified skills for your next technology role.",
};

export const featureNavItems: FeatureNavItem[] = [
	{
		label: "Skill-Gap Report",
		description:
			"Take a free Skill Test to map your strengths and uncover exact gaps.",
		href: ROUTES.howItWorks,
		icon: "scan-search",
	},
	{
		label: "Weekly Sprint & Career Quest",
		description:
			"Follow structured 7-day sprints, hands-on missions, and daily quests.",
		href: ROUTES.features,
		icon: "calendar-range",
	},
	{
		label: "Skill Map & Readiness Score",
		description:
			"Track mastery across your Career Track and measure verified job readiness.",
		href: ROUTES.careerTracks,
		icon: "network",
	},
	{
		label: "Mock Interviews & Verification",
		description:
			"Practice with peers, earn expert interviews, and unlock your Readiness Passport.",
		href: ROUTES.pricing,
		icon: "shield-check",
	},
];

export const primaryNav: PrimaryNavItem[] = [
	{ label: "How It Works", href: ROUTES.howItWorks },
	{ label: "Career Tracks", href: ROUTES.careerTracks },
	{ label: "Features", href: ROUTES.features, children: featureNavItems },
	{ label: "Pricing", href: ROUTES.pricing },
	{ label: "FAQ", href: ROUTES.faqs },
];

export const footerNav: { title: string; items: NavItem[] }[] = [
	{
		title: "Platform",
		items: [
			{ label: "How It Works", href: ROUTES.howItWorks },
			{ label: "Career Tracks", href: ROUTES.careerTracks },
			{ label: "Features", href: ROUTES.features },
			{ label: "Pricing", href: ROUTES.pricing },
		],
	},
	{
		title: "Resources",
		items: [
			{ label: "Free Skill Test", href: ROUTES.register },
			{ label: "FAQ", href: ROUTES.faqs },
			{ label: "Help & Support", href: ROUTES.contact },
		],
	},
	{
		title: "Company",
		items: [
			{ label: "About Us", href: ROUTES.about },
			{ label: "Contact", href: ROUTES.contact },
		],
	},
	{
		title: "Legal",
		items: [
			{ label: "Terms of Service", href: ROUTES.terms },
			{ label: "Privacy Policy", href: ROUTES.privacy },
		],
	},
];

export const journeyStages: JourneyStage[] = [
	{
		id: "skill-check",
		title: "Skill Check",
		description: "Diagnose your skill gaps with a free assessment.",
		icon: "search",
	},
	{
		id: "train",
		title: "Train",
		description: "Build the right skills with personalized weekly Sprints.",
		icon: "layers",
	},
	{
		id: "practice",
		title: "Practice",
		description:
			"Strengthen your skills through Career Quest and peer mock interviews.",
		icon: "code",
	},
	{
		id: "verify",
		title: "Verify",
		description: "Get your skills assessed by industry professionals.",
		icon: "shield-check",
	},
	{
		id: "apply",
		title: "Apply",
		description:
			"Unlock verified job opportunities when you meet eligibility requirements.",
		icon: "briefcase",
	},
];

export const homeFaqs: FaqItem[] = [
	{
		id: "what",
		question: "What is Pathvani?",
		answer:
			"Pathvani is an AI-powered career preparation platform for technology roles. It combines personalized weekly Sprints, hands-on practice, peer and professional mock interviews, and expert skill assessment to help you prove you are job-ready.",
	},
	{
		id: "assessment",
		question: "How does the skill assessment work?",
		answer:
			"After choosing a Career Track and uploading your CV, you take one free Skill Test. Pathvani generates an AI Skill-Gap Report and initial read-only Skill Map showing your strengths and priority topics.",
	},
	{
		id: "pass",
		question: "What does the 3-Month Pass include?",
		answer:
			"The 3-Month Pass is a one-time, non-auto-renewing 90-day pass with personalized weekly Sprints, Career Quest missions and Checkpoints, Daily Quests, targeted reviews, and eligibility for up to 13 ten-minute Professional Mock Interviews (max 1 per eligible week).",
	},
	{
		id: "passport",
		question: "Do I get a certificate or proof of readiness?",
		answer:
			"Eligible learners who complete professional assessment and receive approval earn a Readiness Passport—a verified record of assessed skills that unlocks access to Verified Jobs. It cannot be purchased.",
	},
	{
		id: "guarantee",
		question: "Does Pathvani guarantee employment?",
		answer:
			"No. Pathvani helps you prepare, practice, and prove your skills through expert verification, but hiring decisions are made by employers and employment is not guaranteed.",
	},
];

export const whyPathvaniBenefits = [
	{
		title: "Personalized weekly plans",
		description: "A focused, structured plan based on your skill gaps.",
		icon: "calendar-range",
	},
	{
		title: "Real interview practice",
		description: "Practice with industry-style questions and mock interviews.",
		icon: "laptop",
	},
	{
		title: "Professional assessment",
		description: "Get expert feedback on your skills and readiness.",
		icon: "shield-check",
	},
] as const;
