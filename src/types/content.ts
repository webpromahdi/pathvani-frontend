export interface FaqItem {
	id: string;
	question: string;
	answer: string;
}

export interface JourneyStage {
	id: string;
	title: string;
	description: string;
	icon: "search" | "layers" | "code" | "shield-check" | "briefcase";
}

export interface NavItem {
	label: string;
	href: string;
}

export type FeatureNavIcon =
	| "scan-search"
	| "calendar-range"
	| "network"
	| "shield-check";

export interface FeatureNavItem extends NavItem {
	description: string;
	icon: FeatureNavIcon;
}

export interface PrimaryNavItem extends NavItem {
	children?: FeatureNavItem[];
}
