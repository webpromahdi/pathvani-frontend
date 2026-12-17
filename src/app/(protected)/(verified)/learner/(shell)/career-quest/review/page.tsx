import type { Metadata } from "next";
import ReviewQueueView from "@/features/learner/career-quest/screens/ReviewQueueScreen";

export const metadata: Metadata = {
	title: "Targeted Review Queue",
};

export default function TargetedReviewPage() {
	return <ReviewQueueView />;
}
