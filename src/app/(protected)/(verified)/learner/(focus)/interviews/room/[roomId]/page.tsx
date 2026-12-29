import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/QueryState";
import LiveInterviewRoomScreen from "@/features/learner/interviews/screens/LiveInterviewRoomScreen";

export const metadata: Metadata = {
	title: "Live Interview Room",
};

async function RoomResolver({
	params,
}: {
	params: Promise<{ roomId: string }>;
}) {
	const { roomId } = await params;
	return <LiveInterviewRoomScreen roomId={roomId} />;
}

export default function LiveInterviewRoomPage({
	params,
}: {
	params: Promise<{ roomId: string }>;
}) {
	return (
		<Suspense
			fallback={
				<LoadingState label="Joining interview room" className="min-h-svh" />
			}
		>
			<RoomResolver params={params} />
		</Suspense>
	);
}
