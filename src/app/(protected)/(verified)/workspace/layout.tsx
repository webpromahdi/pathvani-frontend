import type { ReactNode } from "react";
import WorkspaceLayout from "@/components/shells/WorkspaceShell";

export default function WorkspaceGroupLayout({
	children,
}: {
	children: ReactNode;
}) {
	return <WorkspaceLayout>{children}</WorkspaceLayout>;
}
