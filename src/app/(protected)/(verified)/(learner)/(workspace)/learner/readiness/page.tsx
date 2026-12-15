import type { Metadata } from "next";
import ReadinessView from "./readiness-view";

export const metadata: Metadata = {
	title: "Readiness Score",
};

export default function ReadinessPage() {
	return <ReadinessView />;
}
