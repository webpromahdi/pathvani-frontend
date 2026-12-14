import type { Metadata } from "next";
import AssessmentPlayerView from "./assessment-player-view";

export const metadata: Metadata = {
	title: "Diagnostic Assessment",
};

export default function AssessmentPlayerPage() {
	return <AssessmentPlayerView />;
}
