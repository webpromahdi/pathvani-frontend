import type { LucideIcon } from "lucide-react";
import AppLink from "@/components/shared/AppLink";
import { cn } from "@/lib/utils";

export interface DashboardMetricItem {
	label: string;
	value: string;
	icon: LucideIcon;
	href?: string;
	accent?: "primary" | "highlight" | "success";
}

/** 4-card top KPI strip styled in crisp shadcn Lyra geometry. */
export default function DashboardMetricStrip({
	items,
}: {
	items: DashboardMetricItem[];
}) {
	return (
		<section aria-label="Key metrics">
			<ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
				{items.map((item) => {
					const Icon = item.icon;
					const iconTone =
						item.accent === "highlight"
							? "border-highlight/25 bg-highlight/10 text-highlight-strong"
							: item.accent === "success"
								? "border-success/25 bg-success/10 text-success"
								: "border-primary/15 bg-secondary text-primary";

					const body = (
						<div className="flex items-center gap-3.5">
							<span
								aria-hidden="true"
								className={cn(
									"flex size-10 shrink-0 items-center justify-center border",
									iconTone,
								)}
							>
								<Icon className="size-4" />
							</span>
							<div className="min-w-0">
								<p className="truncate font-mono text-xl font-bold tracking-tight text-foreground sm:text-2xl">
									{item.value}
								</p>
								<p className="truncate text-xs text-muted-foreground">
									{item.label}
								</p>
							</div>
						</div>
					);

					return (
						<li key={item.label} className="min-w-0">
							{item.href ? (
								<AppLink
									href={item.href}
									className="block border border-border bg-background p-4 transition-colors hover:border-primary/40 hover:bg-surface/60"
								>
									{body}
								</AppLink>
							) : (
								<div className="border border-border bg-background p-4">
									{body}
								</div>
							)}
						</li>
					);
				})}
			</ul>
		</section>
	);
}
