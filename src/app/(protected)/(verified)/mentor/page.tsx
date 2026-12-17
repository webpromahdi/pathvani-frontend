import type { Metadata } from "next";
import WorkspacePlaceholderView from "@/features/workspace/screens/WorkspacePlaceholderScreen";

export const metadata: Metadata = {
	title: "Mentor Workspace",
};

export default function MentorHomePage() {
	return <WorkspacePlaceholderView segment="mentor" />;
}
