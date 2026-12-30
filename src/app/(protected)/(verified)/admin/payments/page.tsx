import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/QueryState";
import AdminPaymentsScreen from "@/features/admin/payments/screens/AdminPaymentsScreen";

export const metadata: Metadata = {
	title: "Payments & Passes · Platform Admin",
};

export default function AdminPaymentsPage() {
	return (
		<Suspense fallback={<LoadingState />}>
			<AdminPaymentsScreen />
		</Suspense>
	);
}
