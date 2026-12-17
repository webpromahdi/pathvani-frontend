import type { Metadata } from "next";
import ReadinessView from "@/features/learner/scoring/screens/ReadinessScreen";

export const metadata: Metadata = {
	title: "Readiness Score",
};

export default function ReadinessPage() {
	return <ReadinessView />;
}
