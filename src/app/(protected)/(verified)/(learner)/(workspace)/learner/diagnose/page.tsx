import type { Metadata } from "next";
import DiagnoseIntroView from "./diagnose-intro-view";

export const metadata: Metadata = {
	title: "Skill Check",
};

export default function DiagnoseIntroPage() {
	return <DiagnoseIntroView />;
}
