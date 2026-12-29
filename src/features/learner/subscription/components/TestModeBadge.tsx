import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface TestModeBadgeProps {
	visible?: boolean;
	className?: string;
}

export default function TestModeBadge({
	visible = true,
	className,
}: TestModeBadgeProps) {
	if (!visible) return null;
	return (
		<Badge
			variant="outline"
			className={cn(
				"h-auto border-primary/45 bg-background px-2.5 py-0.5 text-xs font-medium text-primary",
				className,
			)}
		>
			Test mode
		</Badge>
	);
}
