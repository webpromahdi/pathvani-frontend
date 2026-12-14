import type { Metadata } from "next";
import SprintScheduleView from "./sprint-schedule-view";

export const metadata: Metadata = {
	title: "Schedule and Pace",
};

export default function LearnerSprintSchedulePage() {
	return <SprintScheduleView />;
}
