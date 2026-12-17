import {
	CheckCircle2Icon,
	CircleDotIcon,
	CircleIcon,
	LockIcon,
	RotateCcwIcon,
} from "lucide-react";
import type { MissionProgressStatus } from "@/api/contracts/learner/career-quest";
import { missionProgressLabels } from "@/features/learner/career-quest/lib/quest-labels";
import { cn } from "@/lib/utils";

const statusStyles: Record<MissionProgressStatus, string> = {
	completed: "border-success/35 bg-success/5 text-success",
	in_progress: "border-primary/40 bg-secondary text-primary",
	available: "border-border bg-background text-muted-foreground",
	review_recommended:
		"border-highlight-strong/35 bg-highlight/5 text-highlight-strong",
	locked: "border-border bg-muted text-muted-foreground",
};

export default function MissionStatusBadge({
	status,
	className,
}: {
	status: MissionProgressStatus;
	className?: string;
}) {
	const Icon =
		status === "completed"
			? CheckCircle2Icon
			: status === "in_progress"
				? CircleDotIcon
				: status === "review_recommended"
					? RotateCcwIcon
					: status === "locked"
						? LockIcon
						: CircleIcon;

	return (
		<span
			className={cn(
				"inline-flex items-center gap-1.5 border px-2 py-0.5 font-mono text-[11px] font-medium whitespace-nowrap",
				statusStyles[status],
				className,
			)}
		>
			<Icon className="size-3 shrink-0" aria-hidden="true" />
			<span>{missionProgressLabels[status]}</span>
		</span>
	);
}
