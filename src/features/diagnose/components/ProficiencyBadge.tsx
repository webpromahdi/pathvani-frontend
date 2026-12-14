import { proficiencyMeta } from "@/features/diagnose/proficiency";
import { cn } from "@/lib/utils";
import type { ProficiencyLevel } from "@/types/diagnostic";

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
