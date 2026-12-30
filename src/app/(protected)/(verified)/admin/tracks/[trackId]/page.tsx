import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/QueryState";
import AdminTrackDetailScreen from "@/features/admin/tracks/screens/AdminTrackDetailScreen";

export const metadata: Metadata = {
	title: "Track Workspace · Platform Admin",
};

async function TrackDetailContent({
	params,
}: {
	params: Promise<{ trackId: string }>;
}) {
	const { trackId } = await params;
	return <AdminTrackDetailScreen trackId={trackId} />;
}

export default function AdminTrackDetailPage({
	params,
}: {
	params: Promise<{ trackId: string }>;
}) {
	return (
		<Suspense fallback={<LoadingState />}>
			<TrackDetailContent params={params} />
		</Suspense>
	);
}
