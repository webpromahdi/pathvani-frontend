import type { Metadata } from "next";
import SprintScheduleView from "@/features/learner/sprint/screens/SprintScheduleScreen";

export const metadata: Metadata = {
	title: "Schedule and Pace",
};

export default function LearnerSprintSchedulePage() {
	return <SprintScheduleView />;
}
