import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/QueryState";
import RoleSettingsScreen from "@/features/workspace/screens/RoleSettingsScreen";

export const metadata: Metadata = {
	title: "Settings",
};

export default function MentorSettingsPage() {
	return (
		<Suspense fallback={<LoadingState />}>
			<RoleSettingsScreen role="mentor" />
		</Suspense>
	);
}
