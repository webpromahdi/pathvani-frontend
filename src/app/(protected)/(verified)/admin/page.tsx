import type { Metadata } from "next";
import WorkspacePlaceholderView from "@/features/workspace/screens/WorkspacePlaceholderScreen";

export const metadata: Metadata = {
	title: "Platform Admin Workspace",
};

export default function AdminHomePage() {
	return <WorkspacePlaceholderView segment="admin" />;
}
