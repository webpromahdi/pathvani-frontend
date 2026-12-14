import type { ReactNode } from "react";
import LearnerLayout from "@/layouts/LearnerLayout";

export default function LearnerWorkspaceGroupLayout({
	children,
}: {
	children: ReactNode;
}) {
	return <LearnerLayout>{children}</LearnerLayout>;
}
