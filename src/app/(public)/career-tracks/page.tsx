import type { Metadata } from "next";
import CareerTracksView from "./career-tracks-view";

export const metadata: Metadata = {
	title: "Career Tracks",
};

export default function CareerTracksPage() {
	return <CareerTracksView />;
}
