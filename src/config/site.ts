import { ROUTES } from "@/config/routes";
import type { FaqItem, JourneyStage, NavItem } from "@/types/content";

export const siteConfig = {
	name: "Pathvani",
	tagline: "Train with AI. Get verified by experts. Prove you're job-ready.",
	description:
		"AI-powered career preparation, professional skill assessment and verified opportunities for technology job seekers.",
};

export const primaryNav: NavItem[] = [
	{ label: "How It Works", href: ROUTES.howItWorks },
	{ label: "Career Tracks", href: ROUTES.careerTracks },
	{ label: "Features", href: ROUTES.features },
	{ label: "Pricing", href: ROUTES.pricing },
];

export const footerNav: { title: string; items: NavItem[] }[] = [
	{
		title: "Product",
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
			{ label: "FAQs", href: ROUTES.faqs },
			{ label: "Help & Support", href: ROUTES.contact },
		],
	},
	{
		title: "Company",
		items: [
			{ label: "About Us", href: ROUTES.about },
			{ label: "Contact", href: ROUTES.contact },
			{ label: "Terms of Service", href: ROUTES.terms },
			{ label: "Privacy Policy", href: ROUTES.privacy },
		],
	},
];

export const journeyStages: JourneyStage[] = [
	{
		id: "diagnose",
		title: "Skill Check",
		description:
			"Take a free Skill Test to map your current skills against your chosen Career Track.",
		icon: "scan-search",
	},
	{
		id: "train",
		title: "Train",
		description:
			"Follow weekly Sprints and daily practice built around your personal skill gaps.",
		icon: "dumbbell",
	},
	{
		id: "verify",
		title: "Verify",
		description:
			"Practice with peers and earn professional mock interviews with industry experts.",
		icon: "badge-check",
	},
	{
		id: "prove",
		title: "Prove",
		description:
			"Earn a Readiness Passport that documents your professionally assessed skills.",
		icon: "file-check",
	},
	{
		id: "place",
		title: "Place",
		description:
			"Access verified employment opportunities once your readiness is approved.",
		icon: "briefcase",
	},
];

export const homeFaqs: FaqItem[] = [
	{
		id: "what",
		question: "What is Pathvani?",
		answer:
			"Pathvani is a career preparation platform for technology roles. It combines AI-powered practice, human mock interviews and professional skill assessment to help you become, and prove you are, job-ready.",
	},
	{
		id: "free",
		question: "Can I start for free?",
		answer:
			"Yes. Every learner can create an account, choose a Career Track, upload a CV and take one Skill Test for free, including an AI-generated Skill-Gap Report.",
	},
	{
		id: "pass",
		question: "What does the 3-Month Pass include?",
		answer:
			"Personalized weekly Sprints, Career Quests and Checkpoints, Daily Quests, peer mock interviews, the AI Coach and CV Studio, plus eligibility for Professional Mock Interviews and the Readiness Passport.",
	},
	{
		id: "interviews",
		question: "How do professional Mock Interviews unlock?",
		answer:
			"They are earned through consistent progress. Eligible learners can unlock up to one qualifying ten-minute professional interview per eligible week, with a maximum of 13 during the pass.",
	},
	{
		id: "passport",
		question: "What is the Readiness Passport?",
		answer:
			"A verified record of your professionally assessed skills. It is issued only after assessment and approval, and it is what unlocks access to Verified Jobs.",
	},
	{
		id: "guarantee",
		question: "Does Pathvani guarantee employment?",
		answer:
			"No. Pathvani helps you prepare, practice and prove your skills, but hiring decisions are made by employers and employment is not guaranteed.",
	},
];

export const whyPathvaniBenefits = [
	{
		title: "Personalized AI-powered preparation",
		description:
			"Practice plans adapt to the gaps your Skill Test reveals, week by week.",
		icon: "sparkles",
	},
	{
		title: "Real human interview practice",
		description:
			"Rehearse with peers, then earn time with professional interviewers.",
		icon: "users",
	},
	{
		title: "Professional skill verification",
		description:
			"Experts assess your readiness, so your skills carry real weight.",
		icon: "shield-check",
	},
] as const;
