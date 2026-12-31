import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/QueryState";
import MentorInterviewRoomScreen from "@/features/mentor/room/screens/MentorInterviewRoomScreen";

export const metadata: Metadata = {
	title: "Live Interview Room",
};

async function MentorInterviewRoomContent({
	params,
}: {
	params: Promise<{ interviewId: string }>;
}) {
	const { interviewId } = await params;
	return <MentorInterviewRoomScreen interviewId={interviewId} />;
}

export default function MentorInterviewRoomPage({
	params,
}: {
	params: Promise<{ interviewId: string }>;
}) {
	return (
		<Suspense
			fallback={
				<LoadingState label="Opening interview room" className="min-h-svh" />
			}
		>
			<MentorInterviewRoomContent params={params} />
		</Suspense>
	);
}
