import type { Metadata } from "next";
import AchievementsView from "./achievements-view";

export const metadata: Metadata = {
	title: "Achievements & Career Road",
};

export default function AchievementsPage() {
	return <AchievementsView />;
}
