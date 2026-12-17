import type { Metadata } from "next";
import AchievementsView from "@/features/learner/scoring/screens/AchievementsScreen";

export const metadata: Metadata = {
	title: "Achievements & Career Road",
};

export default function AchievementsPage() {
	return <AchievementsView />;
}
