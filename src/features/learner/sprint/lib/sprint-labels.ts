import type { PreparationPace } from "@/api/contracts/learner/enrollment";
import type {
	ExtendedPauseCategory,
	PauseStatus,
	PlannedTaskType,
	ReviewRequestStatus,
	SelfDeclaredPauseDayType,
	SprintDayType,
} from "@/api/contracts/learner/sprint";

export const ISO_WEEKDAYS: Array<{
	value: number;
	short: string;
	full: string;
}> = [
	{ value: 1, short: "Mon", full: "Monday" },
	{ value: 2, short: "Tue", full: "Tuesday" },
	{ value: 3, short: "Wed", full: "Wednesday" },
	{ value: 4, short: "Thu", full: "Thursday" },
	{ value: 5, short: "Fri", full: "Friday" },
	{ value: 6, short: "Sat", full: "Saturday" },
	{ value: 7, short: "Sun", full: "Sunday" },
];

export const PACE_OPTIONS: Array<{
	value: PreparationPace;
	label: string;
	detail: string;
}> = [
	{
		value: "relaxed",
		label: "Relaxed",
		detail: "1 focused activity per study day with lighter review load.",
	},
	{
		value: "standard",
		label: "Standard",
		detail:
			"2 activities per study day combining Daily Quest, missions, and targeted reviews.",
	},
	{
		value: "intensive",
		label: "Intensive",
		detail:
			"3 activities per study day for faster coverage across weak skills and checkpoints.",
	},
];

export const SELF_PAUSE_TYPE_OPTIONS: Array<{
	value: SelfDeclaredPauseDayType;
	label: string;
	description: string;
}> = [
	{
		value: "rest",
		label: "Rest day",
		description:
			"Regular recovery day. Excluded from Consistency; does not suspend freshness decay.",
	},
	{
		value: "exam_pause",
		label: "Examination pause",
		description:
			"University or academic exam period. Excluded from Consistency and suspends freshness decay.",
	},
	{
		value: "holiday_pause",
		label: "Holiday pause",
		description:
			"Planned personal or national holiday. Excluded from Consistency and suspends freshness decay.",
	},
];

export const EXTENDED_PAUSE_CATEGORY_OPTIONS: Array<{
	value: ExtendedPauseCategory;
	label: string;
}> = [
	{ value: "exam", label: "Extended examinations" },
	{ value: "medical", label: "Medical or recovery" },
	{ value: "family_emergency", label: "Family emergency" },
	{ value: "travel", label: "Travel or relocation" },
	{ value: "other", label: "Other exceptional circumstance" },
];

export function getTaskTypeLabel(taskType: PlannedTaskType): string {
	switch (taskType) {
		case "quest_mission":
			return "Quest Mission";
		case "daily_quest":
			return "Daily Quest";
		case "targeted_review":
			return "Targeted Review";
		case "chapter_checkpoint":
			return "Chapter Checkpoint";
		case "peer_interview":
			return "Peer Mock Interview";
		case "mentor_interview":
			return "Professional Mock Interview";
	}
}

export function getDayTypeLabel(
	dayType: SprintDayType,
	pauseStatus: PauseStatus,
): string {
	if (dayType === "planned") return "Planned study day";
	if (dayType === "rest") {
		return pauseStatus === "self_declared"
			? "Self-declared rest day"
			: "Scheduled rest day";
	}
	if (dayType === "exam_pause") return "Examination pause";
	if (dayType === "holiday_pause") return "Holiday pause";
	if (dayType === "extended_pause") {
		if (pauseStatus === "approved") return "Approved extended pause";
		if (pauseStatus === "pending_approval")
			return "Extended pause (pending review)";
		if (pauseStatus === "rejected") return "Extended pause (rejected)";
		return "Extended pause";
	}
	return "Rest day";
}

export function getPauseRequestStatusLabel(
	status: ReviewRequestStatus,
): string {
	switch (status) {
		case "open":
		case "in_review":
			return "Pending";
		case "approved":
			return "Approved";
		case "rejected":
			return "Rejected";
		case "changes_requested":
			return "Changes requested";
		case "resolved":
			return "Resolved";
	}
}

export function getExtendedCategoryLabel(
	category: ExtendedPauseCategory,
): string {
	return (
		EXTENDED_PAUSE_CATEGORY_OPTIONS.find((opt) => opt.value === category)
			?.label ?? "Other"
	);
}
