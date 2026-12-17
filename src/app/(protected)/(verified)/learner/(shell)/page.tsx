import type { Metadata } from "next";
import LearnerOverviewView from "@/features/learner/overview/screens/LearnerOverviewScreen";

export const metadata: Metadata = {
	title: "Overview",
};

export default function LearnerOverviewPage() {
	return <LearnerOverviewView />;
}
