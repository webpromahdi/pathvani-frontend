import {
	BanIcon,
	CalendarCheckIcon,
	type LucideIcon,
	ShieldAlertIcon,
	TrophyIcon,
} from "lucide-react";
import type { PricingPolicy } from "@/api/contracts/pricing";

const icons: LucideIcon[] = [
	CalendarCheckIcon,
	TrophyIcon,
	BanIcon,
	ShieldAlertIcon,
];

export default function PricingPolicies({
	policies,
}: {
	policies: PricingPolicy[];
}) {
	return (
		<dl className="grid gap-px border bg-border sm:grid-cols-2">
			{policies.map((policy, index) => {
				const Icon = icons[index % icons.length];
				return (
					<div
						key={policy.title}
						className="flex gap-4 bg-background p-6 sm:p-8"
					>
						<Icon
							className="mt-0.5 size-5 shrink-0 text-primary"
							aria-hidden="true"
						/>
						<div className="flex flex-col gap-1.5">
							<dt className="text-base font-semibold text-foreground">
								{policy.title}
							</dt>
							<dd className="text-[15px]/relaxed text-muted-foreground">
								{policy.description}
							</dd>
						</div>
					</div>
				);
			})}
		</dl>
	);
}
