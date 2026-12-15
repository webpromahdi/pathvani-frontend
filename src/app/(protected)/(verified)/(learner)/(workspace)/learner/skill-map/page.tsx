import type { Metadata } from "next";
import SkillMapView from "./skill-map-view";

export const metadata: Metadata = {
	title: "Skill Map",
};

export default function SkillMapPage() {
	return <SkillMapView />;
}
