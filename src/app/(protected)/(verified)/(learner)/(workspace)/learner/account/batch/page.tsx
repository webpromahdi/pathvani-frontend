import type { Metadata } from "next";
import MyBatchView from "./my-batch-view";

export const metadata: Metadata = {
	title: "My Batch",
};

export default function LearnerBatchPage() {
	return <MyBatchView />;
}
