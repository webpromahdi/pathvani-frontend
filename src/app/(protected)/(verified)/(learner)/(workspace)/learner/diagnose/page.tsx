import type { Metadata } from "next";
import DiagnoseIntroView from "./diagnose-intro-view";

export const metadata: Metadata = {
	title: "Diagnose",
};

export default function DiagnoseIntroPage() {
	return <DiagnoseIntroView />;
}
