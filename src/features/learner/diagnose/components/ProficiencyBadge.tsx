import type { ProficiencyLevel } from "@/api/contracts/learner/diagnostic";
import { proficiencyMeta } from "@/features/learner/diagnose/proficiency";
import { cn } from "@/lib/utils";

export default function ProficiencyBadge({
	level,
	className,
}: {
	level: ProficiencyLevel;
	className?: string;
}) {
	const meta = proficiencyMeta[level];
	return (
		<span
			className={cn(
				"inline-flex h-6 shrink-0 items-center border bg-background px-2 text-[11px] font-medium whitespace-nowrap",
				meta.className,
				className,
			)}
		>
			{meta.label}
		</span>
	);
}
