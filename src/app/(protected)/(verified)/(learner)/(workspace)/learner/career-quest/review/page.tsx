import type { Metadata } from "next";
import ReviewQueueView from "./review-queue-view";

export const metadata: Metadata = {
	title: "Targeted Review Queue",
};

export default function TargetedReviewPage() {
	return <ReviewQueueView />;
}
