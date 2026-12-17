import type { Metadata } from "next";
import MyCareerTrackView from "@/features/career-tracks/screens/MyCareerTrackScreen";

export const metadata: Metadata = {
	title: "My Career Track",
};

export default function MyCareerTrackPage() {
	return <MyCareerTrackView />;
}
