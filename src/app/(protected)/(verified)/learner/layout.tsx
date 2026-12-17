import type { ReactNode } from "react";
import { RequireRole } from "@/app/guards";

export default function LearnerRoleLayout({
	children,
}: {
	children: ReactNode;
}) {
	return <RequireRole role="learner">{children}</RequireRole>;
}
