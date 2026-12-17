import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/QueryState";
import PaymentStatusView from "@/features/learner/subscription/screens/PaymentStatusScreen";

export const metadata: Metadata = {
	title: "Payment Verification",
};

export default function LearnerCheckoutStatusPage() {
	return (
		<Suspense fallback={<LoadingState label="Verifying payment status" />}>
			<PaymentStatusView />
		</Suspense>
	);
}
