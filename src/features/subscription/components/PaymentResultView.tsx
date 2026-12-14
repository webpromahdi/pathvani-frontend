import {
	BanIcon,
	CheckCircle2Icon,
	ClockIcon,
	Loader2Icon,
	XCircleIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type PaymentResultTone =
	| "verifying"
	| "completed"
	| "pending"
	| "failed"
	| "cancelled";

type PaymentResultViewProps = {
	tone: PaymentResultTone;
	eyebrow: string;
	title: string;
	description: ReactNode;
	details: Array<{ label: string; value: ReactNode; mono?: boolean }>;
	notice?: ReactNode;
	actions: ReactNode;
};

const toneStyles: Record<
	PaymentResultTone,
	{
		icon: typeof CheckCircle2Icon;
		accentBar: string;
		iconBox: string;
		spin?: boolean;
	}
> = {
	verifying: {
		icon: Loader2Icon,
		accentBar: "bg-primary",
		iconBox: "border-primary/30 bg-secondary text-primary",
		spin: true,
	},
	completed: {
		icon: CheckCircle2Icon,
		accentBar: "bg-success",
		iconBox: "border-success/35 bg-success/5 text-success",
	},
	pending: {
		icon: ClockIcon,
		accentBar: "bg-warning",
		iconBox: "border-warning/40 bg-warning/5 text-warning",
	},
	failed: {
		icon: XCircleIcon,
		accentBar: "bg-destructive",
		iconBox: "border-destructive/35 bg-destructive/5 text-destructive",
	},
	cancelled: {
		icon: BanIcon,
		accentBar: "bg-muted-foreground",
		iconBox: "border-border bg-muted text-muted-foreground",
	},
};

/** Single reusable payment-result layout with state-dependent content. */
export default function PaymentResultView({
	tone,
	eyebrow,
	title,
	description,
	details,
	notice,
	actions,
}: PaymentResultViewProps) {
	const style = toneStyles[tone];
	const Icon = style.icon;

	return (
		<section
			aria-labelledby="payment-result-title"
			className="mx-auto flex w-full max-w-2xl flex-col gap-8 border bg-background p-6 sm:p-10"
		>
			<div className="flex flex-col gap-5">
				<span aria-hidden="true" className={cn("h-1 w-16", style.accentBar)} />
				<div className="flex items-start gap-4">
					<span
						className={cn(
							"inline-flex size-11 shrink-0 items-center justify-center border",
							style.iconBox,
						)}
					>
						<Icon
							className={cn("size-5", style.spin && "animate-spin")}
							aria-hidden="true"
						/>
					</span>
					<div className="flex flex-col gap-1.5">
						<p className="font-mono text-xs tracking-[0.12em] text-muted-foreground uppercase">
							{eyebrow}
						</p>
						<h1
							id="payment-result-title"
							className="text-2xl font-semibold text-foreground"
						>
							{title}
						</h1>
						<div className="text-sm/relaxed text-muted-foreground">
							{description}
						</div>
					</div>
				</div>
			</div>

			{details.length > 0 ? (
				<dl className="divide-y border-y text-sm">
					{details.map((row) => (
						<div
							key={row.label}
							className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
						>
							<dt className="text-muted-foreground">{row.label}</dt>
							<dd
								className={cn(
									"font-medium text-foreground sm:text-right",
									row.mono && "font-mono",
								)}
							>
								{row.value}
							</dd>
						</div>
					))}
				</dl>
			) : null}

			{notice ? (
				<div className="border-l-2 border-primary bg-surface px-4 py-3 text-sm/relaxed text-foreground">
					{notice}
				</div>
			) : null}

			<div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
				{actions}
			</div>
		</section>
	);
}
