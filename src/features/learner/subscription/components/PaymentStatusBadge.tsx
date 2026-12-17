import {
	BanIcon,
	CheckCircle2Icon,
	ClockIcon,
	RotateCcwIcon,
	XCircleIcon,
} from "lucide-react";
import type { PaymentStatus } from "@/api/contracts/learner/subscription";
import { getPaymentStatusLabel } from "@/features/learner/subscription/lib/payment-labels";
import { cn } from "@/lib/utils";

type PaymentStatusBadgeProps = {
	status: PaymentStatus;
	cancelledByUser?: boolean;
	className?: string;
};

/** Communicates transaction status using icon + explicit label (never color alone). */
export default function PaymentStatusBadge({
	status,
	cancelledByUser,
	className,
}: PaymentStatusBadgeProps) {
	const label = getPaymentStatusLabel(status, cancelledByUser);

	const config =
		status === "completed"
			? {
					icon: CheckCircle2Icon,
					classes: "border-success/35 bg-success/5 text-success",
				}
			: status === "pending"
				? {
						icon: ClockIcon,
						classes: "border-warning/40 bg-warning/5 text-warning",
					}
				: status === "refunded"
					? {
							icon: RotateCcwIcon,
							classes: "border-primary/35 bg-secondary text-primary",
						}
					: cancelledByUser
						? {
								icon: BanIcon,
								classes: "border-border bg-muted text-muted-foreground",
							}
						: {
								icon: XCircleIcon,
								classes:
									"border-destructive/35 bg-destructive/5 text-destructive",
							};

	const Icon = config.icon;

	return (
		<span
			className={cn(
				"inline-flex items-center gap-1.5 border px-2 py-0.5 font-mono text-[11px] font-medium whitespace-nowrap",
				config.classes,
				className,
			)}
		>
			<Icon className="size-3 shrink-0" aria-hidden="true" />
			{label}
		</span>
	);
}
