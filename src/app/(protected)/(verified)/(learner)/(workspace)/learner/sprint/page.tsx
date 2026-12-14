import type { Metadata } from "next";
import SprintPlannerView from "./sprint-planner-view";

export const metadata: Metadata = {
	title: "Weekly Sprint",
};

export default function LearnerSprintPage() {
	return <SprintPlannerView />;
}
