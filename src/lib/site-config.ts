import { ROUTES } from "@/lib/routes";
import type { NavItem } from "@/types/content";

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
