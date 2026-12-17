import type { Metadata } from "next";
import CareerTracksView from "@/features/career-tracks/screens/CareerTracksScreen";

export const metadata: Metadata = {
	title: "Career Tracks",
};

export default function CareerTracksPage() {
	return <CareerTracksView />;
}
