import { Badge } from "@/components/ui/badge";
import type { ResultBadgeTone } from "@/features/learner/diagnose/lib/results-presentation";
import { cn } from "@/lib/utils";

interface ResultStatusBadgeProps {
	label: string;
	tone: ResultBadgeTone;
	className?: string;
}

const TONE_CLASSES: Record<ResultBadgeTone, string> = {
	good: "bg-success/12 text-success dark:bg-success/18",
	warn: "bg-warning/14 text-warning dark:bg-warning/18",
	neutral: "bg-muted text-muted-foreground",
};

export default function ResultStatusBadge({
	label,
	tone,
	className,
}: ResultStatusBadgeProps) {
	return (
		<Badge
			variant="ghost"
			className={cn(
				"h-auto gap-1.5 border-0 px-2 py-0.5 text-xs font-medium",
				TONE_CLASSES[tone],
				className,
			)}
		>
			<span
				aria-hidden="true"
				className="size-1.5 shrink-0 rounded-full bg-current"
			/>
			{label}
		</Badge>
	);
}
