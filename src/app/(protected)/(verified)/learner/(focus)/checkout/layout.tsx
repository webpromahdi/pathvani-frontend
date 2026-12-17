import type { ReactNode } from "react";
import CheckoutLayout from "@/features/learner/subscription/components/CheckoutShell";

export default function LearnerCheckoutRouteLayout({
	children,
}: {
	children: ReactNode;
}) {
	return <CheckoutLayout>{children}</CheckoutLayout>;
}
