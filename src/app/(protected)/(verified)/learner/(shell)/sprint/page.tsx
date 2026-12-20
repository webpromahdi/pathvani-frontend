import type { Metadata } from "next";
import SprintPlannerScreen from "@/features/learner/sprint/screens/SprintPlannerScreen";

export const metadata: Metadata = {
	title: "Sprint",
};

export default function LearnerSprintPage() {
	return <SprintPlannerScreen />;
}
