import type { Metadata } from "next";
import SprintPlannerView from "@/features/learner/sprint/screens/SprintPlannerScreen";

export const metadata: Metadata = {
	title: "Weekly Sprint",
};

export default function LearnerSprintPage() {
	return <SprintPlannerView />;
}
