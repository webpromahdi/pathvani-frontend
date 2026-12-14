import type { Metadata } from "next";
import AccountSubscriptionView from "./account-subscription-view";

export const metadata: Metadata = {
	title: "Account and Pass",
};

export default function LearnerAccountPage() {
	return <AccountSubscriptionView />;
}
