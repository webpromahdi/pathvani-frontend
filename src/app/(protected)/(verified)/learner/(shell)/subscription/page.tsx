import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/QueryState";
import SubscriptionScreen from "@/features/learner/subscription/screens/SubscriptionScreen";

export const metadata: Metadata = {
	title: "Subscription",
};

export default function LearnerSubscriptionPage() {
	return (
		<Suspense fallback={<LoadingState label="Loading subscription" />}>
			<SubscriptionScreen />
		</Suspense>
	);
}
