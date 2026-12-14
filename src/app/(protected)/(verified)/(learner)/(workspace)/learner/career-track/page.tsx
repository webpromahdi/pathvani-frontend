import type { Metadata } from "next";
import MyCareerTrackView from "./my-career-track-view";

export const metadata: Metadata = {
	title: "My Career Track",
};

export default function MyCareerTrackPage() {
	return <MyCareerTrackView />;
}
