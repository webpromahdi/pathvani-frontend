import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/QueryState";
import AdminInterviewsScreen from "@/features/admin/interviews/screens/AdminInterviewsScreen";

export const metadata: Metadata = {
	title: "Interviews · Platform Admin",
};

export default function AdminInterviewsPage() {
	return (
		<Suspense fallback={<LoadingState />}>
			<AdminInterviewsScreen />
		</Suspense>
	);
}
