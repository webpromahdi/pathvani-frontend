import type { Metadata } from "next";
import SubscriptionScreen from "@/features/learner/subscription/screens/SubscriptionScreen";

export const metadata: Metadata = {
	title: "Subscription",
};

export default function LearnerSubscriptionPage() {
	return <SubscriptionScreen />;
}
