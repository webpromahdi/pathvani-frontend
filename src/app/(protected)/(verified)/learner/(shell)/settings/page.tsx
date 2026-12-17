import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/QueryState";
import LearnerSettingsView from "@/features/learner/settings/screens/LearnerSettingsScreen";

export const metadata: Metadata = {
	title: "Settings",
};

export default function LearnerSettingsPage() {
	return (
		<Suspense fallback={<LoadingState />}>
			<LearnerSettingsView />
		</Suspense>
	);
}
