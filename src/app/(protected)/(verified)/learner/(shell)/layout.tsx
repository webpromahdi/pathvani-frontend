import type { ReactNode } from "react";
import LearnerLayout from "@/features/learner/shared/LearnerShell";

export default function LearnerWorkspaceGroupLayout({
	children,
}: {
	children: ReactNode;
}) {
	return <LearnerLayout>{children}</LearnerLayout>;
}
