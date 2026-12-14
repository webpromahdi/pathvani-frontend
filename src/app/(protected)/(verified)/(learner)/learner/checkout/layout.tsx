import type { ReactNode } from "react";
import CheckoutLayout from "@/layouts/CheckoutLayout";

export default function LearnerCheckoutRouteLayout({
	children,
}: {
	children: ReactNode;
}) {
	return <CheckoutLayout>{children}</CheckoutLayout>;
}
