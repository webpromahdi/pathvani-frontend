import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/QueryState";
import MentorScorecardScreen from "@/features/mentor/scorecard/screens/MentorScorecardScreen";

export const metadata: Metadata = {
	title: "Mentor Scorecard",
};

async function MentorScorecardContent({
	params,
}: {
	params: Promise<{ interviewId: string }>;
}) {
	const { interviewId } = await params;
	return <MentorScorecardScreen interviewId={interviewId} />;
}

export default function MentorScorecardPage({
	params,
}: {
	params: Promise<{ interviewId: string }>;
}) {
	return (
		<Suspense
			fallback={
				<LoadingState label="Loading scorecard" className="min-h-svh" />
			}
		>
			<MentorScorecardContent params={params} />
		</Suspense>
	);
}
