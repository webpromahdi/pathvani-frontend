import type { Metadata } from "next";
import AssessmentPlayerView from "./assessment-player-view";

export const metadata: Metadata = {
	title: "Skill Test",
};

export default function AssessmentPlayerPage() {
	return <AssessmentPlayerView />;
}
