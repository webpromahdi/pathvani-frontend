import type { Metadata } from "next";
import SkillMapView from "@/features/learner/scoring/screens/SkillMapScreen";

export const metadata: Metadata = {
	title: "Skill Map",
};

export default function SkillMapPage() {
	return <SkillMapView />;
}
