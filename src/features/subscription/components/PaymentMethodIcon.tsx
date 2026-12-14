import { CreditCardIcon, SmartphoneIcon, WalletIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PaymentProviderName } from "@/types/subscription";

type PaymentMethodIconProps = {
	provider: PaymentProviderName;
	active?: boolean;
	className?: string;
};

/** Generic functional icon placeholder for payment methods (no real provider logos). */
export default function PaymentMethodIcon({
	provider,
	active = false,
	className,
}: PaymentMethodIconProps) {
	const Icon =
		provider === "card"
			? CreditCardIcon
			: provider === "bkash" || provider === "nagad"
				? SmartphoneIcon
				: WalletIcon;

	return (
		<span
			aria-hidden="true"
			className={cn(
				"inline-flex size-10 shrink-0 items-center justify-center border transition-colors",
				active
					? "border-primary bg-primary text-primary-foreground"
					: "border-border bg-surface text-primary",
				className,
			)}
		>
			<Icon className="size-4" />
		</span>
	);
}
