import type {
	PauseLifecycleState,
	PlannedTaskItem,
	PlannedTaskType,
} from "@/api/contracts/learner/sprint";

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
