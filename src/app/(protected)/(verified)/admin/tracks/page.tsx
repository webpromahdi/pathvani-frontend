import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/QueryState";
import AdminTracksScreen from "@/features/admin/tracks/screens/AdminTracksScreen";

export const metadata: Metadata = {
	title: "Tracks & Content · Platform Admin",
};

export default function AdminTracksPage() {
	return (
		<Suspense fallback={<LoadingState />}>
			<AdminTracksScreen />
		</Suspense>
	);
}
