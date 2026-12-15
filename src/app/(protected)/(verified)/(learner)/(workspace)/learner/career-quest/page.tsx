import type { Metadata } from "next";
import CareerQuestOverviewView from "./career-quest-overview-view";

export const metadata: Metadata = {
	title: "Career Quest",
};

export default function CareerQuestOverviewPage() {
	return <CareerQuestOverviewView />;
}
