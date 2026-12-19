import type { Metadata } from "next";
import DiagnoseIntroView from "@/features/learner/diagnose/screens/DiagnoseIntroScreen";

export const metadata: Metadata = {
	title: "Test instructions",
};

export default function DiagnoseIntroPage() {
	return <DiagnoseIntroView />;
}
