import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/QueryState";
import SandboxPaymentView from "@/features/learner/subscription/screens/SandboxPaymentScreen";

export const metadata: Metadata = {
	title: "Sandbox Payment",
};

export default function LearnerCheckoutPaymentPage() {
	return (
		<Suspense fallback={<LoadingState label="Loading sandbox payment" />}>
			<SandboxPaymentView />
		</Suspense>
	);
}
