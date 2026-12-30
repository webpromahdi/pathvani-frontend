import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/QueryState";
import AdminReviewsScreen from "@/features/admin/reviews/screens/AdminReviewsScreen";

export const metadata: Metadata = {
	title: "Reviews · Platform Admin",
};

export default function AdminReviewsPage() {
	return (
		<Suspense fallback={<LoadingState />}>
			<AdminReviewsScreen />
		</Suspense>
	);
}
