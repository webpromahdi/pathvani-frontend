import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface AdminPageHeaderProps {
	title: ReactNode;
	description?: ReactNode;
	badge?: ReactNode;
	actions?: ReactNode;
	className?: string;
}

export default function AdminPageHeader({
	title,
	description,
	badge,
	actions,
	className,
}: AdminPageHeaderProps) {
	return (
		<header
			className={cn(
				"flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between",
				className,
			)}
		>
			<div className="min-w-0 flex-1">
				<div className="flex flex-wrap items-center gap-2.5">
					<h1 className="text-2xl font-bold tracking-[-0.03em] text-foreground sm:text-[1.875rem]/tight">
						{title}
					</h1>
					{badge}
				</div>
				{description ? (
					<p className="mt-1 max-w-2xl text-sm text-muted-foreground">
						{description}
					</p>
				) : null}
			</div>
			{actions ? (
				<div className="flex shrink-0 flex-wrap items-center gap-2 sm:pt-0.5">
					{actions}
				</div>
			) : null}
		</header>
	);
}
