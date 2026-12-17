import type { Metadata } from "next";
import AccountSubscriptionView from "@/features/learner/subscription/screens/AccountSubscriptionScreen";

export const metadata: Metadata = {
	title: "Account and Pass",
};

export default function LearnerAccountPage() {
	return <AccountSubscriptionView />;
}
