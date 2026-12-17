import type { Metadata } from "next";
import SprintPausesView from "@/features/learner/sprint/screens/SprintPausesScreen";

export const metadata: Metadata = {
	title: "Rest Days and Pauses",
};

export default function LearnerSprintPausesPage() {
	return <SprintPausesView />;
}
