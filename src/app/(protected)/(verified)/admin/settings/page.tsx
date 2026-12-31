import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/QueryState";
import AdminSettingsScreen from "@/features/admin/settings/screens/AdminSettingsScreen";

export const metadata: Metadata = {
	title: "Settings · Platform Admin",
};

export default function AdminSettingsPage() {
	return (
		<Suspense fallback={<LoadingState />}>
			<AdminSettingsScreen />
		</Suspense>
	);
}
