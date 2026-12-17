import type { Metadata } from "next";
import WorkspacePlaceholderView from "@/features/workspace/screens/WorkspacePlaceholderScreen";

export const metadata: Metadata = {
	title: "Recruiter Workspace",
};

export default function RecruiterHomePage() {
	return <WorkspacePlaceholderView segment="recruiter" />;
}
