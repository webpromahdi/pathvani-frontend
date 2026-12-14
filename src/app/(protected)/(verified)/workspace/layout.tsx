import type { ReactNode } from "react";
import WorkspaceLayout from "@/layouts/WorkspaceLayout";

export default function WorkspaceGroupLayout({
	children,
}: {
	children: ReactNode;
}) {
	return <WorkspaceLayout>{children}</WorkspaceLayout>;
}
