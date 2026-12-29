import {
	BanIcon,
	CheckCircle2Icon,
	ClockIcon,
	RotateCcwIcon,
	ShieldAlertIcon,
	XCircleIcon,
} from "lucide-react";
import type { PaymentStatus } from "@/api/contracts/learner/subscription";
import { Badge } from "@/components/ui/badge";
import { getPaymentStatusLabel } from "@/features/learner/subscription/lib/payment-labels";
import { cn } from "@/lib/utils";

type PaymentStatusBadgeProps = {
	status: PaymentStatus;
	cancelledByUser?: boolean;
	riskReviewRequired?: boolean;
	className?: string;
};

/** Communicates transaction status using icon + explicit label (never color alone). */
export default function PaymentStatusBadge({
	status,
	cancelledByUser,
	riskReviewRequired,
	className,
}: PaymentStatusBadgeProps) {
	const label = getPaymentStatusLabel(
		status,
		cancelledByUser,
		riskReviewRequired,
	);

	const config =
		status === "completed"
			? {
					icon: CheckCircle2Icon,
					classes: "border-success/35 bg-success/5 text-success",
				}
			: status === "pending" && riskReviewRequired
				? {
						icon: ShieldAlertIcon,
						classes: "border-warning/50 bg-warning/10 text-warning",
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
		<Badge
			variant="outline"
			className={cn(
				"h-auto gap-1.5 px-2 py-0.5 font-mono text-[11px] font-medium",
				config.classes,
				className,
			)}
		>
			<Icon className="size-3 shrink-0" aria-hidden="true" />
			{label}
		</Badge>
	);
}
