import type { Metadata } from "next";
import CareerQuestOverviewView from "@/features/learner/career-quest/screens/CareerQuestOverviewScreen";

export const metadata: Metadata = {
	title: "Career Quest",
};

export default function CareerQuestOverviewPage() {
	return <CareerQuestOverviewView />;
}
