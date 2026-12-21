import type { PreparationPace } from "@/api/contracts/learner/enrollment";
import type {
	ExtendedPauseCategory,
	PauseLifecycleState,
	PauseStatus,
	PlannedTaskItem,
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
		label: "Light",
		detail: "More guided review and steadier pacing within your daily time.",
	},
	{
		value: "standard",
		label: "Standard",
		detail: "A balance of guided practice and independent challenges.",
	},
	{
		value: "intensive",
		label: "Intensive",
		detail:
			"More independent challenges and deeper practice within your daily time.",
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
	{ value: "holiday", label: "Extended holiday break" },
	{ value: "medical", label: "Medical or recovery" },
	{ value: "family_emergency", label: "Family emergency" },
	{ value: "travel", label: "Travel or relocation" },
	{ value: "other", label: "Other exceptional circumstance" },
];

export function getTaskTypeLabel(taskType: PlannedTaskType): string {
	switch (taskType) {
		case "daily_quest":
			return "Daily Quest";
		case "quest_mission":
			return "Quest Mission";
		case "independent_challenge":
			return "Independent challenge";
		case "targeted_review":
			return "Targeted review";
		case "chapter_checkpoint":
			return "Chapter checkpoint";
		case "peer_interview":
			return "Peer mock interview";
		case "peer_interviewer":
			return "Interviewer activity";
		case "mentor_interview":
			return "Professional mock interview";
		case "diagnostic_review":
			return "Diagnostic review";
	}
}

export function getActivityActionLabel(task: PlannedTaskItem): string {
	if (task.completed) return "View Results";
	switch (task.actionHint) {
		case "resume":
			return "Resume";
		case "review":
			return "Review";
		case "take_checkpoint":
			return "Take Checkpoint";
		case "find_partner":
			return "Find Partner";
		case "book_slot":
			return "Book Slot";
		case "join_interview":
			return "Join Interview";
		case "view_results":
			return "View Results";
		default:
			break;
	}
	if (task.status === "in_progress") return "Resume";
	if (task.taskType === "targeted_review") return "Review";
	if (task.taskType === "chapter_checkpoint") return "Take Checkpoint";
	if (
		task.taskType === "peer_interview" ||
		task.taskType === "peer_interviewer"
	) {
		return task.appointment?.confirmed ? "Join Interview" : "Find Partner";
	}
	if (task.taskType === "mentor_interview") {
		return task.appointment?.confirmed ? "Join Interview" : "Book Slot";
	}
	if (task.taskType === "diagnostic_review") {
		return "Review Skill Map";
	}
	return "Start";
}

export function getPauseLifecycleLabel(state: PauseLifecycleState): string {
	switch (state) {
		case "scheduled":
			return "Scheduled";
		case "approval_pending":
			return "Approval pending";
		case "approved":
			return "Approved";
		case "active":
			return "Active";
		case "declined":
			return "Declined";
		case "completed":
			return "Completed";
		case "resumed_early":
			return "Resumed early";
		case "cancelled":
			return "Cancelled";
	}
}

export function getDayTypeLabel(
	dayType: SprintDayType,
	pauseStatus: PauseStatus,
): string {
	if (dayType === "planned") return "Planned preparation day";
	if (dayType === "rest") {
		return pauseStatus === "self_declared"
			? "Self-declared rest day"
			: "Rest day";
	}
	if (dayType === "exam_pause") return "Examination pause";
	if (dayType === "holiday_pause") return "Holiday pause";
	if (dayType === "extended_pause") {
		if (pauseStatus === "approved") return "Approved extended pause";
		if (pauseStatus === "pending_approval") return "Pause approval pending";
		if (pauseStatus === "rejected") return "Extended pause declined";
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
			return "Approval pending";
		case "approved":
			return "Approved";
		case "rejected":
			return "Declined";
		case "changes_requested":
			return "Changes requested";
		case "resolved":
			return "Resolved";
	}
}

export function mapSprintGenerationStageToIndex(
	stage: string | null | undefined,
): number {
	switch (stage) {
		case "matching_tasks":
			return 1;
		case "preparing_schedule":
			return 2;
		case "completed":
			return 3;
		default:
			return 0;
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
