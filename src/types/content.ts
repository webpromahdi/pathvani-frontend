export interface FaqItem {
	id: string;
	question: string;
	answer: string;
}

export interface JourneyStage {
	id: string;
	title: string;
	description: string;
	icon: "scan-search" | "dumbbell" | "badge-check" | "file-check" | "briefcase";
}

export interface NavItem {
	label: string;
	href: string;
}
