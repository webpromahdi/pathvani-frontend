import type { Metadata } from "next";
import LearnerOverviewView from "./learner-overview-view";

export const metadata: Metadata = {
	title: "Overview",
};

export default function LearnerOverviewPage() {
	return <LearnerOverviewView />;
}
