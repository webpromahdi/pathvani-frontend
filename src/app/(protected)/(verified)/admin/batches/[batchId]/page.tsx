import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/QueryState";
import AdminBatchDetailScreen from "@/features/admin/batches/screens/AdminBatchDetailScreen";

export const metadata: Metadata = {
	title: "Batch Details · Platform Admin",
};

async function BatchDetailContent({
	params,
}: {
	params: Promise<{ batchId: string }>;
}) {
	const { batchId } = await params;
	return <AdminBatchDetailScreen batchId={batchId} />;
}

export default function AdminBatchDetailPage({
	params,
}: {
	params: Promise<{ batchId: string }>;
}) {
	return (
		<Suspense fallback={<LoadingState />}>
			<BatchDetailContent params={params} />
		</Suspense>
	);
}
