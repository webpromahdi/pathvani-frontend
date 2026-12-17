import {
	AwardIcon,
	CalendarCheckIcon,
	CreditCardIcon,
	type LucideIcon,
	RefreshCwIcon,
	ShieldIcon,
	UsersIcon,
} from "lucide-react";
import type { PricingPolicy, PricingPolicyIcon } from "@/api/contracts/pricing";

const POLICY_ICONS: Record<PricingPolicyIcon, LucideIcon> = {
	"one-time-payment": CreditCardIcon,
	"pass-activation": CalendarCheckIcon,
	"interview-eligibility": UsersIcon,
	"refunds-extensions": RefreshCwIcon,
	"verified-credentials": AwardIcon,
	"no-employment-guarantee": ShieldIcon,
};

export default function PricingPolicies({
	policies,
}: {
	policies: PricingPolicy[];
}) {
	return (
		<dl className="grid grid-cols-1 gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
			{policies.map((policy) => {
				const Icon = POLICY_ICONS[policy.icon] ?? ShieldIcon;
				return (
					<div
						key={policy.id}
						className="flex items-start gap-4 bg-card p-6 sm:p-7"
					>
						<Icon
							className="mt-0.5 size-5 shrink-0 text-primary"
							aria-hidden="true"
						/>
						<div className="flex min-w-0 flex-col gap-1">
							<dt className="text-base font-semibold text-foreground">
								{policy.title}
							</dt>
							<dd className="text-sm/relaxed text-muted-foreground">
								{policy.description}
							</dd>
						</div>
					</div>
				);
			})}
		</dl>
	);
}
