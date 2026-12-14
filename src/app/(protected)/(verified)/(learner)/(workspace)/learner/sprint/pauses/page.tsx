import type { Metadata } from "next";
import SprintPausesView from "./sprint-pauses-view";

export const metadata: Metadata = {
	title: "Rest Days and Pauses",
};

export default function LearnerSprintPausesPage() {
	return <SprintPausesView />;
}
