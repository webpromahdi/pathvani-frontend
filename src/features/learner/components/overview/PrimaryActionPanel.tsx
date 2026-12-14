import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type PrimaryActionPanelProps = {
	eyebrow: string;
	title: string;
	description: ReactNode;
	actions: ReactNode;
	aside?: ReactNode;
	className?: string;
};

/** The one dominant next action on an overview. Use once per page. */
export default function PrimaryActionPanel({
	eyebrow,
	title,
	description,
	actions,
	aside,
	className,
}: PrimaryActionPanelProps) {
	return (
		<section
			aria-labelledby="primary-action-title"
			className={cn(
				"relative overflow-hidden bg-primary px-6 py-8 text-primary-foreground sm:px-8 sm:py-10",
				className,
			)}
		>
			<span
				aria-hidden="true"
				className="absolute top-0 left-0 h-1 w-20 bg-highlight"
			/>
			<div className="relative flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
				<div className="flex max-w-xl flex-col gap-3">
					<p className="font-mono text-xs tracking-[0.12em] text-white/70 uppercase">
						{eyebrow}
					</p>
					<h2
						id="primary-action-title"
						className="text-2xl font-semibold text-balance sm:text-[28px]/tight"
					>
						{title}
					</h2>
					<div className="text-[15px]/relaxed text-white/80">{description}</div>
					{aside}
				</div>
				<div className="flex shrink-0 flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
					{actions}
				</div>
			</div>
		</section>
	);
}

export const onPrimaryButton =
	"bg-white text-primary hover:bg-white/90 focus-visible:ring-white";
export const onPrimaryOutlineButton =
	"border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white";
