import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface AdminEmptyStateProps {
	icon: LucideIcon;
	title: string;
	description: string;
	action?: ReactNode;
	className?: string;
}

export default function AdminEmptyState({
	icon: Icon,
	title,
	description,
	action,
	className,
}: AdminEmptyStateProps) {
	return (
		<div
			className={cn(
				"flex flex-col items-center justify-center border border-border bg-surface/50 px-6 py-12 text-center",
				className,
			)}
		>
			<div className="flex size-10 items-center justify-center bg-secondary text-primary">
				<Icon className="size-4" aria-hidden="true" />
			</div>
			<p className="mt-3 text-sm font-semibold text-foreground">{title}</p>
			<p className="mt-1 max-w-md text-xs/relaxed text-muted-foreground">
				{description}
			</p>
			{action ? <div className="mt-4">{action}</div> : null}
		</div>
	);
}
