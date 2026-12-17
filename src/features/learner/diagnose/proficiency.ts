import type { ProficiencyLevel } from "@/api/contracts/learner/diagnostic";

export const proficiencyMeta: Record<
	ProficiencyLevel,
	{ label: string; className: string; bar: string }
> = {
	not_assessed: {
		label: "Not assessed",
		className: "border-border text-muted-foreground",
		bar: "bg-border",
	},
	needs_improvement: {
		label: "Needs improvement",
		className: "border-highlight-strong/40 text-highlight-strong",
		bar: "bg-highlight",
	},
	developing: {
		label: "Developing",
		className: "border-warning/40 text-warning",
		bar: "bg-primary/45",
	},
	proficient: {
		label: "Proficient",
		className: "border-success/40 text-success",
		bar: "bg-primary",
	},
	mastered: {
		label: "Mastered",
		className: "border-primary text-primary",
		bar: "bg-primary",
	},
};
