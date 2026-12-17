import type { Metadata } from "next";
import AssessmentPlayerView from "@/features/assessment/screens/AssessmentPlayerScreen";

export const metadata: Metadata = {
	title: "Skill Test",
};

export default function AssessmentPlayerPage() {
	return <AssessmentPlayerView />;
}
