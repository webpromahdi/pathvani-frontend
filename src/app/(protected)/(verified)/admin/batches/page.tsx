import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/QueryState";
import AdminBatchesScreen from "@/features/admin/batches/screens/AdminBatchesScreen";

export const metadata: Metadata = {
	title: "Batches · Platform Admin",
};

export default function AdminBatchesPage() {
	return (
		<Suspense fallback={<LoadingState />}>
			<AdminBatchesScreen />
		</Suspense>
	);
}
