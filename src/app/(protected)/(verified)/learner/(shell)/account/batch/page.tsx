import type { Metadata } from "next";
import MyBatchView from "@/features/learner/subscription/screens/MyBatchScreen";

export const metadata: Metadata = {
	title: "My Batch",
};

export default function LearnerBatchPage() {
	return <MyBatchView />;
}
