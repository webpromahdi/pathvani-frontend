import { CheckIcon, SparklesIcon, TrendingUpIcon } from "lucide-react";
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

/** Dominant preparation banner styled in sharp shadcn Lyra geometry with ambient brand lighting. */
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
				"relative overflow-hidden border border-brand-purple bg-brand-purple px-6 py-7 text-brand-white sm:px-8 sm:py-8 dark:border-primary/35",
				className,
			)}
			style={{
				backgroundImage:
					"linear-gradient(135deg, #2b005a 0%, #35006f 52%, #4a0080 100%)",
			}}
		>
			<span
				aria-hidden="true"
				className="absolute top-0 left-0 h-1 w-20 bg-highlight"
			/>
			<div
				aria-hidden="true"
				className="pointer-events-none absolute inset-0"
				style={{
					backgroundImage:
						"radial-gradient(ellipse 55% 80% at 88% 52%, rgba(240, 0, 216, 0.28) 0%, rgba(140, 12, 180, 0.12) 48%, transparent 74%)",
				}}
			/>

			<div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
				<div className="flex max-w-lg flex-col gap-3">
					<p className="inline-flex w-fit items-center gap-1.5 border border-white/20 bg-white/10 px-2.5 py-1 font-mono text-[11px] tracking-[0.12em] text-white/90 uppercase">
						<SparklesIcon
							className="size-3 text-highlight"
							aria-hidden="true"
						/>
						{eyebrow}
					</p>
					<h2
						id="primary-action-title"
						className="text-2xl font-bold tracking-[-0.02em] text-balance sm:text-[26px]/tight"
					>
						{title}
					</h2>
					<div className="text-sm/relaxed text-white/80 sm:text-[15px]/relaxed">
						{description}
					</div>
					{aside}
					<div className="flex flex-wrap items-center gap-3 pt-2">
						{actions}
					</div>
				</div>

				{/* Subtle crisp Lyra visual checklist accent on md+ */}
				<div
					aria-hidden="true"
					className="relative hidden w-48 shrink-0 border border-white/20 bg-white/[0.08] p-3.5 backdrop-blur-xs md:block"
				>
					<div className="mb-3 flex items-center justify-between border-b border-white/15 pb-2">
						<span className="font-mono text-[10px] tracking-[0.12em] text-white/75 uppercase">
							Sprint Plan
						</span>
						<span className="flex size-6 items-center justify-center border border-highlight/50 bg-highlight/20 text-white">
							<TrendingUpIcon className="size-3.5" />
						</span>
					</div>
					<div className="flex flex-col gap-2">
						{[
							{ id: "row-1", done: true, width: "w-24" },
							{ id: "row-2", done: true, width: "w-20" },
							{ id: "row-3", done: false, width: "w-28" },
						].map((row) => (
							<div key={row.id} className="flex items-center gap-2.5">
								<span
									className={cn(
										"flex size-4 shrink-0 items-center justify-center border",
										row.done
											? "border-highlight bg-highlight text-white"
											: "border-white/30 bg-white/5",
									)}
								>
									{row.done ? <CheckIcon className="size-2.5" /> : null}
								</span>
								<span className={cn("h-2 bg-white/25", row.width)} />
							</div>
						))}
					</div>
				</div>
			</div>
		</section>
	);
}

export const onPrimaryButton =
	"bg-brand-white text-brand-purple hover:bg-brand-white/90 focus-visible:ring-brand-white";
export const onPrimaryOutlineButton =
	"border-brand-white/30 bg-transparent text-brand-white hover:bg-brand-white/10 hover:text-brand-white";
